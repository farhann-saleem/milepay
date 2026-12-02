// Demo content for the dashboard scene versions. Same cast and numbers as the rest of the
// homepage: contract #0042 between EditSide Studio (Hamza) and Northwind Media (Sara), the
// PKR 150,000 final cut, PKR 375 tax at 0.25% with PSEB, PKR 149,625 to the freelancer.
// Work types are mixed on purpose (video, audio, design, writing, code, motion).
import type { Next, Recent, RowData } from "./kit";

export const FINAL_CUT = { gross: 150_000, tax: 375, net: 149_625, rate: "PSEB 0.25%", entry: "#e41b" };

/* ------------------------------------------------------------- freelancer (EditSide Studio) */

/** EditSide's milestones. The client locks money; EditSide submits or accepts. */
export const F_ROWS: Record<"finalCut" | "podcast" | "thumbs" | "captions" | "shorts", RowData> = {
  finalCut: {
    id: "f-final",
    name: "Northwind Media",
    handle: "Sara Collins",
    face: "sara",
    title: "Final cut, colour, captions",
    meta: "#0042 · Video",
    status: "submitted",
    amount: 150_000,
    action: "Open",
    quiet: true,
  },
  podcast: {
    id: "f-podcast",
    name: "Lumen Studios",
    handle: "James Hart",
    face: "james",
    title: "Podcast edit, ep. 12 to 14",
    meta: "#0039 · Audio",
    status: "funded",
    amount: 250_000,
    action: "Submit",
  },
  thumbs: {
    id: "f-thumbs",
    name: "Karachi Threads",
    handle: "Zara Malik",
    face: "zara",
    title: "Launch thumbnails, 12 designs",
    meta: "#0045 · Design",
    status: "draft",
    amount: 60_000,
    action: "Open",
    quiet: true,
  },
  captions: {
    id: "f-captions",
    name: "Brightside Media",
    handle: "Daniel Brooks",
    face: "daniel",
    title: "Show notes and captions copy",
    meta: "#0050 · Writing",
    status: "invited",
    amount: 90_000,
    action: "Accept",
  },
  shorts: {
    id: "f-shorts",
    name: "Northwind Media",
    // Northwind's social lead owns the shorts, so the two Northwind rows show two people.
    handle: "Elena Ruiz",
    face: "elena",
    title: "Shorts pack (5 clips)",
    meta: "#0042 · Video",
    status: "funded",
    amount: 50_000,
    action: "Submit",
  },
};

/** EditSide's numbers before anything happens in the scene. */
export const F_KPI = { escrow: 400_000, released: 380_000, waiting: 2, tax: 950 };

export const F_RECENT: Recent[] = [
  { id: "fr-submit", time: "Tue", title: "You submitted Final cut, colour, captions", sub: "final_cut_v3.mp4 · version 3" },
  { id: "fr-lumen", time: "Mon", title: "Lumen Studios locked PKR 250,000", sub: "Podcast edit, ep. 12 to 14", face: "james" },
  { id: "fr-bright", time: "Mon", title: "Brightside Media sent a contract", sub: "Show notes and captions copy", face: "daniel" },
  { id: "fr-paid", time: "Nov 28", title: "PKR 99,750 released to you", sub: "Rough cut and script lock · PKR 250 tax" },
];

export const F_NEXT: Next[] = [
  { id: "fn-podcast", title: "Submit work", sub: "Podcast edit · Lumen Studios", link: "Submit" },
  { id: "fn-accept", title: "Accept contract", sub: "Brightside Media · #0050", link: "Accept" },
];

/* ------------------------------------------------------------- client (Sara at Northwind Media) */

/** Northwind's freelancers. Sara locks money (Fund) and approves (Review); she never submits. */
export const C_ROWS: Record<"editside" | "ayesha" | "bilal" | "priya", RowData> = {
  editside: {
    id: "c-editside",
    name: "EditSide Studio",
    handle: "Hamza Raza",
    face: "hamza",
    title: "Final cut, colour, captions",
    meta: "#0042 · Video",
    status: "submitted",
    amount: 150_000,
    action: "Review",
  },
  ayesha: {
    id: "c-ayesha",
    name: "Ayesha Khan",
    handle: "UI/UX designer",
    face: "ayesha",
    title: "App onboarding screens",
    meta: "#0047 · Design",
    status: "funded",
    amount: 85_000,
    action: "Open",
    quiet: true,
  },
  bilal: {
    id: "c-bilal",
    name: "Bilal Ahmed",
    handle: "Developer",
    face: "bilal",
    title: "Checkout API and tests",
    meta: "#0051 · Code",
    status: "draft",
    amount: 120_000,
    action: "Fund",
  },
  priya: {
    id: "c-priya",
    name: "Priya Shah",
    handle: "Motion designer",
    face: "priya",
    title: "Logo animation pack",
    meta: "#0049 · Motion",
    status: "released",
    amount: 40_000,
    action: "Receipt",
    quiet: true,
  },
};

export const C_KPI = { escrow: 235_000, paid: 190_000, waiting: 2, people: 4 };

export const C_RECENT: Recent[] = [
  { id: "cr-submit", time: "Tue", title: "EditSide Studio submitted Final cut, colour, captions", sub: "final_cut_v3.mp4 · watermarked preview", face: "hamza" },
  { id: "cr-ayesha", time: "Mon", title: "Ayesha Khan started App onboarding screens", sub: "PKR 85,000 locked", face: "ayesha" },
  { id: "cr-priya", time: "Nov 28", title: "You released PKR 40,000 to Priya Shah", sub: "Logo animation pack", face: "priya" },
  { id: "cr-bilal", time: "Nov 27", title: "Bilal Ahmed accepted contract #0051", sub: "Checkout API and tests", face: "bilal" },
];

export const C_NEXT: Next[] = [
  { id: "cn-review", title: "Review work", sub: "Final cut · EditSide Studio", link: "Review" },
  { id: "cn-fund", title: "Fund milestone", sub: "Checkout API · Bilal Ahmed", link: "Fund" },
];
