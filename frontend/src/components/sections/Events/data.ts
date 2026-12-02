// Content and timing for the tax demo (cal.com's Events demo, re-skinned for MilePay).
// Numbers are MilePay's demo data: one PKR 150,000 milestone, billed abroad vs at home.

export type Photo = { src: string; alt: string; focusY: number };

/** MilePay's film photos (1200×800), printed as dithered film prints. */
export const photos = {
  laptop: {
    src: "/milepay/film/desk-above-tax.webp",
    alt: "A desk from above with a laptop, coffee, a notebook and a calculator.",
    focusY: 0.5,
  },
  phone: {
    src: "/milepay/film/hands-phone.webp",
    alt: "Hands holding a phone at a wooden table, a cup of coffee behind.",
    focusY: 0.5,
  },
  desk: {
    src: "/milepay/film/dev-hands-laptop.webp",
    alt: "Hands typing on a laptop beside a cup of coffee.",
    focusY: 0.7,
  },
} satisfies Record<string, Photo>;

/** The milestone being billed (contract #0042, milestone 2). */
export const milestone = {
  title: "Final cut, colour, captions",
  short: "the final cut",
  ref: "M2 · #0042",
  day: "Nov 28",
  gross: 150_000,
};

/** The two ways the same invoice is taxed. Domestic rates are examples an admin sets. */
export const taxCases = {
  export: {
    label: "Foreign client",
    client: "Northwind Media",
    company: "northwind",
    where: "USA",
    kind: "IT export",
    rate: "PSEB 0.25% final tax",
    tax: "PKR 375",
    keep: "PKR 149,625",
  },
  domestic: {
    label: "Local client",
    client: "Karachi Threads",
    company: "karachi-threads",
    where: "Pakistan",
    kind: "Domestic",
    rate: "Sales tax + withholding",
    tax: "~PKR 24,000",
    keep: "~PKR 126,000",
  },
} as const;

/** Difference in take-home pay between the two cases (149,625 − 126,000). */
export const DIFFERENCE = "PKR 23,625";
export const EXAMPLE_NOTE = "Example rates, set by admin";

/** The sentence that types itself: "I'm billing … for … The client is …". */
export const sentence = {
  client: taxCases.export.client,
  amount: "PKR 150,000",
  work: milestone.short,
  where: "in the USA",
};

/** The four blanks in the sentence, with the placeholder shown before they are typed. */
export const fields = [
  { key: "client", empty: "a client" },
  { key: "amount", empty: "PKR 0" },
  { key: "work", empty: "a milestone" },
  { key: "where", empty: "somewhere" },
] as const;

export type FieldKey = (typeof fields)[number]["key"];

/** Prints that drop onto the plate once the field at `after` has been typed. */
export const polaroids = [
  { photo: photos.laptop, after: 0, x: "8%", y: "6%", rotate: -7 },
  { photo: photos.phone, after: 1, x: "50%", y: "30%", rotate: 5 },
  { photo: photos.desk, after: 3, x: "14%", y: "54%", rotate: -3 },
];

/**
 * The steps after typing, in order: ⌘⏎ pressed, draft card, tax calculated (export result shown),
 * "Compare with a local client" pressed (domestic column fills in), the tax function bubble asks,
 * then answers with the difference.
 */
export const phases = ["pressing", "draft", "done", "guest", "asking", "agent"] as const;
export type Phase = (typeof phases)[number];

/** How long (ms) each step is held before moving on (cal.com's timings). */
export const timing = {
  /** Per typed character. */
  char: 30,
  /** Pause on an empty field before typing starts. */
  fieldStart: 220,
  /** Pause once the sentence is complete, before ⌘⏎ is pressed. */
  sentenceDone: 380,
  phase: { pressing: 200, draft: 650, done: 550, guest: 450, asking: 450, agent: 0 } satisfies Record<Phase, number>,
};

/** Spring used by the draft card, tax card and the domestic column. */
export const spring = { type: "spring", stiffness: 380, damping: 32 } as const;
/** Spring used by the falling prints. */
export const dropSpring = { type: "spring", stiffness: 260, damping: 22 } as const;
/** Exit used by the draft card and prints. */
export const exitDown = { opacity: 0, y: 12, transition: { duration: 0.2, ease: "easeIn" } } as const;
