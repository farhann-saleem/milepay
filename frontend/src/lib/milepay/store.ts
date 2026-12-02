// The client-side store. Holds the database (localStorage), this tab's session (sessionStorage,
// seeded from the last sign-in so new tabs start signed in), and notifies React through
// useSyncExternalStore. Other tabs pick up changes through the `storage` event.
//
// SSR: on the server (and during hydration) React reads SERVER_STATE, an empty, un-hydrated
// snapshot, so nothing user-specific is rendered until the browser takes over.
import { DB_VERSION } from "./constants";
import { corruptDirectly, liveContext, runApi, type AuthResult } from "./engine";
import { DEMO_ACCOUNTS } from "./seed";
import { call, DEMO_PASSWORD, supabase, type ServerReply } from "./remote";
import type {
  ApiResult,
  ClientOnboarding,
  Contract,
  Deliverable,
  FreelancerOnboarding,
  HttpMethod,
  MilePayDB,
  OnboardingDraft,
  Role,
  Session,
  User,
  WorkType,
} from "./types";

export interface MilePayState {
  /** False on the server and during hydration; true once the browser store is loaded. */
  hydrated: boolean;
  db: MilePayDB;
  session: Session | null;
  /** Snapshot time (ms). Selectors take it as "now", so a render never reads the clock. */
  clock: number;
  /** The last API result from this tab (for toasts). */
  lastResult: ApiResult | null;
}

const emptyDb = (): MilePayDB => ({
  version: DB_VERSION,
  seededAt: "1970-01-01T00:00:00.000Z",
  users: {},
  contracts: [],
  milestones: [],
  changeRequests: [],
  taxRecords: [],
  ledger: [],
  requests: [],
  drafts: {},
  inboxReadAt: {},
  seq: 100,
  nextNo: 51,
});

/** What the server renders with: empty and not hydrated. */
export const SERVER_STATE: MilePayState = Object.freeze({ hydrated: false, db: emptyDb(), session: null, clock: 0, lastResult: null });

let state: MilePayState = SERVER_STATE;
const listeners = new Set<() => void>();
const isBrowser = typeof window !== "undefined";

/* ------------------------------------------------------------ lifecycle */
// The real backend is the server (app/api/mp). This store keeps the rows you may see, runs your
// action through the same engine locally so the screen answers instantly, then adopts whatever
// the server decided. Signed-in tabs refresh every few seconds so the other side's actions show up.

let booted = false;
let poll: ReturnType<typeof setInterval> | null = null;

function start() {
  if (booted || !isBrowser) return;
  booted = true;
  void boot();
}

async function boot() {
  const { data } = await supabase().auth.getSession(); // also picks up a Google sign-in return
  if (data.session) {
    const reply = await refresh();
    if (reply.snapshot && !reply.snapshot.session) {
      // First Google sign-in: create the MilePay account with the role chosen before leaving.
      const q = new URLSearchParams(window.location.search);
      const meta = data.session.user.user_metadata ?? {};
      const role = q.get("role") === "client" ? "client" : "freelancer";
      const name = String(meta.full_name || meta.name || data.session.user.email?.split("@")[0] || "New user");
      const created = await call({ op: "signup", name, role });
      if (created.snapshot) adopt(created, true);
    }
  }
  if (!state.hydrated) set({ hydrated: true, db: emptyDb(), session: null }, false);
  supabase().auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
      stopPolling();
      set({ db: emptyDb(), session: null, lastResult: null }, false);
    }
  });
}

/** Adopt the server's answer: its rows, its session, its chain check. */
function adopt(reply: ServerReply, keepResult = false) {
  const snap = reply.snapshot;
  if (!snap) return;
  const db = { ...snap.db, serverChain: snap.chain, dbChain: snap.dbChain } as MilePayDB;
  set({ hydrated: true, db, session: snap.session, ...(keepResult ? {} : { lastResult: reply.result }) }, false);
  if (snap.session) startPolling();
}

/** Pull the latest rows from the server. */
export async function refresh() {
  const reply = await call({ op: "state" });
  if (reply.snapshot) adopt(reply, true);
  return reply;
}

function startPolling() {
  if (poll || !isBrowser) return;
  poll = setInterval(() => {
    if (document.visibilityState === "visible" && state.session && !inFlight) void refresh();
  }, 4000);
}
function stopPolling() {
  if (poll) clearInterval(poll);
  poll = null;
}

