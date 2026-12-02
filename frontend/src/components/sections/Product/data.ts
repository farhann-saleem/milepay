// Content and timing for the "How MilePay keeps both sides safe." feature grid, written for
// people who have never used escrow. Numbers are MilePay's demo data (contract #0042):
// Sara (Northwind Media) is the client, Hamza (EditSide Studio) is the freelancer.
import type { PersonKey } from "@/components/ui/People";

/** Who the demos are about. */
export const cast = { client: "sara", freelancer: "hamza" } satisfies Record<string, PersonKey>;

/** The milestone every demo talks about. */
export const milestone = {
  title: "Milestone 2",
  part: "Final cut",
  amount: "PKR 150,000",
};

/** The lock card's flow: client pays in, MilePay holds it, the freelancer can start. */
export const lockFlow = {
  client: { name: "Sara", role: "Client" },
  hold: { name: "MilePay", role: "Holds the money" },
  freelancer: { name: "Hamza", role: "Freelancer", ready: "Can start work" },
};

/** Extra work: what Sara asks for, the choices, and the separate paid job it becomes. */
export const scope = {
  note: "“Can you also add a 60 second trailer?”",
  question: "Is this new work?",
  answers: ["A fix", "A small change", "New work"],
  to: "New job: 60 second trailer",
  price: "PKR 35,000 extra, paid by Sara",
};

/** Revisions: two rounds of changes are free, the third is paid. */
export const revisions = [
  { label: "Round 1", mark: "1" },
  { label: "Round 2", mark: "2" },
  { label: "Round 3", mark: "3" },
];

/** The history card: who did what, and when. */
export const history = [
  { n: 3, who: "hamza", event: "Hamza sent version 2", time: "Nov 30" },
  { n: 4, who: "sara", event: "Sara asked for changes", time: "Dec 1" },
  { n: 5, who: "hamza", event: "Hamza sent version 3", time: "Dec 1" },
] satisfies { n: number; who: PersonKey; event: string; time: string }[];

export type CardId = "escrow" | "scope" | "meter" | "dispute" | "watermark" | "log";

/**
 * Each card's demo is a list of named steps. The first step is the resting state shown before any
 * interaction; hovering (or focusing) plays the rest in order.
 */
export const steps = {
  escrow: ["rest", "press", "copied", "opened", "picked"],
  scope: ["rest", "open", "choose", "routed"],
  meter: ["rest", "toFirst", "passSecond", "toSecond", "passThird"],
  dispute: ["rest", "reset", "wait", "send", "sent"],
  watermark: ["rest", "type", "mount", "pick"],
  log: ["rest", "open", "press", "joined"],
} satisfies Record<CardId, string[]>;

/** How long (ms) to wait before entering each step, counted from the previous step. */
export const waits: Record<CardId, Record<string, number>> = {
  escrow: { press: 200, copied: 140, opened: 380, picked: 460 },
  scope: { open: 200, choose: 420, routed: 300 },
  meter: { toFirst: 200, passSecond: 560, toSecond: 380, passThird: 560 },
  dispute: { reset: 0, wait: 240, send: 700, sent: 260 },
  watermark: { type: 160, mount: 420, pick: 560 },
  log: { open: 200, press: 600, joined: 180 },
};

/** Card width in the grid: 1 column, 2 columns, or 2 columns on desktop only. */
export type Span = 1 | "two" | "two-desktop";

export const cards: { id: CardId; title: string; line: string; span: Span; plateClassName?: string }[] = [
  {
    id: "escrow",
    title: "Money is locked first",
    line: "The client locks the money in MilePay before work starts, so the freelancer never works on a promise.",
    span: "two",
  },
  {
    id: "meter",
    title: "Revisions are counted",
    line: "Two rounds of changes are included. The client pays for any more.",
    span: 1,
  },
  {
    id: "scope",
    title: "Extra work costs extra",
    line: "If the client asks for something new, it becomes a separate paid job.",
    span: 1,
  },
  {
    id: "dispute",
    title: "Fair if anyone disagrees",
    line: "If either side is unhappy, the money freezes until it is sorted out.",
    span: "two",
  },
  {
    id: "watermark",
    title: "Watermark until approved",
    line: "The client sees the work with a watermark, and gets the clean file once they approve.",
    span: "two-desktop",
    plateClassName: "max-desktop:h-auto max-desktop:py-5",
  },
  {
    id: "log",
    title: "A record nobody can change",
    line: "Every step is saved with who did it and when, and no one can edit it later.",
    span: 1,
  },
];
