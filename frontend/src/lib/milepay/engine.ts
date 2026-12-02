// The simulated backend, ported from the prototype's server.js. Every rule here is a rule the real
// backend must enforce:
//   - auth session required (401)
//   - role guard: client / freelancer / system / admin (403)
//   - row-level visibility: you only see contracts you are part of (404)
//   - strict state machine Draft → Funded → Submitted → Approved → Released (409; 423 when frozen)
//   - tax calculated by the engine (export PSEB 0.25%; domestic and unregistered: example rates)
//   - insert-only activity log with a SHA256 hash chain
//
// These functions are pure apart from mutating the `db` they are given. The store (store.ts)
// clones the db, runs a call, persists the result and notifies React.
import { COUNTRIES, NODES, RULES, SCOPE_WORDS, WORK_TYPES, ZERO_HASH, type MilestoneAction } from "./constants";
import { hashOf } from "./crypto";
import { incomeType, taxFor } from "./tax";
import type {
  ApiResult,
  ChangeRequest,
  Contract,
  CountryCode,
  Deliverable,
  LedgerEntry,
  LedgerEvent,
  MilePayDB,
  Milestone,
  RequestLogEntry,
  Role,
  Session,
  TaxBreakdown,
  User,
  WorkType,
} from "./types";

/** Clock and randomness, injectable so the seed is deterministic. */
export interface EngineContext {
  now: () => string;
  random: () => number;
}

export const liveContext: EngineContext = {
  now: () => new Date().toISOString(),
  random: () => Math.random(),
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MAX_AMOUNT = 50_000_000;
const REQUEST_LOG_LIMIT = 80;

/* ------------------------------------------------------------------ ledger */

/** Append one entry to the log nobody can edit, chained to the previous entry's hash. */
export function append(
  db: MilePayDB,
  milestone: string,
  event: LedgerEvent,
  actor: string,
  amount: number,
  data: Record<string, unknown>,
  at: string,
): LedgerEntry {
  const prev = db.ledger.length ? db.ledger[db.ledger.length - 1]!.hash : ZERO_HASH;
  const entry = { id: db.ledger.length + 1, milestone, event, actor, amount: amount || 0, data: data || {}, at, prev };
  const full: LedgerEntry = { ...entry, hash: hashOf(entry) };
  db.ledger.push(full);
  return full;
}

export type ChainCheck = { ok: true; count: number; last: string } | { ok: false; count: number; brokenAt: number };

/** Re-hash every entry. Any edit (amount, date, order…) breaks the chain at that entry. */
export function verifyChain(db: MilePayDB): ChainCheck {
  let prev = ZERO_HASH;
  for (const e of db.ledger) {
    if (e.prev !== prev || hashOf(e) !== e.hash) return { ok: false, brokenAt: e.id, count: db.ledger.length };
    prev = e.hash;
  }
  return { ok: true, count: db.ledger.length, last: prev };
}

/* ----------------------------------------------------------------- helpers */

export const contractOf = (db: MilePayDB, m: Milestone) => db.contracts.find((c) => c.id === m.contract);

export function visibleContract(c: Contract | undefined, s: Session | null): c is Contract {
  return !!c && !!s && (s.role === "admin" || s.role === "system" || c.client === s.user || c.freelancer === s.user);
}

export function visibleMilestone(db: MilePayDB, m: Milestone | undefined, s: Session | null): m is Milestone {
  return !!m && visibleContract(contractOf(db, m), s);
}

/** "client:northwind", "freelancer:editside", "system"… as shown on the request feed. */
export function actorName(db: MilePayDB, s: Session | null): string {
  if (!s) return "anonymous";
  if (s.role === "system" || s.role === "admin") return s.role;
  const name = db.users[s.user]?.name ?? s.user;
  return s.role + ":" + (name.split(" ")[0] ?? name).toLowerCase();
}

/** True when a revision note asks for new work (it becomes a paid change request). */
export function isNewScope(note: string): boolean {
  const n = (note || "").toLowerCase();
  return SCOPE_WORDS.some((w) => n.includes(w));
}

const nextId = (db: MilePayDB, prefix: string) => prefix + ++db.seq;

/** A plausible submission for a work type, used when the caller sends none. */
export function defaultDeliverable(kind: WorkType, version: number, title: string): Deliverable {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32) || "work";
  switch (kind) {
    case "developer":
      return { kind, repo: `${slug}`, branch: `release/v${version}`, stagingUrl: `https://staging.example/${slug}`, notes: `Version ${version}` };
    case "designer":
      return { kind, file: `${slug}.fig`, exports: [`${slug}_1.png`, `${slug}_2.png`, `${slug}_3.png`] };
    case "writer":
      return { kind, document: `${slug}_v${version}.docx`, words: 2400, excerpt: "" };
    case "video":
      return { kind, file: `${slug}_v${version}.mp4`, duration: "04:12" };
    case "marketer":
      return { kind, report: `${slug}_report.pdf`, creatives: [`${slug}_ad_1.png`, `${slug}_ad_2.png`], summary: "" };
    case "photographer":
      return { kind, gallery: `${slug}`, photos: 36 };
  }
}

