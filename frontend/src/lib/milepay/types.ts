// MilePay data model. Everything the engine stores in localStorage is described here.
// Ids are short strings ("es", "c42", "m2"); dates are ISO strings; money is whole PKR.

/** The two people who use MilePay. */
export type Role = "client" | "freelancer";
/** Who can act in the engine: a person, the system (automatic release) or an admin. */
export type ActorRole = Role | "system" | "admin";

/** A freelancer's profession. Decides what gets delivered and how it is previewed. */
export type WorkType = "developer" | "designer" | "writer" | "video" | "marketer" | "photographer";

/** The 5 states every milestone moves through. A dispute is a flag on top, not a 6th state. */
export type MilestoneState = "draft" | "funded" | "submitted" | "approved" | "released";

/**
 * How a release is taxed (server-calculated, never sent by the browser):
 * - `export`: client abroad + freelancer PSEB-registered → 0.25% final tax.
 * - `export_unregistered`: client abroad, freelancer NOT PSEB-registered → example rate set by admin.
 * - `domestic`: client in Pakistan → sales tax + withholding at example rates set by admin.
 */
export type IncomeType = "export" | "export_unregistered" | "domestic";

export type CountryCode = "PK" | "US" | "GB" | "AE" | "DE" | "CA" | "AU" | "SA" | "NL" | "SG";

export type PayoutMethod = "bank" | "payoneer" | "jazzcash";

/** Where a freelancer finds clients (icons in /public/milepay/logos, plus a few drawn ones). */
export type Platform =
  | "upwork"
  | "fiverr"
  | "linkedin"
  | "instagram"
  | "whatsapp"
  | "behance"
  | "dribbble"
  | "github"
  | "youtube"
  | "facebook"
  | "x"
  | "tiktok";

/** A person shown with a face: a client contact or an agency team member. */
export interface Person {
  name: string;
  /** Job title, e.g. "Head of video". */
  title?: string;
  avatar?: string;
}

export interface User {
  id: string;
  /** MilePay subscription, set only by the signed Polar webhook. */
  plan?: "free" | "pro";
  name: string;
  email: string;
  role: Role;
  country: CountryCode;
  city?: string;
  /** False until the onboarding flow is finished. Demo accounts are already onboarded. */
  onboarded: boolean;
  /** Created by someone else's contract invite and not signed in yet. */
  invited?: boolean;
  /** One of the seeded demo accounts. */
  demo?: boolean;
  createdAt: string;
  /** Photo (512×512 WebP under /milepay/avatars). Optional: <Avatar> falls back to initials. */
  avatar?: string;
  /** The person you deal with at a company (clients, agencies): shown next to the company name. */
  contact?: Person;
  // ---- freelancer profile ----
  workType?: WorkType;
  /** 1 = solo; more = micro-agency with a team. */
  teamSize?: number;
  /** Team members of a micro-agency (the lead first). */
  team?: Person[];
  /** PSEB registration number; empty or missing = not registered. */
  pseb?: string;
  platforms?: Platform[];
  payout?: PayoutMethod;
  // ---- client profile ----
  /** What the client hires for. */
  hiresFor?: WorkType[];
}

export type ContractStatus = "pending" | "active" | "declined";

export interface Contract {
  id: string;
  /** Human contract number, e.g. "0042". */
  no: string;
  client: string;
  freelancer: string;
  /** The client's country; decides export vs domestic together with the freelancer's PSEB status. */
  country: CountryCode;
  type: IncomeType;
  workType: WorkType;
  /** Revisions included per milestone. */
  revisions: number;
  title: string;
  status: ContractStatus;
  /** User id of the side that proposed it; the OTHER side has to accept. */
  createdBy: string;
  createdAt: string;
  /** Set when the invited side asked for changes instead of accepting. */
  changeNote?: string;
}

/** What was submitted for a milestone, by work type (see WORK_TYPES for the preview rules). */
export type Deliverable = (
  | { kind: "developer"; repo: string; branch: string; stagingUrl: string; notes: string }
  | { kind: "designer"; file: string; exports: string[] }
  | { kind: "writer"; document: string; words: number; excerpt: string }
  | { kind: "video"; file: string; duration: string }
  | { kind: "marketer"; report: string; creatives: string[]; summary: string }
  | { kind: "photographer"; gallery: string; photos: number }
) & {
  /** Optional link to the real work (Drive, Dropbox, YouTube unlisted, Figma…). The client gets it only after release. */
  link?: string;
};

export interface Milestone {
  id: string;
  contract: string;
  /** Position inside its contract (M1, M2…). */
  n: number;
  title: string;
  amount: number;
  state: MilestoneState;
  /** Revisions used so far. */
  rev: number;
  /** Submitted versions so far. */
  version: number;
  /** Due date (YYYY-MM-DD). */
  due?: string;
  disputed?: boolean;
  disputeNote?: string;
  disputedBy?: string;
  disputedAt?: string;
  fundedAt?: string;
  submittedAt?: string;
  releasedAt?: string;
  /** Latest submission. */
  deliverable?: Deliverable;
  /** Change request this milestone was quoted from. */
  fromCr?: string;
}

