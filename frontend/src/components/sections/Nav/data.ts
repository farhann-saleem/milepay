// Content of the main navigation: MilePay's mega-menus, the "Who it's for" audiences, the
// featured cards and the Security menu's featured stories. Links go to sections of this page
// (`/#…`), into the real app (/signin, /signup, /dashboard) or, for screens the app doesn't
// have yet, into the clickable prototype under /demo.

export type NavItem = {
  key: string;
  href: string;
  title: string;
  description: string;
  /** Section heading inside a mega-menu column (see `groupLabels`). */
  group?: string;
  /** Opens a demo account: listed in the menu's "Open in the demo" column with an ↗ mark. */
  demo?: boolean;
};

export type Industry = NavItem & { audiences: NavItem[] };

/** Cover illustration of a featured story, by kind (rendered by `PostCover`). */
export type CoverSpec = { type: "refusal" } | { type: "guards" } | { type: "states" };

export type Story = { title: string; description: string; href: string; cover: CoverSpec };

// ---- links into the app (sign-in with ?next= opens a screen after picking a demo account) ----

export const demoLinks = {
  /** "Try as Client" / "Try as Freelancer": the app's sign-in page lists the demo accounts by role. */
  client: "/signin",
  freelancer: "/signin",
  signIn: "/signin",
  getStarted: "/signup",
  hiring: "/signup?role=client",
  freelancerSignUp: "/signup?role=freelancer",
  /** "Open App" when signed in. */
  dashboard: "/dashboard",
  /** Logo menu's "Open the prototype": the app's sign-in. */
  prototype: "/signin",
  pricing: "/#agencies",
  faq: "/#faq",
  how: "/#how-it-works",
  architecture: "/architecture",
  ledger: "/signin?next=/ledger",
  /** The ledger page holds the chain check of the activity log. */
  log: "/signin?next=/ledger",
  /** Milestone 2 of contract #0042 (watermarked preview, Approve). */
  reviewAsClient: "/signin?next=/milestones/m2",
  /** The same milestone, as the freelancer. */
  reviewAsContractor: "/signin?next=/milestones/m2",
  /** The escrow section of this page. */
  contract: "/#escrow",
  /** Contract #0045 (Karachi Threads, domestic), its draft milestone. */
  domesticContract: "/signin?next=/milestones/m8",
};

/** Sections of this page that have an id. */
const onPage = {
  tax: "/#tax",
  architecture: "/#architecture",
  agency: "/#agencies",
};

/** Mega-menus with a dropdown, in trigger order. `value` is the Base UI item value. */
export const menus = [
  { value: "product", label: "Product" },
  { value: "who", label: "Who it's for" },
  { value: "security", label: "Security" },
  { value: "resources", label: "Resources" },
] as const;

export type MenuValue = (typeof menus)[number]["value"];
export type LinkMenu = "security" | "resources";

/** Links without a dropdown, after the mega-menus (cal.com's "Enterprise" and "Pricing"). */
export const plainLinks = [
  { href: onPage.agency, label: "Agencies" },
  { href: demoLinks.pricing, label: "Pricing" },
];

/** Column headings for item groups. */
export const groupLabels: Record<string, string> = {
  guards: "Guards",
  learn: "Learn",
  start: "Get going",
};

/** Heading of the column that lists links signing into a demo account, per menu. */
export const offSiteLabels: Record<LinkMenu, string> = {
  security: "Open in the demo",
  resources: "Open in the demo",
};

/**
 * Items that stay on the marketing pages. Links that open a demo account (the app's sign-in
 * page with a `?next=` screen) or an app page get an ↗ mark and their own column, like
 * cal.com's off-site links.
 */
export const onSite = (item: { href: string; demo?: boolean }) => !item.demo && !/^\/(signin\?|architecture)/.test(item.href);

/** Column layout of the link menus: each inner array is one column of groups. */
export const menuColumns: Record<LinkMenu, string[][]> = {
  security: [["guards"]],
  resources: [["learn", "start"]],
};

/** MilePay film photos, served from /milepay/film. `focus` is the object-position in percent. */
export type FilmName =
  | "agency-team-laptop"
  | "client-approves-phone"
  | "contract-review"
  | "desk-above-tax"
  | "editor-desk-lamp"
  | "hands-phone"
  | "photographer-street-tall"
  | "walking-laptop-bag-tall";
export type FilmPhoto = { photo: FilmName; focus: [number, number] };
export const filmSrc = (photo: string) => `/milepay/film/${photo}.webp`;
export const objectPosition = ([x, y]: [number, number]) => `${x}% ${y}%`;

// ---------------- Product ----------------

