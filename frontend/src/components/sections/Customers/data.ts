// Content for the Customers section ("Built for the way Pakistan freelances.").
// The rows are MilePay's three demo scenarios, not customers: every row is labelled
// "Example" and uses the prototype's seeded numbers. The rotating figure shows product
// statements, not quotes from people.
import type { CompanyKey, PersonKey } from "@/components/ui/People";

export type StoryStat = {
  value: string;
  label: string;
  /** Hidden on phones (cal.com shows only the first stat there). */
  hideOnPhone?: boolean;
};

export type Scenario = {
  key: string;
  /** Who works with whom; shown after "Example ·" above the headline. */
  parties: string;
  /** Kind of work and income type, e.g. "Video · export". */
  kind: string;
  /** The client company's mark and its contact's photo (see `@/components/ui/People`). */
  company: CompanyKey;
  contact: PersonKey;
  headline: string;
  photo: { src: string; alt: string; focusY: number };
  stats: StoryStat[];
  /** The contract's milestones, shown under the photo. */
  milestones: string;
  /** Opens the clickable prototype on this scenario. */
  href: string;
  cta: string;
};

export const scenarios: Scenario[] = [
  {
    key: "northwind",
    parties: "EditSide Studio × Northwind Media",
    kind: "Video · export",
    company: "northwind",
    contact: "sara",
    headline: "A Lahore studio works for a US client, and every milestone is funded before it starts.",
    photo: {
      src: "/milepay/film/editor-desk-lamp.webp",
      alt: "An editor at a monitor by a warm desk lamp",
      focusY: 0.5,
    },
    stats: [
      { value: "PKR 100,000", label: "released Nov 28" },
      { value: "PKR 150,000", label: "submitted, 2 of 2 revisions used", hideOnPhone: true },
      { value: "PKR 50,000", label: "funded", hideOnPhone: true },
    ],
    milestones:
      "Contract #0042: Rough cut + script lock (Released) · Final cut, colour, captions (Submitted) · Shorts pack (Funded). Client in the USA and EditSide is PSEB registered, so 0.25% final tax.",
    href: "/signin",
    cta: "Try as Client",
  },
  {
    key: "lumen",
    parties: "EditSide Studio × Lumen Studios",
    kind: "Podcast · export",
    company: "lumen",
    contact: "james",
    headline: "A UK client locks three milestones up front, so work starts the same day.",
    photo: {
      src: "/milepay/film/podcast-editor.webp",
      alt: "An audio editor in headphones at a desk with a microphone",
      focusY: 0.5,
    },
    stats: [
      { value: "PKR 250,000", label: "locked in escrow" },
      { value: "0.25%", label: "final tax, PSEB registered", hideOnPhone: true },
    ],
    milestones:
      "Contract #0039: Podcast edit ep. 12 to 14 (Funded). Client in the UK and freelancer registered with PSEB, so it counts as export.",
    href: "/signin",
    cta: "Try as Freelancer",
  },
  {
    key: "karachiThreads",
    parties: "EditSide Studio × Karachi Threads",
    kind: "Brand film · domestic",
    company: "karachi-threads",
    contact: "zara",
    headline: "A Karachi brand hires locally, and the same ledger handles domestic tax.",
    photo: {
      src: "/milepay/film/client-approves-phone.webp",
      alt: "A boutique owner checking her phone at the shop counter",
      focusY: 0.3,
    },
    stats: [
      { value: "PKR 120,000", label: "in draft" },
      { value: "Domestic", label: "sales tax + withholding", hideOnPhone: true },
    ],
    milestones:
      "Contract #0045: Brand film rough cut (Draft). Client in Pakistan, so sales tax and withholding apply at example rates set by the admin.",
    href: "/signin",
    cta: "Try as Freelancer",
  },
];

/** A product statement for the rotating figure (no person, no quote marks). */
export type Statement = { key: string; topic: string; detail: string; text: string };

export const statements: Statement[] = [
  {
    key: "lock",
    topic: "Escrow lock",
    detail: "Draft → Funded → Submitted → Approved → Released",
    text: "The client locks the money before work starts. The freelancer gets paid the day the client approves.",
  },
  {
    key: "watermark",
    topic: "Watermark until approval",
    detail: "MILEPAY · NOT APPROVED",
    text: "Every preview carries a watermark until the client approves. The clean file comes after.",
  },
  {
    key: "revisions",
    topic: "Revision meter and scope check",
    detail: "2 of 2 revisions used",
    text: "Included revisions are counted. A revision that asks for new work becomes a paid change request.",
  },
  {
    key: "tax",
    topic: "Tax ledger",
    detail: "Export with PSEB · 0.25% final tax",
    text: "On a PKR 150,000 export milestone, tax is PKR 375 and the freelancer keeps PKR 149,625.",
  },
  {
    key: "guard",
    topic: "Steps checked by the server",
    detail: "Release before approval · 403, logged",
    text: "Try to release before approval and the server says no. The attempt goes into the log.",
  },
  {
    key: "chain",
    topic: "Log nobody can edit",
    detail: "SHA256 hash chain · Chain intact",
    text: "Every event is hashed into the one before it, so nobody can quietly edit the record.",
  },
];
