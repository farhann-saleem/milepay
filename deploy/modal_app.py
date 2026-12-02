"""MilePay on Modal: builds the Next.js app in Modal's cloud and serves it over HTTPS.

Deploy:  ~/.venvs/modal/bin/modal deploy deploy/modal_app.py
Reads keys from frontend/.env.local (gitignored). NEXT_PUBLIC_* values are needed at build time;
the secret key is attached only at runtime as a Modal Secret.
"""
import pathlib

import modal

ROOT = pathlib.Path(__file__).resolve().parent.parent
FRONT = ROOT / "frontend"


def read_env() -> dict:
    env = {}
    for line in (FRONT / ".env.local").read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip()
    return env


ENV = read_env() if (FRONT / ".env.local").exists() else {}
PUBLIC = {k: v for k, v in ENV.items() if k.startswith("NEXT_PUBLIC_")}
SERVER = {k: v for k, v in ENV.items() if not k.startswith("NEXT_PUBLIC_")}

image = (
    modal.Image.from_registry("node:22-bookworm-slim", add_python="3.12")
    .env({**PUBLIC, "NEXT_TELEMETRY_DISABLED": "1", "NODE_OPTIONS": "--max-old-space-size=6144"})
    .add_local_dir(
        FRONT,
        "/app",
        copy=True,
        ignore=["node_modules", "**/node_modules/**", ".next", "**/.next/**", ".env*", "**/.env*"],
    )
    .run_commands("cd /app && npm ci --no-audit --no-fund && npm run build")
)

app = modal.App("milepay")


@app.function(
    image=image,
    secrets=[modal.Secret.from_dict(SERVER)],
    cpu=2,
    memory=4096,
    min_containers=0,       # scale to zero: no cost while idle, ~10-20 s cold start
    scaledown_window=300,   # stay warm 5 min after the last request
    timeout=3600,
)
@modal.concurrent(max_inputs=200)
@modal.web_server(3000, startup_timeout=180)
def web():
    import subprocess

    subprocess.Popen("cd /app && npx next start -p 3000 -H 0.0.0.0", shell=True)
