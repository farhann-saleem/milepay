// Content for "Try to cheat. The server says no.": the attacks you can pick and how the server refuses
// each one. Requests, codes and messages follow the prototype's server (public/demo/server.js) and
// the API routes in MILEPAY_CONTEXT.md; milestone ids and amounts are the seeded demo data.

export type AttackId = "release" | "skip" | "peek" | "tamper";

/** 16x16 stroke icon drawn on each attack's key. */
export const attacks: Record<AttackId, { name: string; icon: string }> = {
  release: {
    name: "Release before approval",
    icon: "M2 4.5h12a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-.5.5H2a.5.5 0 0 1-.5-.5V5a.5.5 0 0 1 .5-.5ZM8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM4 6.5v3M12 6.5v3",
  },
  skip: { name: "Skip a step", icon: "M3 3.5v9l6-4.5-6-4.5ZM12.5 3.5v9" },
  peek: {
    name: "Open another client's contract",
    icon: "M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8ZM8 9.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z",
  },
  tamper: { name: "Edit the ledger", icon: "m10 3 3 3-7.5 7.5h-3v-3L10 3Z" },
};

/** Picker order: the first half sits left of the MilePay tile, the rest right of it. */
export const allAttacks = Object.keys(attacks) as AttackId[];

export type Story = {
  /** Who is signed in while trying it. */
  session: string;
  /** What gets typed: the attempted request. */
  prompt: string;
  /** Status line while the request is in flight. */
  search: string;
  /** Status line while the checks run. */
  found: string;
  /** Checks the request passes through, in order. */
  checks: string[];
  /** The check that refuses it. */
  fail: string;
  /** The refusal. */
  status: number;
  code: string;
  message: string;
  /** Status line once refused. */
  refused: string;
  /** The milestone (or row) it targeted, as it stands afterwards. */
  target: { id: string; amount: string; title: string; parties: string; state: string };
  /** What the activity log records. */
  log: string;
  /** Request and response for the code tabs. */
  request: string;
  response: string;
};

export const stories: Record<AttackId, Story> = {
  release: {
    session: "Client · Northwind Media",
    prompt: "POST /milestones/m2/release",
    search: "Sending it before the final cut is approved",
    found: "Running the server's checks",
    checks: ["Auth session", "Role guard", "State machine"],
    fail: "Role guard",
    status: 403,
    code: "forbidden_role",
    message: "Only the system releases money, and only after approval.",
    refused: "Refused. The money didn't move.",
    target: {
      id: "#0042",
      amount: "PKR 150,000",
      title: "M2 · Final cut, colour, captions",
      parties: "Northwind Media × EditSide Studio",
      state: "Still Submitted",
    },
    log: "403 at the role guard",
    request: `# Signed in as the client. M2 is SUBMITTED, not approved.
POST /milestones/m2/release
Authorization: Bearer <client session>`,
    response: `HTTP/1.1 403 Forbidden
{ "error": "forbidden_role", "guard": "role",
  "message": "Only the system releases money",
  "logged": true }`,
  },
  skip: {
    session: "Freelancer · EditSide Studio",
    prompt: "POST /milestones/m8/submit",
    search: "Submitting work nobody has funded yet",
    found: "Running the server's checks",
    checks: ["Auth session", "Role guard", "State machine"],
    fail: "State machine",
    status: 409,
    code: "illegal_transition",
    message: "State is DRAFT, submit needs FUNDED.",
    refused: "Refused. The step can't be skipped.",
    target: {
      id: "#0045",
      amount: "PKR 120,000",
      title: "M1 · Brand film, rough cut",
      parties: "Karachi Threads × EditSide Studio",
      state: "Still Draft",
    },
    log: "409 at the state machine",
    request: `# Signed in as the freelancer. M8 is still a DRAFT.
POST /milestones/m8/submit
Authorization: Bearer <freelancer session>`,
    response: `HTTP/1.1 409 Conflict
{ "error": "illegal_transition", "guard": "state",
  "message": "State is DRAFT, submit needs FUNDED",
  "logged": true }`,
  },
  peek: {
    session: "Client · Northwind Media",
    prompt: "GET /milestones/m4",
    search: "Asking for Lumen Studios' milestone",
    found: "Running the server's checks",
    checks: ["Auth session", "Role guard", "Access control"],
    fail: "Access control",
    status: 404,
    code: "not_found",
    message: "Access rules hid this contract.",
    refused: "Refused. To you, it doesn't exist.",
    target: {
      id: "M4",
      amount: "Hidden",
      title: "Another client's contract",
      parties: "Only its client and freelancer can see it",
      state: "Not visible",
    },
    log: "404 at access control",
    request: `# Signed in as Northwind. M4 belongs to Lumen Studios.
GET /milestones/m4
Authorization: Bearer <client session>`,
    response: `HTTP/1.1 404 Not Found
{ "error": "not_found", "guard": "access",
  "message": "Access rules hid this contract",
  "logged": true }`,
  },
  tamper: {
    session: "Direct edit · transaction log",
    prompt: "UPDATE ledger_entries SET amount_pkr = 0 WHERE id = 5",
    search: "Rewriting an entry after the fact",
    found: "Running the log's checks",
    checks: ["Write access", "Log nobody can edit", "Hash chain"],
    fail: "Log nobody can edit",
    status: 403,
    code: "insert_only",
    message: "Trigger refused the edit: the ledger only accepts new rows.",
    refused: "Refused. The entry is unchanged.",
    target: {
      id: "#5",
      amount: "Entry",
      title: "M2 · final cut v3 submitted",
      parties: "Hash 9f3c…a1e2, chained to #4",
      state: "Unchanged",
    },
    log: "403 at the log nobody can edit",
    request: `# Change an amount after the fact.
UPDATE ledger_entries
SET amount_pkr = 0 WHERE id = 5;`,
    response: `ERROR 403 insert_only
{ "message": "Trigger refused the edit",
  "chain": "intact", "logged": true }`,
  },
};

/** The allowed moves; anything else is refused and logged. */
export const rules = `draft → funded → submitted → approved → released
fund: client         submit: freelancer
approve: client      release: system only
# Any other jump is refused and logged`;

export const connect = {
  title: "What the server saw",
  subtitle: "The same checks run on every request.",
};
