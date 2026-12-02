"use client";

// Client-side view data for the client pages (/dashboard as a client, /freelancers, /payments).
// Pure selectors over the engine's db (same row-level visibility as `selectors.ts`: only the
// signed-in client's contracts) plus hooks memoised per store snapshot. Nothing here changes
// data: every action goes through `actions.*` in the engine.
import { INCOME_TYPE_LABEL } from "@/lib/milepay/constants";
import { formatPKR, parseDate } from "@/lib/milepay/format";
import { useMilePaySelector } from "@/lib/milepay/hooks";
import {
  contractsFor,
  counterpartyOf,
  indexOf,
  moneyMovements,
  timelineItem,
  type MoneyMovement,
  type TimelineItem,
} from "@/lib/milepay/selectors";
import type {
  ChangeRequest,
  Contract,
  MilePayDB,
  Milestone,
  TaxRecord,
  User,
} from "@/lib/milepay/types";

/* ============================================================ review queue */

export interface ReviewItem {
  milestone: Milestone;
  contract: Contract;
  freelancer: User | null;
  revisions: { used: number; included: number; left: number };
  /** Frozen by a dispute: approve and revision are blocked until it's resolved. */
  frozen: boolean;
  /** An open paid change request on this milestone (waiting for the freelancer's quote). */
  changeRequest: ChangeRequest | null;
}

/** Submitted work waiting for the client: oldest submission first (it has waited longest). */
export function reviewQueue(
  db: MilePayDB,
  clientId: string | null,
): ReviewItem[] {
  if (!clientId) return [];
  const ix = indexOf(db);
  const out: ReviewItem[] = [];
  for (const c of contractsFor(db, clientId)) {
    if (c.client !== clientId || c.status !== "active") continue;
    for (const m of ix.milestonesOf.get(c.id) ?? []) {
      if (m.state !== "submitted") continue;
      out.push({
        milestone: m,
        contract: c,
        freelancer: counterpartyOf(db, c, clientId),
        revisions: {
          used: m.rev,
          included: c.revisions,
          left: Math.max(0, c.revisions - m.rev),
        },
        frozen: !!m.disputed,
        changeRequest:
          (ix.crsOf.get(m.id) ?? []).find(
            (cr) => cr.status === "awaiting_quote",
          ) ?? null,
      });
    }
  }
  // Actionable first, then the longest-waiting.
  return out.sort(
    (a, b) =>
      Number(a.frozen) - Number(b.frozen) ||
      (a.milestone.submittedAt ?? "").localeCompare(
        b.milestone.submittedAt ?? "",
      ),
  );
}

/* =========================================================== needs funding */

export type FundingKind =
  "fund" | "fund_change" | "accept" | "awaiting_acceptance";

export interface FundingItem {
  key: string;
  kind: FundingKind;
  contract: Contract;
  freelancer: User | null;
  /** The draft milestone (fund) or the contract's milestones (invitations). */
  milestones: Milestone[];
  amount: number;
  /** The change request a "fund_change" milestone was quoted from. */
  changeRequest: ChangeRequest | null;
}

/**
 * Money the client still has to lock: Draft milestones on accepted contracts (one row each),
 * and pending contracts (the client accepts first, then funds; or waits for the freelancer).
 */
export function fundingQueue(
  db: MilePayDB,
  clientId: string | null,
): FundingItem[] {
  if (!clientId) return [];
  const ix = indexOf(db);
  const out: FundingItem[] = [];
  for (const c of contractsFor(db, clientId)) {
    if (c.client !== clientId) continue;
    const ms = ix.milestonesOf.get(c.id) ?? [];
    const freelancer = counterpartyOf(db, c, clientId);
    if (c.status === "pending") {
      const drafts = ms.filter((m) => m.state === "draft");
      out.push({
        key: `contract:${c.id}`,
        kind: c.createdBy === clientId ? "awaiting_acceptance" : "accept",
        contract: c,
        freelancer,
        milestones: drafts,
        amount: drafts.reduce((s, m) => s + m.amount, 0),
        changeRequest: null,
      });
      continue;
    }
    if (c.status !== "active") continue;
    for (const m of ms) {
      if (m.state !== "draft") continue;
      const cr = m.fromCr
        ? (db.changeRequests.find((x) => x.id === m.fromCr) ?? null)
        : null;
      out.push({
        key: m.id,
        kind: m.fromCr ? "fund_change" : "fund",
        contract: c,
        freelancer,
        milestones: [m],
        amount: m.amount,
        changeRequest: cr,
      });
    }
  }
  const rank: Record<FundingKind, number> = {
    fund_change: 0,
    fund: 1,
    accept: 2,
    awaiting_acceptance: 3,
  };
  return out.sort(
    (a, b) =>
      rank[a.kind] - rank[b.kind] ||
      (a.milestones[0]?.due ?? "9").localeCompare(b.milestones[0]?.due ?? "9"),
  );
}

/* ================================================================ on time */

export interface OnTime {
  /** Milestones delivered (first submission) by the end of their due day. */
  onTime: number;
  /** Milestones with a due date that were delivered at least once. */
  total: number;
  /** 0..1, or null when nothing with a due date was delivered yet. */
  rate: number | null;
}

