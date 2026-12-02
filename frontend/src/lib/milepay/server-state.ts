// Server only. The authoritative MilePay backend: verifies the Supabase session, loads the
// database from Postgres, runs the engine (role guard, visibility, state machine, tax, hash chain),
// saves with optimistic concurrency, mirrors new ledger entries into the insert-only
// `mp_ledger` table, and returns only the rows this user may see.
import { liveContext, runApi, signUpUser, verifyChain, type ChainCheck } from "./engine";
import { createSeed } from "./seed";
import type { ApiResult, HttpMethod, MilePayDB, OnboardingDraft, Role, Session, User, WorkType } from "./types";

const URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SECRET = process.env.SUPABASE_SECRET_KEY || "";
const PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/* ------------------------------------------------------------------ auth */

export interface AuthUser {
  id: string;
  email: string;
  meta: Record<string, unknown>;
}

/** Ask Supabase Auth who owns this access token. The browser never tells us who it is. */
export async function verifyToken(token: string | null): Promise<AuthUser> {
  if (!token) throw new HttpError(401, "Sign in first");
  const r = await fetch(`${URL}/auth/v1/user`, { headers: { apikey: PUBLIC_KEY || SECRET, Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!r.ok) throw new HttpError(401, "Your session expired. Sign in again.");
  const u = (await r.json()) as { id: string; email?: string; user_metadata?: Record<string, unknown> };
  if (!u.email) throw new HttpError(401, "Sign in first");
  return { id: u.id, email: u.email.toLowerCase(), meta: u.user_metadata ?? {} };
}

/* ------------------------------------------------------------- persistence */

const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${URL}/rest/v1/${path}`, {
    ...init,
    cache: "no-store",
    headers: { apikey: SECRET, Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });

// The database is stored as an exact JSON string: jsonb would reorder object keys and break the
// SHA-256 hashes, which are computed over the exact serialisation.
async function load(): Promise<{ db: MilePayDB; rev: number }> {
  const r = await rest("mp_state?id=eq.1&select=db,rev");
  if (!r.ok) throw new HttpError(503, "Database unavailable");
  const rows = (await r.json()) as { db: MilePayDB | string; rev: number }[];
  const row = rows[0];
  if (row && typeof row.db === "string") return { db: JSON.parse(row.db) as MilePayDB, rev: row.rev };
  const db = createSeed(Date.now());
  if (row) {
    // Older row stored as jsonb: replace it with a fresh, exactly-serialised seed.
    await rest(`mp_state?id=eq.1&rev=eq.${row.rev}`, { method: "PATCH", body: JSON.stringify({ db: JSON.stringify(db), rev: row.rev + 1 }) });
  } else {
    const ins = await rest("mp_state", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates" }, body: JSON.stringify({ id: 1, db: JSON.stringify(db), rev: 1 }) });
    if (!ins.ok) throw new HttpError(503, "Database unavailable");
  }
  await mirror(db, 0);
  return load();
}

async function save(db: MilePayDB, rev: number): Promise<boolean> {
  const r = await rest(`mp_state?id=eq.1&rev=eq.${rev}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ db: JSON.stringify(db), rev: rev + 1, updated_at: new Date().toISOString() }),
  });
  if (!r.ok) throw new HttpError(503, "Database unavailable");
  return ((await r.json()) as unknown[]).length === 1;
}

/** Copy new log entries into the insert-only, hash-chained Postgres table. */
async function mirror(db: MilePayDB, fromIndex: number) {
  const rows = db.ledger.slice(fromIndex).map((e) => ({
    epoch: db.seededAt,
    seq: e.id,
    milestone: e.milestone,
    event: e.event,
    actor: e.actor,
    amount: e.amount,
    data: e.data,
    engine_hash: e.hash,
    at: e.at,
  }));
  if (!rows.length) return;
  await rest("mp_ledger", { method: "POST", body: JSON.stringify(rows) }).catch(() => undefined);
}

/** The Postgres chain check (recomputed inside the database). */
async function dbChain(): Promise<{ ok: boolean; count: number; brokenAt?: number } | null> {
  const r = await rest("rpc/mp_verify_ledger", { method: "POST", body: "{}" }).catch(() => null);
  return r && r.ok ? r.json() : null;
}

/* ---------------------------------------------------------- what you see */

export interface Snapshot {
  db: MilePayDB;
  session: Session | null;
  chain: ChainCheck;
  dbChain: { ok: boolean; count: number; brokenAt?: number } | null;
}

