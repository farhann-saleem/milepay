// Content for the "one lock" section. Story structure and timings follow cal.com's homepage
// code; the content is MilePay's demo scenario (EditSide Studio x Northwind Media).
import type { CompanyKey, PersonKey } from "@/components/ui/People";
import type { Photo } from "./Print";

/** A sender: a person (shown with their photo) or a company team (shown with the company's mark). */
export type Person = { name: string; face?: PersonKey; mark?: CompanyKey };

const northwind: Person = { name: "Sara, Northwind Media", face: "sara" };
const accounts: Person = { name: "Northwind Accounts", mark: "northwind" };
const lumen: Person = { name: "James, Lumen Studios", face: "james" };
const karachiThreads: Person = { name: "Zara, Karachi Threads", face: "zara" };
/** The visitor: the freelancer. Their own messages never count as unread. */
export const ME: Person = { name: "Hamza, EditSide Studio", face: "hamza" };

export type Email = { from: Person; subject: string; preview: string; sent: string };

/** The payment-chasing thread, oldest first. It arrives one message at a time. */
export const THREAD: Email[] = [
  { from: ME, subject: "Invoice: final cut", preview: "Final cut is in your Drive. Invoice for PKR 150,000 attached.", sent: "Oct 28" },
  { from: northwind, subject: "Re: Invoice: final cut", preview: "Looks great! We'll process it this week.", sent: "Oct 29" },
  { from: ME, subject: "Invoice reminder", preview: "Hi, any update on the invoice?", sent: "Nov 4" },
  { from: northwind, subject: "Re: Invoice reminder", preview: "Finance is on it. Will pay next week.", sent: "Nov 5" },
  { from: northwind, subject: "One small change first", preview: "Could you swap the music in the intro?", sent: "Nov 8" },
  { from: ME, subject: "Re: One small change first", preview: "Done, new cut uploaded. Can we close the invoice?", sent: "Nov 9" },
  { from: northwind, subject: "Fwd: adding accounts", preview: "Looping in our accounts team for the payment.", sent: "Nov 12" },
  { from: accounts, subject: "Re: Fwd: adding accounts", preview: "Which tax rate applies to this invoice?", sent: "Nov 14" },
  { from: ME, subject: "Re: tax on the invoice", preview: "It's an export service. Details attached.", sent: "Nov 17" },
  { from: northwind, subject: "Re: one last thing", preview: "Before we pay, can you also cut a 60 second trailer?", sent: "Nov 22" },
  { from: ME, subject: "Re: still waiting on payment", preview: "It's been a month. Any update on the payment?", sent: "Nov 27" },
];

/** Older, already-read messages that sit below the thread. */
export const OLDER: Email[] = [
  { from: lumen, subject: "Episode 14 notes", preview: "Timestamps for the cuts are in the doc.", sent: "Oct 26" },
  { from: karachiThreads, subject: "Brand film brief", preview: "Moodboard and shot list attached.", sent: "Oct 25" },
  { from: northwind, subject: "Rough cut approved", preview: "Script is locked, go ahead with the final.", sent: "Oct 21" },
  { from: lumen, subject: "Episode 13 is live", preview: "Thanks for the quick turnaround.", sent: "Oct 19" },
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
    body: "One invoice, eleven messages, two “small changes” and a month later, still unpaid.",
  },
  {
    key: "link",
    from: LINK_AT,
    title: "Your client locks the money before you start",
    body: "The client funds the milestone first, so you can see the money is there.",
  },
  {
    key: "booked",
    from: BOOKED_AT,
    title: "Get paid the day your client approves",
    body: "Their approval releases the money to you, with the tax already worked out.",
  },
];

/** Where the counter jumps when a chapter is picked by hand. */
export const chapterStart = (key: ChapterKey) => (key === "thread" ? LINK_AT - 1 : key === "link" ? LINK_AT : BOOKED_AT);
/** The counter after a chapter's progress ring finishes. */
export const nextChapterStart = (at: number) => (at >= BOOKED_AT ? 0 : at >= LINK_AT ? BOOKED_AT : LINK_AT);
/** Minimum time each chapter's progress ring takes. */
export const chapterMs = (key: ChapterKey) => (key === "thread" ? EMAIL_MS * LINK_AT : key === "link" ? 2800 : 3800);

export const PHOTOS: Record<"waiting" | "paid", Photo> = {
  waiting: { src: "/milepay/film/hands-phone.webp", alt: "Hands holding a phone, waiting on a reply.", focusY: 0.5 },
  paid: { src: "/milepay/film/walking-laptop-bag-tall.webp", alt: "A freelancer walking past a sunlit wall with a laptop bag.", focusY: 0.55 },
};
