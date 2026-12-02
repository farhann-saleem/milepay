// Rules and reference tables. Plain data: safe to import from server and client code.
import type {
  ActorRole,
  CountryCode,
  IncomeType,
  MilestoneState,
  PayoutMethod,
  Platform,
  Role,
  WorkType,
} from "./types";

/** localStorage key for the whole database (new key; the /demo prototype uses `milepay-demo-v2`). */
export const STORAGE_KEY = "milepay-app-v1";
/** sessionStorage key for this tab's session (so two tabs can be signed in as both sides). */
export const SESSION_KEY = "milepay-app-session";
/** localStorage key for the last session, so a new tab starts signed in. */
export const LAST_SESSION_KEY = "milepay-app-last-session";
/** Bump when the seed or the DB shape changes: stored data with another version is reseeded. */
export const DB_VERSION = 8;

export const ZERO_HASH = "0".repeat(64);

export const STATES: readonly MilestoneState[] = ["draft", "funded", "submitted", "approved", "released"];

export const STATE_LABEL: Record<MilestoneState, string> = {
  draft: "Draft",
  funded: "Funded",
  submitted: "Submitted",
  approved: "Approved",
  released: "Released",
};

/** One plain sentence per state, for tooltips and steppers. */
export const STATE_HINT: Record<MilestoneState, string> = {
  draft: "Scope, price and revisions agreed. Waiting for the client to fund.",
  funded: "Money recorded in escrow. Work can start.",
  submitted: "Work delivered. The client sees a protected preview.",
  approved: "The client approved the work.",
  released: "Money released to the freelancer. The original is unlocked.",
};

export type MilestoneAction = "fund" | "submit" | "approve" | "revision" | "release";

/** The only state moves the engine accepts, and who may make them. */
export const RULES: Record<MilestoneAction, { from: MilestoneState; to: MilestoneState; role: ActorRole }> = {
  fund: { from: "draft", to: "funded", role: "client" },
  submit: { from: "funded", to: "submitted", role: "freelancer" },
  approve: { from: "submitted", to: "approved", role: "client" },
  revision: { from: "submitted", to: "funded", role: "client" },
  release: { from: "approved", to: "released", role: "system" },
};

/**
 * Tax rates by income type. Only the PSEB 0.25% export rate comes from the hackathon brief;
 * the others are EXAMPLES until verified, and an admin sets them.
 */
export const TAX_RATES: Record<IncomeType, { key: string; label: string; rate: number }[]> = {
  export: [{ key: "pseb", label: "PSEB final tax", rate: 0.0025 }],
  export_unregistered: [{ key: "export", label: "Export tax, not registered with PSEB (example)", rate: 0.01 }],
  domestic: [
    { key: "sales", label: "Sales tax on services (example)", rate: 0.1 },
    { key: "wht", label: "Withholding (example)", rate: 0.06 },
  ],
};

export const INCOME_TYPE_LABEL: Record<IncomeType, string> = {
  export: "Export",
  export_unregistered: "Export, not PSEB",
  domestic: "Domestic",
};

/** Words that usually mean "new work", not a revision (rule-based; an AI check can replace it). */
export const SCOPE_WORDS = [
  "also add",
  "add a",
  "add an",
  "another",
  "extra",
  "additional",
  "new video",
  "new version for",
  "trailer",
  "teaser",
  "more clips",
  "one more",
  "as well",
  "plus a",
  "separate",
  "new page",
  "new screen",
  "new feature",
];

/** Request path nodes, in order. RequestLogEntry.stop indexes this. */
export const NODES = ["Browser", "Auth session", "Role guard", "Access check", "State machine", "Tax function", "Ledger"];

export const ROLE_LABEL: Record<Role, string> = { client: "Client", freelancer: "Freelancer" };

export interface WorkTypeInfo {
  label: string;
  /** Person noun: "Developer", "Video editor"… */
  person: string;
  /** What's submitted. */
  submitted: string;
  /** What the client sees before release. */
  preview: string;
  /** What unlocks on release. */
  unlocks: string;
}

