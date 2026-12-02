"use client";

// Pricing. Pro is a real Polar checkout (server-created for the signed-in user, confirmed by a
// signed webhook). Escrow itself is never paid through Polar: milestones are recorded in the ledger.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { startProCheckout } from "@/lib/milepay/store";

const BUTTON =
  "inline-flex h-10 w-full items-center justify-center rounded-[12px] px-4 text-[15px] font-medium transition-colors duration-150 ease-out disabled:opacity-60";
const DARK = `${BUTTON} bg-hp-ink text-hp-page hover:opacity-90`;
const GRAY = `${BUTTON} bg-hp-tint/[0.07] text-hp-ink hover:bg-hp-tint/[0.12]`;

type Plan = {
  id: "free" | "pro" | "agency";
  name: string;
  price: string;
  per: string;
  pkr: string;
  blurb: string;
  features: string[];
  highlight?: boolean;
};

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    per: "forever",
    pkr: "PKR 0",
    blurb: "One client at a time. Everything that keeps you safe.",
    features: ["1 active contract", "Milestone escrow tracking (Draft → Released)", "Export vs domestic tax on every release", "Tamper-proof activity log", "Watermarked previews until paid"],
  },
  {
    id: "pro",
    name: "Pro",
    price: "$9",
    per: "per month",
    pkr: "about PKR 2,500",
    blurb: "For freelancers juggling several clients.",
    features: ["Unlimited contracts and milestones", "Paid change requests when scope grows", "Scope check on revision notes", "Tax-ready CSV export for filing", "Links to your work, unlocked on release"],
    highlight: true,
  },
  {
    id: "agency",
    name: "Agency",
    price: "$29",
    per: "per month",
    pkr: "about PKR 8,000",
    blurb: "For micro-agencies with a small team.",
    features: ["Everything in Pro", "5 team seats with roles", "Multiple PSEB profiles", "Dispute desk", "Priority support"],
  },
];

export function PricingPlans() {
  const router = useRouter();
  const { hydrated, user } = useSession();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const isPro = user?.plan === "pro";

  const goPro = async () => {
    if (!user) return router.push(routes.signIn("/pricing"));
    setBusy(true);
    setNote(null);
    const r = await startProCheckout();
    if (!r.ok) {
      setBusy(false);
      setNote(r.note || "Checkout failed. Try again.");
    }
  };

  return (
    <section aria-labelledby="pricing-title" className="page-measure section-y grid gap-12">
      <header className="mx-auto grid max-w-[720px] justify-items-center gap-4 text-center">
        <h1 className="m-0 font-display text-[56px] leading-[1.05] text-balance text-hp-ink max-desktop:text-[44px] max-tablet:text-[34px]" id="pricing-title">
          Simple pricing. Escrow is free.
        </h1>
        <p className="m-0 text-[19px] leading-[1.45] text-pretty text-hp-muted">
          Every plan tracks escrow, works out your tax and keeps a log nobody can edit. Pay only when you run more clients.
        </p>
      </header>

      <div className="grid grid-cols-3 gap-4 max-desktop:grid-cols-1">
        {PLANS.map((p) => (
          <article
            className={`grid min-w-0 content-start gap-5 rounded-[20px] bg-hp-raised p-6 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] ${p.highlight ? "outline-2 outline-hp-ink" : ""}`}
            key={p.id}
          >
            <div className="grid gap-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 text-[20px] leading-7 font-semibold text-hp-ink">{p.name}</h2>
                {p.highlight ? <span className="text-[12px] font-medium text-hp-muted">Most popular</span> : null}
              </div>
              <p className="m-0 text-[14px] leading-5 text-hp-muted">{p.blurb}</p>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-[44px] leading-none text-hp-ink">{p.price}</span>
              <span className="text-[14px] text-hp-muted">
                {p.per} · {p.pkr}
              </span>
            </div>

            {p.id === "free" ? (
              <a className={GRAY} href={user ? routes.dashboard : routes.signUp()}>
                {user ? "Go to your dashboard" : "Start free"}
              </a>
            ) : p.id === "pro" ? (
              <button className={DARK} disabled={busy || isPro || !hydrated} onClick={goPro} type="button">
                {isPro ? "You're on Pro" : busy ? "Opening checkout…" : user ? "Upgrade to Pro" : "Sign in to upgrade"}
              </button>
            ) : (
              <a className={GRAY} href={user ? routes.dashboard : routes.signUp("freelancer")}>
                Start with Pro, add seats later
              </a>
            )}

            <ul className="m-0 grid list-none gap-2.5 p-0">
              {p.features.map((f) => (
                <li className="flex items-start gap-2.5 text-[15px] leading-[1.4] text-hp-body" key={f}>
                  <span aria-hidden className="mt-[3px] grid size-4 shrink-0 place-items-center rounded-full bg-hp-tint/[0.1] text-[10px] text-hp-ink">
                    ✓
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {note ? (
        <p className="m-0 text-center text-[14px] text-hp-muted" role="status">
          {note}
        </p>
      ) : null}
      <p className="m-0 mx-auto max-w-[720px] text-center text-[14px] leading-[1.5] text-hp-muted">
        Payments for MilePay plans are handled by Polar. MilePay is bookkeeping software: it records milestone escrow between you and your client and never holds or moves that money.
      </p>
    </section>
  );
}