/** Short human label for a deliverable ("final_cut_v3.mp4", "release/v2 · staging.example/…"). */
export function deliverableLabel(d: Deliverable | undefined): string {
  if (!d) return "";
  switch (d.kind) {
    case "developer":
      return `${d.repo}@${d.branch}`;
    case "designer":
      return d.file;
    case "writer":
      return d.document;
    case "video":
      return d.file;
    case "marketer":
      return d.report;
    case "photographer":
      return `${d.gallery} · ${d.photos} photos`;
  }
}

/* ------------------------------------------------------------- request log */

function logReq(
  db: MilePayDB,
  ctx: EngineContext,
  s: Session | null,
  method: string,
  path: string,
  status: number,
  code: string,
  stop: number,
  note: string,
): RequestLogEntry {
  const r: RequestLogEntry = {
    id: ++db.seq,
    at: ctx.now(),
    actor: actorName(db, s),
    method,
    path,
    status,
    code,
    stop: Math.min(stop, NODES.length - 1),
    ms: 8 + Math.floor(ctx.random() * 40),
    note: note || "",
  };
  db.requests.push(r);
  if (db.requests.length > REQUEST_LOG_LIMIT) db.requests.shift();
  return r;
}

/* --------------------------------------------------------------------- API */

type Body = Record<string, unknown>;

/**
 * The API. Same routes, rules and errors as the prototype (roles renamed to client/freelancer):
 *
 * | Method | Path                                   | Who                    |
 * |--------|----------------------------------------|------------------------|
 * | POST   | /contracts                             | either side            |
 * | GET    | /contracts/:id                         | its two parties        |
 * | POST   | /contracts/:id/accept · decline        | the invited side       |
 * | POST   | /contracts/:id/request-changes         | the invited side       |
 * | GET    | /milestones/:id                        | its two parties        |
 * | POST   | /milestones/:id/fund                   | client                 |
 * | POST   | /milestones/:id/submit                 | freelancer             |
 * | POST   | /milestones/:id/approve                | client (auto-release)  |
 * | POST   | /milestones/:id/revision               | client                 |
 * | POST   | /milestones/:id/release                | system only            |
 * | POST   | /milestones/:id/dispute                | either party           |
 * | POST   | /milestones/:id/resolve                | admin                  |
 * | POST   | /change-requests/:id/quote             | freelancer             |
 * | POST   | /change-requests/:id/decline           | client                 |
 * | GET    | /tax/:milestoneId                      | its two parties        |
 * | GET    | /ledger/verify                         | anyone signed in       |
 * | POST   | /ledger/tamper                         | always refused (403)   |
 */