/** The two big cards at the top of the Product menu (drawn as mini MilePay screens). */
export const howItWorks = {
  key: "howItWorks",
  href: demoLinks.how,
  title: "How it works",
  description: "Draft, Funded, Submitted, Approved, Released. The server checks every step.",
};
export const escrowLock = {
  key: "escrowLock",
  href: demoLinks.contract,
  title: "Escrow lock",
  description: "The client locks the money before work starts.",
};

/** The photo cards under them. */
export const productItems: NavItem[] = [
  {
    key: "watermark",
    href: demoLinks.reviewAsClient,
    title: "Watermarked previews",
    description: "Clients review a marked copy. The clean file comes on release.",
  },
  {
    key: "taxLedger",
    href: demoLinks.ledger,
    title: "Tax ledger",
    description: "Export 0.25% with PSEB, 1% without (example). Worked out on the server.",
  },
  {
    key: "activityLog",
    href: demoLinks.log,
    title: "Activity log",
    description: "Every event is written once and chained by hash. Nobody can edit it.",
  },
];

/** Photo for each Product card. */
export const productPhotos: Record<string, FilmPhoto> = {
  watermark: { photo: "editor-desk-lamp", focus: [55, 50] },
  taxLedger: { photo: "desk-above-tax", focus: [50, 55] },
  activityLog: { photo: "contract-review", focus: [55, 60] },
};

/** The strip under the Product menu. */
export const update = {
  href: demoLinks.reviewAsClient,
  label: "Demo",
  text: "Northwind Media has a final cut waiting for review",
  cta: "Open it",
};

// ---------------- Who it's for ----------------

export const industries: Industry[] = [
  {
    key: "freelancers",
    href: demoLinks.freelancerSignUp,
    title: "Freelancers",
    description: "Get paid the day the client approves.",
    audiences: [
      {
        key: "videoEditors",
        href: demoLinks.freelancer,
        title: "Video editors",
        description: "Final cuts stay watermarked until the client approves.",
      },
      {
        key: "designers",
        href: demoLinks.reviewAsContractor,
        title: "Designers",
        description: "Previews go out marked. Clean files go out on release.",
      },
      {
        key: "developers",
        href: demoLinks.freelancerSignUp,
        title: "Developers",
        description: "Each sprint is a milestone your client funds before you start.",
      },
      {
        key: "writers",
        href: demoLinks.getStarted,
        title: "Writers and translators",
        description: "Revisions are counted, so one more pass has a limit.",
      },
    ],
  },
  {
    key: "agencies",
    href: onPage.agency,
    title: "Small agencies",
    description: "One ledger for a small team.",
    audiences: [
      {
        key: "studioOwners",
        href: onPage.agency,
        title: "Studio owners",
        description: "5 team seats and roles for teammates on the Agency plan.",
      },
      {
        key: "projectLeads",
        href: demoLinks.freelancer,
        title: "Project leads",
        description: "Every contract's escrow and state on one dashboard.",
      },
      {
        key: "taxTime",
        href: demoLinks.ledger,
        title: "Tax time",
        description: "A monthly tax summary, export and domestic kept apart.",
      },
      {
        key: "disputes",
        href: "/#features",
        title: "Disputes",
        description: "A dispute freezes the money until it is resolved.",
      },
    ],
  },
  {
    key: "abroad",
    href: demoLinks.hiring,
    title: "Clients abroad",
    description: "Your money is released only for work you approve.",
    audiences: [
      {
        key: "creators",
        href: demoLinks.reviewAsClient,
        title: "Creators and YouTubers",
        description: "Review a watermarked cut, then approve or ask for a revision.",
      },
      {
        key: "outsourcing",
        href: demoLinks.client,
        title: "Teams hiring in Pakistan",
        description: "Money locked per milestone, released only on approval.",
      },
      {
        key: "startups",
        href: onPage.architecture,
        title: "Startups",
        description: "Every step checked by the server and written to a log.",
      },
      {
        key: "exportTax",
        href: onPage.tax,
        title: "Export tax, handled",
        description: "0.25% final tax with PSEB registration, 1% without (example).",
      },
    ],
  },
  {
    key: "local",
    href: demoLinks.hiring,
    title: "Local clients",
    description: "Domestic invoices with the tax worked out.",
    audiences: [
      {
        key: "brands",
        href: onPage.tax,
        title: "Brands in Pakistan",
        description: "Sales tax and withholding shown before you fund.",
      },
      {
        key: "smallBusinesses",
        href: demoLinks.hiring,
        title: "Small businesses",
        description: "Money is released only for work you approve.",
      },
      {
        key: "karachiThreads",
        href: demoLinks.domesticContract,
        title: "Example: Karachi Threads",
        description: "Brand film rough cut, PKR 120,000, still in Draft.",
      },
    ],
  },
];