/** Row-level visibility: only your contracts, their milestones, logs and tax; your own requests. */
function visibleTo(db: MilePayDB, me: User | null): MilePayDB {
  const out: MilePayDB = { ...db, users: {}, contracts: [], milestones: [], changeRequests: [], taxRecords: [], ledger: [], requests: [], drafts: {}, inboxReadAt: {} };
  // Public directory: names and photos of every account (the demo freelancers and clients), no emails.
  for (const [id, u] of Object.entries(db.users)) out.users[id] = { ...u, email: "" , payout: undefined } as User;
  if (!me) return out;
  const contracts = db.contracts.filter((c) => c.client === me.id || c.freelancer === me.id);
  const cids = new Set(contracts.map((c) => c.id));
  const milestones = db.milestones.filter((m) => cids.has(m.contract));
  const mids = new Set(milestones.map((m) => m.id));
  for (const c of contracts) for (const id of [c.client, c.freelancer]) if (db.users[id]) out.users[id] = db.users[id]!;
  out.users[me.id] = db.users[me.id]!;
  out.contracts = contracts;
  // The work link is the deliverable itself: the client only gets it once the money is released.
  out.milestones = milestones.map((m) => {
    const c = contracts.find((x) => x.id === m.contract);
    if (m.deliverable?.link && c?.client === me.id && m.state !== "released") {
      const { link: _hidden, ...rest } = m.deliverable;
      return { ...m, deliverable: rest as typeof m.deliverable };
    }
    return m;
  });
  out.changeRequests = db.changeRequests.filter((x) => mids.has(x.milestone));
  out.taxRecords = db.taxRecords.filter((x) => mids.has(x.milestone));
  out.ledger = db.ledger.filter((e) => mids.has(e.milestone));
  const label = me.role + ":" + me.name.split(" ")[0]!.toLowerCase();
  out.requests = db.requests.filter((r) => r.actor === label);
  if (db.drafts[me.id]) out.drafts[me.id] = db.drafts[me.id]!;
  if (db.inboxReadAt[me.id]) out.inboxReadAt[me.id] = db.inboxReadAt[me.id]!;
  return out;
}

/* ------------------------------------------------------------------ ops */

export type Op =
  | { op: "state" }
  | { op: "signup"; name?: string; role?: Role; country?: string }
  | { op: "api"; method: HttpMethod; path: string; body?: Record<string, unknown> }
  | { op: "profile"; patch: Partial<User> }
  | { op: "draft"; step?: number; data?: Record<string, unknown> }
  | { op: "complete"; profile?: Partial<User> }
  | { op: "inboxRead" }
  | { op: "demoInvite"; type?: WorkType }
  | { op: "reset" };

const SAMPLE_INVITES: Record<WorkType, { from: string; title: string; milestones: [string, number, number][] }> = {
  developer: { from: "ba", title: "Store rebuild", milestones: [["Checkout on staging", 120_000, 10], ["Production handover", 180_000, 24]] },
  designer: { from: "ak", title: "Website redesign", milestones: [["Wireframes and user flows", 80_000, 10], ["Detailed screens", 150_000, 24]] },
  writer: { from: "hs", title: "Blog and website copy", milestones: [["Five blog articles", 60_000, 10], ["Website copy", 90_000, 24]] },
  video: { from: "es", title: "Launch video", milestones: [["First cut of the launch video", 90_000, 10], ["Short clips for social", 70_000, 24]] },
  marketer: { from: "fq", title: "Ad campaign", milestones: [["Campaign setup and creatives", 70_000, 10], ["First month report", 110_000, 38]] },
  photographer: { from: "ma", title: "Product photos", milestones: [["Product shoot, 40 photos", 75_000, 10], ["Edited full size gallery", 55_000, 24]] },
};

/** Fields a user may change on their own profile. Never id, role, email or invited. */
function cleanProfile(p: Partial<User> | undefined): Partial<User> {
  const { id: _i, role: _r, email: _e, invited: _v, createdAt: _c, ...rest } = (p ?? {}) as User;
  return rest;
}

const DEMO_EMAIL = /\.example$/;