export function runApi(
  db: MilePayDB,
  method: string,
  path: string,
  body: Body | undefined,
  s: Session | null,
  ctx: EngineContext = liveContext,
): ApiResult {
  const b: Body = body ?? {};
  const done = <T,>(status: number, code: string, stop: number, note: string, data?: T): ApiResult<T> => {
    logReq(db, ctx, s, method, path, status, code, stop, note);
    return { ok: status < 300, status, code, note, data };
  };

  if (!s) return done(401, "no_session", 1, "Sign in first");
  if (s.role !== "system" && s.role !== "admin" && !db.users[s.user]) return done(401, "no_session", 1, "Session user not found");
  const parts = path.split("/").filter(Boolean);

  // POST /contracts: either side can start one; the other side must accept it.
  if (method === "POST" && path === "/contracts") {
    if (s.role !== "client" && s.role !== "freelancer") return done(403, "forbidden_role", 2, "Only a client or a freelancer can start a contract");
    const me = db.users[s.user]!;
    const otherRole: Role = s.role === "client" ? "freelancer" : "client";
    const otherName = String(b.otherName ?? "").trim().slice(0, 60);
    const otherEmail = String(b.otherEmail ?? "").trim().toLowerCase().slice(0, 80);
    const rawMilestones = Array.isArray(b.milestones) ? (b.milestones as Body[]) : [];
    const ms = rawMilestones
      .map((x) => ({
        title: String(x.title ?? "").trim().slice(0, 60),
        amount: Math.round(Number(x.amount)),
        due: typeof x.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.due) ? x.due : undefined,
      }))
      .filter((x) => x.title);
    if (!otherName) return done(422, "invalid_input", 2, `Add the ${otherRole}'s name`);
    if (!EMAIL.test(otherEmail)) return done(422, "invalid_input", 2, `Add a valid email for the ${otherRole}`);
    if (otherEmail === me.email) return done(422, "invalid_input", 2, "You can't invite yourself");
    if (!ms.length) return done(422, "invalid_input", 2, "Add at least one milestone");
    if (ms.some((x) => !(x.amount > 0 && x.amount <= MAX_AMOUNT)))
      return done(422, "invalid_input", 2, "Each milestone needs an amount between 1 and 50,000,000");
    let other = Object.values(db.users).find((u) => u.email === otherEmail);
    if (other && other.role !== otherRole) return done(422, "invalid_input", 2, `That email belongs to a ${other.role} account`);

    const country = (s.role === "freelancer" ? String(b.country ?? "US") : me.country) as CountryCode;
    if (!(country in COUNTRIES)) return done(422, "invalid_input", 2, "Pick the client's country");
    if (s.role === "freelancer" && typeof b.pseb === "string" && b.pseb.trim()) me.pseb = b.pseb.trim().slice(0, 40);

    if (!other) {
      const id = nextId(db, "u");
      other = db.users[id] = {
        id,
        name: otherName,
        email: otherEmail,
        role: otherRole,
        country: otherRole === "client" ? country : "PK",
        invited: true,
        onboarded: false,
        createdAt: ctx.now(),
      };
    }
    const freelancer = s.role === "freelancer" ? me : other;
    const workType = (typeof b.workType === "string" && b.workType in WORK_TYPES ? b.workType : freelancer.workType ?? "developer") as WorkType;
    const revisions = Math.max(0, Math.min(10, Math.round(Number(b.revisions) || 0)));
    const c: Contract = {
      id: nextId(db, "c"),
      no: String(db.nextNo++).padStart(4, "0"),
      client: s.role === "client" ? s.user : other.id,
      freelancer: freelancer.id,
      country,
      type: incomeType(country, freelancer.pseb),
      workType,
      revisions,
      title: String(b.title ?? "").trim().slice(0, 60) || `Project with ${otherName}`,
      status: "pending",
      createdBy: s.user,
      createdAt: ctx.now(),
    };
    db.contracts.push(c);
    ms.forEach((x, i) => {
      const m: Milestone = { id: nextId(db, "m"), contract: c.id, n: i + 1, title: x.title, amount: x.amount, state: "draft", rev: 0, version: 0, due: x.due };
      db.milestones.push(m);
      append(db, m.id, "created", s.user, m.amount, {}, ctx.now());
    });
    return done(201, "created", 6, `Contract #${c.no} sent to ${otherName}`, c);
  }

  // GET /contracts/:id
  if (method === "GET" && parts[0] === "contracts" && parts.length === 2) {
    const c = db.contracts.find((x) => x.id === parts[1]);
    if (!visibleContract(c, s)) return done(404, "not_found", 3, "Not visible to you");
    return done(200, "ok", 3, c.title, c);
  }

  // POST /contracts/:id/accept | decline | request-changes (only the invited side)
  if (parts[0] === "contracts" && (parts[2] === "accept" || parts[2] === "decline" || parts[2] === "request-changes")) {
    const c = db.contracts.find((x) => x.id === parts[1]);
    if (!visibleContract(c, s)) return done(404, "not_found", 3, "Not visible to you");
    if (c.createdBy === s.user) return done(403, "forbidden_role", 2, "The other side has to accept this");
    if (c.status !== "pending") return done(409, "illegal_transition", 4, "Already " + c.status);
    const ids = db.milestones.filter((m) => m.contract === c.id).map((m) => m.id);
    if (parts[2] === "request-changes") {
      const note = String(b.note ?? "").trim().slice(0, 300);
      if (!note) return done(422, "invalid_input", 2, "Say what should change");
      c.changeNote = note;
      ids.forEach((id) => append(db, id, "terms_changes_requested", s.user, 0, { note }, ctx.now()));
      return done(200, "changes_requested", 6, `Changes requested on contract #${c.no}`, c);
    }
    c.status = parts[2] === "accept" ? "active" : "declined";
    // A decline may carry a short reason; it is kept on the contract and in the log for the other side.
    const reason = parts[2] === "decline" ? String(b.note ?? "").trim().slice(0, 300) : "";
    if (reason) c.changeNote = reason;
    if (c.status === "active") {
      // Tax treatment is re-checked against the freelancer's PSEB status at acceptance.
      c.type = incomeType(c.country, db.users[c.freelancer]?.pseb);
      delete c.changeNote;
    }
    ids.forEach((id) => append(db, id, c.status === "active" ? "terms_accepted" : "terms_declined", s.user, 0, reason ? { note: reason } : {}, ctx.now()));
    return done(200, c.status, 6, `Contract #${c.no} ${c.status}`, c);
  }

  // GET /ledger/verify
  if (method === "GET" && path === "/ledger/verify") {
    const check = verifyChain(db);
    return done(200, check.ok ? "chain_intact" : "chain_broken", 6, check.ok ? `Chain intact · ${check.count} entries` : `Chain broken at entry #${check.brokenAt}`, check);
  }

  // POST /ledger/tamper (simulates: UPDATE ledger_entries SET amount = 0 WHERE id = …)
  if (method === "POST" && path === "/ledger/tamper") {
    logReq(db, ctx, s, method, "UPDATE ledger_entries", 403, "insert_only", 6, "Trigger refused the edit: the ledger only accepts new rows");
    return { ok: false, status: 403, code: "insert_only", note: "Trigger refused the edit: the ledger only accepts new rows" };
  }

  // GET /tax/:milestoneId (preview; the real record is written at release)
  if (method === "GET" && parts[0] === "tax") {
    const m = db.milestones.find((x) => x.id === parts[1]);
    if (!visibleMilestone(db, m, s)) return done(404, "not_found", 3, "Not visible to you");
    const c = contractOf(db, m)!;
    const t = db.taxRecords.find((r) => r.milestone === m.id) ?? taxFor(c.type, m.amount);
    return done<TaxBreakdown>(200, "ok", 5, `${c.type} · tax PKR ${t.tax.toLocaleString("en-US")}`, t);
  }

  // POST /change-requests/:id/quote
  if (parts[0] === "change-requests" && parts[2] === "quote") {
    const cr = db.changeRequests.find((x) => x.id === parts[1]);
    if (s.role !== "freelancer") return done(403, "forbidden_role", 2, "Only the freelancer can quote a change request");
    if (!cr || !visibleMilestone(db, db.milestones.find((m) => m.id === cr.milestone), s)) return done(404, "not_found", 3, "Not visible to you");
    if (cr.status !== "awaiting_quote") return done(409, "already_quoted", 4, "Already quoted");
    const amount = Math.round(Number(b.amount));
    if (!(amount > 0 && amount <= MAX_AMOUNT)) return done(422, "invalid_input", 2, "Quote must be more than 0");
    const base = db.milestones.find((m) => m.id === cr.milestone)!;
    const siblings = db.milestones.filter((m) => m.contract === base.contract);
    const title = typeof b.title === "string" && b.title.trim() ? b.title.trim().slice(0, 60) : "Change request: " + cr.note.slice(0, 48);
    const due = typeof b.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.due) ? b.due : undefined;
    const m: Milestone = { id: nextId(db, "m"), contract: base.contract, n: siblings.length + 1, title, amount, state: "draft", rev: 0, version: 0, fromCr: cr.id, due };
    db.milestones.push(m);
    cr.status = "quoted";
    cr.amount = amount;
    cr.newMilestone = m.id;
    append(db, m.id, "change_request_quoted", s.user, amount, { from: base.id, cr: cr.id }, ctx.now());
    return done(201, "quoted", 6, "New milestone drafted · PKR " + amount.toLocaleString("en-US"), m);
  }

  // POST /change-requests/:id/decline: the client turns a quote down. Accepting it is funding
  // the drafted milestone (POST /milestones/:newMilestone/fund). The unfunded draft is removed;
  // the log keeps both the quote and the decline.
  if (parts[0] === "change-requests" && parts[2] === "decline") {
    const cr = db.changeRequests.find((x) => x.id === parts[1]);
    if (s.role !== "client") return done(403, "forbidden_role", 2, "Only the client can decline a quote");
    const base = cr ? db.milestones.find((m) => m.id === cr.milestone) : undefined;
    if (!cr || !visibleMilestone(db, base, s)) return done(404, "not_found", 3, "Not visible to you");
    if (cr.status !== "quoted") return done(409, "illegal_transition", 4, cr.status === "declined" ? "Already declined" : "Nothing to decline yet: waiting for a quote");
    const drafted = db.milestones.find((m) => m.id === cr.newMilestone);
    if (drafted && drafted.state !== "draft") return done(409, "illegal_transition", 4, "The quote was already funded");
    if (drafted) db.milestones = db.milestones.filter((m) => m.id !== drafted.id);
    cr.status = "declined";
    cr.declinedAt = ctx.now();
    append(db, base.id, "change_request_declined", s.user, cr.amount ?? 0, { cr: cr.id, note: cr.note }, ctx.now());
    return done(200, "declined", 6, "Quote declined · PKR " + (cr.amount ?? 0).toLocaleString("en-US"));
  }

  if (parts[0] !== "milestones") return done(404, "no_route", 2, "Unknown route");
  const m = db.milestones.find((x) => x.id === parts[1]);
  const action = parts[2];

  // GET /milestones/:id (row-level visibility)
  if (method === "GET" && !action) {
    if (!visibleMilestone(db, m, s)) return done(404, "not_found", 3, "Access rules hid this contract");
    return done(200, "ok", 3, m.title, m);
  }

  // dispute / resolve
  if (action === "dispute") {
    if (!visibleMilestone(db, m, s)) return done(404, "not_found", 3, "Not visible to you");
    if (!["funded", "submitted", "approved"].includes(m.state)) return done(409, "illegal_transition", 4, "Only money in escrow can be disputed");
    if (m.disputed) return done(409, "already_disputed", 4, "Already in dispute");
    m.disputed = true;
    m.disputeNote = String(b.note ?? "").trim().slice(0, 200);
    m.disputedBy = s.user;
    m.disputedAt = ctx.now();
    append(db, m.id, "dispute_raised", s.user, 0, { note: m.disputeNote }, ctx.now());
    return done(200, "frozen", 6, "Escrow frozen until resolved");
  }
  if (action === "resolve") {
    if (s.role !== "admin") return done(403, "forbidden_role", 2, "Only an admin can resolve disputes");
    if (!m || !m.disputed) return done(409, "not_disputed", 4, "Nothing to resolve");
    m.disputed = false;
    append(db, m.id, "dispute_resolved", "admin", 0, { note: String(b.note ?? "").slice(0, 200) }, ctx.now());
    return done(200, "resolved", 6, "Escrow unfrozen");
  }

  const rule = action ? RULES[action as MilestoneAction] : undefined;
  if (!rule || method !== "POST") return done(404, "no_route", 2, "Unknown action");

  // 2. role guard
  if (s.role !== rule.role) {
    const why = rule.role === "system" ? "Only the system releases money, and only after approval" : `Only the ${rule.role} can ${action}`;
    return done(403, "forbidden_role", 2, why);
  }
  // 3. row-level security
  if (!visibleMilestone(db, m, s)) return done(404, "not_found", 3, "Access rules hid this milestone");
  // 4. state machine
  if (m.disputed) return done(423, "frozen_by_dispute", 4, "Escrow is frozen by a dispute");
  if (m.state !== rule.from)
    return done(409, "illegal_transition", 4, `State is ${m.state.toUpperCase()}, ${action} needs ${rule.from.toUpperCase()}`);
  const c = contractOf(db, m)!;
  if (c.status !== "active") return done(409, "contract_not_accepted", 4, "The contract has to be accepted first");

  if (action === "revision") {
    const note = String(b.note ?? "").trim().slice(0, 300);
    if (!note) return done(422, "invalid_input", 2, "Say what should change");
    const newScope = isNewScope(note);
    if (newScope || m.rev >= c.revisions) {
      const cr: ChangeRequest = {
        id: nextId(db, "cr"),
        milestone: m.id,
        note,
        status: "awaiting_quote",
        reason: newScope ? "new_scope" : "no_revisions_left",
        at: ctx.now(),
      };
      db.changeRequests.push(cr);
      append(db, m.id, "change_request_opened", s.user, 0, { note, reason: cr.reason, cr: cr.id }, ctx.now());
      return done(
        202,
        cr.reason,
        4,
        cr.reason === "new_scope" ? "New scope found: sent to the freelancer to price" : "No included revisions left: sent as a paid change request",
        cr,
      );
    }
    m.rev += 1;
    m.state = "funded";
    append(db, m.id, "revision_requested", s.user, 0, { note, used: `${m.rev}/${c.revisions}` }, ctx.now());
    return done(200, "ok", 6, `Revision ${m.rev} of ${c.revisions}`);
  }

  m.state = rule.to;
  if (action === "fund") {
    m.fundedAt = ctx.now();
    append(db, m.id, "funded", s.user, m.amount, {}, m.fundedAt);
  }
  if (action === "submit") {
    m.version += 1;
    m.submittedAt = ctx.now();
    const sent = (b.deliverable ?? null) as Partial<Deliverable> | null;
    const base = defaultDeliverable(c.workType, m.version, m.title);
    m.deliverable = sent && sent.kind === c.workType ? ({ ...base, ...sent } as Deliverable) : base;
    const link = String(m.deliverable.link ?? "").trim().slice(0, 500);
    if (/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(link)) m.deliverable.link = link;
    else delete m.deliverable.link;
    append(db, m.id, "submitted", s.user, 0, { file: deliverableLabel(m.deliverable), version: m.version }, m.submittedAt);
  }
  if (action === "approve") {
    append(db, m.id, "approved", s.user, 0, {}, ctx.now());
    logReq(db, ctx, s, method, path, 200, "ok", 6, "Approved");
    return runApi(db, "POST", `/milestones/${m.id}/release`, {}, { user: "system", role: "system" }, ctx);
  }
  if (action === "release") {
    const t = taxFor(c.type, m.amount);
    m.releasedAt = ctx.now();
    const le = append(db, m.id, "released", "system", m.amount, { tax: t.tax, net: t.net, type: c.type }, m.releasedAt);
    db.taxRecords.push({ milestone: m.id, ...t, at: m.releasedAt, entry: le.id });
    return done<TaxBreakdown>(200, "released", 6, `${c.type} · tax PKR ${t.tax.toLocaleString("en-US")}`, t);
  }
  return done(200, "ok", 6, `${rule.from} → ${rule.to}`);
}

