// Pure selectors: (db, userId, now, …) → view data. No React, no storage, no clock reads
// (pass `now`; the store snapshot carries `clock`). Every selector only returns rows from
// contracts the user is a party of, mirroring the engine's row-level visibility.
import { RULES, STATE_LABEL, WORK_TYPES } from "./constants";
import { deliverableLabel, verifyChain, type ChainCheck } from "./engine";
import { formatPKR } from "./format";
import { routes } from "./routes";
import { taxFor } from "./tax";
import type {
  ChangeRequest,
  Contract,
  IncomeType,
  LedgerEntry,
  MilePayDB,
  Milestone,
  MilestoneState,
  OnboardingDraft,
  Role,
  TaxBreakdown,
  TaxRecord,
  User,
  WorkType,
} from "./types";

const DAY = 86_400_000;
const ESCROW_STATES: MilestoneState[] = ["funded", "submitted", "approved"];

/* ===================================================================== index */

interface Index {
  contract: Map<string, Contract>;
  milestone: Map<string, Milestone>;
  milestonesOf: Map<string, Milestone[]>;
  entriesOf: Map<string, LedgerEntry[]>;
  taxOf: Map<string, TaxRecord>;
  crsOf: Map<string, ChangeRequest[]>;
}

const indexes = new WeakMap<MilePayDB, Index>();