/**
 * On-time delivery per freelancer, on this client's contracts only: a milestone counts when its
 * first submission (from the log) landed on or before its due date.
 */
export function onTimeByFreelancer(
  db: MilePayDB,
  clientId: string | null,
): Record<string, OnTime> {
  const out: Record<string, OnTime> = {};
  if (!clientId) return out;
  const ix = indexOf(db);
  for (const c of contractsFor(db, clientId)) {
    if (c.client !== clientId) continue;
    const stat = (out[c.freelancer] ??= { onTime: 0, total: 0, rate: null });
    for (const m of ix.milestonesOf.get(c.id) ?? []) {
      if (!m.due) continue;
      const first = ix.entriesOf
        .get(m.id)
        ?.find((e) => e.event === "submitted");
      if (!first) continue;
      const end = parseDate(m.due);
      end.setHours(23, 59, 59, 999);
      stat.total += 1;
      if (Date.parse(first.at) <= end.getTime()) stat.onTime += 1;
    }
  }
  for (const s of Object.values(out))
    s.rate = s.total ? s.onTime / s.total : null;
  return out;
}

/** "92%", or "Not yet" before any delivery with a due date. */
export const formatOnTime = (o: OnTime | undefined) =>
  o && o.rate !== null ? `${Math.round(o.rate * 100)}%` : "Not yet";

/* ================================================================ activity */

/** The latest log entry per freelancer on this client's contracts, in plain words ("You funded …"). */
export function lastActivityByFreelancer(
  db: MilePayDB,
  clientId: string | null,
): Record<string, TimelineItem> {
  const out: Record<string, TimelineItem> = {};
  if (!clientId) return out;
  const ix = indexOf(db);
  const owner = new Map<string, string>();
  for (const c of contractsFor(db, clientId)) {
    if (c.client !== clientId) continue;
    for (const m of ix.milestonesOf.get(c.id) ?? [])
      owner.set(m.id, c.freelancer);
  }
  const people = new Set(owner.values()).size;
  for (
    let i = db.ledger.length - 1;
    i >= 0 && Object.keys(out).length < people;
    i--
  ) {
    const e = db.ledger[i]!;
    const f = owner.get(e.milestone);
    if (f && !out[f]) out[f] = timelineItem(db, e, clientId);
  }
  return out;
}

/* ================================================================ payments */

export interface PaymentRow extends MoneyMovement {
  /** Server-calculated tax record (releases only). */
  tax: TaxRecord | null;
  /** "MP000123": the ledger entry number. */
  receiptNo: string;
}

/** Every fund and release movement on the client's contracts, newest first, with receipts. */
export function paymentRows(
  db: MilePayDB,
  clientId: string | null,
): PaymentRow[] {
  if (!clientId) return [];
  const ix = indexOf(db);
  return moneyMovements(db, clientId)
    .filter((m) => m.contract.client === clientId)
    .map((m) => ({
      ...m,
      tax:
        m.kind === "released" ? (ix.taxOf.get(m.milestone.id) ?? null) : null,
      receiptNo: receiptNo(m.entry.id),
    }));
}

export const receiptNo = (entryId: number) =>
  `MP${String(entryId).padStart(6, "0")}`;

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The payments table as CSV (one row per movement, amounts in whole PKR). */
export function paymentsCsv(rows: PaymentRow[]): string {
  const head = [
    "receipt",
    "date_utc",
    "movement",
    "freelancer",
    "contract",
    "milestone",
    "amount_pkr",
    "income_type",
    "freelancer_tax_pkr",
    "freelancer_net_pkr",
    "entry_hash",
    "note",
  ];
  const lines = rows.map((r) =>
    [
      r.receiptNo,
      r.entry.at,
      r.kind === "released" ? "released" : "funded",
      r.counterparty?.name ?? "",
      `#${r.contract.no} ${r.contract.title}`,
      r.milestone.title,
      r.amount,
      r.tax ? INCOME_TYPE_LABEL[r.tax.type] : "",
      r.tax ? r.tax.tax : "",
      r.tax ? r.tax.net : "",
      r.entry.hash,
      "Recorded in the MilePay escrow ledger (demo: no real money moved)",
    ]
      .map(csvCell)
      .join(","),
  );
  return [head.join(","), ...lines].join("\n") + "\n";
}

/* ================================================================ hooks */

export const useReviewQueue = () =>
  useMilePaySelector((s, u) => reviewQueue(s.db, u));
export const useFundingQueue = () =>
  useMilePaySelector((s, u) => fundingQueue(s.db, u));
export const useOnTime = () =>
  useMilePaySelector((s, u) => onTimeByFreelancer(s.db, u));
export const useLastActivity = () =>
  useMilePaySelector((s, u) => lastActivityByFreelancer(s.db, u));
export const usePaymentRows = () =>
  useMilePaySelector((s, u) => paymentRows(s.db, u));

/** Plain-language one-liner for an amount and its freelancer ("PKR 150,000 to EditSide Studio"). */
export const toWhom = (amount: number, freelancer: User | null) =>
  `${formatPKR(amount)} to ${freelancer?.name ?? "the freelancer"}`;
