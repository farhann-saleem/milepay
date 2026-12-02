// What "Ask MilePay" knows: the prototype's FAQ (public/demo/site.js, Basics / Money and tax /
// Safety) plus a few product facts from the same prototype (pricing, previews, revisions, the
// demo accounts). Each entry is matched by keywords; nothing is sent anywhere.
import { demoLinks } from "../Nav/data";

export type AskLink = { title: string; href: string; where: string };

export type FaqEntry = {
  id: string;
  group: string;
  question: string;
  /** First paragraph is the large "verdict"; the rest is body text (**bold** allowed). */
  answer: string[];
  /** Words and phrases that point at this entry (lower case). Phrases count double. */
  keywords: string[];
  /** Up to 3 figures shown as cal.com's fact card: `value=label`. Each value must appear in the answer. */
  facts?: string;
  /** The primary "next" button under the answer. */
  next?: { label: string; href: string };
  /** Pages listed under the answer. */
  links?: AskLink[];
  /** Two suggested follow-up questions (must be questions of other entries). */
  followups: [string, string];
};

const where = {
  faq: "On this page",
  pricing: "On this page",
  signIn: "Sign in, pick a demo account",
  prototypeFreelancer: "Sign in as Freelancer",
  page: "On this page",
};

export const FAQ: FaqEntry[] = [
  // ---- Basics ----
  {
    id: "what",
    group: "Basics",
    question: "What is MilePay?",
    answer: [
      "Milestone escrow for freelancers and small agencies.",
      "The client locks the money. The freelancer does the work. The client approves, and the freelancer gets paid. Tax is worked out and logged on the way.",
      "Every milestone moves **Draft → Funded → Submitted → Approved → Released**, and the server checks each step.",
    ],
    keywords: ["milepay", "what is milepay", "escrow", "explain", "overview", "how does it work", "how it works", "milestone escrow"],
    next: { label: "Try it as Client", href: demoLinks.client },
    links: [{ title: "How it works", href: demoLinks.how, where: "On this page" }],
    followups: ["Who is it for?", "Where is the money held?"],
  },
  {
    id: "who",
    group: "Basics",
    question: "Who is it for?",
    answer: [
      "Pakistani freelancers and small agencies who work in milestones, especially for clients abroad.",
      "Clients use it too: their money is released only for work they approve. Roles are always **Client** (locks the money and approves) and **Freelancer** (does the work and gets paid).",
    ],
    keywords: ["who", "for whom", "who is it for", "freelancer", "freelancers", "agency", "agencies", "pakistan", "pakistani", "roles", "client or freelancer", "contractor"],
    next: { label: "Try it as Freelancer", href: demoLinks.freelancer },
    links: [
      { title: "I'm a freelancer", href: demoLinks.freelancerSignUp, where: "Create an account" },
      { title: "I'm a client", href: demoLinks.hiring, where: "Create an account" },
    ],
    followups: ["What is MilePay?", "How much does it cost?"],
  },
  // ---- Money and tax ----
  {
    id: "money",
    group: "Money and tax",
    question: "Where is the money held?",
    answer: [
      "In this prototype, funding is recorded in MilePay's escrow ledger.",
      "There is no payment gateway yet, as the hackathon brief allows. In production a licensed payment partner would hold the funds. No real money moves in the demo.",
    ],
    keywords: ["money", "held", "hold", "where", "bank", "funds", "funded", "fund", "payment gateway", "gateway", "safe", "real money", "transfer", "wallet", "deposit"],
    links: [{ title: "FAQ", href: demoLinks.faq, where: where.faq }],
    followups: ["When does the freelancer get paid?", "What if we disagree?"],
  },
  {
    id: "tax",
    group: "Money and tax",
    question: "How is tax calculated?",
    answer: [
      "On the server, never in your browser.",
      "Income from a client abroad counts as IT export. A PSEB registered freelancer pays **0.25%** final tax: on a PKR 150,000 milestone that is **PKR 375**, so the freelancer keeps **PKR 149,625**. Without PSEB registration the example rate is 1%.",
      "Local clients are domestic invoices with sales tax and withholding; those rates are set by the admin and shown as example rates. MilePay is not tax advice, so confirm with your tax adviser.",
    ],
    keywords: ["tax", "taxes", "calculated", "calculate", "export", "domestic", "0.25", "sales tax", "withholding", "fbr", "rate", "rates", "ledger", "invoice"],
    facts: "0.25%=Export tax with PSEB | PKR 375=Tax on PKR 150,000 | PKR 149,625=Freelancer keeps",
    next: { label: "See the tax side by side", href: "/#tax" },
    links: [{ title: "Tax ledger", href: demoLinks.ledger, where: where.prototypeFreelancer }],
    followups: ["Do I need PSEB registration?", "What does a local client pay?"],
  },
  {
    id: "pseb",
    group: "Money and tax",
    question: "Do I need PSEB registration?",
    answer: [
      "For the 0.25% export rate, yes. Without it the example rate is 1%.",
      "MilePay asks for your registration when you set up a contract with a client abroad. In the demo, EditSide Studio is registered as **PSEB 21837** (a sample number).",
    ],
    keywords: ["pseb", "registration", "register", "registered", "software export board", "export rate"],
    links: [{ title: "FAQ", href: demoLinks.faq, where: where.faq }],
    followups: ["How is tax calculated?", "Who is it for?"],
  },
  {
    id: "domestic",
    group: "Money and tax",
    question: "What does a local client pay?",
    answer: [
      "A domestic invoice carries sales tax and withholding.",
      "On the same PKR 150,000 milestone, the example rates come to about **PKR 24,000** in tax, so the freelancer keeps about **PKR 126,000**. The rates are set by the admin and labelled as examples until they are verified.",
    ],
    keywords: ["local", "domestic", "tax", "pakistan client", "karachi", "sales tax", "withholding", "inside pakistan"],
    facts: "PKR 24,000=Tax, at example rates | PKR 126,000=Freelancer keeps",
    next: { label: "See the tax side by side", href: "/#tax" },
    followups: ["How is tax calculated?", "Do I need PSEB registration?"],
  },
  // ---- Safety ----
  {
    id: "skip",
    group: "Safety",
    question: "Can a step be skipped?",
    answer: [
      "No. Every milestone goes Draft → Funded → Submitted → Approved → Released.",
      "Any other move is refused by the server and written to the log: releasing before approval returns **403**, skipping a step returns **409**. You can try it in the demo.",
    ],
    keywords: ["skip", "skipped", "step", "steps", "jump", "state", "states", "transition", "cheat", "bypass", "early", "release early", "release before", "before approval", "before approving", "403", "409", "hack"],
    facts: "403=Release before approval | 409=Skipped step",
    next: { label: "Open /architecture", href: demoLinks.architecture },
    followups: ["Can anyone edit the transaction log?", "What if we disagree?"],
  },
  {
    id: "log",
    group: "Safety",
    question: "Can anyone edit the transaction log?",
    answer: [
      "No. Entries are written once.",
      "Each one carries a fingerprint (a SHA256 hash) of the one before it, so changing any row breaks the chain and shows up straight away. The ledger shows **Chain intact** while every link checks out.",
    ],
    keywords: ["edit", "log", "transaction", "ledger", "change", "tamper", "immutable", "hash", "chain", "delete", "audit", "insert-only", "history"],
    next: { label: "See the activity log", href: demoLinks.log },
    followups: ["Can a step be skipped?", "Where is the money held?"],
  },
  {
    id: "dispute",
    group: "Safety",
    question: "What if we disagree?",
    answer: [
      "Either side can raise a dispute.",
      "The money is frozen until it is resolved, so nobody can move it in the meantime. A dispute is a flag on the milestone, not an extra state.",
    ],
    keywords: ["disagree", "dispute", "disputes", "conflict", "refund", "freeze", "frozen", "problem", "unhappy", "argue", "not happy"],
    links: [{ title: "FAQ", href: demoLinks.faq, where: where.faq }],
    followups: ["What happens when a client asks for more?", "Where is the money held?"],
  },
  // ---- Product ----
  {
    id: "paid",
    group: "Product",
    question: "When does the freelancer get paid?",
    answer: [
      "The day the client approves.",
      "Approval releases the milestone automatically: the watermark comes off, the tax entry is written and the net amount is recorded as released. In the demo, November's released total is **PKR 380,000**, with **PKR 950** tax.",
    ],
    keywords: ["paid", "pay", "payout", "get paid", "receive", "release", "released", "approve", "approval", "when", "late payment", "on time"],
    facts: "PKR 380,000=Released in November | PKR 950=Tax on it",
    next: { label: "Try it as Freelancer", href: demoLinks.freelancer },
    followups: ["What does the client see before approving?", "How is tax calculated?"],
  },
  {
    id: "watermark",
    group: "Product",
    question: "What does the client see before approving?",
    answer: [
      "A watermarked preview.",
      "Until the client approves, they review a copy marked **MILEPAY · NOT APPROVED**. The clean file is served only after approval, when the money is released.",
    ],
    keywords: ["watermark", "watermarked", "preview", "file", "deliverable", "unpaid", "clean file", "download", "steal", "before paying", "before approving"],
    next: { label: "Review it as Client", href: demoLinks.reviewAsClient },
    followups: ["What happens when a client asks for more?", "When does the freelancer get paid?"],
  },
  {
    id: "revisions",
    group: "Product",
    question: "What happens when a client asks for more?",
    answer: [
      "Included revisions are counted, and new work becomes a paid change request.",
      "The revision meter shows how many are used (for example **2 of 2**). A revision note that asks for new work, like a 60 second trailer, is flagged as new scope and becomes a change request, for example **PKR 35,000**.",
    ],
    keywords: ["revision", "revisions", "scope", "scope creep", "change request", "more work", "extra", "small changes", "changes", "trailer", "meter"],
    facts: "2 of 2=Revisions used | PKR 35,000=Change request",
    next: { label: "Review it as Client", href: demoLinks.reviewAsClient },
    followups: ["What if we disagree?", "What does the client see before approving?"],
  },
  {
    id: "pricing",
    group: "Product",
    question: "How much does it cost?",
    answer: [
      "Free to start. Pro is PKR 2,900 a month and Agency PKR 7,900.",
      "Billed yearly, Pro is PKR 2,300 and Agency PKR 6,300 a month. Free covers 1 active contract; Pro adds unlimited contracts, the scope check and paid change requests; Agency adds 5 team seats, roles and a dispute desk. These are prototype prices: no payment is taken in the demo.",
    ],
    keywords: ["price", "prices", "pricing", "cost", "costs", "plan", "plans", "free", "pro", "agency plan", "subscription", "fee", "fees", "how much", "seats"],
    facts: "PKR 2,900=Pro, per month | PKR 7,900=Agency, per month",
    next: { label: "See pricing", href: demoLinks.pricing },
    followups: ["Who is it for?", "How do I try it?"],
  },
  {
    id: "demo",
    group: "Product",
    question: "How do I try it?",
    answer: [
      "Open a demo account. Nothing to fill in.",
      "As **Client** you are Northwind Media, with a final cut waiting for review. As **Freelancer** you are EditSide Studio, with a new contract invitation. Everything runs on demo data.",
    ],
    keywords: ["try", "demo", "test", "sign up", "signup", "account", "login", "log in", "sign in", "start", "northwind", "editside", "prototype"],
    next: { label: "Try it as Client", href: demoLinks.client },
    links: [
      { title: "Try it as Freelancer", href: demoLinks.freelancer, where: where.signIn },
      { title: "Create an account", href: demoLinks.getStarted, where: "Free to start" },
    ],
    followups: ["What is MilePay?", "How much does it cost?"],
  },
];

