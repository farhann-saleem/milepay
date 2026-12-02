// Content and timings for the hero. Layout and timings follow cal.com's homepage code; the
// content is MilePay's.
import type { Photo } from "./Print";
import type { Crop } from "./develop";

/** Photos that take turns in the first headline widget (one more each time money moves). */
export const HERO_PHOTOS: { photo: Photo; crop: Crop }[] = [
  {
    photo: {
      src: "/milepay/film/dev-hands-laptop.webp",
      alt: "A developer's hands typing on a laptop beside a cup of coffee.",
      focusY: 0.7,
    },
    crop: { x: 0.5, y: 0.7, zoom: 1.5 },
  },
  {
    photo: {
      src: "/milepay/film/designer-tablet-window.webp",
      alt: "A designer sketching on a tablet at a table by a window.",
      focusY: 0.55,
    },
    crop: { x: 0.7, y: 0.3, zoom: 1.4 },
  },
  {
    photo: {
      src: "/milepay/film/client-approves-phone.webp",
      alt: "A boutique owner approving a milestone on her phone.",
      focusY: 0.45,
    },
    crop: { x: 0.5, y: 0.3, zoom: 1.5 },
  },
];

/**
 * The milestone chip's loop, all five states: Draft, the client funds it, the freelancer
 * submits, the client approves and MilePay releases the money. The short steps in between are
 * the button press.
 */
export const STEPS = ["draft", "fund", "funded", "submit", "submitted", "approve", "approved", "released"] as const;
export type Step = (typeof STEPS)[number];

/** How long each step is shown, in ms. One loop is 9.6 s, the same as cal.com's booking loop. */
export const STEP_MS: Record<Step, number> = {
  draft: 1600,
  fund: 400,
  funded: 2000,
  submit: 400,
  submitted: 1600,
  approve: 400,
  approved: 1200,
  released: 2000,
};

/** "picked" = the short dark press between two states (cal.com's selected slot). */
export type ChipState = "draft" | "funded" | "submitted" | "approved" | "released" | "picked";
export const chipState = (step: Step): ChipState =>
  step === "fund" || step === "submit" || step === "approve" ? "picked" : step;

/** Steps where money moves (locked, then released): the photo changes on each. */
export const MONEY_STEPS: Step[] = ["funded", "released"];

/** Sign-up buttons under the headline. */
export const SIGN_UP_BUTTONS = [
  {
    href: "/signup?role=client",
    icon: "briefcase",
    label: "I'm a client",
    trackingId: "button-signup-client-(hero)",
    variant: "default",
  },
  {
    href: "/signup?role=freelancer",
    icon: "laptop",
    label: "I'm a freelancer",
    trackingId: "button-signup-freelancer-(hero)",
    variant: "outline",
  },
] as const;

/** "Open a demo account": the real app's sign-in page lists the demo accounts by role. */
export const DEMO_SIGN_IN = "/signin";

/** Shortcuts shown as an icon row under the footnote. Everything opens through the app's sign-in. */
export const DEMO_LINKS = [
  { key: "client", label: "Try as Client", href: "/signin" },
  { key: "freelancer", label: "Try as Freelancer", href: "/signin" },
  { key: "ledger", label: "Open the tax ledger", href: "/signin?next=/ledger" },
  { key: "architecture", label: "Open /architecture", href: "/architecture" },
] as const;
export type DemoLinkKey = (typeof DEMO_LINKS)[number]["key"];