/** Lookup maps for a db snapshot (cached per snapshot object). */
export function indexOf(db: MilePayDB): Index {
  let ix = indexes.get(db);
  if (ix) return ix;
  ix = {
    contract: new Map(db.contracts.map((c) => [c.id, c])),
    milestone: new Map(db.milestones.map((m) => [m.id, m])),
    milestonesOf: new Map(),
    entriesOf: new Map(),
    taxOf: new Map(db.taxRecords.map((t) => [t.milestone, t])),
    crsOf: new Map(),
  };
  for (const m of db.milestones) push(ix.milestonesOf, m.contract, m);
  for (const e of db.ledger) push(ix.entriesOf, e.milestone, e);
  for (const cr of db.changeRequests) push(ix.crsOf, cr.milestone, cr);
  for (const list of ix.milestonesOf.values()) list.sort((a, b) => a.n - b.n);
  indexes.set(db, ix);
  return ix;
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

const chains = new WeakMap<MilePayDB, ChainCheck>();
/** verifyChain, cached per snapshot. */
export function chainStatus(db: MilePayDB): ChainCheck {
  let c = chains.get(db);
  if (!c) chains.set(db, (c = db.serverChain && !db.corrupted ? db.serverChain : verifyChain(db)));
  return c;
}

/* ===================================================================== basics */

export const userById = (db: MilePayDB, id: string | null | undefined): User | null => (id ? db.users[id] ?? null : null);

/** The other party of a contract, from `userId`'s side. */
export function counterpartyOf(db: MilePayDB, c: Contract, userId: string): User | null {
  return userById(db, c.client === userId ? c.freelancer : c.client);
}

/** Contracts the user is a party of (declined ones excluded unless asked). */
export function contractsFor(db: MilePayDB, userId: string | null | undefined, opts: { includeDeclined?: boolean } = {}): Contract[] {
  if (!userId) return [];
  return db.contracts.filter((c) => (c.client === userId || c.freelancer === userId) && (opts.includeDeclined || c.status !== "declined"));
}

export function milestonesFor(db: MilePayDB, userId: string | null | undefined): Milestone[] {
  const ix = indexOf(db);
  return contractsFor(db, userId).flatMap((c) => ix.milestonesOf.get(c.id) ?? []);
}

/** The user's side of a contract. */
export const sideOf = (c: Contract, userId: string): Role => (c.client === userId ? "client" : "freelancer");

/**
 * State of a milestone at time `t`, replayed from the log (null if it didn't exist yet).
 * Used for honest "vs last month" comparisons.
 */
export function stateAt(db: MilePayDB, milestoneId: string, t: number): { state: MilestoneState; disputed: boolean } | null {
  const entries = indexOf(db).entriesOf.get(milestoneId) ?? [];
  let state: MilestoneState | null = null;
  let disputed = false;
  for (const e of entries) {
    if (Date.parse(e.at) > t) break;
    switch (e.event) {
      case "created":
      case "change_request_quoted":
        state ??= "draft";
        break;
      case "funded":
        state = "funded";
        break;
      case "submitted":
        state = "submitted";
        break;
      case "revision_requested":
        state = "funded";
        break;
      case "approved":
        state = "approved";
        break;
      case "released":
        state = "released";
        break;
      case "dispute_raised":
        disputed = true;
        break;
      case "dispute_resolved":
        disputed = false;
        break;
      default:
        break;
    }
  }
  return state ? { state, disputed } : null;
}

/** Money in escrow (funded, submitted or approved) across the user's contracts at time `t`. */
export function escrowAt(db: MilePayDB, userId: string | null | undefined, t: number): number {
  return milestonesFor(db, userId).reduce((sum, m) => {
    const s = stateAt(db, m.id, t);
    return s && ESCROW_STATES.includes(s.state) ? sum + m.amount : sum;
  }, 0);
}

/** Releases (with tax) on the user's contracts inside [from, to). */
export function releasesBetween(db: MilePayDB, userId: string | null | undefined, from: number, to: number) {
  const mine = new Set(milestonesFor(db, userId).map((m) => m.id));
  let gross = 0;
  let tax = 0;
  let count = 0;
  for (const r of db.taxRecords) {
    const at = Date.parse(r.at);
    if (!mine.has(r.milestone) || at < from || at >= to) continue;
    gross += r.gross;
    tax += r.tax;
    count += 1;
  }
  return { gross, tax, net: gross - tax, count };
}

/* ====================================================================== KPIs */

export type KpiPeriod = "rolling" | "calendar";

export interface Kpi {
  key: string;
  label: string;
  value: number;
  previous: number;
  delta: number;
  format: "money" | "count";
  /** "vs previous 30 days" / "vs last month". */
  compare: string;
}

export interface KpiSet {
  periodLabel: string;
  compareLabel: string;
  items: Kpi[];
}

/** Current and previous comparison windows. */
export function periodWindows(now: number, period: KpiPeriod = "rolling") {
  if (period === "rolling") {
    return {
      current: [now - 30 * DAY, now + 1] as const,
      previous: [now - 60 * DAY, now - 30 * DAY] as const,
      label: "Last 30 days",
      compare: "vs previous 30 days",
    };
  }
  const d = new Date(now);
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const prevStart = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
  return { current: [start, now + 1] as const, previous: [prevStart, start] as const, label: "This month", compare: "vs last month" };
}

const kpi = (key: string, label: string, value: number, previous: number, format: Kpi["format"], compare: string): Kpi => ({
  key,
  label,
  value,
  previous,
  delta: value - previous,
  format,
  compare,
});

/**
 * The four KPI cards. Freelancer: Clients, In escrow, Released, Tax. Client: In escrow,
 * Waiting for your review, Paid, Freelancers. Point-in-time values compare with the start of
 * the period; flows compare with the previous period.
 */
export function kpis(db: MilePayDB, userId: string | null | undefined, now: number, period: KpiPeriod = "rolling"): KpiSet {
  const w = periodWindows(now, period);
  const user = userById(db, userId);
  if (!user) return { periodLabel: w.label, compareLabel: w.compare, items: [] };
  const contracts = contractsFor(db, user.id);
  const partiesAt = (t: number) =>
    new Set(contracts.filter((c) => Date.parse(c.createdAt) <= t).map((c) => (user.role === "freelancer" ? c.client : c.freelancer))).size;
  const escrowNow = escrowAt(db, user.id, now);
  const escrowThen = escrowAt(db, user.id, w.current[0]);
  const cur = releasesBetween(db, user.id, w.current[0], w.current[1]);
  const prev = releasesBetween(db, user.id, w.previous[0], w.previous[1]);
  const c = w.compare;

  if (user.role === "freelancer") {
    return {
      periodLabel: w.label,
      compareLabel: c,
      items: [
        kpi("clients", "Clients", partiesAt(now), partiesAt(w.current[0]), "count", c),
        kpi("escrow", "In escrow", escrowNow, escrowThen, "money", c),
        kpi("released", "Released", cur.gross, prev.gross, "money", c),
        kpi("tax", "Tax", cur.tax, prev.tax, "money", c),
      ],
    };
  }
  const reviewAt = (t: number) =>
    milestonesFor(db, user.id).filter((m) => {
      const s = stateAt(db, m.id, t);
      return s?.state === "submitted" && !s.disputed;
    }).length;
  return {
    periodLabel: w.label,
    compareLabel: c,
    items: [
      kpi("escrow", "In escrow", escrowNow, escrowThen, "money", c),
      kpi("review", "Waiting for your review", reviewAt(now), reviewAt(w.current[0]), "count", c),
      kpi("paid", "Paid", cur.gross, prev.gross, "money", c),
      kpi("freelancers", "Freelancers", partiesAt(now), partiesAt(w.current[0]), "count", c),
    ],
  };
}

/* ============================================================ earnings series */

export interface SeriesBucket {
  key: string;
  /** "Nov 14" (day) or "Nov" (month). */
  label: string;
  start: number;
  end: number;
  /** Gross released in the bucket (freelancer: earned; client: paid). */
  released: number;
  tax: number;
  net: number;
  /** Money newly locked in escrow in the bucket. */
  funded: number;
  /** Escrow balance at the end of the bucket. */
  escrow: number;
}

/**
 * Released vs escrow over time. `day`: the last `count` days (default 30); `month`: the last
 * `count` calendar months (default 6), the current one included.
 */
export function earningsSeries(
  db: MilePayDB,
  userId: string | null | undefined,
  now: number,
  opts: { granularity?: "day" | "month"; count?: number } = {},
): SeriesBucket[] {
  const granularity = opts.granularity ?? "day";
  const count = opts.count ?? (granularity === "day" ? 30 : 6);
  if (!userId) return [];
  const d = new Date(now);
  const buckets: SeriesBucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const start =
      granularity === "day"
        ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - i).getTime()
        : new Date(d.getFullYear(), d.getMonth() - i, 1).getTime();
    const end =
      granularity === "day"
        ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - i + 1).getTime()
        : new Date(d.getFullYear(), d.getMonth() - i + 1, 1).getTime();
    const date = new Date(start);
    buckets.push({
      key: granularity === "day" ? `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}` : `${date.getFullYear()}-${date.getMonth() + 1}`,
      label: date.toLocaleDateString("en-US", granularity === "day" ? { month: "short", day: "numeric" } : { month: "short" }),
      start,
      end,
      released: 0,
      tax: 0,
      net: 0,
      funded: 0,
      escrow: 0,
    });
  }
  const mine = new Set(milestonesFor(db, userId).map((m) => m.id));
  const bucketOf = (t: number) => buckets.find((b) => t >= b.start && t < b.end);
  for (const r of db.taxRecords) {
    if (!mine.has(r.milestone)) continue;
    const b = bucketOf(Date.parse(r.at));
    if (!b) continue;
    b.released += r.gross;
    b.tax += r.tax;
    b.net += r.net;
  }
  for (const e of db.ledger) {
    if (e.event !== "funded" || !mine.has(e.milestone)) continue;
    const b = bucketOf(Date.parse(e.at));
    if (b) b.funded += e.amount;
  }
  for (const b of buckets) b.escrow = escrowAt(db, userId, Math.min(b.end, now) - 1);
  return buckets;
}

