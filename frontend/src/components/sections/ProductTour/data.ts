// Content and timings for the product tour (the macOS desktop scene under the hero).
// Every name and number is MilePay's demo data (contract #0042, EditSide Studio × Northwind Media).
import {
  CircleCheckIcon,
  FilePenIcon,
  HistoryIcon,
  HouseIcon,
  LockIcon,
  PlusIcon,
  SearchIcon,
  TextAlignStartIcon,
  UploadIcon,
  type Icon,
} from "./icons";
import type { CompanyKey, PersonKey } from "@/components/ui/People";

/* ------------------------------------------------------------------ scenes */

/** The scenes the tour cycles through, in order. */
export const SCENES = ["milestone", "lifecycle", "dashboard", "ledger"] as const;
export type SceneId = (typeof SCENES)[number];

/** Whose screen each scene is, shown under the desktop. */
export const SCENE_LABELS: Record<SceneId, { who: string; what: string }> = {
  milestone: { who: "Client view", what: "the client approves, the money is released" },
  lifecycle: { who: "Shared log", what: "both sides see every step" },
  dashboard: { who: "Freelancer view", what: "the freelancer submits the work" },
  ledger: { who: "Freelancer view", what: "tax on every payment" },
};
export type BrowserScene = Exclude<SceneId, "ledger">;

/** How long a scene lingers after its own animation finishes, before the next one (ms). */
export const SCENE_HOLD_MS: Record<SceneId, number> = {
  milestone: 2000,
  lifecycle: 1200,
  dashboard: 2000,
  ledger: 2600,
};

const MARK = "/milepay/tile.svg";

/** Browser tab + address bar shown for each Safari scene. */
export const BROWSER_TABS: Record<BrowserScene, { url: string; title: string; mark: string; mono?: boolean }> = {
  milestone: { url: "milepay.app/milestones/m2", title: "Final cut, colour, captions | MilePay", mark: MARK },
  lifecycle: { url: "milepay.app/milestones/m2/log", title: "Transaction log | MilePay", mark: MARK },
  dashboard: { url: "milepay.app/dashboard", title: "Overview | MilePay", mark: MARK },
};

export type TaskbarApp = "explorer" | "chrome" | "milepay";

/** The focused app per scene: its name in the macOS menu bar and its icon on the Windows taskbar. */
export const SCENE_APPS: Record<SceneId, { name: string; taskbar: TaskbarApp }> = {
  milestone: { name: "Safari", taskbar: "chrome" },
  lifecycle: { name: "Safari", taskbar: "chrome" },
  dashboard: { name: "Safari", taskbar: "chrome" },
  // The ledger opens as a Safari web app ("Add to Dock"), so the menu bar names the site.
  ledger: { name: "MilePay", taskbar: "milepay" },
};

/** Visible / hidden states for anything that cross-fades between scenes. */
export const SHOWN =
  "visible scale-100 opacity-100 blur-none transition-[opacity,filter,scale,visibility] delay-100 duration-[260ms] ease-out motion-reduce:transition-none";
export const HIDDEN =
  "invisible scale-[0.985] opacity-0 blur-[2px] transition-[opacity,filter,scale,visibility] duration-200 ease-in motion-reduce:transition-none";

/** Size of every app window on the desktop. */
export const WINDOW_SIZE =
  "w-[933px] h-[440px] win:min-h-[calc(440px+6rem)] max-desktop:w-[715px] max-desktop:h-[561px] max-tablet:w-full max-tablet:h-[606px]";

/* ------------------------------------------------------------- menu bar */

export const MENU_BAR = {
  menus: ["File", "Edit", "View", "Window", "Help"],
  title: "PKR 150,000 in escrow",
  clock: "Wed 2 Dec 9:55",
};

export const TASKBAR_APPS: { app: TaskbarApp; mark?: string; phone: boolean }[] = [
  { app: "explorer", phone: false },
  { app: "chrome", mark: "/system/chrome.svg", phone: true },
  { app: "milepay", mark: MARK, phone: true },
];

/* ---------------------------------------------- milestone page (scene 1) */

export const MILESTONE = {
  client: "Northwind Media",
  /** The client company's mark and its contact (Sara) on the milestone page. */
  company: "northwind" as CompanyKey,
  contact: "sara" as PersonKey,
  contractor: "EditSide Studio",
  contract: "Contract #0042",
  title: "Final cut, colour, captions",
  description: "EditSide Studio submitted final_cut_v3.mp4. PKR 150,000 is in escrow until you approve.",
  amount: "PKR 150,000",
  file: "final_cut_v3.mp4",
  length: "08:24",
  playhead: "03:12",
  preview: "/milepay/film/photographer-street-tall.webp",
  watermark: "MILEPAY · NOT APPROVED",
  income: "IT export, client in the US",
  revisions: "2 of 2 revisions used",
  tax: "PKR 375",
  taxLabel: "PSEB tax 0.25%",
  net: "PKR 149,625",
  entry: "#e41b",
};

/** The five milestone states (Released follows Approved straight away). */
export const STATES = [
  { id: "draft", label: "Draft", time: "18 Nov" },
  { id: "funded", label: "Funded", time: "26 Nov" },
  { id: "submitted", label: "Submitted", time: "1 Dec" },
  { id: "approved", label: "Approved", time: "2 Dec" },
  { id: "released", label: "Released", time: "2 Dec" },
] as const;
export type MilestoneState = (typeof STATES)[number]["id"];

