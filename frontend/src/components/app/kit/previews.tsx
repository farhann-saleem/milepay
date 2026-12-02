"use client";

// Small, realistic MilePay UI previews for first-time states (decorative: the parent panel is
// aria-hidden). Copy follows the user's work type; dates come from the store clock.
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatPKR, formatRate } from "@/lib/milepay/format";
import { incomeType, taxFor } from "@/lib/milepay/tax";
import type { User } from "@/lib/milepay/types";
import { Avatar } from "../Avatar";
import { LockIcon } from "../icons";
import { CalendarSmall } from "./icons";
import { DotText } from "./Table";
import { WORK_COPY, workKeyOf, type WorkKey } from "./workCopy";

const A = "/milepay/avatars/";

/** The other side shown in previews: a client for freelancers, a freelancer of the right trade for clients. */
const FREELANCER_FACE: Record<WorkKey, { name: string; src: string }> = {
  developer: { name: "Bilal Ahmed", src: `${A}bilal-ahmed.webp` },
  designer: { name: "Ayesha Khan", src: `${A}ayesha-khan.webp` },
  writer: { name: "Hira Siddiqui", src: `${A}hira-writer.webp` },
  video: { name: "EditSide Studio", src: `${A}hamza-editside.webp` },
  marketer: { name: "Faisal Qureshi", src: `${A}faisal-marketer.webp` },
  photographer: { name: "Maryam Ali", src: `${A}maryam-photo.webp` },
  other: { name: "Ayesha Khan", src: `${A}ayesha-khan.webp` },
};
const CLIENT_FACE = { name: "Northwind Media", src: `${A}sara-northwind.webp` };

/** Faces floating around a hero (never the user's own). */
export const HERO_FACES = [
  { name: "Sara", src: `${A}sara-northwind.webp` },
  { name: "James", src: `${A}james-lumen.webp` },
  { name: "Zara", src: `${A}zara-karachi-threads.webp` },
  { name: "Omar", src: `${A}omar.webp` },
  { name: "Mei", src: `${A}mei.webp` },
];

export function otherFace(user: User | null) {
  return user?.role === "client" ? FREELANCER_FACE[workKeyOf(user)] : CLIENT_FACE;
}

const DAY = 86_400_000;
const MINI = "rounded-[12px] border border-(--u-line) bg-(--u-card) text-(--u-ink) shadow-[0_1px_2px_rgb(0_0_0/0.04),0_10px_24px_-14px_rgb(0_0_0/0.18)]";
const GREEN = "text-emerald-700 dark:text-emerald-400";
const AMBER = "text-amber-700 dark:text-amber-400";

/**
 * The tax the user's own previews show. Freelancer: a client abroad, at 0.25% only with a PSEB
 * number (else the example export rate). Client: domestic when they are in Pakistan; abroad the
 * rate depends on the freelancer's PSEB status, so no rate is shown.
 */
function previewTax(user: User | null): { label: string; net: number; tax: number } {
  const gross = 60_000;
  if (user?.role === "client") {
    if (user.country === "PK") {
      const t = taxFor("domestic", gross);
      return { label: `Domestic ${formatRate(t.lines.reduce((s, l) => s + l.rate, 0))}`, net: t.net, tax: t.tax };
    }
    const t = taxFor("export", gross);
    return { label: "Export", net: t.net, tax: t.tax };
  }
  const type = incomeType("US", user?.pseb);
  const t = taxFor(type, gross);
  return { label: `Export ${formatRate(t.lines.reduce((s, l) => s + l.rate, 0))}`, net: t.net, tax: t.tax };
}

function Bar({ value, tone = "blue" }: { value: number; tone?: "blue" | "green" }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-(--u-line)">
      <span className={cn("block h-full rounded-full", tone === "blue" ? "bg-(--u-blue)" : "bg-emerald-600 dark:bg-emerald-400")} style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}

/** A blurred name line (a stand-in for someone not on MilePay yet). */
function Blur({ w = 72 }: { w?: number }) {
  return <span className="block h-2 rounded-full bg-(--u-line) blur-[1px]" style={{ width: w }} />;
}