/* ============================================================ milestone rows */

export type MilestoneTab = "needs_you" | "active" | "completed" | "disputed" | "all";

export interface MilestoneRow {
  milestone: Milestone;
  contract: Contract;
  counterparty: User | null;
  /** The viewer's side on this contract. */
  side: Role;
  workType: WorkType;
  state: MilestoneState;
  disputed: boolean;
  /** True when the next move is the viewer's. */
  needsYou: boolean;
  /** What the viewer should do ("Submit work", "Review", "Fund", "Quote change", "Accept contract"). */
  nextStep: string | null;
  /** Open change request on this milestone, if any. */
  changeRequest: ChangeRequest | null;
  /** When it last changed. */
  updatedAt: string;
  href: string;
}

export interface MilestoneFilter {
  tab?: MilestoneTab;
  /** Only milestones with this counterparty (client or freelancer id). */
  counterpartyId?: string;
  contractId?: string;
  state?: MilestoneState;
  /** Case-insensitive match on title, contract title, counterparty or contract number. */
  search?: string;
}

/** What the viewer has to do next on a milestone, or null. Mirrors the engine rules. */
export function nextStepFor(db: MilePayDB, m: Milestone, c: Contract, userId: string): string | null {
  const side = sideOf(c, userId);
  // A pending contract is one step (accepting it), shown on its first milestone only.
  if (c.status === "pending") return c.createdBy !== userId && indexOf(db).milestonesOf.get(c.id)?.[0]?.id === m.id ? "Accept contract" : null;
  if (c.status !== "active") return null;
  const crs = indexOf(db).crsOf.get(m.id) ?? [];
  // A dispute waits for an admin: neither side has a next step.
  if (m.disputed) return null;
  if (side === "freelancer") {
    if (crs.some((cr) => cr.status === "awaiting_quote")) return "Quote change";
    if (m.state === RULES.submit.from) return "Submit work";
    return null;
  }
  if (m.state === RULES.approve.from) return "Review";
  if (m.state === RULES.fund.from) return m.fromCr ? "Fund change request" : "Fund";
  return null;
}