/** The client's simulated visit: plays the preview, then approves. */
export const RELEASE_PHASES = ["idle", "toPlay", "pressPlay", "play", "toApprove", "pressApprove", "approve", "released"] as const;
export type ReleasePhase = (typeof RELEASE_PHASES)[number];
/** How long each phase lasts before the next one starts (ms). */
export const RELEASE_PHASE_MS: Record<ReleasePhase, number> = {
  idle: 400,
  toPlay: 720,
  pressPlay: 180,
  play: 620,
  toApprove: 720,
  pressApprove: 180,
  approve: 620,
  released: 2000,
};

/* ------------------------------------------- transaction log (scene 2) */

export const LOG_STEPS = ["rest", "draft", "funded", "submitted", "approved", "released", "sealed"] as const;
export const LOG_STEP_MS: Partial<Record<(typeof LOG_STEPS)[number], number>> = {
  draft: 400,
  funded: 1100,
  submitted: 1000,
  approved: 1000,
  released: 800,
  sealed: 500,
};

/** `actor` is whose photo the entry shows: one person, "both" (Sara and Hamza), or none for the system. */
export const LOG_ENTRIES: {
  state: MilestoneState;
  icon: Icon;
  title: string;
  who: string;
  actor?: PersonKey | "both";
  detail: string;
  hash: string;
}[] = [
  {
    state: "draft",
    icon: FilePenIcon,
    title: "Draft agreed",
    who: "Sara and Hamza · 18 Nov, 14:01",
    actor: "both",
    detail: "PKR 150,000, 2 revisions included",
    hash: "#a31f",
  },
  {
    state: "funded",
    icon: LockIcon,
    title: "Funded into escrow",
    who: "Sara at Northwind Media · 26 Nov, 14:15",
    actor: "sara",
    detail: "PKR 150,000 recorded in escrow",
    hash: "#53fc",
  },
  {
    state: "submitted",
    icon: UploadIcon,
    title: "Work submitted",
    who: "Hamza at EditSide Studio · 1 Dec, 10:42",
    actor: "hamza",
    detail: "final_cut_v3.mp4, watermarked preview",
    hash: "#d7a2",
  },
  {
    state: "approved",
    icon: CircleCheckIcon,
    title: "Approved",
    who: "Sara at Northwind Media · 2 Dec, 09:55",
    actor: "sara",
    detail: "Final cut accepted",
    hash: "#9b0e",
  },
  {
    state: "released",
    icon: LockIcon,
    title: "Released",
    who: "MilePay, on approval · 2 Dec, 09:55",
    detail: "PKR 149,625 to EditSide, PKR 375 tax",
    hash: "#e41b",
  },
];

/* ---------------------------------------- dashboard (scene 3) */

// The dashboard scene's versions, content and timings live in ./dashboard/.

/* --------------------------------------------- floating "Ask MilePay" panel */

export type Exchange = { title: string; ask: string; step: [Icon, string]; steps: number; answer: [string, string, string] };

/** The Ask MilePay panel in the corner (answers come from the FAQ) on the milestone scene. */
export const DESK_AGENTS: { scene: SceneId; name: string; exchange: Exchange }[] = [
  {
    scene: "milestone",
    name: "homeBooked",
    exchange: {
      title: "Ask MilePay",
      ask: "Can anyone edit the transaction log?",
      step: [SearchIcon, "Reading the FAQ"],
      steps: 1,
      answer: [
        "No. ",
        "Entries are written once.",
        " Each one carries the fingerprint of the one before it, so changing any row breaks the chain.",
      ],
    },
  },
];

/** When the assistant's turns appear after it opens (ms, cumulative 400 / 1500 / 3100). */
export const AGENT_TURN_GAPS = [400, 1100, 1600];

/* ------------------------------------------------- tax ledger (scene 4) */

export const LEDGER_NAV: { label: string; icon: Icon }[] = [
  { label: "Home", icon: HouseIcon },
  { label: "Add a client", icon: PlusIcon },
  { label: "Tax ledger", icon: TextAlignStartIcon },
  { label: "Activity", icon: HistoryIcon },
];
export const LEDGER_ACTIVE = "Tax ledger";

export const LEDGER_TOTALS: { title: string; note: string; value: string; rows: [string, string][]; good?: boolean }[] = [
  {
    title: "IT export",
    note: "PSEB 0.25% final",
    value: "PKR 380,000",
    rows: [
      ["Tax", "PKR 950"],
      ["Net to you", "PKR 379,050"],
    ],
  },
  {
    title: "Domestic",
    note: "Example rates, set by admin",
    value: "PKR 0",
    rows: [
      ["Tax", "PKR 0"],
      ["Not yet released", "PKR 120,000"],
    ],
  },
  {
    title: "Ledger health",
    note: "Chain intact",
    value: "34 entries",
    rows: [
      ["Edit attempts refused", "0"],
      ["Last fingerprint", "#d7a2…0428"],
    ],
    good: true,
  },
];

/** Released milestones in November; the newest one is highlighted. */
export const LEDGER_ROWS: { date: string; title: string; client: string; gross: string; tax: string; net: string; entry: string }[] = [
  { date: "28 Nov", title: "Rough cut + script lock", client: "Northwind Media · US", gross: "100,000", tax: "250", net: "99,750", entry: "#db79" },
  { date: "24 Nov", title: "Podcast edit, ep. 9 to 11", client: "Lumen Studios · GB", gross: "150,000", tax: "375", net: "149,625", entry: "#19c2" },
  { date: "15 Nov", title: "Channel trailer", client: "Lumen Studios · GB", gross: "80,000", tax: "200", net: "79,800", entry: "#cf85" },
  { date: "3 Nov", title: "Thumbnail system", client: "Northwind Media · US", gross: "50,000", tax: "125", net: "49,875", entry: "#59a6" },
];
export const LEDGER_TOTAL = { gross: "380,000", tax: "950", net: "379,050" };
