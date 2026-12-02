"use client";

// Small, realistic MilePay UI previews for the onboarding cards' grey panel. They follow the
// form as the user types (the contract card fills in), and animate the one thing each step
// sets up (the lock closes when the client locks). Decorative: the panel is aria-hidden.
// Reduced motion: no cycling and no movement, the final state is shown.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatDate, formatPKR } from "@/lib/milepay/format";
import { Avatar } from "../Avatar";
import { CheckIcon, CircleCheckIcon, UploadIcon } from "../icons";

const EASE = [0.19, 1, 0.22, 1] as const;
export const MINI =
  "rounded-[12px] border border-(--u-line) bg-(--u-card) text-(--u-ink) shadow-[0_1px_2px_rgb(0_0_0/0.04),0_10px_24px_-14px_rgb(0_0_0/0.18)]";

/** A grey bar standing in for text not typed yet. */
function Blur({ w = 72, h = 8 }: { w?: number; h?: number }) {
  return <span className="inline-block rounded-full bg-(--u-line) align-middle" style={{ width: w, height: h }} />;
}

/** Text that fades in when it changes (typing), or a grey bar while empty. */
function Live({ value, w, className }: { value: ReactNode; w?: number; className?: string }) {
  const empty = value === "" || value === null || value === undefined || value === false;
  return (
    <span className={cn("block min-w-0 truncate", className)}>
      {empty ? (
        <Blur w={w} />
      ) : (
        <motion.span animate={{ opacity: 1 }} initial={{ opacity: 0.4 }} key={String(value)} transition={{ duration: 0.25 }}>
          {value}
        </motion.span>
      )}
    </span>
  );
}

/** A lock whose shackle drops shut when `locked` turns true. */
export function AnimatedLock({ locked, className }: { locked: boolean; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="24">
      <motion.path
        animate={{ y: locked ? 0 : -3.5 }}
        d="M7 11V7a5 5 0 0 1 10 0v4"
        initial={false}
        transition={{ duration: 0.5, ease: EASE }}
      />
      <rect height="11" rx="2" width="18" x="3" y="11" />
    </svg>
  );
}

function Bar({ value }: { value: number }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-(--u-line)">
      <motion.span
        animate={{ width: `${Math.round(value * 100)}%` }}
        className="block h-full rounded-full bg-(--u-blue)"
        initial={false}
        transition={{ duration: 0.6, ease: EASE }}
      />
    </span>
  );
}

/* -------------------------------------------------------------- the relationship */

/**
 * First step of each role: one milestone moving through the relationship, on a loop:
 * the client locks the money, the freelancer submits, the client approves and it's released.
 */
