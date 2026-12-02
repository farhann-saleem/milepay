// "Ask MilePay" answers, computed in the browser: live numbers from the store first (escrow,
// tasks, tax, releases, funding, disputes, a client by name), then the homepage FAQ
// (src/components/sections/AskCorner/faq.ts). Nothing is sent anywhere.
import { findAnswer } from "@/components/sections/AskCorner/faq";
import { INCOME_TYPE_LABEL } from "@/lib/milepay/constants";
import { formatPKR } from "@/lib/milepay/format";
import { routes } from "@/lib/milepay/routes";
import type { KpiSet, PriorityTask, TaxLedger } from "@/lib/milepay/selectors";
import type { IncomeType, User } from "@/lib/milepay/types";
import type { ClientRow } from "./data";

export interface AskLine {
  label: string;
  value: string;
  href?: string;
}

export interface AskReply {
  question: string;
  /** "live" = from your data; "faq" = from MilePay's FAQ; "none" = no match. */
  source: "live" | "faq" | "none";
  verdict: string;
  /** Paragraphs; **bold** allowed. */
  body: string[];
  lines?: AskLine[];
  links: { label: string; href: string }[];
  followups: string[];
}

export interface AskContext {
  user: User;
  kpis: KpiSet;
  tasks: PriorityTask[];
  clients: ClientRow[];
  ledger: TaxLedger;
}

/** Tiles shown before anything is asked (live questions). */
export const ASK_TILES = ["What needs me today?", "How much is in escrow?", "My tax in the last 30 days", "Who hasn't funded yet?"] as const;
/** Text suggestions under the tiles (FAQ questions). */
export const ASK_SUGGESTED = ["How is tax calculated?", "What if we disagree?", "What does the client see before paying?"];

const pkr = (n: number) => formatPKR(n);
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const kpi = (ctx: AskContext, key: string) => ctx.kpis.items.find((k) => k.key === key);

/** Site rule: no dashes in visible copy. Spaced dashes become commas; word-word hyphens a space. */
function noDash(s: string) {
  return s.replace(/\s[—–-]\s/g, ", ").replace(/[—–]/g, " to ").replace(/([A-Za-z])-([A-Za-z])/g, "$1 $2");
}

function has(q: string, re: RegExp) {
  return re.test(q);
}