export function milestoneRows(db: MilePayDB, userId: string | null | undefined, filter: MilestoneFilter = {}): MilestoneRow[] {
  if (!userId) return [];
  const ix = indexOf(db);
  const q = filter.search?.trim().toLowerCase();
  const rows: MilestoneRow[] = [];
  for (const c of contractsFor(db, userId)) {
    if (filter.contractId && c.id !== filter.contractId) continue;
    const other = counterpartyOf(db, c, userId);
    if (filter.counterpartyId && other?.id !== filter.counterpartyId) continue;
    for (const m of ix.milestonesOf.get(c.id) ?? []) {
      const nextStep = nextStepFor(db, m, c, userId);
      const entries = ix.entriesOf.get(m.id) ?? [];
      const row: MilestoneRow = {
        milestone: m,
        contract: c,
        counterparty: other,
        side: sideOf(c, userId),
        workType: c.workType,
        state: m.state,
        disputed: !!m.disputed,
        needsYou: nextStep !== null,
        nextStep,
        changeRequest: (ix.crsOf.get(m.id) ?? []).find((cr) => cr.status === "awaiting_quote") ?? null,
        updatedAt: entries[entries.length - 1]?.at ?? c.createdAt,
        href: routes.milestone(m.id),
      };
      if (filter.state && row.state !== filter.state) continue;
      if (!matchesTab(row, filter.tab ?? "all")) continue;
      if (q && !`${m.title} ${c.title} #${c.no} ${other?.name ?? ""}`.toLowerCase().includes(q)) continue;
      rows.push(row);
    }
  }
  // Needs-you first, then the soonest due, then the most recent.
  return rows.sort(
    (a, b) =>
      Number(b.needsYou) - Number(a.needsYou) ||
      (a.state === "released" ? 1 : 0) - (b.state === "released" ? 1 : 0) ||
      (a.state === "released" ? b.updatedAt.localeCompare(a.updatedAt) : (a.milestone.due ?? "9").localeCompare(b.milestone.due ?? "9")),
  );
}

function matchesTab(row: MilestoneRow, tab: MilestoneTab) {
  switch (tab) {
    case "needs_you":
      return row.needsYou;
    case "active":
      return row.state !== "released" && !row.disputed && row.contract.status === "active";
    case "completed":
      return row.state === "released";
    case "disputed":
      return row.disputed;
    case "all":
      return true;
  }
}

/** Row counts per tab (for "Needs you 3"). */
export function milestoneTabCounts(db: MilePayDB, userId: string | null | undefined): Record<MilestoneTab, number> {
  const all = milestoneRows(db, userId);
  const counts = { needs_you: 0, active: 0, completed: 0, disputed: 0, all: all.length };
  for (const r of all) for (const tab of ["needs_you", "active", "completed", "disputed"] as const) if (matchesTab(r, tab)) counts[tab] += 1;
  return counts;
}

/* ======================================================= clients / freelancers */

export interface CounterpartyRow {
  user: User;
  /** Contracts with this person (not declined). */
  contracts: Contract[];
  activeContracts: number;
  pendingContracts: number;
  incomeTypes: IncomeType[];
  /** Released gross (freelancer: earned from them; client: paid to them). */
  released: number;
  inEscrow: number;
  /** Draft milestones not yet funded. */
  unfunded: number;
  milestones: number;
  openMilestones: number;
  lastActivity: string;
  href: string;
}

/** Everyone the user works with, with totals. Freelancer → clients; client → freelancers. */
export function counterparties(db: MilePayDB, userId: string | null | undefined): CounterpartyRow[] {
  const me = userById(db, userId);
  if (!me) return [];
  const ix = indexOf(db);
  const rows = new Map<string, CounterpartyRow>();
  for (const c of contractsFor(db, me.id)) {
    const other = counterpartyOf(db, c, me.id);
    if (!other) continue;
    let row = rows.get(other.id);
    if (!row) {
      row = {
        user: other,
        contracts: [],
        activeContracts: 0,
        pendingContracts: 0,
        incomeTypes: [],
        released: 0,
        inEscrow: 0,
        unfunded: 0,
        milestones: 0,
        openMilestones: 0,
        lastActivity: c.createdAt,
        href: routes.counterparty(me.role, other.id),
      };
      rows.set(other.id, row);
    }
    row.contracts.push(c);
    if (c.status === "active") row.activeContracts += 1;
    if (c.status === "pending") row.pendingContracts += 1;
    if (!row.incomeTypes.includes(c.type)) row.incomeTypes.push(c.type);
    for (const m of ix.milestonesOf.get(c.id) ?? []) {
      row.milestones += 1;
      if (m.state === "released") row.released += m.amount;
      else row.openMilestones += 1;
      if (ESCROW_STATES.includes(m.state)) row.inEscrow += m.amount;
      if (m.state === "draft") row.unfunded += m.amount;
      const last = ix.entriesOf.get(m.id)?.at(-1)?.at;
      if (last && last > row.lastActivity) row.lastActivity = last;
    }
  }
  return [...rows.values()].sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));
}