/* ------------------------------------------------------------------ hero: milestone card */

/** unfair's campaign card as a MilePay milestone: date tile, title, the other side, PKR locked + bar. */
export function MilestoneCardPreview({ user, now }: { user: User | null; now: number }) {
  const copy = WORK_COPY[workKeyOf(user)];
  const due = new Date((now || Date.parse("2026-12-01")) + 14 * DAY);
  const other = otherFace(user);
  return (
    <div className={cn(MINI, "p-4")}>
      <div className="flex items-center gap-3">
        <span className="grid w-10 shrink-0 overflow-hidden rounded-[8px] border border-(--u-line) text-center">
          <span className="bg-(--u-plate) text-[10px] leading-4 font-medium tracking-[0.04em] text-(--u-muted) uppercase">
            {due.toLocaleDateString("en-US", { month: "short" })}
          </span>
          <span className="text-[15px] leading-6 font-semibold tabular-nums">{due.getDate()}</span>
        </span>
        <span className="grid min-w-0">
          <span className="truncate text-[13px] leading-[18px] font-semibold">{due.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</span>
          <span className="text-[12px] leading-4 text-(--u-muted)">Milestone 1 of 3 due</span>
        </span>
      </div>
      <p className="m-0 mt-3 truncate text-[15px] leading-5 font-semibold">{copy.milestones[0]}</p>
      <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[12px] leading-4 text-(--u-body)">
        <span className="flex min-w-0 items-center gap-1.5">
          <Avatar name={other.name} size={16} src={other.src} />
          <span className="truncate">{other.name}</span>
        </span>
        <span className="flex items-center gap-1">
          <LockIcon className="size-3 text-(--u-blue-ink)" strokeWidth={2.25} />
          Escrow
        </span>
        <DotText className="text-[12px] text-(--u-body)" tone="tax">
          {previewTax(user).label}
        </DotText>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-3 text-[12px] leading-4">
        <span className="text-(--u-muted)">{copy.project}</span>
        <span className="text-(--u-muted) tabular-nums">
          <span className="font-semibold text-(--u-ink)">PKR 60,000</span> of 150,000 locked
        </span>
      </div>
      <div className="mt-2">
        <Bar value={0.4} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ how rows */

/** Row 1: the contract, agreed once. */
export function ContractMini({ user, now }: { user: User | null; now: number }) {
  const copy = WORK_COPY[workKeyOf(user)];
  const other = otherFace(user);
  const due = new Date((now || Date.parse("2026-12-01")) + 10 * DAY);
  return (
    <div className={cn(MINI, "p-3")}>
      <div className="flex items-center gap-2">
        <Avatar name={other.name} size={22} src={other.src} />
        <span className="grid min-w-0">
          <span className="truncate text-[12px] leading-4 font-semibold">{copy.project}</span>
          <span className="truncate text-[11px] leading-[14px] text-(--u-muted)">Contract with {other.name}</span>
        </span>
      </div>
      <div className="mt-2.5 flex items-center gap-1.5 rounded-[6px] bg-(--u-plate) px-2 py-1.5 text-[11px] leading-[14px] font-medium tabular-nums">
        <CalendarSmall className="size-3 text-(--u-muted)" />
        {due.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · 3 milestones
      </div>
      <div className="mt-2.5 flex gap-3 text-[11px] leading-[14px] text-(--u-body)">
        <span>2 revisions each</span>
        <span>Tax worked out</span>
      </div>
    </div>
  );
}

/** Row 2: each milestone's state, and how much is locked or released. */
export function MilestonesMini({ user }: { user: User | null }) {
  const copy = WORK_COPY[workKeyOf(user)];
  const rows: { title: string; tone: "released" | "escrow" | "muted"; label: string }[] = [
    { title: copy.milestones[0], tone: "released", label: "Released" },
    { title: copy.milestones[1], tone: "escrow", label: "Locked" },
    { title: copy.milestones[2], tone: "muted", label: "Draft" },
  ];
  return (
    <div className={cn(MINI, "p-3")}>
      <ul className="m-0 grid list-none gap-1.5 p-0">
        {rows.map((r) => (
          <li className="flex items-center justify-between gap-2 text-[11px] leading-4" key={r.title}>
            <span className="truncate font-medium">{r.title}</span>
            <DotText className="text-[11px] leading-4 text-(--u-body)" tone={r.tone}>
              {r.label}
            </DotText>
          </li>
        ))}
      </ul>
      <div className="mt-2.5 border-t border-(--u-line) pt-2">
        <div className="flex items-baseline justify-between text-[11px] leading-4">
          <span className="text-(--u-muted)">Released</span>
          <span className="text-(--u-muted) tabular-nums">
            <span className="font-semibold text-(--u-ink)">PKR 60,000</span> of 150,000
          </span>
        </div>
        <div className="mt-1.5">
          <Bar tone="green" value={0.4} />
        </div>
      </div>
    </div>
  );
}

/** Row 3: approval releases it, tax worked out. */
export function ReleaseMini({ user }: { user: User | null }) {
  const other = otherFace(user);
  return (
    <div className={cn(MINI, "p-3")}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <Avatar name={other.name} size={20} src={other.src} />
          <span className="truncate text-[12px] leading-4 font-semibold">{other.name}</span>
        </span>
        <DotText className={cn("text-[11px] leading-4 font-medium", GREEN)} tone="released">
          Released
        </DotText>
      </div>
      <p className="m-0 mt-1.5 text-[11px] leading-4 text-(--u-muted)">{user?.role === "client" ? "You approved 2 minutes ago" : "Approved 2 minutes ago"}</p>
      <div className="mt-2 border-t border-(--u-line) pt-2">
        <p className="m-0 font-display text-[24px] leading-7 tracking-[-0.02em] tabular-nums">{user?.role === "client" ? formatPKR(60_000) : formatPKR(previewTax(user).net)}</p>
        <p className="m-0 mt-0.5 text-[10px] leading-[14px] font-medium tracking-[0.06em] text-(--u-muted) uppercase">{user?.role === "client" ? "Released from escrow" : `Net after tax, ${previewTax(user).label}`}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ inbox room */

export function RoomPreview({ user, now }: { user: User | null; now: number }) {
  const copy = WORK_COPY[workKeyOf(user)];
  const other = user?.role === "client" ? FREELANCER_FACE[workKeyOf(user)] : CLIENT_FACE;
  const d = new Date(now || Date.parse("2026-12-01"));
  return (
    <div className={cn(MINI, "p-3.5")}>
      <div className="flex items-center gap-2 border-b border-(--u-line) pb-2.5">
        <Avatar name={other.name} size={24} src={other.src} />
        <span className="grid min-w-0">
          <span className="truncate text-[12px] leading-4 font-semibold">{other.name}</span>
          <span className="truncate text-[11px] leading-[14px] text-(--u-muted)">
            {copy.milestones[0]} · {d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        </span>
      </div>
      <p className="m-0 mt-2.5 w-fit max-w-full rounded-[10px] bg-(--u-plate) px-2.5 py-1.5 text-[12px] leading-4">{copy.handIn}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <DotText className="text-[11px] leading-4 text-(--u-body)" tone="review">
          Submitted · review
        </DotText>
        {user?.role === "client" ? (
          <span className="rounded-[7px] bg-(--u-row-btn) px-2.5 py-1 text-[11px] leading-4 font-medium text-(--u-row-btn-ink)">Approve</span>
        ) : (
          <span className="text-[11px] leading-4 font-medium text-(--u-muted)">Waiting for approval</span>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ money list */

/** Payments / ledger: each move as a row, with a balance at the bottom. */
export function MoneyListPreview({ user, kind }: { user: User | null; kind: "payments" | "ledger" }) {
  const copy = WORK_COPY[workKeyOf(user)];
  const other = otherFace(user);
  const tax = previewTax(user);
  const rows: { face: string; sub: string; amount: string; cls: string }[] =
    kind === "payments"
      ? [
          { face: other.src, sub: `Released · ${copy.milestones[0]}`, amount: formatPKR(60_000), cls: GREEN },
          { face: other.src, sub: `In escrow · ${copy.milestones[1]}`, amount: formatPKR(50_000), cls: "text-(--u-blue-ink)" },
          { face: other.src, sub: `In escrow · ${copy.milestones[2]}`, amount: formatPKR(40_000), cls: "text-(--u-blue-ink)" },
        ]
      : [
          { face: other.src, sub: `Released · ${copy.milestones[0]}`, amount: formatPKR(60_000), cls: GREEN },
          { face: other.src, sub: `Tax · ${tax.label}`, amount: formatPKR(tax.tax), cls: AMBER },
          { face: other.src, sub: `In escrow · ${copy.milestones[1]}`, amount: formatPKR(50_000), cls: "text-(--u-blue-ink)" },
        ];
  return (
    <div className={cn(MINI, "px-3.5 py-1")}>
      <ul className="m-0 list-none p-0">
        {rows.map((r, i) => (
          <li className="flex items-center gap-2.5 border-b border-(--u-line) py-2" key={i}>
            <Avatar name="" size={22} src={r.face} />
            <span className="grid min-w-0 flex-1 gap-1">
              <Blur w={64 + ((i * 17) % 30)} />
              <span className="truncate text-[11px] leading-[14px] text-(--u-muted)">{r.sub}</span>
            </span>
            <span className={cn("text-[12px] leading-4 font-semibold tabular-nums", r.cls)}>{r.amount}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between py-2">
        <span className="text-[11px] leading-4 text-(--u-muted)">{kind === "payments" ? "Contract total" : "Net this month"}</span>
        <span className="font-display text-[17px] leading-6 tabular-nums">{formatPKR(kind === "payments" ? 150_000 : tax.net)}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ people (split hero) */

/** Clients / freelancers: an invitation going out, then funded. */
export function PeoplePreview({ user }: { user: User | null }) {
  const copy = WORK_COPY[workKeyOf(user)];
  const client = user?.role === "client";
  return (
    <div className="grid w-full max-w-[300px] gap-2.5">
      <div className={cn(MINI, "p-3.5")}>
        <div className="flex items-center gap-2.5">
          <span className="size-7 shrink-0 rounded-full bg-(--u-line) blur-[1px]" />
          <span className="grid flex-1 gap-1.5">
            <Blur w={110} />
            <Blur w={64} />
          </span>
        </div>
        <p className="m-0 mt-3 text-[12px] leading-4 text-(--u-muted)">{client ? "Invitation" : "Contract"}</p>
        <div className="mt-1.5 flex items-center justify-between rounded-[8px] bg-(--u-row-btn) px-3 py-2 text-[12px] leading-4 font-medium text-(--u-row-btn-ink)">
          <span>{client ? "Invite" : "Send contract"}</span>
          <span className="tabular-nums">PKR 150,000</span>
        </div>
      </div>
      <div className={cn(MINI, "p-3.5")}>
        <DotText className="text-[12px] leading-4 font-medium" tone="released">
          Funded · work can start
        </DotText>
        <div className="mt-1.5 flex items-baseline justify-between gap-2 text-[12px] leading-4">
          <span className="truncate text-(--u-muted)">{copy.milestones[0]}</span>
          <span className={cn("font-semibold tabular-nums", GREEN)}>PKR 60,000 locked</span>
        </div>
      </div>
    </div>
  );
}

/** Ledger how-row: the chain check. */
export function ChainMini() {
  return (
    <div className={cn(MINI, "p-3")}>
      <ul className="m-0 grid list-none gap-1.5 p-0 font-mono text-[10px] leading-[14px] text-(--u-muted)">
        {["a3f9 2c71", "7be0 19d4", "c41a 8e05"].map((h, i) => (
          <li className="flex items-center justify-between gap-2" key={h}>
            <span>#{312 + i}</span>
            <span>{h}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2.5 border-t border-(--u-line) pt-2">
        <DotText className={cn("text-[11px] leading-4 font-medium", GREEN)} tone="released">
          Nothing was changed
        </DotText>
      </div>
    </div>
  );
}

/** A plain wrapper so previews can be composed in pages. */
export function PreviewStack({ children }: { children: ReactNode }) {
  return <div className="grid gap-2">{children}</div>;
}
