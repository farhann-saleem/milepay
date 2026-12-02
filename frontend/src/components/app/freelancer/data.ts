"use client";

// View data for the freelancer pages, derived from the engine's pure selectors (no engine
// changes): client rows with health, per-client money buckets, inbox categories.
import { COUNTRIES } from "@/lib/milepay/constants";
import { parseDate } from "@/lib/milepay/format";
import { useMilePaySelector } from "@/lib/milepay/hooks";
import {
  counterparties,
  milestoneRows,
  moneyMovements,
  taxLedger,
  type CounterpartyRow,
  type MilestoneRow,
  type MoneyMovement,
} from "@/lib/milepay/selectors";
import type { LedgerEvent, User } from "@/lib/milepay/types";

const DAY = 86_400_000;

/* ------------------------------------------------------------------ health */

export type HealthKey = "overdue" | "your_move" | "disputed" | "invited" | "funding" | "on_track" | "paid";

export interface Health {
  key: HealthKey;
  label: string;
  /** One sentence for the title attribute / cards. */
  hint: string;
  /** Sort weight: lower = needs more attention. */
  rank: number;
}

const HEALTH: Record<HealthKey, Omit<Health, "hint">> = {
  overdue: { key: "overdue", label: "Work overdue", rank: 0 },
  your_move: { key: "your_move", label: "Your move", rank: 1 },
  disputed: { key: "disputed", label: "Dispute open", rank: 2 },
  invited: { key: "invited", label: "Waiting to accept", rank: 3 },
  funding: { key: "funding", label: "Waiting for funding", rank: 4 },
  on_track: { key: "on_track", label: "On track", rank: 5 },
  paid: { key: "paid", label: "All paid", rank: 6 },
};

/** Health keys where the next move is the freelancer's. */
export const YOUR_MOVE: HealthKey[] = ["overdue", "your_move"];
/** Health keys where the freelancer waits on the client (or an admin). */
export const WAITING: HealthKey[] = ["disputed", "invited", "funding"];

/** Start of the local day of `now`. */
export const startOfDay = (now: number) => {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Funded work past its due date (not disputed). */
export const isOverdue = (r: MilestoneRow, now: number) =>
  !r.disputed && r.state === "funded" && !!r.milestone.due && parseDate(r.milestone.due).getTime() < startOfDay(now);

/**
 * How the relationship with a client is doing. First what waits on you (overdue work, then any
 * other step that is yours), then what waits on them (a dispute for the admin, an invitation,
 * funding), then on track / all paid.
 */
export function clientHealth(row: CounterpartyRow, rows: MilestoneRow[], now: number): Health {
  const overdue = rows.filter((r) => isOverdue(r, now)).length;
  if (overdue) return { ...HEALTH.overdue, hint: `${overdue} funded milestone${overdue === 1 ? " is" : "s are"} past the due date.` };
  const mine = rows.filter((r) => r.needsYou).length;
  if (mine) return { ...HEALTH.your_move, hint: `${mine} step${mine === 1 ? "" : "s"} wait${mine === 1 ? "s" : ""} on you.` };
  const disputed = rows.filter((r) => r.disputed).length;
  if (disputed) return { ...HEALTH.disputed, hint: "Waiting for an admin to resolve it." };
  if (row.pendingContracts && !row.activeContracts) return { ...HEALTH.invited, hint: "The client hasn't accepted the contract yet." };
  if (row.unfunded > 0) return { ...HEALTH.funding, hint: "The client funds the next milestone." };
  if (row.openMilestones > 0) return { ...HEALTH.on_track, hint: "Money is in escrow and work is moving." };
  return { ...HEALTH.paid, hint: "Every milestone has been released." };
}

/* ------------------------------------------------------------- client rows */

export interface ClientRow extends CounterpartyRow {
  rows: MilestoneRow[];
  health: Health;
  /** Milestones where the next move is yours. */
  needsYou: number;
  /** Tax withheld on releases from this client. */
  tax: number;
}

export function useClientRows(): ClientRow[] {
  return useMilePaySelector((s, u, now) => {
    const all = milestoneRows(s.db, u, { tab: "all" });
    const ledger = taxLedger(s.db, u);
    return counterparties(s.db, u).map((cp) => {
      const rows = all.filter((r) => r.counterparty?.id === cp.user.id);
      return {
        ...cp,
        rows,
        health: clientHealth(cp, rows, now),
        needsYou: rows.filter((r) => r.needsYou).length,
        tax: ledger.rows.filter((r) => r.counterparty?.id === cp.user.id).reduce((s, r) => s + r.record.tax, 0),
      };
    });
  });
}

/** Money in and out of escrow with one client, newest first. */
export function useClientMoney(clientId: string): MoneyMovement[] {
  return useMilePaySelector((s, u) => moneyMovements(s.db, u).filter((m) => m.counterparty?.id === clientId), [clientId]);
}

export interface MoneyBucket {
  key: string;
  label: string;
  start: number;
  released: number;
  locked: number;
  tax: number;
  net: number;
}

/** Monthly buckets (the last `count` calendar months, this one included) from money movements. */
export function monthlyBuckets(moves: MoneyMovement[], now: number, count = 6): MoneyBucket[] {
  const d = new Date(now);
  const out: MoneyBucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const start = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push({
      key: `${start.getFullYear()}-${start.getMonth() + 1}`,
      label: start.toLocaleDateString("en-US", { month: "short" }),
      start: start.getTime(),
      released: 0,
      locked: 0,
      tax: 0,
      net: 0,
    });
  }
  for (const m of moves) {
    const t = Date.parse(m.entry.at);
    const b = [...out].reverse().find((x) => t >= x.start);
    if (!b || t > now + DAY) continue;
    if (m.kind === "released") {
      b.released += m.amount;
      b.net += m.net ?? m.amount;
      b.tax += m.amount - (m.net ?? m.amount);
    } else b.locked += m.amount;
  }
  return out;
}

/* ---------------------------------------------------------------- places */

/** "New York, United States". */
export function placeOf(user: Pick<User, "city" | "country">): string {
  const country = COUNTRIES[user.country]?.name ?? user.country;
  return user.city ? `${user.city}, ${country}` : country;
}

/* ----------------------------------------------------------------- inbox */

export type InboxCategory = "money" | "work" | "disputes";

export function categoryOf(event: LedgerEvent): InboxCategory {
  if (event === "dispute_raised" || event === "dispute_resolved") return "disputes";
  if (event === "funded" || event === "released" || event === "change_request_quoted") return "money";
  return "work";
}

/** "Today", "Yesterday", "Monday", then "Nov 24". */
export function dayLabel(iso: string, now: number): string {
  const day = startOfDay(Date.parse(iso));
  const today = startOfDay(now);
  const diff = Math.round((today - day) / DAY);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  const d = new Date(day);
  if (diff < 7) return d.toLocaleDateString("en-US", { weekday: "long" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(d.getFullYear() !== new Date(now).getFullYear() ? { year: "numeric" } : {}) });
}

/** "14:05". */
export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