export interface CounterpartyDetail extends CounterpartyRow {
  /** Contracts with their milestones. */
  contractDetails: { contract: Contract; milestones: Milestone[] }[];
  /** Log entries on shared milestones, newest first. */
  timeline: TimelineItem[];
}

/** A client/freelancer profile page. Null when the two never worked together (404). */
export function counterpartyDetail(db: MilePayDB, userId: string | null | undefined, otherId: string): CounterpartyDetail | null {
  const row = counterparties(db, userId).find((r) => r.user.id === otherId);
  if (!row || !userId) return null;
  const ix = indexOf(db);
  const contractDetails = row.contracts.map((c) => ({ contract: c, milestones: ix.milestonesOf.get(c.id) ?? [] }));
  const ids = new Set(contractDetails.flatMap((d) => d.milestones.map((m) => m.id)));
  const timeline = db.ledger
    .filter((e) => ids.has(e.milestone))
    .map((e) => timelineItem(db, e, userId))
    .reverse();
  return { ...row, contractDetails, timeline };
}

/* ================================================================ timeline */

export interface TimelineItem {
  entry: LedgerEntry;
  milestone: Milestone | null;
  contract: Contract | null;
  /** Who did it (null for system/admin). */
  actor: User | null;
  /** Viewer did it. */
  mine: boolean;
  title: string;
  detail: string;
  href: string;
}

/** One log entry described in plain words from the viewer's side. */
export function timelineItem(db: MilePayDB, e: LedgerEntry, viewerId: string): TimelineItem {
  const ix = indexOf(db);
  const m = ix.milestone.get(e.milestone) ?? null;
  const c = m ? ix.contract.get(m.contract) ?? null : null;
  const actor = userById(db, e.actor);
  const mine = e.actor === viewerId;
  const who = mine ? "You" : actor?.name ?? (e.actor === "system" ? "MilePay" : "Admin");
  const what = m?.title ?? "a milestone";
  const note = typeof e.data.note === "string" ? e.data.note : "";
  const money = formatPKR(e.amount);
  let title: string;
  let detail = "";
  switch (e.event) {
    case "created":
      title = `${who} drafted ${what}`;
      detail = `${money} · contract #${c?.no ?? ""}`;
      break;
    case "funded":
      title = `${who} funded ${what}`;
      detail = `${money} recorded in escrow`;
      break;
    case "submitted":
      title = `${who} submitted ${what}`;
      detail = [typeof e.data.file === "string" ? e.data.file : "", typeof e.data.version === "number" ? `version ${e.data.version}` : ""].filter(Boolean).join(" · ");
      break;
    case "revision_requested":
      title = `${who} asked for a revision on ${what}`;
      detail = note + (typeof e.data.used === "string" ? ` (${e.data.used} used)` : "");
      break;
    case "approved":
      title = `${who} approved ${what}`;
      break;
    case "released": {
      const net = typeof e.data.net === "number" ? e.data.net : e.amount;
      const tax = typeof e.data.tax === "number" ? e.data.tax : 0;
      title = `${money} released for ${what}`;
      detail = `Tax ${formatPKR(tax)} · net ${formatPKR(net)}`;
      break;
    }
    case "terms_accepted":
      title = `${who} accepted contract #${c?.no ?? ""}`;
      detail = c?.title ?? "";
      break;
    case "terms_declined":
      title = `${who} declined contract #${c?.no ?? ""}`;
      detail = typeof e.data?.note === "string" && e.data.note ? `"${e.data.note}"` : (c?.title ?? "");
      break;
    case "terms_changes_requested":
      title = `${who} asked for changes to contract #${c?.no ?? ""}`;
      detail = note;
      break;
    case "dispute_raised":
      title = `${who} raised a dispute on ${what}`;
      detail = note ? `${note} Escrow is frozen.` : "Escrow is frozen.";
      break;
    case "dispute_resolved":
      title = `Dispute on ${what} resolved`;
      detail = "Escrow unfrozen";
      break;
    case "change_request_opened":
      title = `${who} asked for new work on ${what}`;
      detail = `${note} (${e.data.reason === "new_scope" ? "new scope" : "no revisions left"}, needs a quote)`;
      break;
    case "change_request_quoted":
      title = `${who} quoted a change request`;
      detail = `${money} · new milestone ${what}`;
      break;
    case "change_request_declined":
      title = `${who} declined a change request quote`;
      detail = `${money}${note ? ` · “${note}”` : ""}`;
      break;
  }
  return { entry: e, milestone: m, contract: c, actor, mine, title, detail, href: m ? routes.milestone(m.id) : routes.dashboard };
}

