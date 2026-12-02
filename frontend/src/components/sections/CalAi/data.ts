// Content for the "same truth" section: the four views (tabs) and the demo data every window
// shows. Numbers follow the prototype's seeded demo account (EditSide Studio x Northwind Media,
// contract #0042) so the windows match http://localhost:3200/demo/.

export type ViewKey = "client" | "contractor" | "ledger" | "log";

export type View = {
  key: ViewKey;
  /** Tab label. */
  name: string;
  /** Caption shown under the tabs while this view is selected. */
  line: string;
};

export const VIEWS: View[] = [
  {
    key: "client",
    name: "Client",
    line: "Northwind Media reviews the final cut and approves. The money is released and the watermark drops.",
  },
  {
    key: "contractor",
    name: "Freelancer",
    line: "EditSide Studio sees what is locked, what is waiting and what has been paid, after tax.",
  },
  {
    key: "ledger",
    name: "Tax ledger",
    line: "Every release is taxed on the server: 0.25% for IT export with PSEB, example rates for domestic clients.",
  },
  {
    key: "log",
    name: "Activity log",
    line: "Every event carries the fingerprint of the one before it. Nobody can edit it, not even MilePay.",
  },
];

/** Timing of the scripted run, in ms after the previous step: action, server working, result. */
export const RUN_STEP_DELAYS = [400, 1100, 1600];
/** Minimum time a tab stays selected while the tabs walk on their own. */
export const WALK_MS = 6100;
/** After a manual pick, the tabs wait this long before walking again. */
export const PICK_PAUSE_MS = 5000;

/** PKR amount with thousands separators ("150,000"). */
export const pkr = (n: number) => n.toLocaleString("en-US");

// ---------------------------------------------------------------------------------------------
// Client review (milestone m2 of contract #0042)

export const MILESTONE = {
  title: "Final cut, colour, captions",
  contract: "Contract #0042",
  amount: 150_000,
  tax: 375,
  net: 149_625,
  file: "final_cut_v3.mp4",
  client: "Northwind Media",
  contractor: "EditSide Studio",
};

export type Stage = { label: string; time: string };
/** The five server states with the time each was reached; the last two land when the client approves. */
export const STAGES: Stage[] = [
  { label: "Draft", time: "18 Nov, 14:01" },
  { label: "Funded", time: "26 Nov, 14:15" },
  { label: "Submitted", time: "1 Dec, 10:42" },
  { label: "Approved", time: "1 Dec, 11:05" },
  { label: "Released", time: "1 Dec, 11:05" },
];

// ---------------------------------------------------------------------------------------------
// Freelancer dashboard

export const KPIS = [
  { label: "Locked for you in escrow", value: 450_000, note: "Yours once each milestone is approved" },
  { label: "Waiting for client approval", value: 150_000, note: "Work you submitted" },
  { label: "Paid to you (after tax)", value: 379_050, note: "4 milestones completed" },
];

export const TODOS = [
  {
    icon: "mail" as const,
    title: "Brightside Media sent you a contract",
    meta: "Channel relaunch edits · 2 milestones · PKR 330,000",
    action: "Review contract",
  },
  {
    icon: "upload" as const,
    title: "Finish and submit: Shorts pack (5 clips)",
    meta: "Contract #0042 with Northwind Media · PKR 50,000",
    action: "Submit work",
  },
  {
    icon: "upload" as const,
    title: "Finish and submit: Podcast edit, ep. 12 to 14",
    meta: "Contract #0039 with Lumen Studios · PKR 250,000",
    action: "Submit work",
  },
];

export const WAITING = [
  { title: "Northwind Media is reviewing the work", meta: "Final cut, colour, captions · PKR 150,000" },
  { title: "Karachi Threads to lock PKR 120,000 in escrow", meta: "Brand film, rough cut · PKR 120,000" },
];

/** Monthly totals for the "Released per month" chart (example data for the demo account). */
export type Month = { label: string; released: number; escrow: number; disputed: number };

export const MONTHS: Month[] = [
  { label: "Jun", released: 120_000, escrow: 170_000, disputed: 0 },
  { label: "Jul", released: 185_000, escrow: 210_000, disputed: 0 },
  { label: "Aug", released: 150_000, escrow: 260_000, disputed: 0 },
  { label: "Sep", released: 240_000, escrow: 300_000, disputed: 0 },
  { label: "Oct", released: 210_000, escrow: 280_000, disputed: 0 },
  { label: "Nov", released: 380_000, escrow: 450_000, disputed: 0 },
];

/** The ledger read the freelancer panel reports ("Read 34 ledger entries"). */
export const PAID_SUMMARY = {
  lead: "PKR 380,000 released in November, your best month so far.",
  points: [
    ["Tax", "PKR 950 at the PSEB 0.25% final rate."],
    ["Net to you", "PKR 379,050 across 4 milestones."],
  ] as [string, string][],
};