export function FlowPreview({
  title,
  client,
  freelancer,
  amount = 150_000,
}: {
  title: string;
  client: { name: string; src?: string };
  freelancer: { name: string; src?: string };
  amount?: number;
}) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setPhase((p) => (p + 1) % 3), 2400);
    return () => clearInterval(t);
  }, [reduce]);
  const shown = reduce ? 2 : phase;
  const states = [
    { icon: <AnimatedLock className="size-3.5" locked />, label: "Locked", line: `${client.name} locked it` },
    { icon: <UploadIcon className="size-3.5" />, label: "Submitted", line: `${freelancer.name} sent the work` },
    { icon: <CheckIcon className="size-3.5" strokeWidth={2.6} />, label: "Released", line: `${client.name} approved` },
  ];
  return (
    <div className={cn(MINI, "p-4")}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="min-w-0 truncate text-[15px] leading-5 font-semibold">{title}</span>
        <span className="shrink-0 text-[13px] leading-5 font-semibold tabular-nums">{formatPKR(amount)}</span>
      </div>
      <div className="mt-2 flex min-w-0 items-center gap-3 text-[12px] leading-4 text-(--u-body)">
        <span className="flex min-w-0 items-center gap-1.5">
          <Avatar name={client.name} size={16} src={client.src} />
          <span className="truncate">{client.name}</span>
          <span className="text-(--u-muted)">client</span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          <Avatar name={freelancer.name} size={16} src={freelancer.src} />
          <span className="truncate">{freelancer.name}</span>
          <span className="text-(--u-muted)">freelancer</span>
        </span>
      </div>
      <ol className="m-0 mt-4 grid list-none grid-cols-3 gap-1.5 p-0">
        {states.map((s, i) => {
          const done = i <= shown;
          return (
            <li
              className={cn(
                "flex min-w-0 items-center gap-1.5 rounded-[8px] px-2 py-1.5 text-[11px] leading-[14px] font-semibold transition-colors duration-500",
                done ? "bg-(--u-blue-soft) text-(--u-blue-ink)" : "bg-(--u-plate) text-(--u-muted)",
              )}
              key={s.label}
            >
              <span className="shrink-0">{s.icon}</span>
              <span className="truncate">{s.label}</span>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex min-w-0 items-center justify-between gap-3 text-[12px] leading-4">
        <AnimatePresence initial={false} mode="wait">
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            className="min-w-0 truncate text-(--u-muted)"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: 4 }}
            key={shown}
            transition={{ duration: 0.3 }}
          >
            {states[shown]!.line}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="mt-2">
        <Bar value={(shown + 1) / 3} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- tax */

/** PSEB step: the same payment, taxed at 0.25% (registered) or 1% (example, not registered). */
export function TaxPreview({ registered, amount = 150_000 }: { registered: boolean | null; amount?: number }) {
  const rate = registered === false ? 0.01 : 0.0025;
  const tax = Math.round(amount * rate);
  const rows: [string, ReactNode][] = [
    ["Client abroad pays", formatPKR(amount)],
    [registered === false ? "Tax, not registered (example)" : "PSEB tax 0.25%", `${formatPKR(tax)}`],
  ];
  return (
    <div className={cn(MINI, "p-4")}>
      <ul className="m-0 grid list-none gap-2 p-0 text-[13px] leading-[18px]">
        {rows.map(([k, v]) => (
          <li className="flex min-w-0 items-baseline justify-between gap-3" key={k}>
            <span className="min-w-0 truncate text-(--u-body)">{k}</span>
            <motion.span animate={{ opacity: 1 }} className="shrink-0 font-medium tabular-nums" initial={{ opacity: 0.3 }} key={String(v)}>
              {v}
            </motion.span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex min-w-0 items-baseline justify-between gap-3 border-t border-(--u-line) pt-3">
        <span className="text-[13px] leading-[18px] font-semibold">You get</span>
        <motion.span
          animate={{ opacity: 1, y: 0 }}
          className="font-display text-[22px] leading-7 tabular-nums"
          initial={{ opacity: 0, y: 6 }}
          key={rate}
          transition={{ duration: 0.4, ease: EASE }}
        >
          {formatPKR(amount - tax)}
        </motion.span>
      </div>
      <div className="mt-2">
        <Bar value={registered === false ? 0.55 : registered ? 1 : 0.8} />
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- contract */

export type ContractStatus = "draft" | "waiting_accept" | "waiting_lock" | "locked" | "declined";

export interface ContractPreviewProps {
  /** The other side, as seen by the user. */
  other: { name: string; src?: string; role: "client" | "freelancer" };
  /** Work type in a word ("Designer"). */
  work?: string;
  milestone: { title: string; amount: number; due?: string };
  /** More milestones after the first. */
  more?: number;
  total?: number;
  revisions?: number;
  status: ContractStatus;
  /** The status line under the amount. */
  statusText: string;
  now?: number;
  /** Placeholder for the milestone title while it's empty. */
  titleHint?: string;
}

/** The contract card filling in as the user types, with the lock that closes when funded. */
export function ContractPreview({ other, work, milestone, more = 0, total, revisions, status, statusText, now, titleHint }: ContractPreviewProps) {
  const due = milestone.due ? new Date(`${milestone.due}T00:00:00`) : null;
  const locked = status === "locked";
  return (
    <div className={cn(MINI, "p-4")}>
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid w-10 shrink-0 overflow-hidden rounded-[8px] border border-(--u-line) text-center">
          <span className="bg-(--u-plate) text-[10px] leading-4 font-medium tracking-[0.04em] text-(--u-muted) uppercase">
            {due ? due.toLocaleDateString("en-US", { month: "short" }) : "Due"}
          </span>
          <span className="text-[15px] leading-6 font-semibold tabular-nums">{due ? due.getDate() : "?"}</span>
        </span>
        <span className="grid min-w-0 flex-1">
          <Live className={cn("text-[15px] leading-5 font-semibold", !milestone.title && "text-(--u-muted)")} value={milestone.title || titleHint || ""} w={140} />
          <span className="truncate text-[12px] leading-4 text-(--u-muted)">
            {due ? `Due ${formatDate(milestone.due, now)}` : "Milestone 1"}
            {more > 0 ? ` · ${more + 1} milestones` : ""}
          </span>
        </span>
      </div>
      <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[12px] leading-4 text-(--u-body)">
        <span className="flex min-w-0 items-center gap-1.5">
          {other.name ? <Avatar name={other.name} size={16} src={other.src} /> : <span className="size-4 shrink-0 rounded-full bg-(--u-line)" />}
          <Live className="max-w-[150px]" value={other.name} w={64} />
          <span className="text-(--u-muted)">{other.role}</span>
        </span>
        {work ? <span>{work}</span> : null}
        {revisions !== undefined ? (
          <span className="tabular-nums">
            {revisions} revision{revisions === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>
      <div className="mt-4 flex min-w-0 items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 text-[12px] leading-4">
          <span
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-[7px] transition-colors duration-500",
              locked ? "bg-(--u-blue) text-white" : status === "declined" ? "bg-(--u-plate) text-(--u-muted)" : "bg-(--u-blue-soft) text-(--u-blue-ink)",
            )}
          >
            <AnimatedLock className="size-3.5" locked={locked} />
          </span>
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className={cn("min-w-0 truncate", locked ? "font-semibold text-(--u-ink)" : "text-(--u-muted)")}
              exit={{ opacity: 0, y: -4 }}
              initial={{ opacity: 0, y: 4 }}
              key={statusText}
              transition={{ duration: 0.3 }}
            >
              {statusText}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="shrink-0 text-[12px] leading-4 text-(--u-muted) tabular-nums">
          <span className="text-[13px] font-semibold text-(--u-ink)">{milestone.amount ? formatPKR(milestone.amount) : <Blur w={56} />}</span>
          {total && total > milestone.amount ? ` of ${formatPKR(total, { bare: true })}` : ""}
        </span>
      </div>
      <div className="mt-2">
        <Bar value={locked ? (total ? Math.min(1, milestone.amount / total) : 1) : 0} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- invite */

/** What the invited side sees when they open the link. */
export function InvitePreview({
  from,
  fromRole,
  title,
  total,
  sent,
}: {
  from: { name: string; src?: string };
  fromRole: "client" | "freelancer";
  title: string;
  total: number;
  /** True once the link exists (the check appears). */
  sent?: boolean;
}) {
  return (
    <div className={cn(MINI, "p-4")}>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={from.name} size={36} src={from.src} />
        <span className="grid min-w-0 flex-1">
          <span className="line-clamp-2 text-[13px] leading-[18px] font-semibold text-pretty">
            {fromRole === "client" ? `${from.name} (client) wants to hire you` : `${from.name} (freelancer) sent you a contract`}
          </span>
          <span className="truncate text-[12px] leading-4 text-(--u-muted) tabular-nums">
            {title} · {formatPKR(total)}
          </span>
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="inline-flex h-8 flex-1 items-center justify-center rounded-[8px] bg-(--u-blue) text-[12px] leading-4 font-medium text-white">Accept</span>
        <span className="inline-flex h-8 flex-1 items-center justify-center rounded-[8px] border border-(--u-line) text-[12px] leading-4 font-medium">Decline</span>
      </div>
      <AnimatePresence>
        {sent ? (
          <motion.p
            animate={{ opacity: 1, y: 0 }}
            className="m-0 mt-3 flex items-center gap-1.5 text-[12px] leading-4 text-(--u-muted)"
            initial={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.4, delay: 0.5 }}
          >
            <CircleCheckIcon className="size-3.5 text-(--u-blue-ink)" />
            Invite link ready
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------- faces */

const A = "/milepay/avatars/";

/** A demo freelancer of each trade, for a client's previews before a real one exists. */
export const WORK_FACE: Record<string, { name: string; src: string }> = {
  developer: { name: "Bilal Ahmed", src: `${A}bilal-ahmed.webp` },
  designer: { name: "Ayesha Khan", src: `${A}ayesha-khan.webp` },
  writer: { name: "Hira Siddiqui", src: `${A}hira-writer.webp` },
  video: { name: "EditSide Studio", src: `${A}hamza-editside.webp` },
  marketer: { name: "Faisal Qureshi", src: `${A}faisal-marketer.webp` },
  photographer: { name: "Maryam Ali", src: `${A}maryam-photo.webp` },
};
