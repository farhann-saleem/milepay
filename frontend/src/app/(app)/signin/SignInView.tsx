"use client";

// /signin: one centred column. Email sign in, then two demo accounts per role
// (avatar, name, one short line).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Avatar } from "@/components/app/Avatar";
import { Button } from "@/components/app/Button";
import { Field, Input } from "@/components/app/Field";
import { ChevronRightIcon } from "@/components/app/icons";
import { useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { DEMO_ACCOUNTS, type DemoAccount } from "@/lib/milepay/seed";
import { signIn, signInAs, signInWithGoogle } from "@/lib/milepay/store";
import type { User } from "@/lib/milepay/types";

/** Where to go after signing in: unfinished onboarding first, then ?next=, then the dashboard. */
function destination(user: User): string {
  if (!user.onboarded) return routes.onboarding(user.role);
  const next = new URLSearchParams(window.location.search).get("next");
  // Only same-site paths (no "//host" or "https://…").
  return next && next.startsWith("/") && !next.startsWith("//") && next !== "/signin" ? next : routes.dashboard;
}

/**
 * Only four demo accounts on this page, two per side, so it reads as a quick way in and not a
 * directory. Each pair works together in the seed (Ayesha and Chai Collective, EditSide and
 * Northwind), and one side of each list is not video. Every seeded account still exists.
 */
const GROUPS: { role: DemoAccount["role"]; title: string; ids: string[] }[] = [
  { role: "freelancer", title: "Freelancers", ids: ["ak", "es"] },
  { role: "client", title: "Clients", ids: ["nm", "cc"] },
];

/** "UI/UX designer · Karachi · solo · PSEB registered" → "UI/UX designer · Karachi". */
const shortLine = (blurb: string) => blurb.split(" · ").slice(0, 2).join(" · ");

const LINK = "rounded-sm font-medium text-hp-ink underline decoration-hp-line-2 underline-offset-4 outline-none hover:decoration-hp-ink focus-visible:ring-2 focus-visible:ring-ring";

export function SignInView() {
  const router = useRouter();
  const { hydrated, user } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [next, setNext] = useState<string | null>(null);

  // An invite link for an email that already has an account lands here with ?email= and ?next=.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const preset = q.get("email");
    if (preset) setEmail((e) => e || preset);
    const n = q.get("next");
    if (n && n.startsWith("/") && !n.startsWith("//") && n !== "/signin") setNext(n);
  }, []);

  // Back from Google: go straight on once the account is loaded.
  useEffect(() => {
    if (!hydrated || !user) return;
    if (new URLSearchParams(window.location.search).get("oauth")) router.replace(destination(user));
  }, [hydrated, user, router]);

  const google = async () => {
    setBusy("google");
    const r = await signInWithGoogle();
    if (r.note) {
      setBusy(null);
      setError(r.note);
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!email.trim() || !password) return setError("Enter your email and password");
    setBusy("email");
    const result = await signIn(email, password);
    if (!result.ok) {
      setBusy(null);
      setError(result.note);
      return;
    }
    router.push(destination(result.user));
  };

  const openDemo = async (id: string) => {
    if (busy) return;
    setBusy(id);
    const result = await signInAs(id);
    if (!result.ok) {
      setBusy(null);
      return setError(result.note);
    }
    router.push(destination(result.user));
  };

  return (
    <div className="mx-auto grid w-full max-w-[560px] min-w-0 grid-cols-1 gap-8 pt-6 max-tablet:pt-0">
      <section aria-labelledby="signin-title" className="grid min-w-0 grid-cols-1 gap-6">
        <header className="grid gap-2">
          <h1 className="m-0 font-display text-[32px] leading-[38px] font-semibold tracking-[-0.01em] text-hp-ink max-tablet:text-[28px] max-tablet:leading-[34px]" id="signin-title">
            Welcome back
          </h1>
          <p className="m-0 text-[15px] leading-[22px] text-hp-body">Sign in with your email and password, or open a demo account below.</p>
        </header>

        {hydrated && user ? (
          <div className="flex min-w-0 items-center gap-3 rounded-[12px] bg-hp-raised px-4 py-3 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
            <Avatar name={user.name} size={36} src={user.avatar} />
            <p className="m-0 min-w-0 flex-1 truncate text-[14px] leading-5 font-medium text-hp-ink">Signed in as {user.name}</p>
            <Button href={user.onboarded ? (next ?? routes.dashboard) : routes.onboarding(user.role)} size="sm" tone="dark">
              Continue
            </Button>
          </div>
        ) : null}

        <form className="grid gap-4" noValidate onSubmit={onSubmit}>
          <Field error={error} label="Email">
            {(p) => (
              <Input
                {...p}
                autoComplete="email"
                inputMode="email"
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="you@company.com"
                type="email"
                value={email}
              />
            )}
          </Field>
          <Field label="Password">
            {(p) => (
              <Input
                {...p}
                autoComplete="current-password"
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Your password"
                type="password"
                value={password}
              />
            )}
          </Field>
          <Button className="w-full" loading={busy === "email"} size="lg" tone="dark" type="submit">
            Sign in
          </Button>
          <Button className="w-full" loading={busy === "google"} onClick={google} size="lg" tone="gray" type="button">
            Continue with Google
          </Button>
          <p className="m-0 text-[14px] leading-5 text-hp-muted">
            New here?{" "}
            <Link className={LINK} href={routes.signUp()}>
              Create an account
            </Link>
          </p>
        </form>
      </section>

      <section aria-labelledby="demo-title" className="grid min-w-0 grid-cols-1 gap-4 border-t border-hp-line pt-8">
        <h2 className="m-0 font-display text-[20px] leading-7 font-semibold text-hp-ink" id="demo-title">
          Or try a demo account
        </h2>
        <div className="grid min-w-0 grid-cols-2 gap-4 max-tablet:grid-cols-1">
        {GROUPS.map((group) => (
          <div className="grid min-w-0 grid-cols-1 content-start gap-2" key={group.role}>
            <h3 className="m-0 text-[12px] leading-4 font-semibold tracking-[0.06em] text-hp-muted uppercase">{group.title}</h3>
            <ul className="m-0 grid list-none grid-cols-1 overflow-hidden rounded-[12px] bg-hp-raised p-0 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
              {group.ids
                .map((id) => DEMO_ACCOUNTS.find((a) => a.id === id && a.role === group.role))
                .filter((a): a is DemoAccount => !!a)
                .map((a) => (
                  <li className="border-t border-hp-line first:border-t-0" key={a.id}>
                    <button
                      aria-busy={busy === a.id || undefined}
                      className="group flex w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors duration-150 ease-out hover:bg-hp-surface-2 focus-visible:bg-hp-surface-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:opacity-64"
                      data-demo-account={a.id}
                      disabled={busy !== null}
                      onClick={() => openDemo(a.id)}
                      type="button"
                    >
                      <Avatar name={a.name} size={32} src={a.avatar} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] leading-5 font-medium text-hp-ink">{a.name}</span>
                        <span className="block truncate text-[13px] leading-5 text-hp-muted">{shortLine(a.blurb)}</span>
                      </span>
                      <ChevronRightIcon className="size-4 shrink-0 text-hp-muted transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none" />
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
        </div>
      </section>
    </div>
  );
}