/**
 * Demo only: change a released row directly in the database, bypassing the app and the
 * insert-only trigger, to show that the hash chain still detects it.
 */
export function corruptDirectly(db: MilePayDB, ctx: EngineContext = liveContext) {
  const e = db.ledger.find((x) => x.event === "released");
  if (!e) return;
  e.amount = 1;
  logReq(db, ctx, { user: "admin", role: "admin" }, "SQL", "raw UPDATE (trigger bypassed)", 500, "chain_broken", 6, `Hash chain broke at entry #${e.id}`);
}

/* ---------------------------------------------------------- accounts */

export type AuthResult = { ok: true; user: User } | { ok: false; note: string };

/** Create an account (no password: prototype). Claims an invited account with the same email. */
export function signUpUser(
  db: MilePayDB,
  input: { name: string; email: string; role: Role; country?: CountryCode },
  ctx: EngineContext = liveContext,
): AuthResult {
  const name = String(input.name ?? "").trim().slice(0, 60);
  const email = String(input.email ?? "").trim().toLowerCase().slice(0, 80);
  const role: Role = input.role === "client" ? "client" : "freelancer";
  if (!name) return { ok: false, note: "Add your name or company name" };
  if (!EMAIL.test(email)) return { ok: false, note: "Add a valid email" };
  const existing = Object.values(db.users).find((u) => u.email === email);
  if (existing && !existing.invited) return { ok: false, note: "An account with this email already exists. Sign in instead." };
  if (existing && existing.role !== role) return { ok: false, note: `You were invited as a ${existing.role}. Pick that role to continue.` };
  const user: User = existing ?? { id: nextId(db, "u"), name, email, role, country: "PK", onboarded: false, createdAt: ctx.now() };
  Object.assign(user, { name, email, role, invited: false, onboarded: false });
  if (input.country) user.country = input.country;
  db.users[user.id] = user;
  return { ok: true, user };
}

/** Sign in by email (demo: no password). */
export function logInUser(db: MilePayDB, rawEmail: string): AuthResult {
  const email = String(rawEmail ?? "").trim().toLowerCase();
  if (!EMAIL.test(email)) return { ok: false, note: "Enter a valid email" };
  const user = Object.values(db.users).find((u) => u.email === email);
  if (!user) return { ok: false, note: "No account with that email. Create one instead." };
  if (user.invited) user.invited = false;
  return { ok: true, user };
}