/* ============================================================ priority tasks */

export type TaskKind =
  | "submit"
  | "quote"
  | "chase_funding"
  | "review"
  | "fund"
  | "fund_change"
  | "accept"
  | "awaiting_acceptance"
  | "awaiting_quote"
  | "dispute_open";

export interface PriorityTask {
  id: string;
  kind: TaskKind;
  title: string;
  detail: string;
  href: string;
  counterparty: User | null;
  milestone: Milestone | null;
  contract: Contract;
  amount: number;
  due?: string;
  at: string;
  /** Lower = more urgent. */
  rank: number;
}

const TASK_RANK: Record<TaskKind, number> = {
  review: 1,
  quote: 1,
  submit: 2,
  accept: 2,
  fund: 3,
  fund_change: 3,
  chase_funding: 4,
  dispute_open: 5,
  awaiting_quote: 6,
  awaiting_acceptance: 6,
};

/**
 * What the user should do next. Freelancer: submit work, quote a change request, accept
 * invitations. Client: review, fund, accept. Waiting items (funding, quotes, acceptance,
 * disputes waiting for an admin) are listed too, ranked last.
 */
export function priorityTasks(db: MilePayDB, userId: string | null | undefined): PriorityTask[] {
  const me = userById(db, userId);
  if (!me) return [];
  const ix = indexOf(db);
  const tasks: PriorityTask[] = [];
  const add = (kind: TaskKind, c: Contract, m: Milestone | null, title: string, detail: string, extra: Partial<PriorityTask> = {}) =>
    tasks.push({
      id: `${kind}:${m?.id ?? c.id}${extra.id ? ":" + extra.id : ""}`,
      kind,
      title,
      detail,
      href: m ? routes.milestone(m.id) : routes.counterparty(me.role, counterpartyOf(db, c, me.id)?.id ?? ""),
      counterparty: counterpartyOf(db, c, me.id),
      milestone: m,
      contract: c,
      amount: m?.amount ?? 0,
      due: m?.due,
      at: (m && ix.entriesOf.get(m.id)?.at(-1)?.at) ?? c.createdAt,
      rank: TASK_RANK[kind],
      ...extra,
    });

  for (const c of contractsFor(db, me.id)) {
    const other = counterpartyOf(db, c, me.id)?.name ?? "the other side";
    const ms = ix.milestonesOf.get(c.id) ?? [];
    const total = ms.reduce((s, m) => s + m.amount, 0);
    if (c.status === "pending") {
      const first = ms[0] ?? null;
      if (c.createdBy === me.id)
        add("awaiting_acceptance", c, first, `Waiting for ${other} to accept`, `Contract #${c.no} · ${ms.length} milestones · ${formatPKR(total)}`, { amount: total });
      else add("accept", c, first, "Accept an invitation", `${other} sent contract #${c.no} · ${formatPKR(total)}`, { amount: total });
      continue;
    }
    if (c.status !== "active") continue;
    for (const m of ms) {
      if (m.disputed) {
        add("dispute_open", c, m, "Dispute open · waiting for admin", `${m.title} · escrow frozen`);
        continue;
      }
      for (const cr of ix.crsOf.get(m.id) ?? []) {
        if (cr.status !== "awaiting_quote") continue;
        if (me.role === "freelancer") add("quote", c, m, "Quote a change request", `${other}: “${cr.note}”`, { id: cr.id, at: cr.at });
        else add("awaiting_quote", c, m, "Waiting for a quote", `“${cr.note}”`, { id: cr.id, at: cr.at });
      }
      if (me.role === "freelancer") {
        if (m.state === "funded") add("submit", c, m, "Submit work", `${m.title} · ${other}`);
        if (m.state === "draft") add("chase_funding", c, m, `Waiting for ${other} to fund`, m.title);
      } else {
        if (m.state === "submitted") add("review", c, m, "Review submitted work", `${m.title} · ${other}`);
        if (m.state === "draft")
          add(m.fromCr ? "fund_change" : "fund", c, m, m.fromCr ? "Fund a change request" : "Fund a milestone", `${m.title} · ${other}`);
      }
    }
  }
  return tasks.sort((a, b) => a.rank - b.rank || (a.due ?? "9").localeCompare(b.due ?? "9") || b.at.localeCompare(a.at));
}

/* ===================================================================== inbox */

export interface InboxItem extends TimelineItem {
  id: string;
  unread: boolean;
}

export interface Inbox {
  items: InboxItem[];
  unread: number;
  readAt: string;
}