/** Answer a question. Live data wins when the question is about "my" numbers. */
export function answer(question: string, ctx: AskContext): AskReply {
  const q = ` ${question.toLowerCase().replace(/[’']/g, "'")} `;
  const base = { question, links: [] as AskReply["links"] };

  // ---- a client by name ("How is Northwind doing?")
  const client = ctx.clients.find((c) => {
    const words = [c.user.name.split(" ")[0]!, c.user.contact?.name.split(" ")[0] ?? ""].filter((w) => w.length > 2).map((w) => w.toLowerCase());
    return words.some((w) => new RegExp(`\\b${w}\\b`).test(q));
  });
  if (client) {
    return {
      ...base,
      source: "live",
      verdict: `${client.user.name}: ${client.health.label.toLowerCase()}.`,
      body: [
        `${client.health.hint} You have **${plural(client.activeContracts, "active contract")}** with them${client.pendingContracts ? ` and ${plural(client.pendingContracts, "invitation")} pending` : ""}.`,
      ],
      lines: [
        { label: "Released to you", value: pkr(client.released) },
        { label: "In escrow now", value: pkr(client.inEscrow) },
        { label: "Drafted, not funded", value: pkr(client.unfunded) },
        { label: "Needs you", value: plural(client.needsYou, "milestone") },
      ],
      links: [{ label: `Open ${client.user.name}`, href: client.href }],
      followups: ["What needs me today?", "Who hasn't funded yet?"],
    };
  }

  // ---- what needs me
  if (has(q, /(needs? me|needs? you|needs? my|\btodo\b|to do|to-do|priorit|what's next|whats next|should i do|on me|\btoday\b|urgent)/)) {
    const mine = ctx.tasks.filter((t) => !["awaiting_acceptance", "awaiting_quote", "dispute_open", "chase_funding"].includes(t.kind));
    return {
      ...base,
      source: "live",
      verdict: mine.length ? `${plural(mine.length, "thing")} need${mine.length === 1 ? "s" : ""} you.` : "Nothing needs you right now.",
      body: mine.length
        ? ["Most urgent first. Disputes freeze money, so they come first; then quotes and work to submit."]
        : ["Your clients are reviewing or funding. You'll see new work, quotes and disputes here."],
      lines: mine.slice(0, 4).map((t) => ({ label: t.title, value: t.counterparty?.name ?? "", href: t.href })),
      links: [{ label: "Manage milestones", href: "/dashboard#milestones" }],
      followups: ["Who hasn't funded yet?", "How much is in escrow?"],
    };
  }

  // ---- escrow (my numbers)
  if (has(q, /\b(escrow|locked)\b/) && has(q, /\b(my|how much|what's|whats|what is|total|in escrow|now)\b/)) {
    const k = kpi(ctx, "escrow");
    const holders = ctx.clients.filter((c) => c.inEscrow > 0).sort((a, b) => b.inEscrow - a.inEscrow);
    return {
      ...base,
      source: "live",
      verdict: `${pkr(k?.value ?? 0)} is locked in escrow for you.`,
      body: [
        `That's money your clients have already recorded for funded, submitted or approved milestones. It's released to you the moment they approve. ${k ? `Change ${ctx.kpis.compareLabel}: **${formatPKR(k.delta, { sign: true })}**.` : ""}`,
      ],
      lines: holders.slice(0, 4).map((c) => ({ label: c.user.name, value: pkr(c.inEscrow), href: c.href })),
      links: [{ label: "All clients", href: routes.clients }],
      followups: ["What needs me today?", "Where is the money held?"],
    };
  }

  // ---- my tax
  if (has(q, /\btax/) && has(q, /\b(my|how much|paid|pay|this month|30 days|so far|owe|did i)\b/) && !has(q, /(how is|calculat|rate|pseb|local client)/)) {
    const k = kpi(ctx, "tax");
    const types = (Object.keys(ctx.ledger.byType) as IncomeType[]).filter((t) => ctx.ledger.byType[t].count > 0);
    return {
      ...base,
      source: "live",
      verdict: `${pkr(k?.value ?? 0)} in tax over the last 30 days.`,
      body: [
        `Worked out on the server at each release${k ? `, on ${pkr(kpi(ctx, "released")?.value ?? 0)} released` : ""}. All time: **${pkr(ctx.ledger.totals.tax)}** on ${plural(ctx.ledger.totals.count, "release")}.`,
        ctx.user.pseb ? "You're registered with PSEB, so work for clients abroad is taxed at the 0.25% export rate." : "You have no PSEB number, so work for clients abroad is taxed at the example export rate for freelancers without PSEB.",
      ],
      lines: types.map((t) => ({ label: INCOME_TYPE_LABEL[t], value: `${pkr(ctx.ledger.byType[t].tax)} tax` })),
      links: [{ label: "Open the ledger", href: routes.ledger }],
      followups: ["How is tax calculated?", "Do I need PSEB registration?"],
    };
  }

  // ---- who hasn't funded
  if (has(q, /\b(fund|funded|funding|unfunded|chase|owe|owes)\b/) && has(q, /\b(who|which|hasn't|hasnt|not|chase|unfunded|owe|owes|yet)\b/)) {
    const waiting = ctx.clients.filter((c) => c.unfunded > 0).sort((a, b) => b.unfunded - a.unfunded);
    const total = waiting.reduce((s, c) => s + c.unfunded, 0);
    return {
      ...base,
      source: "live",
      verdict: waiting.length ? `${plural(waiting.length, "client")} ha${waiting.length === 1 ? "s" : "ve"} ${pkr(total)} drafted but not funded.` : "Every drafted milestone is funded.",
      body: [waiting.length ? "Don't start work until a milestone is funded: funded money can't be taken back without a dispute." : "Nothing to chase. Start work on funded milestones."],
      lines: waiting.slice(0, 4).map((c) => ({ label: c.user.name, value: pkr(c.unfunded), href: c.href })),
      links: [{ label: "All clients", href: routes.clients }],
      followups: ["What needs me today?", "Where is the money held?"],
    };
  }

  // ---- disputes
  if (has(q, /disput/) && has(q, /\b(my|any|open|do i|which|active|have)\b/)) {
    const rows = ctx.clients.flatMap((c) => c.rows.filter((r) => r.disputed));
    return {
      ...base,
      source: "live",
      verdict: rows.length ? `${plural(rows.length, "milestone")} ${rows.length === 1 ? "is" : "are"} disputed.` : "No open disputes.",
      body: [rows.length ? "The money stays frozen in escrow until the dispute is resolved. Reply with what was agreed and what you delivered." : "Money is only frozen when you or a client raises a dispute."],
      lines: rows.map((r) => ({ label: r.milestone.title, value: `${r.counterparty?.name ?? ""} · ${pkr(r.milestone.amount)}`, href: r.href })),
      links: [{ label: "Disputed milestones", href: "/dashboard#milestones" }],
      followups: ["What if we disagree?", "What needs me today?"],
    };
  }

  // ---- earnings / released
  if (has(q, /\b(earn|earned|earning|earnings|released|income|made|revenue|top client|best client|biggest)\b/) && !has(q, /\bwhen\b/)) {
    const k = kpi(ctx, "released");
    const top = [...ctx.clients].sort((a, b) => b.released - a.released);
    return {
      ...base,
      source: "live",
      verdict: `${pkr(k?.value ?? 0)} released to you in the last 30 days.`,
      body: [`${k ? `That's **${formatPKR(k.delta, { sign: true })}** ${ctx.kpis.compareLabel}. ` : ""}All time you've been paid **${pkr(ctx.ledger.totals.gross)}** gross, **${pkr(ctx.ledger.totals.net)}** after tax.`],
      lines: top.slice(0, 4).map((c) => ({ label: c.user.name, value: pkr(c.released), href: c.href })),
      links: [{ label: "Open the ledger", href: routes.ledger }],
      followups: ["My tax in the last 30 days", "How much is in escrow?"],
    };
  }

  // ---- the FAQ
  const entry = findAnswer(question);
  if (entry) {
    const fix = (s: string) => s.replace(/\bContractors?\b/g, (w) => (w.endsWith("s") ? "Freelancers" : "Freelancer")).replace(/\bcontractors?\b/g, (w) => (w.endsWith("s") ? "freelancers" : "freelancer"));
    const [verdict, ...body] = entry.answer.map((a) => noDash(fix(a)));
    const appLinks: Record<string, { label: string; href: string }> = {
      tax: { label: "Open the ledger", href: routes.ledger },
      pseb: { label: "Open the ledger", href: routes.ledger },
      domestic: { label: "Open the ledger", href: routes.ledger },
      log: { label: "Check the chain", href: routes.ledger },
      dispute: { label: "Disputed milestones", href: "/dashboard#milestones" },
      paid: { label: "Released milestones", href: routes.ledger },
      revisions: { label: "Manage milestones", href: "/dashboard#milestones" },
    };
    return {
      ...base,
      source: "faq",
      verdict: verdict ?? entry.question,
      body,
      links: appLinks[entry.id] ? [appLinks[entry.id]!] : [],
      followups: entry.followups.map((f) => noDash(fix(f))),
    };
  }

  return {
    ...base,
    source: "none",
    verdict: "I can't answer that one here yet.",
    body: ["I answer from your demo data (escrow, tasks, tax, releases, funding, disputes, a client by name) and from MilePay's FAQ. Try one of these:"],
    links: [],
    followups: ["What needs me today?", "How is tax calculated?"],
  };
}