/** Questions shown before anything is typed. */
export const SUGGESTED = ["What is MilePay?", "How is tax calculated?", "Where is the money held?", "Can a step be skipped?"];

const normalise = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9.%\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;

/** Score an entry against a question: phrases count 2, words 1 (prefix match for 5+ letters). */
function score(entry: FaqEntry, text: string, words: string[]) {
  if (normalise(entry.question) === text) return 100;
  let total = 0;
  for (const keyword of entry.keywords) {
    if (keyword.includes(" ")) {
      if (text.includes(` ${keyword} `) || text.includes(` ${keyword}`)) total += 2;
    } else if (words.includes(keyword)) {
      total += 1;
    } else if (keyword.length >= 5 && words.some((word) => word.length >= 4 && (word.startsWith(keyword) || keyword.startsWith(word)))) {
      total += 0.5;
    }
  }
  return total;
}

/** The best entry for a question, or null when nothing matches well enough. */
export function findAnswer(question: string): FaqEntry | null {
  const text = normalise(question);
  const words = text.trim().split(" ");
  let best: FaqEntry | null = null;
  let bestScore = 0;
  for (const entry of FAQ) {
    const s = score(entry, text, words);
    if (s > bestScore) {
      best = entry;
      bestScore = s;
    }
  }
  return bestScore >= 1 ? best : null;
}

/** The text "streamed" for an entry: fact line first, prose, then the follow-ups line. */
export function answerText(entry: FaqEntry | null) {
  if (!entry) {
    return [
      "I can only answer from MilePay's FAQ here, and that question isn't in it yet.",
      "",
      "Ask about **escrow**, **tax**, **safety**, **pricing** or **the demo**, or open the full FAQ.",
      "",
      "::followups What is MilePay? | How is tax calculated?",
    ].join("\n");
  }
  return [
    ...(entry.facts ? [`::component fact ${entry.facts}`] : []),
    entry.answer.join("\n\n"),
    "",
    `::followups ${entry.followups.join(" | ")}`,
  ].join("\n");
}

/** Links under an answer: the entry's own, or the FAQ when nothing matched. */
export function answerLinks(entry: FaqEntry | null): { next?: FaqEntry["next"]; links: AskLink[] } {
  if (!entry) return { next: { label: "Open the FAQ", href: demoLinks.faq }, links: [] };
  return { next: entry.next, links: entry.links ?? [] };
}