/** Tall photo shown beside each audience group. */
export const industryPhotos: Record<string, FilmPhoto> = {
  freelancers: { photo: "walking-laptop-bag-tall", focus: [40, 55] },
  agencies: { photo: "agency-team-laptop", focus: [50, 40] },
  abroad: { photo: "photographer-street-tall", focus: [50, 50] },
  local: { photo: "client-approves-phone", focus: [50, 40] },
};

// ---------------- Security ----------------

export const securityItems: NavItem[] = [
  {
    key: "steps",
    group: "guards",
    href: onPage.architecture,
    title: "Steps checked by the server",
    description: "Draft to Released, in order. No skips.",
  },
  {
    key: "log",
    group: "guards",
    href: onPage.architecture,
    title: "Log nobody can edit",
    description: "Written once and chained by hash.",
  },
  {
    key: "access",
    group: "guards",
    href: onPage.architecture,
    title: "Access control",
    description: "Each side sees only its own contracts.",
  },
  {
    key: "serverTax",
    group: "guards",
    href: onPage.tax,
    title: "Tax set by the server",
    description: "The browser never sends a tax figure.",
  },
  {
    key: "originals",
    group: "guards",
    href: onPage.architecture,
    title: "Private originals",
    description: "Clean files stay locked until release.",
  },
  {
    key: "architecture",
    href: demoLinks.architecture,
    title: "Architecture",
    description: "The live view, one request traced.",
  },
  {
    key: "chain",
    href: demoLinks.log,
    title: "Chain check",
    description: "The activity log, Chain intact.",
  },
];

/**
 * The Security menu's featured card. Like cal.com's AI menu, the first one is used for the
 * server render and a random one is picked after mount.
 */
export const stories: Story[] = [
  {
    title: "Release before approval? 403.",
    description: "Try it in the demo: the server refuses and logs the attempt.",
    href: onPage.architecture,
    cover: { type: "refusal" },
  },
  {
    title: "Four guards on every request",
    description: "Auth session, role guard, state machine and a log nobody can edit.",
    href: demoLinks.architecture,
    cover: { type: "guards" },
  },
  {
    title: "Five states, in order",
    description: "Skip one and the server answers 409. Every attempt is logged.",
    href: onPage.architecture,
    cover: { type: "states" },
  },
];

// ---------------- Resources ----------------

export const resourceItems: NavItem[] = [
  {
    key: "faq",
    group: "learn",
    href: demoLinks.faq,
    title: "FAQ",
    description: "The short answers, from escrow to tax.",
  },
  {
    key: "pricing",
    group: "learn",
    href: demoLinks.pricing,
    title: "Pricing",
    description: "Free, Pro and Agency, priced in PKR.",
  },
  {
    key: "taxSideBySide",
    group: "learn",
    href: onPage.tax,
    title: "Tax, side by side",
    description: "Export vs domestic, same milestone.",
  },
  {
    key: "signup",
    group: "start",
    href: demoLinks.getStarted,
    title: "Create an account",
    description: "Free to start. Takes a minute.",
  },
  {
    key: "signin",
    group: "start",
    href: demoLinks.signIn,
    title: "Sign in",
    description: "Back to your contracts.",
  },
  {
    key: "demoClient",
    href: demoLinks.client,
    title: "Demo account, as Client",
    description: "Northwind Media, work to review.",
    demo: true,
  },
  {
    key: "demoFreelancer",
    href: demoLinks.freelancer,
    title: "Demo account, as Freelancer",
    description: "EditSide Studio, a new invitation.",
    demo: true,
  },
];

/** The "Featured" photo card of the Resources menu. */
export type FeaturedEntry = FilmPhoto & { href: string; title: string; description: string };
export const featuredResource: FeaturedEntry = {
  photo: "hands-phone",
  focus: [50, 50],
  href: demoLinks.client,
  title: "IntraTech 3.0 prototype",
  description: "Every screen runs on demo data. No money moves and nothing is charged.",
};

// ---------------- Try the demo ----------------

/** Face photos of the demo cast (`public/milepay/avatars`). */
export const avatarSrc = (name: string) => `/milepay/avatars/${name}.webp`;

/** The demo accounts offered by the "Try the demo" menu, each with its person's photo. */
export const demoAccounts = [
  {
    key: "client",
    role: "Client",
    name: "Northwind Media",
    person: "Sara",
    avatar: avatarSrc("sara-northwind"),
    hint: "Has new work waiting for review",
    href: demoLinks.client,
  },
  {
    key: "freelancer",
    role: "Freelancer",
    name: "EditSide Studio",
    person: "Hamza",
    avatar: avatarSrc("hamza-editside"),
    hint: "Has a new contract invitation",
    href: demoLinks.freelancer,
  },
] as const;