let inFlight = 0;
/** Send a change to the server and adopt the result. */
async function send(body: Record<string, unknown>) {
  inFlight++;
  try {
    const reply = await call(body);
    if (reply.snapshot) adopt(reply);
    else set({ lastResult: reply.result }, false);
    return reply;
  } finally {
    inFlight--;
  }
}

function emit() {
  for (const l of listeners) l();
}

function set(patch: Partial<MilePayState>, _persist = true) {
  state = { ...state, ...patch, clock: Date.now() };
  emit();
}

/** Predict a change on a copy of your rows (copy-on-write keeps React snapshots immutable). */
function mutate<T>(fn: (db: MilePayDB) => T): T {
  start();
  const db = structuredClone(state.db);
  const result = fn(db);
  set({ db });
  return result;
}

/* ------------------------------------------------- useSyncExternalStore */

export function subscribe(listener: () => void): () => void {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): MilePayState {
  start();
  return state;
}

export function getServerSnapshot(): MilePayState {
  return SERVER_STATE;
}

/* ===================================================================== API */

/**
 * Call the engine as the current session (or `session`), persist, and notify.
 * Same contract as the prototype: `{ ok, status, code, note, data }`; errors are 401/403/404/409/422/423.
 */
export function api<T = unknown>(method: HttpMethod, path: string, body?: Record<string, unknown>, session?: Session | null): ApiResult<T> {
  start();
  const s = session === undefined ? state.session : session;
  const result = mutate((db) => runApi(db, method, path, body, s, liveContext)) as ApiResult<T>;
  state = { ...state, lastResult: result };
  emit();
  // The server re-runs it as the verified user and has the final say.
  if (method !== "GET" || path === "/ledger/verify") void send({ op: "api", method, path, body });
  return result;
}

/** Run the engine locally only (the server call is made separately). */
function predict<T>(method: HttpMethod, path: string, body: Record<string, unknown>, session: Session): ApiResult<T> {
  return mutate((db) => runApi(db, method, path, body, session, liveContext)) as ApiResult<T>;
}

/** Typed shortcuts for the common calls. Each one goes through `api()` and its rules. */
export const actions = {
  fund: (milestoneId: string) => api("POST", `/milestones/${milestoneId}/fund`),
  submit: (milestoneId: string, deliverable?: Partial<Deliverable>) => api("POST", `/milestones/${milestoneId}/submit`, { deliverable }),
  approve: (milestoneId: string) => api("POST", `/milestones/${milestoneId}/approve`),
  requestRevision: (milestoneId: string, note: string) => api("POST", `/milestones/${milestoneId}/revision`, { note }),
  dispute: (milestoneId: string, note: string) => api("POST", `/milestones/${milestoneId}/dispute`, { note }),
  quoteChange: (changeRequestId: string, amount: number, opts: { title?: string; due?: string } = {}) =>
    api("POST", `/change-requests/${changeRequestId}/quote`, { amount, ...opts }),
  /** Client turns a quoted change request down (accepting it = `fund(cr.newMilestone)`). */
  declineChange: (changeRequestId: string) => api("POST", `/change-requests/${changeRequestId}/decline`),
  createContract: (body: {
    otherName: string;
    otherEmail: string;
    /** Client's country (freelancer side only). */
    country?: string;
    title?: string;
    revisions?: number;
    workType?: string;
    pseb?: string;
    milestones: { title: string; amount: number; due?: string }[];
  }) => api<Contract>("POST", "/contracts", body),
  acceptContract: (contractId: string) => api<Contract>("POST", `/contracts/${contractId}/accept`),
  declineContract: (contractId: string, note?: string) => api<Contract>("POST", `/contracts/${contractId}/decline`, note ? { note } : undefined),
  requestContractChanges: (contractId: string, note: string) => api<Contract>("POST", `/contracts/${contractId}/request-changes`, { note }),
  /** Try to edit the log: always refused (403 insert_only). */
  tamperLedger: () => api("POST", "/ledger/tamper"),
  verifyLedger: () => api("GET", "/ledger/verify"),
  /** Demo: edit a row bypassing the trigger, so "Chain intact" turns into "Chain broken". */
  corruptLedger: () =>
    mutate((db) => {
      corruptDirectly(db, liveContext);
      (db as MilePayDB & { corrupted?: boolean }).corrupted = true; // local only: the next sync heals it
    }),
};