/** The deliverable model per profession (the brief's table). The rule is the same for all. */
export const WORK_TYPES: Record<WorkType, WorkTypeInfo> = {
  developer: {
    label: "Development",
    person: "Developer",
    submitted: "Repo/branch, staging URL and release notes",
    preview: "Staging link with a \"MilePay · not approved yet\" banner and a repo you can view but not change",
    unlocks: "Repo transfer and production handover",
  },
  designer: {
    label: "Design",
    person: "Designer",
    submitted: "Figma file and exports",
    preview: "Small watermarked exports",
    unlocks: "Source file and full size exports",
  },
  writer: {
    label: "Writing & translation",
    person: "Writer / translator",
    submitted: "Document",
    preview: "First part readable, the rest blurred, with a watermark",
    unlocks: "Full .docx / .pdf",
  },
  video: {
    label: "Video editing",
    person: "Video editor",
    submitted: "Video file",
    preview: "Watermarked preview player",
    unlocks: "Clean master file",
  },
  marketer: {
    label: "Marketing",
    person: "Marketer",
    submitted: "Campaign report and creatives",
    preview: "Watermarked creatives, summary only",
    unlocks: "Full report and source creatives",
  },
  photographer: {
    label: "Photography",
    person: "Photographer",
    submitted: "Gallery",
    preview: "Small watermarked gallery",
    unlocks: "Full size gallery",
  },
};

export const WORK_TYPE_KEYS = Object.keys(WORK_TYPES) as WorkType[];

export const COUNTRIES: Record<CountryCode, { name: string; flag: string }> = {
  PK: { name: "Pakistan", flag: "🇵🇰" },
  US: { name: "United States", flag: "🇺🇸" },
  GB: { name: "United Kingdom", flag: "🇬🇧" },
  AE: { name: "United Arab Emirates", flag: "🇦🇪" },
  DE: { name: "Germany", flag: "🇩🇪" },
  CA: { name: "Canada", flag: "🇨🇦" },
  AU: { name: "Australia", flag: "🇦🇺" },
  SA: { name: "Saudi Arabia", flag: "🇸🇦" },
  NL: { name: "Netherlands", flag: "🇳🇱" },
  SG: { name: "Singapore", flag: "🇸🇬" },
};

export const COUNTRY_CODES = Object.keys(COUNTRIES) as CountryCode[];

export const PAYOUT_METHODS: Record<PayoutMethod, { label: string; hint: string }> = {
  bank: { label: "Bank transfer", hint: "Any Pakistani bank account (IBAN)" },
  payoneer: { label: "Payoneer", hint: "Withdraw to your Payoneer balance" },
  jazzcash: { label: "JazzCash", hint: "Mobile wallet" },
};

/**
 * Platforms, with the icon to draw. `icon` is a file in /public/milepay/logos, or null for the
 * ones that have no file (draw a monogram).
 */
export const PLATFORMS: Record<Platform, { label: string; icon: string | null }> = {
  upwork: { label: "Upwork", icon: null },
  fiverr: { label: "Fiverr", icon: null },
  linkedin: { label: "LinkedIn", icon: "/milepay/logos/linkedin.svg" },
  instagram: { label: "Instagram", icon: "/milepay/logos/instagram.svg" },
  whatsapp: { label: "WhatsApp", icon: "/milepay/logos/whatsapp.svg" },
  behance: { label: "Behance", icon: "/milepay/logos/behance.svg" },
  dribbble: { label: "Dribbble", icon: "/milepay/logos/dribbble.svg" },
  github: { label: "GitHub", icon: "/milepay/logos/github.svg" },
  youtube: { label: "YouTube", icon: "/milepay/logos/youtube.svg" },
  facebook: { label: "Facebook", icon: "/milepay/logos/facebook.svg" },
  x: { label: "X", icon: "/milepay/logos/x.svg" },
  tiktok: { label: "TikTok", icon: "/milepay/logos/tiktok.svg" },
};

export const PLATFORM_KEYS = Object.keys(PLATFORMS) as Platform[];

/** Onboarding step titles. The shell header and the onboarding pages both read these. */
export const ONBOARDING_STEPS: Record<Role, readonly string[]> = {
  // Labels fit both paths: starting alone (create and invite) or arriving from an invitation.
  freelancer: ["You", "Tax", "Your client", "Done"],
  client: ["Your company", "Your freelancer", "First milestone"],
};

/** Example used by the tax explainer on onboarding and the homepage. */
export const TAX_EXAMPLE_AMOUNT = 150_000;
