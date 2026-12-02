// Where MilePay's users come from: shown in the hub and the list under it.
// These are places clients and freelancers already meet, not integrations or partners.

export type Place = {
  name: string;
  file: string;
  line: string;
  who: "Clients" | "Freelancers";
  invert?: boolean;
};

/** Logo files live in /public/milepay/logos. `line` is the list text (from the prototype's APP_TEXT). */
export const places = {
  linkedin: {
    name: "LinkedIn",
    file: "linkedin.svg",
    who: "Clients",
    line: "A founder messages you about a project. Send a MilePay link so the budget is locked first.",
  },
  instagram: {
    name: "Instagram",
    file: "instagram.svg",
    who: "Clients",
    line: "A brand DMs you after seeing a post. Turn the chat into milestones with money held up front.",
  },
  facebook: {
    name: "Facebook",
    file: "facebook.svg",
    who: "Clients",
    line: "Found work in a group? Move it here so payment does not rest on trust alone.",
  },
  x: {
    name: "X",
    file: "x.svg",
    who: "Clients",
    invert: true,
    line: "A thread turns into a gig. Share your MilePay link so the client can fund the first milestone.",
  },
  youtube: {
    name: "YouTube",
    file: "youtube.svg",
    who: "Clients",
    line: "A creator needs an editor. They fund each video as a milestone, and approving it releases the money.",
  },
  whatsapp: {
    name: "WhatsApp",
    file: "whatsapp.svg",
    who: "Clients",
    line: "Many deals start with a forwarded number. Paste the MilePay link into the same chat.",
  },
  behance: {
    name: "Behance",
    file: "behance.svg",
    who: "Freelancers",
    line: "Designers bring their portfolio, so clients see past work before funding a milestone.",
  },
  dribbble: {
    name: "Dribbble",
    file: "dribbble.svg",
    who: "Freelancers",
    line: "Found a designer here? Hire them through MilePay, and money is released per approved milestone.",
  },
  github: {
    name: "GitHub",
    file: "github.svg",
    who: "Freelancers",
    invert: true,
    line: "Developers link their repos. The client approves, and MilePay releases the payment.",
  },
  tiktok: {
    name: "TikTok",
    file: "tiktok.svg",
    who: "Freelancers",
    invert: true,
    line: "Editors of short videos show their cuts here. Book one, and money is released per approved video.",
  },
  discord: {
    name: "Discord",
    file: "discord.svg",
    who: "Freelancers",
    line: "Creator and developer servers share gigs. Post a MilePay link to keep the deal safe.",
  },
  reddit: {
    name: "Reddit",
    file: "reddit.svg",
    who: "Freelancers",
    line: "Hiring threads bring offers from strangers. Move the deal here before any work starts.",
  },
} satisfies Record<string, Place>;

export type PlaceSlug = keyof typeof places;

/** Left of the hub: where clients come from. */
export const reads: PlaceSlug[] = ["linkedin", "instagram", "facebook", "x", "youtube", "whatsapp"];
/** Right of the hub: where freelancers come from. */
export const writes: PlaceSlug[] = ["behance", "dribbble", "github", "tiktok", "discord", "reddit"];


/** Captions above each side of the hub. */
export const sideCaption = { reads: "Clients come from", writes: "Freelancers come from" } as const;

/**
 * Some logos are drawn white for dark backgrounds (X, GitHub, TikTok). In light mode they are
 * inverted, with a hue turn so TikTok keeps its colours.
 */
export const lightInvert = (place: Place) => place.invert && "invert hue-rotate-180 dark:invert-0 dark:hue-rotate-0";