/** When the user last read the inbox (demo default: two days before the seed). */
export function inboxReadAt(db: MilePayDB, userId: string): string {
  return db.inboxReadAt[userId] ?? new Date(Date.parse(db.seededAt) - 2 * DAY).toISOString();
}

/**
 * Notifications: what the other side (or the system) did on the user's contracts, newest first.
 * Contract-level events (created, accepted…) are grouped into one item per contract.
 */
export function inbox(db: MilePayDB, userId: string | null | undefined, limit = 100): Inbox {
  if (!userId || !db.users[userId]) return { items: [], unread: 0, readAt: "" };
  const readAt = inboxReadAt(db, userId);
  const mine = new Set(milestonesFor(db, userId).map((m) => m.id));
  const ix = indexOf(db);
  const grouped = new Set<string>();
  const items: InboxItem[] = [];
  for (let i = db.ledger.length - 1; i >= 0 && items.length < limit; i--) {
    const e = db.ledger[i]!;
    if (!mine.has(e.milestone) || e.actor === userId || e.event === "approved") continue;
    const contractId = ix.milestone.get(e.milestone)?.contract ?? "";
    if (e.event === "created" || e.event.startsWith("terms_")) {
      const key = `${e.event}:${contractId}:${e.actor}`;
      if (grouped.has(key)) continue;
      grouped.add(key);
    }
    const item = timelineItem(db, e, userId);
    if (e.event === "created" && item.contract) {
      const count = (ix.milestonesOf.get(contractId) ?? []).length;
      item.title = `${item.actor?.name ?? "Someone"} sent contract #${item.contract.no}`;
      item.detail = `${item.contract.title} · ${count} milestone${count === 1 ? "" : "s"}`;
    }
    items.push({ ...item, id: String(e.id), unread: e.at > readAt });
  }
  return { items, unread: items.filter((x) => x.unread).length, readAt };
}

/* ============================================================ milestone page */

export interface MilestoneDetail {
  milestone: Milestone;
  contract: Contract;
  client: User | null;
  freelancer: User | null;
  /** The viewer's side. */
  side: Role;
  counterparty: User | null;
  /** When each state was last entered (undefined = not yet). */
  stepTimes: Partial<Record<MilestoneState, string>>;
  revisions: { used: number; included: number; left: number };
  changeRequests: ChangeRequest[];
  /** Release record if released, otherwise the engine's preview for this amount. */
  tax: TaxBreakdown;
  taxIsFinal: boolean;
  /** The original is unlocked only after release; before that the client sees a protected preview. */
  locked: boolean;
  deliverableLabel: string;
  workType: WorkType;
  /** Log entries for this milestone, oldest first. */
  timeline: TimelineItem[];
  chain: ChainCheck;
  /** UI hints for which buttons to show. The engine still enforces every rule. */
  can: {
    fund: boolean;
    submit: boolean;
    approve: boolean;
    revision: boolean;
    dispute: boolean;
    quote: boolean;
    accept: boolean;
  };
  nextStep: string | null;
}

/** Everything the milestone page needs. Null when the milestone doesn't exist or isn't visible (404). */
export function milestoneDetail(db: MilePayDB, userId: string | null | undefined, milestoneId: string): MilestoneDetail | null {
  if (!userId) return null;
  const ix = indexOf(db);
  const m = ix.milestone.get(milestoneId);
  const c = m ? ix.contract.get(m.contract) : undefined;
  if (!m || !c || (c.client !== userId && c.freelancer !== userId)) return null;
  const side = sideOf(c, userId);
  const entries = ix.entriesOf.get(m.id) ?? [];
  const stepTimes: Partial<Record<MilestoneState, string>> = {};
  for (const e of entries) {
    if (e.event === "created" || e.event === "change_request_quoted") stepTimes.draft ??= e.at;
    if (e.event === "funded") stepTimes.funded = e.at;
    if (e.event === "submitted") stepTimes.submitted = e.at;
    if (e.event === "approved") stepTimes.approved = e.at;
    if (e.event === "released") stepTimes.released = e.at;
  }
  const record = ix.taxOf.get(m.id);
  const active = c.status === "active";
  const free = !m.disputed;
  const crs = ix.crsOf.get(m.id) ?? [];
  return {
    milestone: m,
    contract: c,
    client: userById(db, c.client),
    freelancer: userById(db, c.freelancer),
    side,
    counterparty: counterpartyOf(db, c, userId),
    stepTimes,
    revisions: { used: m.rev, included: c.revisions, left: Math.max(0, c.revisions - m.rev) },
    changeRequests: crs,
    tax: record ?? taxFor(c.type, m.amount),
    taxIsFinal: !!record,
    locked: m.state !== "released",
    deliverableLabel: deliverableLabel(m.deliverable),
    workType: c.workType,
    timeline: entries.map((e) => timelineItem(db, e, userId)),
    chain: chainStatus(db),
    can: {
      fund: side === "client" && active && free && m.state === "draft",
      submit: side === "freelancer" && active && free && m.state === "funded",
      approve: side === "client" && active && free && m.state === "submitted",
      revision: side === "client" && active && free && m.state === "submitted",
      dispute: free && ESCROW_STATES.includes(m.state),
      quote: side === "freelancer" && crs.some((cr) => cr.status === "awaiting_quote"),
      accept: c.status === "pending" && c.createdBy !== userId,
    },
    nextStep: nextStepFor(db, m, c, userId),
  };
}

