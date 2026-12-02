"use client";

// /signup?role=client|freelancer[&invite=<contractId>&email=…]
// One centred column: two picture panels (I'm hiring / I'm a freelancer), then name and email.
// An invite link works both ways: the role is the side the contract invites (its client when a
// freelancer started it, its freelancer when a client did), the invitee's own name and email are
// filled in, and the card says who invited you. If that email already has an account, the page
// asks you to sign in and opens the contract instead.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/cn";
import { Avatar } from "@/components/app/Avatar";
import { Button } from "@/components/app/Button";
import { Field, Input } from "@/components/app/Field";
import { CheckIcon } from "@/components/app/icons";
import { Rise, Stagger } from "@/components/app/onboarding";
import { ArrowRightIcon } from "@/components/app/onboarding/icons";
import { formatPKR } from "@/lib/milepay/format";
import { useMilePaySelector } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { signInWithGoogle, signUp } from "@/lib/milepay/store";
import type { Role } from "@/lib/milepay/types";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Knitted wool scenes from MilePay's padlock mascot family (Codex, art/roles-v2/), each on one
// flat colour field. The label is set straight into the empty top of that field, so `bg` matches
// the image's own background and the ink stays dark on it in light and dark mode.
const ROLES: { role: Role; title: string; line: string; art: string; bg: string; ink: string; sub: string }[] = [
  {
    role: "client",
    title: "I'm hiring",
    line: "I lock the money and approve the work.",
    art: "/milepay/roles/client-lock.webp",
    bg: "#9ee5cd",
    ink: "#0c2219",
    sub: "#1f3d31",
  },
  {
    role: "freelancer",
    title: "I'm a freelancer",
    line: "I do the work and get paid.",
    art: "/milepay/roles/freelancer-paid.webp",
    bg: "#c9c2fd",
    ink: "#17123a",
    sub: "#2e2857",
  },
];

const LINK = "rounded-sm font-medium text-hp-ink underline decoration-hp-line-2 underline-offset-4 outline-none hover:decoration-hp-ink focus-visible:ring-2 focus-visible:ring-ring";

