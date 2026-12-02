// Creates the Supabase Auth account server-side (already confirmed, so sign-up never waits on an
// email), then the browser signs in with the password. The secret key never leaves the server.
const URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SECRET = process.env.SUPABASE_SECRET_KEY || "";
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 8;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return Response.json({ ok: false, note: "Too many sign-ups. Wait a minute and try again." }, { status: 429 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = String(b.name ?? "").trim().slice(0, 60);
  const email = String(b.email ?? "").trim().toLowerCase().slice(0, 80);
  const password = String(b.password ?? "");
  const role = b.role === "client" ? "client" : "freelancer";
  const country = /^[A-Z]{2}$/.test(String(b.country ?? "")) ? String(b.country) : "PK";
  if (!name) return Response.json({ ok: false, note: "Add your name or company name" }, { status: 422 });
  if (!EMAIL.test(email)) return Response.json({ ok: false, note: "Add a valid email" }, { status: 422 });
  if (password.length < 8 || password.length > 72) return Response.json({ ok: false, note: "Use 8 to 72 characters for your password" }, { status: 422 });
  const r = await fetch(`${URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: SECRET, Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { display_name: name, role, country } }),
  });
  if (r.ok) return Response.json({ ok: true });
  const err = (await r.json().catch(() => ({}))) as { msg?: string; message?: string; error_code?: string };
  const msg = err.msg || err.message || "";
  if (/already|exists|registered/i.test(msg + (err.error_code ?? ""))) {
    return Response.json({ ok: false, note: "An account with this email already exists. Sign in instead." }, { status: 409 });
  }
  return Response.json({ ok: false, note: msg || "Couldn't create the account" }, { status: 400 });
}