/* ================================================================ session */

function authResult(): AuthResult {
  const u = state.session ? state.db.users[state.session.user] : null;
  return u ? { ok: true, user: u } : { ok: false, note: "Couldn't load your account. Try again." };
}

/** Sign in with email and password (Supabase Auth), then load your rows from the server. */
export async function signIn(email: string, password: string): Promise<AuthResult> {
  start();
  const { error } = await supabase().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) return { ok: false, note: /invalid login/i.test(error.message) ? "Wrong email or password" : error.message };
  let reply = await call({ op: "state" });
  if (reply.snapshot && !reply.snapshot.session) reply = await call({ op: "signup" }); // account created but never finished
  if (!reply.snapshot) return { ok: false, note: reply.result.note || "Couldn't reach the server" };
  adopt(reply, true);
  return authResult();
}

/** Continue with Google (Supabase OAuth). New accounts get `role`; the page reloads signed in. */
export async function signInWithGoogle(role?: Role): Promise<{ note: string }> {
  const back = new URL("/signin", window.location.origin);
  back.searchParams.set("oauth", "1");
  if (role) back.searchParams.set("role", role);
  const next = new URLSearchParams(window.location.search).get("next");
  if (next) back.searchParams.set("next", next);
  const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: back.toString() } });
  return { note: error ? error.message : "" }; // on success the browser is already leaving for Google
}

/** Sign in as a demo account (the demo buttons, "Switch demo account"). */
export async function signInAs(userId: string): Promise<AuthResult> {
  const acct = DEMO_ACCOUNTS.find((a) => a.id === userId);
  if (!acct) return { ok: false, note: "No such account" };
  return signIn(acct.email, DEMO_PASSWORD);
}

export async function signOut() {
  stopPolling();
  set({ session: null, db: emptyDb(), lastResult: null }, false);
  await supabase().auth.signOut();
}

/** Create a client or freelancer account (Supabase Auth) and sign in. The new user starts onboarding. */
export async function signUp(input: { name: string; email: string; password: string; role: Role; country?: User["country"] }): Promise<AuthResult> {
  start();
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) return { ok: false, note: "Add your name or company name" };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, note: "Add a valid email" };
  if ((input.password || "").length < 8) return { ok: false, note: "Use at least 8 characters for your password" };
  const created = await fetch("/api/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password: input.password, role: input.role, country: input.country ?? "PK" }),
  })
    .then((r) => r.json() as Promise<{ ok: boolean; note?: string }>)
    .catch(() => ({ ok: false, note: "Can't reach the server. Check your connection." }));
  if (!created.ok) return { ok: false, note: created.note || "Couldn't create the account" };
  const { error } = await supabase().auth.signInWithPassword({ email, password: input.password });
  if (error) return { ok: false, note: error.message };
  const reply = await call({ op: "signup", name, role: input.role, country: input.country });
  if (!reply.result.ok || !reply.snapshot?.session) {
    return { ok: false, note: reply.result.note || "Couldn't create your account" };
  }
  adopt(reply, true);
  return authResult();
}

/** The signed-in user, read outside React. */
export function currentUser(): User | null {
  start();
  return state.session ? state.db.users[state.session.user] ?? null : null;
}

/** Replace the database with fresh demo data. Keeps the session if that user still exists. */
export async function resetDemo() {
  start();
  return send({ op: "reset" });
}

/* ============================================================ profile / onboarding */

/** Update the signed-in user's profile fields. */
export function updateProfile(patch: Partial<Omit<User, "id" | "role" | "email">>) {
  const s = state.session;
  if (!s) return;
  mutate((db) => {
    const u = db.users[s.user];
    if (u) Object.assign(u, patch);
  });
  void send({ op: "profile", patch });
}

/**
 * Save onboarding progress for the signed-in user (merged; call it on every step change).
 * `data` is shallow-merged into the draft's data.
 */