export function SignUpView() {
  const params = useSearchParams();
  const router = useRouter();
  const preset = params.get("role");
  const inviteId = params.get("invite");
  const [role, setRole] = useState<Role | null>(preset === "client" || preset === "freelancer" ? preset : null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ role?: string; name?: string; email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);

  const invite = useMilePaySelector(
    (s) => {
      const c = inviteId ? s.db.contracts.find((x) => x.id === inviteId) : null;
      if (!c) return null;
      const ms = s.db.milestones.filter((m) => m.contract === c.id).sort((a, b) => a.n - b.n);
      // The invitee is whichever side didn't create the contract.
      const inviteeRole: Role = c.createdBy === c.client ? "freelancer" : "client";
      const fromRole: Role = inviteeRole === "client" ? "freelancer" : "client";
      const invitee = s.db.users[inviteeRole === "client" ? c.client : c.freelancer] ?? null;
      return {
        contract: c,
        from: s.db.users[c.createdBy] ?? null,
        fromRole,
        inviteeRole,
        invitee,
        /** The invite email already belongs to a real account: sign in instead. */
        hasAccount: !!invitee && !invitee.invited,
        firstMilestone: ms[0]?.id ?? null,
        total: ms.reduce((sum, m) => sum + m.amount, 0),
      };
    },
    [inviteId],
  );

  // An invite link: you're the side it invites, so skip the role choice and fill in your name
  // and email as the other side typed them (once, after the store loads).
  const prefilled = useRef(false);
  useEffect(() => {
    if (!invite || prefilled.current) return;
    prefilled.current = true;
    setRole(invite.inviteeRole);
    if (invite.invitee?.invited) {
      const typed = invite.invitee;
      setName((n) => n || typed.name);
      setEmail(typed.email);
    }
  }, [invite]);
  /** Signing up as someone else would leave the contract unclaimed, so the email stays fixed. */
  const lockedEmail = !!invite?.invitee?.invited;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const next: typeof errors = {};
    if (!role) next.role = "Choose one";
    if (!name.trim()) next.name = role === "client" ? "Add your company or your name" : "Add your name";
    if (!EMAIL.test(email.trim())) next.email = "Add a valid email";
    if (password.length < 8) next.password = "Use at least 8 characters";
    if (Object.keys(next).length) {
      setErrors(next);
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>('#signup [aria-invalid="true"]');
        (el?.tagName === "FIELDSET" ? el.querySelector<HTMLElement>("input") : el)?.focus();
      });
      return;
    }
    setBusy(true);
    const result = await signUp({ name: name.trim(), email: email.trim(), password, role: role! });
    if (!result.ok) {
      setBusy(false);
      setErrors({ email: result.note });
      requestAnimationFrame(() => document.querySelector<HTMLElement>("#signup-email")?.focus());
      return;
    }
    router.push(routes.onboarding(role!));
  };

  const google = async () => {
    if (!role) {
      setErrors((x) => ({ ...x, role: "Choose one" }));
      return;
    }
    setBusy(true);
    const r = await signInWithGoogle(role);
    if (r.note) {
      setBusy(false);
      setErrors({ email: r.note });
    }
  };

  const pick = (r: Role) => {
    setRole(r);
    setErrors((e) => ({ ...e, role: undefined }));
  };

  return (
    <Stagger className="mx-auto grid w-full max-w-[560px] min-w-0 grid-cols-1 gap-6 pt-6 max-tablet:pt-0">
      <Rise>
        <header className="grid gap-2">
          <h1 className="m-0 font-display text-[32px] leading-[38px] font-semibold tracking-[-0.01em] text-balance text-hp-ink max-tablet:text-[28px] max-tablet:leading-[34px]">
            {invite ? "You're invited to MilePay" : "Create your account"}
          </h1>
        </header>
      </Rise>

      {invite ? (
        <Rise>
          <div className="flex min-w-0 items-center gap-3 rounded-[12px] bg-hp-raised px-4 py-3.5 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
            <Avatar name={invite.from?.name ?? "MilePay"} size={40} src={invite.from?.avatar} />
            <div className="min-w-0 flex-1">
              <p className="m-0 text-[15px] leading-[22px] font-medium text-hp-ink">
                {invite.fromRole === "client"
                  ? `${invite.from?.name ?? "A client"} (client) wants to hire you`
                  : `${invite.from?.name ?? "A freelancer"} (freelancer) sent you a contract`}
              </p>
              <p className="m-0 truncate text-[13px] leading-5 text-hp-muted tabular-nums">
                {invite.contract.title} · {formatPKR(invite.total)}
              </p>
            </div>
          </div>
        </Rise>
      ) : null}

      {invite?.hasAccount ? (
        <Rise className="grid gap-3">
          <p className="m-0 text-[15px] leading-[22px] text-hp-body">{invite.invitee?.email} already has an account.</p>
          <Button
            className="w-full"
            href={`${routes.signIn(invite.firstMilestone ? routes.milestone(invite.firstMilestone) : routes.dashboard)}&email=${encodeURIComponent(invite.invitee?.email ?? "")}`}
            size="lg"
            tone="dark"
          >
            Sign in to see the contract
            <ArrowRightIcon />
          </Button>
        </Rise>
      ) : null}

      <form className={cn("grid min-w-0 grid-cols-1 gap-6", invite?.hasAccount && "hidden")} id="signup" noValidate onSubmit={onSubmit}>
        <Rise className={invite ? "hidden" : undefined}>
          <fieldset
            aria-describedby={errors.role ? "role-error" : undefined}
            aria-invalid={errors.role ? true : undefined}
            className="m-0 grid min-w-0 gap-2 border-0 p-0"
          >
            <legend className="sr-only">How will you use MilePay?</legend>
            <div className="grid grid-cols-2 gap-3 max-[420px]:gap-2">
              {ROLES.map((r) => {
                const on = role === r.role;
                const other = role !== null && !on;
                return (
                  <label
                    className={cn(
                      "group @container relative isolate block aspect-square min-w-0 cursor-pointer overflow-hidden rounded-[10px] text-left",
                      "shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] outline-offset-[6px] outline-hp-ink has-focus-visible:outline-2",
                      "transition-[box-shadow] duration-150 ease-out",
                      on && "ring-2 ring-hp-ink ring-offset-2 ring-offset-background",
                    )}
                    key={r.role}
                    style={{ backgroundColor: r.bg }}
                  >
                    <input checked={on} className="sr-only" name="role" onChange={() => pick(r.role)} type="radio" value={r.role} />
                    <img
                      alt=""
                      className={cn(
                        "absolute inset-0 -z-10 size-full origin-bottom object-cover transition-[transform,filter] duration-500 ease-hp motion-reduce:transition-none",
                        on ? "scale-[1.04]" : "group-hover:scale-[1.03]",
                        other && "grayscale-[0.55]",
                      )}
                      decoding="async"
                      height={560}
                      src={r.art}
                      width={560}
                    />
                    <span className="absolute top-4 right-12 left-4 block @max-[220px]:top-3 @max-[220px]:right-10 @max-[220px]:left-3">
                      <span className="block font-display text-[22px] leading-[26px] font-semibold tracking-[-0.01em] @max-[220px]:text-[16px] @max-[220px]:leading-5" style={{ color: r.ink }}>
                        {r.title}
                      </span>
                      <span className="mt-1 block text-[13px] leading-[18px] text-pretty @max-[220px]:hidden" style={{ color: r.sub }}>
                        {r.line}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-4 right-4 grid size-5 place-items-center rounded-[6px] transition-colors duration-150 @max-[220px]:top-3 @max-[220px]:right-3",
                        on ? "text-white" : "bg-white/55 shadow-[inset_0_0_0_1.5px_currentColor]",
                      )}
                      style={on ? { backgroundColor: r.ink } : { color: r.ink }}
                    >
                      <CheckIcon className={cn("size-3", !on && "opacity-0")} strokeWidth={3} />
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.role ? (
              <p className="m-0 text-[13px] leading-5 text-destructive-foreground" id="role-error" role="alert">
                {errors.role}
              </p>
            ) : null}
          </fieldset>
        </Rise>

        <Rise className="grid min-w-0 grid-cols-1 gap-4">
          <Field error={errors.name} label={role === "client" ? "Company or your name" : "Your name"}>
            {(p) => (
              <Input
                {...p}
                autoComplete={role === "client" ? "organization" : "name"}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((x) => ({ ...x, name: undefined }));
                }}
                placeholder={role === "client" ? "Acme Inc" : "Sana Malik"}
                value={name}
              />
            )}
          </Field>
          <Field error={errors.email} label="Email">
            {(p) => (
              <Input
                {...p}
                autoComplete="email"
                id="signup-email"
                inputMode="email"
                readOnly={lockedEmail}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((x) => ({ ...x, email: undefined }));
                }}
                placeholder="you@company.com"
                type="email"
                value={email}
              />
            )}
          </Field>
          <Field error={errors.password} label="Password">
            {(p) => (
              <Input
                {...p}
                autoComplete="new-password"
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((x) => ({ ...x, password: undefined }));
                }}
                placeholder="At least 8 characters"
                type="password"
                value={password}
              />
            )}
          </Field>
          <Button className="w-full" loading={busy} size="lg" tone="dark" type="submit">
            Continue
            <ArrowRightIcon />
          </Button>
          <Button className="w-full" onClick={google} size="lg" tone="gray" type="button">
            Continue with Google
          </Button>
          <p className="m-0 text-[14px] leading-5 text-hp-muted">
            Have an account?{" "}
            <Link className={LINK} href={routes.signIn()}>
              Sign in
            </Link>
          </p>
        </Rise>
      </form>
    </Stagger>
  );
}
