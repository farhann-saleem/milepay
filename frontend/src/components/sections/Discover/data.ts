// Content and timeline for the /architecture preview (cal.com's Discover plate, re-skinned for MilePay).
// Requests, routes, codes and notes match the prototype's demo backend (public/demo/server.js).

import type { PersonKey } from "@/components/ui/People";

export type Photo = { src: string; alt: string; focusY: number };

/** The checks every request passes, in order (the brief's five nodes). */
export const NODES = ["Auth session", "Role guard", "State machine", "Tax function", "Ledger"] as const;

export type TracedRequest = {
  key: string;
  /** What the request bar types. */
  query: string;
  /** Who sends it (fills the first pill once read). */
  actor: string;
  /** The actor's photo in the request bar: Sara for Northwind, Hamza for EditSide, James for Lumen. */
  face: PersonKey;
  /** The milestone and its state (fills the second pill once read). */
  state: string;
  /** Name shown on the trace card. */
  title: string;
  status: number;
  code: string;
  note: string;
  /** Index in NODES where the request stops: the refusing node for a 4xx, the last node it needs for a 200. */
  stop: number;
};

/** The requests the plate cycles through: a refusal first, then a clean pass, then a skipped step. */
export const requests: TracedRequest[] = [
  {
    key: "release",
    query: "POST /milestones/m2/release",
    actor: "client:northwind",
    face: "sara",
    state: "M2 · Submitted",
    title: "Release before approval",
    status: 403,
    code: "forbidden_role",
    note: "Only the system releases money, and only after approval",
    stop: 1,
  },
  {
    key: "submit",
    query: "POST /milestones/m3/submit",
    actor: "freelancer:editside",
    face: "hamza",
    state: "M3 · Funded",
    title: "Submit the shorts pack",
    status: 200,
    code: "ok",
    note: "funded → submitted · shorts_pack_v1.mp4",
    stop: 4,
  },
  {
    key: "approve",
    query: "POST /milestones/m4/approve",
    actor: "client:lumen",
    face: "james",
    state: "M4 · Funded",
    title: "Approve before submission",
    status: 409,
    code: "illegal_transition",
    note: "State is FUNDED, approve needs SUBMITTED",
    stop: 2,
  },
];

export type FeedRow = { key: string; status: number; label: string; route: string; who: string };

/** What the live feed already shows before the traced requests land on top. */
export const seedFeed: FeedRow[] = [
  { key: "tax", status: 200, label: "OK", route: "GET /tax/m2", who: "client:northwind · IT export · PKR 375" },
  { key: "m2-submit", status: 200, label: "OK", route: "POST /milestones/m2/submit", who: "freelancer:editside · final_cut_v3.mp4" },
  { key: "tamper", status: 403, label: "INSERT_ONLY", route: "UPDATE ledger_entries", who: "freelancer:editside · trigger refused" },
  { key: "peek", status: 404, label: "NOT_FOUND", route: "GET /milestones/m9", who: "client:northwind · hidden by RLS" },
];

export const feedRow = (r: TracedRequest): FeedRow => ({
  key: r.key,
  status: r.status,
  label: r.status < 400 ? "OK" : r.code.toUpperCase(),
  route: r.query,
  who: `${r.actor} · ${r.note}`,
});

/** The two security layers on /architecture. */
export const layers = [
  {
    title: "Application level",
    items: ["Session checked on every request", "Role guard and input validation", "State rules and rate limits"],
  },
  {
    title: "Architecture level",
    items: ["Postgres access rules on every row", "Ledger nobody can edit (trigger)", "SHA256 hash chain"],
  },
];

/** The stack line under the window title (tech names are allowed in this section only). */
export const stack = "Next.js on Vercel · Supabase Postgres, Auth, Realtime · Cloudinary · Gemini API";

/** Wallpaper photo behind the window. */
export const wallpaper: Photo = {
  src: "/milepay/film/studio-desk-window.webp",
  alt: "A quiet studio desk under a curtained window.",
  focusY: 0.5,
};

/** Size of the browser window drawn inside the plate, before scaling to fit. */
export const WINDOW = { width: 1040, height: 720 };
/** Gap between the plate edge and the window (top) and the side room the window needs. */
export const PLATE_PAD = 28;
export const SIDE_ROOM = 144;

/**
 * Timeline, as progress `p` from 0 to 1 (cal.com's Discover timeline; MilePay plays it to 0.9 so
 * the trace resolves): typing runs 0.06–0.26, cards fly in from their start, the trace walks the
 * nodes from 0.5, the result lands at 0.72 and the notification drops in at 0.8.
 */
export const timeline = {
  duration: 5000,
  end: 0.9,
  typeFrom: 0.06,
  typeFor: 0.2,
  read: 0.26,
  cardStarts: [0.3, 0.36, 0.42],
  cardFor: 0.12,
  skeletonFor: 0.06,
  focus: [0.5, 0.58] as const,
  trace: [0.5, 0.7] as const,
  book: 0.72,
  notify: [0.8, 0.86] as const,
  /** Pause on a finished request before the next one is typed (ms). */
  hold: 2600,
};

/** Where each card flies in from (desktop). */
export const cardEntrances = [
  { x: -140, y: 220, rotate: -9 },
  { x: 0, y: 260, rotate: 5 },
  { x: 160, y: 220, rotate: 10 },
];

/** Orb shape used in the request field. */
export const globeShape = { size: 28, particleCount: 48, dotScale: 1.4, minOpacity: 0.8, brightnessScale: 1.25 };

export const ARCHITECTURE_URL = "/architecture";
/** "Try as Client": the app's sign-in page, which lists the demo accounts. */
export const CLIENT_DEMO_URL = "/signin";