export async function handle(auth: AuthUser, op: Op): Promise<{ result: ApiResult | { ok: boolean; note?: string }; snapshot: Snapshot }> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { db, rev } = await load();
    const ledgerLen = db.ledger.length;
    let me = Object.values(db.users).find((u) => u.email === auth.email) ?? null;
    let result: ApiResult | { ok: boolean; note?: string } = { ok: true };
    let changed = false;

    if (op.op === "signup") {
      if (!me || me.invited) {
        const name = String(op.name ?? auth.meta.display_name ?? auth.email.split("@")[0]);
        const role: Role = (op.role ?? auth.meta.role) === "client" ? "client" : "freelancer";
        const r = signUpUser(db, { name, email: auth.email, role, country: (op.country as User["country"]) || undefined }, liveContext);
        if (!r.ok) result = { ok: false, note: r.note };
        else {
          me = r.user;
          db.drafts[me.id] = { role: me.role, step: 0, data: { name } as never, updatedAt: liveContext.now() } as OnboardingDraft;
          changed = true;
        }
      }
    } else if (op.op === "reset") {
      if (!DEMO_EMAIL.test(auth.email)) throw new HttpError(403, "Only demo accounts can reset the demo");
      const fresh = createSeed(Date.now());
      await rest("mp_state?id=eq.1", { method: "PATCH", body: JSON.stringify({ db: JSON.stringify(fresh), rev: rev + 1, updated_at: new Date().toISOString() }) });
      await mirror(fresh, 0);
      const meNow = Object.values(fresh.users).find((u) => u.email === auth.email) ?? null;
      return { result: { ok: true, note: "Demo data reset" }, snapshot: snap(fresh, meNow, await dbChain()) };
    } else if (op.op !== "state") {
      if (!me) throw new HttpError(403, "Finish creating your account first");
      const session: Session = { user: me.id, role: me.role };
      if (op.op === "api") {
        result = runApi(db, op.method, String(op.path || ""), op.body, session, liveContext);
        changed = true;
      } else if (op.op === "profile") {
        Object.assign(db.users[me.id]!, cleanProfile(op.patch));
        changed = true;
      } else if (op.op === "draft") {
        const prev = db.drafts[me.id];
        db.drafts[me.id] = { role: me.role, step: op.step ?? prev?.step ?? 0, data: { ...(prev?.data ?? {}), ...(op.data ?? {}) }, updatedAt: liveContext.now() } as OnboardingDraft;
        changed = true;
      } else if (op.op === "complete") {
        Object.assign(db.users[me.id]!, cleanProfile(op.profile), { onboarded: true });
        delete db.drafts[me.id];
        changed = true;
      } else if (op.op === "inboxRead") {
        db.inboxReadAt[me.id] = liveContext.now();
        changed = true;
      } else if (op.op === "demoInvite") {
        const workType: WorkType = op.type && op.type in SAMPLE_INVITES ? op.type : me.hiresFor?.[0] ?? "designer";
        const sample = SAMPLE_INVITES[workType];
        const from = db.users[sample.from];
        if (me.role !== "client" || !from) result = { ok: false, status: 400, code: "invalid_input", note: "Sign in as a client first" };
        else {
          const due = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
          result = runApi(db, "POST", "/contracts", {
            otherName: me.name, otherEmail: me.email, country: me.country, title: sample.title, workType, revisions: 2,
            milestones: sample.milestones.map(([title, amount, days]) => ({ title, amount, due: due(days) })),
          }, { user: from.id, role: "freelancer" }, liveContext);
          changed = true;
        }
      }
    }

    if (changed && !(await save(db, rev))) continue; // someone else wrote first: replay on fresh data
    if (changed) await mirror(db, ledgerLen);
    return { result, snapshot: snap(db, me, await dbChain()) };
  }
  throw new HttpError(409, "Busy, try again");
}

function snap(db: MilePayDB, me: User | null, chainFromDb: Snapshot["dbChain"]): Snapshot {
  return {
    db: visibleTo(db, me),
    session: me ? { user: me.id, role: me.role } : null,
    chain: verifyChain(db),
    dbChain: chainFromDb,
  };
}

/** Called by the signed Polar webhook: switch an account's plan. */
export async function setPlan(email: string, plan: "free" | "pro", source: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { db, rev } = await load();
    const u = Object.values(db.users).find((x) => x.email === email);
    if (!u) return false;
    if (u.plan === plan) return true;
    u.plan = plan;
    db.requests.push({ id: ++db.seq, at: new Date().toISOString(), actor: "polar", method: "POST", path: "/api/polar/webhook", status: 202, code: plan, stop: 6, ms: 0, note: `${source}: ${u.name} is now ${plan === "pro" ? "MilePay Pro" : "on the free plan"}` } as MilePayDB["requests"][number]);
    if (await save(db, rev)) return true;
  }
  return false;
}
