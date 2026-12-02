// Content for the "one lock" section. Story structure and timings follow cal.com's homepage
// code; the content is MilePay's demo scenario (EditSide Studio x Northwind Media).
import type { PersonKey } from "@/components/ui/People";
import type { Photo } from "./Print";

/** A sender: a person (shown with their photo) or a team (shown with its first letter, like cal.com). */
export type Person = { name: string; face?: PersonKey };

const sara: Person = { name: "Sara, Northwind Media", face: "sara" };
const accounts: Person = { name: "Northwind Accounts" };
const ayesha: Person = { name: "Ayesha Khan", face: "ayesha" };
const bilal: Person = { name: "Bilal Ahmed", face: "bilal" };
const james: Person = { name: "James, Lumen Studios", face: "james" };
const zara: Person = { name: "Zara, Karachi Threads", face: "zara" };
/** The visitor: the freelancer. Their own messages never count as unread. */
export const ME: Person = { name: "me", face: "hamza" };

export type Email = { from: Person; subject: string; preview: string; sent: string };

/** The payment-chasing thread, oldest first. It arrives one message at a time. */
export const THREAD: Email[] = [
  { from: ME, subject: "Invoice: final cut", preview: "Files are in your Drive. Invoice for PKR 150,000 attached.", sent: "28 Oct" },
  { from: sara, subject: "Re: Invoice: final cut", preview: "Looks great! We'll pay it this week.", sent: "29 Oct" },
  { from: ME, subject: "Invoice reminder", preview: "Hi Sara, any update on the invoice?", sent: "4 Nov" },
  { from: sara, subject: "Re: Invoice reminder", preview: "Finance is on it. Next week for sure.", sent: "5 Nov" },
  { from: sara, subject: "One small change first", preview: "Could you swap the music in the intro?", sent: "8 Nov" },
  { from: ME, subject: "Re: One small change first", preview: "Done, new cut uploaded. Can we close the invoice?", sent: "9 Nov" },
  { from: sara, subject: "Fwd: adding accounts", preview: "Looping in our accounts team for the payment.", sent: "12 Nov" },
  { from: accounts, subject: "Re: Fwd: adding accounts", preview: "Which tax rate applies to this invoice?", sent: "14 Nov" },
  { from: ME, subject: "Re: tax on the invoice", preview: "Export service, 0.25% with PSEB. Details attached.", sent: "17 Nov" },
  { from: sara, subject: "Re: one last thing", preview: "Before we pay, could you also design the thumbnails?", sent: "22 Nov" },
  { from: ME, subject: "Re: still waiting on payment", preview: "It's been a month. Any update on the payment?", sent: "27 Nov" },
];

/** Older, already-read messages below the thread: other jobs of every kind. */
export const OLDER: Email[] = [
  { from: ayesha, subject: "Logo files", preview: "Final logo and brand colours are in the folder.", sent: "26 Oct" },
  { from: bilal, subject: "Checkout page is live", preview: "Fixed the mobile layout, please take a look.", sent: "25 Oct" },
  { from: james, subject: "Episode 14 notes", preview: "Timestamps for the podcast cuts are in the doc.", sent: "23 Oct" },
  { from: zara, subject: "Product shoot brief", preview: "Shot list and moodboard attached.", sent: "21 Oct" },
];

/** Messages visible before the thread starts growing. */
export const FIRST_VISIBLE = 3;

// The story is one counter: 0..LINK_AT-1 adds a message every EMAIL_MS, LINK_AT shows the
// milestone being locked, BOOKED_AT shows it released.
const LAST = THREAD.length - FIRST_VISIBLE + 3;
export const LINK_AT = LAST - 2;
export const BOOKED_AT = LAST - 1;
export const EMAIL_MS = 650;

export type ChapterKey = "thread" | "link" | "booked";
export type Chapter = { key: ChapterKey; from: number; title: string; body: string };

/** The three steps on the left; each owns the counter range starting at `from`. */
export const CHAPTERS: Chapter[] = [
  {
    key: "thread",
    from: 0,
    title: "Stop chasing payment over messages",
    body: "One invoice, eleven messages, two extra jobs, still unpaid.",
  },
  { key: "link", from: LINK_AT, title: "Your client locks the money before you start", body: "You can see the money is there before you do the work." },
  { key: "booked", from: BOOKED_AT, title: "Get paid the day your client approves", body: "Their approval pays you, with the tax already worked out." },
];

/** Where the counter jumps when a chapter is picked by hand. */
export const chapterStart = (key: ChapterKey) => (key === "thread" ? LINK_AT - 1 : key === "link" ? LINK_AT : BOOKED_AT);
/** The counter after a chapter's progress ring finishes. */
export const nextChapterStart = (at: number) => (at >= BOOKED_AT ? 0 : at >= LINK_AT ? BOOKED_AT : LINK_AT);
/** Minimum time each chapter's progress ring takes. */
export const chapterMs = (key: ChapterKey) => (key === "thread" ? EMAIL_MS * LINK_AT : key === "link" ? 2800 : 3800);

/** The line under the chapters (cal.com shows a customer stat here; MilePay shows the demo example). */
export const FACT = {
  lead: "Example:",
  text: "Northwind locked PKR 150,000 on contract #0042. EditSide got PKR 149,625 after PKR 375 tax at 0.25%.",
};

export const PHOTOS: Record<"waiting" | "paid", Photo> = {
  waiting: { src: "/milepay/film/hands-phone.webp", alt: "Hands holding a phone, waiting on a reply.", focusY: 0.5 },
  paid: { src: "/milepay/film/walking-laptop-bag-tall.webp", alt: "A freelancer walking past a sunlit wall with a laptop bag.", focusY: 0.55 },
};
