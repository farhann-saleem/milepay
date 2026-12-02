// Content for the Enterprise section ("For small agencies with a team."): MilePay's Agency
// plan (prototype pricing from the demo's pricing page), the three photo prints and the
// security points.

export const features = [
  "5 team seats in one workspace",
  "Roles for every teammate",
  "Dispute desk for frozen milestones",
  "Monthly tax summary",
];

export const agencyPlan = {
  name: "Agency plan",
  description: "For small agencies with a team",
  monthly: "PKR 7,900",
  yearly: "PKR 6,300",
  seats: 5,
  /** Seats shown as taken in the example workspace. */
  seatsInUse: 3,
};

/** Lucide icons (24px grid, 1.5 stroke) drawn as CSS masks for the `enterprise-icon` class. */
const ICON_PATHS = {
  lock: "<rect width='18' height='11' x='3' y='11' rx='2' ry='2'/><path d='M7 11V7a5 5 0 0 1 10 0v4'/>",
  shield:
    "<path d='M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'/><path d='m9 12 2 2 4-4'/>",
  users:
    "<path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/><circle cx='9' cy='7' r='4'/><path d='M22 21v-2a4 4 0 0 0-3-3.87'/><path d='M16 3.13a4 4 0 0 1 0 7.75'/>",
  user: "<path d='M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'/><circle cx='12' cy='7' r='4'/>",
  receipt:
    "<path d='M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z'/><path d='M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8'/><path d='M12 17.5v-11'/>",
  ledger:
    "<path d='M2 6h4'/><path d='M2 10h4'/><path d='M2 14h4'/><path d='M2 18h4'/><rect width='16' height='20' x='4' y='2' rx='2'/><path d='M9.5 8h5'/><path d='M9.5 12H16'/><path d='M9.5 16H14'/>",
  scale:
    "<path d='m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z'/><path d='m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z'/><path d='M7 21h10'/><path d='M12 3v18'/><path d='M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2'/>",
  hash: "<path d='M4 9h16'/><path d='M4 15h16'/><path d='M10 3 8 21'/><path d='M16 3l-2 18'/>",
  fileCheck:
    "<path d='M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z'/><path d='M14 2v4a2 2 0 0 0 2 2h4'/><path d='m9 15 2 2 4-4'/>",
  chart: "<path d='M3 3v16a2 2 0 0 0 2 2h16'/><path d='M18 17V9'/><path d='M13 17V5'/><path d='M8 17v-3'/>",
  link: "<path d='M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71'/><path d='M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'/>",
  server:
    "<rect width='20' height='8' x='2' y='2' rx='2' ry='2'/><rect width='20' height='8' x='2' y='14' rx='2' ry='2'/><path d='M6 6h.01'/><path d='M6 18h.01'/>",
} as const;

export type IconName = keyof typeof ICON_PATHS;

/** `mask-image` value for an icon (black strokes on transparent, like custom.css's icons). */
export function iconMask(name: IconName) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'>${ICON_PATHS[name]}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const securityPoints: { icon: IconName; label: string }[] = [
  { icon: "lock", label: "Access control" },
  { icon: "ledger", label: "Log nobody can edit" },
  { icon: "server", label: "Tax set by the server" },
];

/** Agencies sign up on the freelancer side (they do the work and get paid). */
export const AGENCY_SIGNUP_HREF = "/signup?role=freelancer";
/** "Try as Freelancer": the app's sign-in page, which lists the demo accounts. */
export const FREELANCER_DEMO_HREF = "/signin";

export type StoryPrint = {
  key: string;
  href: string;
  /** Small label beside the MilePay tile (cal.com: the customer's logo and name). */
  label: string;
  headline: string;
  photo: { src: string; alt: string; focusY: number };
  /** Resting tilt; the print straightens on hover / keyboard focus. */
  tilt: string;
  /** Position in the scattered stack (top card first). */
  placement: string;
};

/**
 * cal.com's three tilted photo prints, same tilts and placements, with MilePay film photos.
 * Each one is a part of the Agency plan (no customer names: nothing here is a testimonial).
 */
export const storyPrints: StoryPrint[] = [
  {
    key: "seats",
    href: AGENCY_SIGNUP_HREF,
    label: agencyPlan.name,
    headline: `${agencyPlan.seats} seats for ${agencyPlan.monthly} a month`,
    photo: {
      src: "/milepay/film/agency-team-laptop.webp",
      alt: "Three teammates around one laptop at a table.",
      focusY: 0.45,
    },
    tilt: "1.2deg",
    placement: "left-0 top-0 z-30",
  },
  {
    key: "disputes",
    href: "/#features",
    label: "Dispute desk",
    headline: "Frozen milestones, one desk",
    photo: {
      src: "/milepay/film/contract-review.webp",
      alt: "Two people going over a contract at a table.",
      focusY: 0.6,
    },
    tilt: "-1.2deg",
    placement: "right-0 top-[22%] z-20",
  },
  {
    key: "tax",
    href: "/#tax",
    label: "Tax summary",
    headline: "One tax summary every month",
    photo: {
      src: "/milepay/film/desk-above-tax.webp",
      alt: "A desk from above: laptop, coffee, notebook and a calculator.",
      focusY: 0.5,
    },
    tilt: "-2deg",
    placement: "left-[14%] top-[49%] z-10",
  },
];