/** `declined`: the client turned the quote down (its drafted milestone is removed). */
export type ChangeRequestStatus = "awaiting_quote" | "quoted" | "declined";

export interface ChangeRequest {
  id: string;
  milestone: string;
  note: string;
  status: ChangeRequestStatus;
  /** Why the revision became a paid change request. */
  reason: "new_scope" | "no_revisions_left";
  at: string;
  amount?: number;
  /** Draft milestone created by the quote. */
  newMilestone?: string;
  /** When the client declined the quote. */
  declinedAt?: string;
}

export interface TaxLine {
  key: string;
  label: string;
  rate: number;
  amount: number;
}

export interface TaxBreakdown {
  type: IncomeType;
  gross: number;
  lines: TaxLine[];
  tax: number;
  net: number;
}

export interface TaxRecord extends TaxBreakdown {
  milestone: string;
  at: string;
  /** Ledger entry id of the release. */
  entry: number;
}

export type LedgerEvent =
  | "created"
  | "funded"
  | "submitted"
  | "revision_requested"
  | "approved"
  | "released"
  | "terms_accepted"
  | "terms_declined"
  | "terms_changes_requested"
  | "dispute_raised"
  | "dispute_resolved"
  | "change_request_opened"
  | "change_request_quoted"
  | "change_request_declined";

/** One row of the insert-only, hash-chained activity log. */
export interface LedgerEntry {
  id: number;
  milestone: string;
  event: LedgerEvent;
  /** User id, "system" or "admin". */
  actor: string;
  amount: number;
  data: Record<string, unknown>;
  at: string;
  /** Hash of the previous entry (64 zeros for the first). */
  prev: string;
  hash: string;
}

/** One API call, as shown on a live request feed. `stop` indexes NODES (where it was decided). */
export interface RequestLogEntry {
  id: number;
  at: string;
  actor: string;
  method: string;
  path: string;
  status: number;
  code: string;
  stop: number;
  ms: number;
  note: string;
}

export interface Session {
  user: string;
  role: ActorRole;
}

/** Per-user onboarding progress, saved step by step (see OnboardingDraft*). */
export interface OnboardingDraft<T = FreelancerOnboarding | ClientOnboarding> {
  role: Role;
  /** 0-based index into ONBOARDING_STEPS[role]. */
  step: number;
  data: Partial<T>;
  updatedAt: string;
}

export interface DraftMilestone {
  title: string;
  amount: number;
  due: string;
}

export interface FreelancerOnboarding {
  name: string;
  mode: "solo" | "agency";
  teamSize: number;
  workType: WorkType;
  /**
   * Set when the freelancer picked "Other" on the work-type chooser: their own words
   * ("Voice-over artist"). `workType` then holds the closest delivery format, which decides
   * how their work is previewed and unlocked.
   */
  workTypeOther: string;
  city: string;
  platforms: Platform[];
  psebRegistered: boolean;
  psebNo: string;
  payout: PayoutMethod;
  contract: {
    clientName: string;
    clientEmail: string;
    country: CountryCode;
    title: string;
    revisions: number;
    milestones: DraftMilestone[];
  };
  /** Set once the first contract was created. */
  contractId: string;
}

export interface ClientOnboarding {
  company: string;
  country: CountryCode;
  hiresFor: WorkType[];
  /** The pending contract shown on the "Your invitation" step. */
  contractId: string;
  accepted: boolean;
  changesNote: string;
  fundedMilestoneId: string;
}

/** Everything persisted under STORAGE_KEY. */
export interface MilePayDB {
  version: number;
  /** When this data set was seeded (the demo timeline is relative to it). */
  seededAt: string;
  users: Record<string, User>;
  contracts: Contract[];
  milestones: Milestone[];
  changeRequests: ChangeRequest[];
  taxRecords: TaxRecord[];
  ledger: LedgerEntry[];
  requests: RequestLogEntry[];
  /** Onboarding drafts by user id. */
  drafts: Record<string, OnboardingDraft>;
  /** Inbox "read up to" timestamps by user id. */
  inboxReadAt: Record<string, string>;
  /** Id counter. */
  seq: number;
  /** Next contract number. */
  nextNo: number;
  /** Set by the server on every snapshot: the full-chain check (your rows alone are not contiguous). */
  serverChain?: { ok: true; count: number; last: string } | { ok: false; count: number; brokenAt: number };
  /** The same check recomputed inside Postgres over the insert-only mp_ledger table. */
  dbChain?: { ok: boolean; count: number; brokenAt?: number } | null;
  /** Demo only: this tab edited a row behind the trigger. */
  corrupted?: boolean;
}

/** Result of every engine call (same shape as the prototype). */
export interface ApiResult<T = unknown> {
  ok: boolean;
  status: number;
  code: string;
  note: string;
  data?: T;
}

export type HttpMethod = "GET" | "POST";
