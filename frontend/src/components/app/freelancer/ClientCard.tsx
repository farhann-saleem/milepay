"use client";

// LoopAI's client card ("Manage Clients"), in MilePay's theme: the contact's photo inside a ring
// that shows released (green), in escrow (blue) and not yet funded (grey), the platform the
// client came from as a small badge on the photo, the company and contact, then three facts.
// Used on the freelancer dashboard and on /clients.
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatPKR, formatRelative } from "@/lib/milepay/format";
import { Avatar } from "../Avatar";
import { FOCUS_RING } from "../styles";
import type { ClientRow } from "./data";
import { REVEAL, stagger } from "./motion";
import { HealthText, PlatformBadge, Swatch } from "./parts";

export { PlatformBadge };

const RELEASED = "var(--color-emerald-600)";
const ESCROW = "var(--color-blue-500)";
const REST = "color-mix(in oklab, var(--color-hp-ink) 10%, var(--color-hp-plate))";

/** Photo in the money ring, with the platform badge. */
function RingAvatar({ c, size }: { c: ClientRow; size: number }) {
  const total = c.released + c.inEscrow + c.unfunded || 1;
  const a = (c.released / total) * 100;
  const b = a + (c.inEscrow / total) * 100;
  const platform = c.user.platforms?.[0];
  return (
    <span className="relative shrink-0">
      <span
        aria-label={`${formatPKR(c.released)} released, ${formatPKR(c.inEscrow)} in escrow, ${formatPKR(c.unfunded)} not funded yet`}
        className="grid place-items-center rounded-full"
        role="img"
        style={{ width: size, height: size, background: `conic-gradient(${RELEASED} 0 ${a}%, ${ESCROW} ${a}% ${b}%, ${REST} ${b}% 100%)` }}
      >
        <span className="grid place-items-center rounded-full bg-hp-raised" style={{ width: size - 6, height: size - 6 }}>
          <Avatar name={c.user.contact?.name ?? c.user.name} size={size - 12} src={c.user.avatar} />
        </span>
      </span>
      {platform ? <PlatformBadge className="absolute -right-0.5 -bottom-0.5" platform={platform} size={size >= 64 ? 22 : 18} /> : null}
    </span>
  );
}

/** A money figure with its colour key (green released, blue in escrow). */
function Figure({ label, amount, tone, children }: { label: string; amount?: number; tone?: "released" | "escrow"; children?: ReactNode }) {
  return (
    <span className="grid min-w-0 gap-0.5">
      <span className="flex items-center gap-1.5 text-[12px] leading-4 whitespace-nowrap text-hp-muted">
        {tone ? <Swatch tone={tone} /> : null}
        {label}
      </span>
      <span className="truncate text-[14px] leading-5 font-medium text-hp-ink tabular-nums">{children ?? formatPKR(amount ?? 0, { compact: true })}</span>
    </span>
  );
}

const SURFACE =
  "rounded-[18px] bg-hp-raised text-hp-ink no-underline shadow-hp-raised transition-[translate,box-shadow] duration-150 ease-hp hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

/**
 * `card` (default): LoopAI's tall client card, for /clients.
 * `row`: a compact horizontal card for the dashboard (two per row).
 */
export function ClientCard({ c, now, i = 0, variant = "card" }: { c: ClientRow; now: number; i?: number; variant?: "card" | "row" }) {
  const contact = c.user.contact;
  const who = `${contact?.name ?? c.user.email}${contact?.title ? `, ${contact.title}` : ""}`;

  if (variant === "row")
    return (
      <li className={cn(REVEAL, "min-w-0")} style={stagger(i, 0, 50)}>
        <Link className={cn(SURFACE, "grid h-full grid-cols-[56px_minmax(0,1fr)] items-center gap-4 p-4", FOCUS_RING)} href={c.href}>
          <RingAvatar c={c} size={56} />
          <span className="grid min-w-0 gap-3">
            <span className="grid min-w-0">
              <span className="flex min-w-0 items-center justify-between gap-3">
                <span className="truncate text-[15px] leading-5 font-semibold">{c.user.name}</span>
                <HealthText className="shrink-0 text-[12px] leading-4" health={c.health} />
              </span>
              <span className="truncate text-[13px] leading-5 text-hp-muted">
                {contact?.name ?? c.user.email} · {c.user.city ?? c.user.country}
              </span>
            </span>
            <span className="grid grid-cols-2 gap-3">
              <Figure amount={c.inEscrow} label="In escrow" tone="escrow" />
              <Figure amount={c.released} label="Released" tone="released" />
            </span>
          </span>
        </Link>
      </li>
    );

  return (
    <li className={cn(REVEAL, "min-w-0")} style={stagger(i, 0, 50)}>
      <Link className={cn(SURFACE, "flex h-full flex-col items-center gap-4 p-5 text-center max-tablet:p-4", FOCUS_RING)} href={c.href}>
        <RingAvatar c={c} size={76} />
        <span className="grid w-full min-w-0 gap-0.5">
          <span className="truncate text-[16px] leading-6 font-semibold">{c.user.name}</span>
          <span className="truncate text-[13px] leading-5 text-hp-muted">{who}</span>
        </span>
        <span className="grid w-full grid-cols-3 gap-3 border-t border-hp-line pt-4 text-left">
          <Figure label="From">{c.user.city ?? c.user.country}</Figure>
          <Figure amount={c.inEscrow} label="Escrow" tone="escrow" />
          <Figure amount={c.released} label="Released" tone="released" />
        </span>
        <span className="mt-auto flex w-full min-w-0 items-center justify-between gap-3 text-[12px] leading-4 text-hp-muted">
          <span className="min-w-0 truncate">
            <HealthText health={c.health} />
          </span>
          <span className="shrink-0 whitespace-nowrap tabular-nums">{formatRelative(c.lastActivity, now)}</span>
        </span>
      </Link>
    </li>
  );
}
