// FAQ content (MilePay's 8 questions from the prototype's site.js FAQ) and the Ask box's local
// answers. The Ask box never calls a service: it matches the question against the text below.

export type FaqEntry = { key: string; question: string; answer: string };
export type FaqGroup = { title: string; items: FaqEntry[] };

export const faqGroups: FaqGroup[] = [
  {
    title: "Basics",
    items: [
      {
        key: "what",
        question: "What is MilePay?",
        answer:
          "Milestone escrow for freelancers and small agencies. The client locks the money. The freelancer does the work. The client approves, and the freelancer gets paid. Tax is worked out and logged on the way.",
      },
      {
        key: "who",
        question: "Who is it for?",
        answer:
          "Pakistani freelancers and small agencies who work in milestones, especially for clients abroad. Clients use it too: their money is released only for work they approve.",
      },
    ],
  },
  {
    title: "Money and tax",
    items: [
      {
        key: "held",
        question: "Where is the money held?",
        answer:
          "In this prototype, funding is recorded in MilePay's escrow ledger. There is no payment gateway yet, as the hackathon brief allows. In production a licensed payment partner would hold the funds.",
      },
      {
        key: "tax",
        question: "How is tax calculated?",
        answer:
          "On the server, never in your browser. Income from a client abroad counts as IT export: 0.25% final tax if the freelancer is PSEB registered, 1% if not (example). Local clients are domestic invoices with sales tax and withholding; those rates are set by the admin. MilePay is not tax advice, so confirm with your tax adviser.",
      },
      {
        key: "pseb",
        question: "Do I need PSEB registration?",
        answer:
          "For the 0.25% export rate, yes. Without it the example rate is 1%. MilePay asks for your registration when you set up a contract with a client abroad.",
      },
    ],
  },
  {
    title: "Safety",
    items: [
      {
        key: "skip",
        question: "Can a step be skipped?",
        answer:
          "No. Every milestone goes Draft → Funded → Submitted → Approved → Released. Any other move is refused by the server and written to the log. You can try it in the demo.",
      },
      {
        key: "log",
        question: "Can anyone edit the transaction log?",
        answer:
          "No. Entries are written once. Each one carries a fingerprint of the one before it, so changing any row breaks the chain and shows up straight away.",
      },
      {
        key: "dispute",
        question: "What if we disagree?",
        answer:
          "Either side can raise a dispute. The money is frozen until it is resolved, so nobody can move it in the meantime.",
      },
    ],
  },
];

/** All questions in order (the Ask box searches these). */
export const faqs: FaqEntry[] = faqGroups.flatMap((g) => g.items);

/** Extra words that point at a question even when the visitor phrases it differently. */
export const synonyms: Record<string, string[]> = {
  what: ["milepay", "escrow", "work", "works", "explain"],
  who: ["freelancer", "agency", "agencies", "client", "contractor", "freelancers", "use", "user", "audience", "pakistan"],
  held: ["money", "funds", "bank", "gateway", "safe", "payment", "pay", "paid", "hold", "stored"],
  tax: ["fbr", "export", "domestic", "rate", "rates", "withholding", "sales", "percent"],
  pseb: ["register", "registration", "registered", "pseb"],
  skip: ["skip", "jump", "release", "released", "releasing", "approve", "approved", "approving", "approval", "before", "early", "order", "state", "step", "cheat", "hack", "bypass", "403"],
  log: ["ledger", "edit", "change", "changed", "delete", "tamper", "hash", "chain", "audit", "immutable", "record", "history"],
  dispute: ["disagree", "dispute", "refund", "fight", "frozen", "freeze", "argue", "unhappy"],
};

/** Copy for the Ask box. */
export const askCopy = {
  label: "Ask anything else",
  ask: "Ask",
  stop: "Stop",
  reading: "Reading the FAQ",
  stopped: "You stopped the answer here.",
  askNext: "Ask next",
};

/** Shown when the question does not match anything above. */
export const fallbackAnswer = [
  "This box answers on the page, from the questions above.",
  "",
  "It sends nothing anywhere, so it can only match your question to those answers. Try asking about escrow, tax, PSEB registration, disputes or the transaction log, or open the demo and try MilePay yourself.",
].join("\n");

/** Follow-up questions offered under an answer (the one just asked is left out, two are shown). */
export const followups = ["How is tax calculated?", "Can a step be skipped?", "What if we disagree?"];

/** Timing of the simulated answer (ms). */
export const askTiming = {
  /** "Reading the FAQ" before the first words appear. */
  thinking: 900,
  /** Delay between streamed chunks. */
  chunkEvery: 45,
  /** Characters per streamed chunk. */
  chunkSize: 9,
};