/* ============================================================== ledger / payments */

export interface TaxLedgerRow {
  record: TaxRecord;
  milestone: Milestone;
  contract: Contract;
  counterparty: User | null;
}

export interface TaxLedger {
  rows: TaxLedgerRow[];
  totals: { gross: number; tax: number; net: number; count: number };
  byType: Record<IncomeType, { gross: number; tax: number; net: number; count: number }>;
}

/** Released milestones with their server-calculated tax, newest first (freelancer's /ledger). */
export function taxLedger(db: MilePayDB, userId: string | null | undefined): TaxLedger {
  const zero = () => ({ gross: 0, tax: 0, net: 0, count: 0 });
  const out: TaxLedger = { rows: [], totals: zero(), byType: { export: zero(), export_unregistered: zero(), domestic: zero() } };
  if (!userId) return out;
  const ix = indexOf(db);
  const mine = new Set(milestonesFor(db, userId).map((m) => m.id));
  for (const r of db.taxRecords) {
    if (!mine.has(r.milestone)) continue;
    const m = ix.milestone.get(r.milestone)!;
    const c = ix.contract.get(m.contract)!;
    out.rows.push({ record: r, milestone: m, contract: c, counterparty: counterpartyOf(db, c, userId) });
    for (const t of [out.totals, out.byType[r.type]]) {
      t.gross += r.gross;
      t.tax += r.tax;
      t.net += r.net;
      t.count += 1;
    }
  }
  out.rows.sort((a, b) => b.record.at.localeCompare(a.record.at));
  return out;
}

export interface MoneyMovement {
  entry: LedgerEntry;
  kind: "locked" | "released";
  milestone: Milestone;
  contract: Contract;
  counterparty: User | null;
  /** "Locked in escrow" / "Released to EditSide Studio" / "Released to you"… from the viewer's side. */
  label: string;
  amount: number;
  /** Net after tax (releases only). */
  net?: number;
}

/** Money in and out of escrow on the user's contracts, newest first (client's /payments). */
export function moneyMovements(db: MilePayDB, userId: string | null | undefined): MoneyMovement[] {
  if (!userId) return [];
  const ix = indexOf(db);
  const mine = new Set(milestonesFor(db, userId).map((m) => m.id));
  const out: MoneyMovement[] = [];
  for (let i = db.ledger.length - 1; i >= 0; i--) {
    const e = db.ledger[i]!;
    if ((e.event !== "funded" && e.event !== "released") || !mine.has(e.milestone)) continue;
    const m = ix.milestone.get(e.milestone)!;
    const c = ix.contract.get(m.contract)!;
    const other = counterpartyOf(db, c, userId);
    const side = sideOf(c, userId);
    const released = e.event === "released";
    out.push({
      entry: e,
      kind: released ? "released" : "locked",
      milestone: m,
      contract: c,
      counterparty: other,
      label: released
        ? side === "client"
          ? `Released to ${other?.name ?? "freelancer"}`
          : "Released to you"
        : side === "client"
          ? "Locked in escrow"
          : `Funded by ${other?.name ?? "client"}`,
      amount: e.amount,
      net: released && typeof e.data.net === "number" ? e.data.net : undefined,
    });
  }
  return out;
}

/* ================================================================== misc */

/** The user's onboarding draft, if any. */
export function onboardingDraft(db: MilePayDB, userId: string | null | undefined): OnboardingDraft | null {
  return userId ? db.drafts[userId] ?? null : null;
}

/** Latest requests for a live feed, newest first. */
export const requestFeed = (db: MilePayDB, limit = 20) => db.requests.slice(-limit).reverse();

/** "Draft" etc. Re-exported for convenience. */
export const stateLabel = (s: MilestoneState) => STATE_LABEL[s];
export const workTypeInfo = (w: WorkType) => WORK_TYPES[w];