// ---------------------------------------------------------------------------------------------
// Tax ledger

export type LedgerRow = {
  date: string;
  milestone: string;
  client: string;
  gross: number;
  tax: number;
  net: number;
  entry: string;
};

/** The release that lands during the scripted run (row 0), then the earlier November releases. */
export const LEDGER_ROWS: LedgerRow[] = [
  { date: "28 Nov", milestone: "Rough cut + script lock", client: "Northwind Media · US", gross: 100_000, tax: 250, net: 99_750, entry: "#db79" },
  { date: "24 Nov", milestone: "Podcast edit, ep. 9 to 11", client: "Lumen Studios · GB", gross: 150_000, tax: 375, net: 149_625, entry: "#19c2" },
  { date: "15 Nov", milestone: "Channel trailer", client: "Lumen Studios · GB", gross: 80_000, tax: 200, net: 79_800, entry: "#cf85" },
  { date: "3 Nov", milestone: "Thumbnail system", client: "Northwind Media · US", gross: 50_000, tax: 125, net: 49_875, entry: "#59a6" },
];

// ---------------------------------------------------------------------------------------------
// Activity log (newest first; entry 34 is the one written during the scripted run)

export type LogIcon = "upload" | "rotateCcw" | "plus" | "lock" | "lockOpen" | "check";
export type LogRow = {
  n: number;
  when: string;
  icon: LogIcon;
  event: string;
  milestone: string;
  by: string;
  amount?: number;
  hash: string;
  prev: string;
};

export const LOG_ROWS: LogRow[] = [
  { n: 34, when: "1 Dec, 10:42", icon: "upload", event: "Work submitted", milestone: "Final cut, colour, captions", by: "EditSide Studio", hash: "d7a22552e6", prev: "231534a091" },
  { n: 33, when: "1 Dec, 01:00", icon: "rotateCcw", event: "Revision requested", milestone: "Final cut, colour, captions", by: "Northwind Media", hash: "231534a091", prev: "8631f79cf5" },
  { n: 32, when: "30 Nov, 20:00", icon: "plus", event: "Milestone created", milestone: "4 long edits", by: "Brightside Media", amount: 240_000, hash: "8631f79cf5", prev: "7753f50282" },
  { n: 31, when: "30 Nov, 20:00", icon: "plus", event: "Milestone created", milestone: "Intro + channel trailer", by: "Brightside Media", amount: 90_000, hash: "7753f50282", prev: "9417f11831" },
  { n: 30, when: "30 Nov, 17:00", icon: "upload", event: "Work submitted", milestone: "Final cut, colour, captions", by: "EditSide Studio", hash: "9417f11831", prev: "1e11d9f7b6" },
  { n: 29, when: "30 Nov, 14:15", icon: "lock", event: "Funded into escrow", milestone: "Shorts pack (5 clips)", by: "Northwind Media", amount: 50_000, hash: "1e11d9f7b6", prev: "831c18edc3" },
  { n: 28, when: "29 Nov, 16:00", icon: "plus", event: "Milestone created", milestone: "Brand film, rough cut", by: "EditSide Studio", amount: 120_000, hash: "831c18edc3", prev: "16c7bfa53a" },
  { n: 27, when: "29 Nov, 14:00", icon: "rotateCcw", event: "Revision requested", milestone: "Final cut, colour, captions", by: "Northwind Media", hash: "16c7bfa53a", prev: "8cff231de4" },
  { n: 26, when: "28 Nov, 19:00", icon: "upload", event: "Work submitted", milestone: "Final cut, colour, captions", by: "EditSide Studio", hash: "8cff231de4", prev: "db79e90a79" },
  { n: 25, when: "28 Nov, 17:00", icon: "lockOpen", event: "Released", milestone: "Rough cut + script lock", by: "MilePay", amount: 100_000, hash: "db79e90a79", prev: "c4b290677f" },
  { n: 24, when: "28 Nov, 17:00", icon: "check", event: "Approved by client", milestone: "Rough cut + script lock", by: "Northwind Media", hash: "c4b290677f", prev: "84534aeacc" },
];

/** Transaction log on the client review page (newest first, before the release). */
export const MILESTONE_LOG = [
  { icon: "upload" as const, title: "Work submitted", meta: "EditSide Studio · 1 Dec, 10:42 · final_cut_v3.mp4", hash: "#d7a2" },
  { icon: "rotateCcw" as const, title: "Revision requested", meta: "Northwind Media · 1 Dec, 01:00 · “Warmer colour grade in act two.”", hash: "#2315" },
  { icon: "upload" as const, title: "Work submitted", meta: "EditSide Studio · 30 Nov, 17:00 · final_cut_v2.mp4", hash: "#9417" },
  { icon: "lock" as const, title: "Funded into escrow", meta: "Northwind Media · 26 Nov, 14:15 · PKR 150,000", hash: "#53fc" },
];