export function saveOnboardingDraft<R extends Role>(
  patch: { step?: number; data?: Partial<R extends "freelancer" ? FreelancerOnboarding : ClientOnboarding> },
) {
  const s = state.session;
  if (!s || (s.role !== "client" && s.role !== "freelancer")) return;
  const role = s.role;
  mutate((db) => {
    const prev = db.drafts[s.user] as OnboardingDraft | undefined;
    db.drafts[s.user] = {
      role,
      step: patch.step ?? prev?.step ?? 0,
      data: { ...(prev?.data ?? {}), ...(patch.data ?? {}) },
      updatedAt: liveContext.now(),
    };
  });
  void send({ op: "draft", step: patch.step, data: patch.data });
}

/** Finish onboarding: apply profile fields, mark the user onboarded and drop the draft. */
export function completeOnboarding(profile: Partial<Omit<User, "id" | "role" | "email">> = {}) {
  const s = state.session;
  if (!s) return;
  mutate((db) => {
    const u = db.users[s.user];
    if (!u) return;
    Object.assign(u, profile, { onboarded: true });
    delete db.drafts[s.user];
  });
  void send({ op: "complete", profile });
}

/** The demo freelancer and the example brief for each kind of work (sample invitations). */
const SAMPLE_INVITES: Record<WorkType, { from: string; title: string; milestones: [string, number, number][] }> = {
  developer: { from: "ba", title: "Store rebuild", milestones: [["Checkout on staging", 120_000, 10], ["Production handover", 180_000, 24]] },
  designer: { from: "ak", title: "Website redesign", milestones: [["Wireframes and user flows", 80_000, 10], ["Detailed screens", 150_000, 24]] },
  writer: { from: "hs", title: "Blog and website copy", milestones: [["Five blog articles", 60_000, 10], ["Website copy", 90_000, 24]] },
  video: { from: "es", title: "Launch video", milestones: [["First cut of the launch video", 90_000, 10], ["Short clips for social", 70_000, 24]] },
  marketer: { from: "fq", title: "Ad campaign", milestones: [["Campaign setup and creatives", 70_000, 10], ["First month report", 110_000, 38]] },
  photographer: { from: "ma", title: "Product photos", milestones: [["Product shoot, 40 photos", 75_000, 10], ["Edited full size gallery", 55_000, 24]] },
};

/**
 * "Try a sample invitation" for a new client: the demo freelancer who does `type` (default: the
 * client's first "hires for" pick) sends the signed-in client a pending contract for that kind of
 * work, through the real engine.
 */
export function createDemoInvitation(type?: WorkType): ApiResult<Contract> {
  start();
  const me = currentUser();
  const workType: WorkType = type && type in SAMPLE_INVITES ? type : me?.hiresFor?.[0] ?? "designer";
  const sample = SAMPLE_INVITES[workType];
  const from = state.db.users[sample.from];
  if (!me || me.role !== "client" || !from) return { ok: false, status: 400, code: "invalid_input", note: "Sign in as a client first" };
  const due = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  void send({ op: "demoInvite", type: workType });
  return predict<Contract>(
    "POST",
    "/contracts",
    {
      otherName: me.name,
      otherEmail: me.email,
      country: me.country,
      title: sample.title,
      workType,
      revisions: 2,
      milestones: sample.milestones.map(([title, amount, days]) => ({ title, amount, due: due(days) })),
    },
    { user: from.id, role: "freelancer" },
  );
}

/** Mark the signed-in user's inbox as read up to now. */
export function markInboxRead() {
  const s = state.session;
  if (!s) return;
  mutate((db) => {
    db.inboxReadAt[s.user] = liveContext.now();
  });
  void send({ op: "inboxRead" });
}

/** Open Polar checkout for MilePay Pro (the server creates it for the signed-in user). */
export async function startProCheckout(): Promise<{ ok: boolean; note?: string }> {
  const { accessToken } = await import("./remote");
  const token = await accessToken();
  if (!token) return { ok: false, note: "Sign in first" };
  type Reply = { ok: boolean; url?: string; note?: string };
  const r: Reply = await fetch("/api/polar/checkout", { method: "POST", headers: { Authorization: `Bearer ${token}` } })
    .then((x) => x.json() as Promise<Reply>)
    .catch((): Reply => ({ ok: false, note: "Can't reach the server" }));
  if (r.ok && r.url) window.location.assign(r.url);
  return r;
}
