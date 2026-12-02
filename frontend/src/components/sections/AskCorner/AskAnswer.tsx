// Renders an Ask answer the way cal.com's AskAnswer does: the first paragraph as a large
// "verdict", a fact card (`::component fact value=label | …` on the first line), the rest as
// muted body text (with **bold**), an optional note, then, once the answer has settled, the
// pages it points to, a primary "next" button and up to two follow-up questions from a
// `::followups a | b` line. (cal.com's version also renders charts, plans and people from its
// API's markup; MilePay's FAQ answers don't use those.)
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { AskLink } from "./faq";
import { ArrowRightIcon, ArrowUpRightIcon } from "./icons";
import { opensDemo } from "./links";

/** Focus ring shared by the Ask UI. */
export const FOCUS_RING =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-hp-ink)]";
const ROW_HOVER =
  "transition-colors duration-100 ease-out hover:bg-[color-mix(in_srgb,var(--color-hp-ink)_4%,transparent)] motion-reduce:transition-none";
/** cal.com's plain button shape at size md. */
const NEXT_BUTTON =
  "rounded-[12px] pt-px font-medium transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px] inline-flex max-w-full items-center justify-center bg-foreground text-background no-underline hover:bg-[color-mix(in_srgb,var(--color-foreground)_88%,var(--color-background))]";

type Fact = { value: string; label: string };

/** `**bold**` → <strong>. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-medium text-hp-ink">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}

/** `value=label | value=label` → facts (at most 3, each value with a digit, like cal.com). */
function parseFacts(spec: string): Fact[] | null {
  const facts: Fact[] = [];
  for (const part of spec.split("|")) {
    const [value = "", ...label] = part.split("=");
    const fact = { value: value.trim(), label: label.join("=").trim() };
    if (!fact.value || !fact.label || fact.value.length > 14 || fact.label.length > 60 || !/\d/.test(fact.value)) return null;
    facts.push(fact);
  }
  return facts.length && facts.length <= 3 ? facts : null;
}

/** Split streamed text into a fact card, prose and (when settled) follow-up questions. */
function parse(text: string, settled: boolean) {
  const lines = text.split("\n");
  // A half-streamed directive line is hidden until it completes.
  if (!settled && /^\s*:/.test(lines.at(-1) ?? "")) lines.pop();
  const first = lines.findIndex((line) => line.trim() !== "");
  const last = lines.findLastIndex((line) => line.trim() !== "");
  let facts: Fact[] | null = null;
  let followups: string[] = [];
  const prose: string[] = [];
  lines.forEach((line, i) => {
    if (!line.trimStart().startsWith("::")) return void prose.push(line);
    const component = i === first ? /^::component\s+fact\s+(.+)$/.exec(line.trim()) : null;
    if (component?.[1]) facts = parseFacts(component[1]);
    const match = settled && i === last ? /^::followups\s+(.+)$/.exec(line.trim()) : null;
    if (match?.[1]) {
      followups = match[1]
        .split(/\s+\|\s+/)
        .map((q) => q.trim())
        .filter((q) => q.length > 2 && q.length <= 120 && !q.startsWith("::"))
        .slice(0, 2);
    }
  });
  const paragraphs = prose
    .join("\n")
    .replace(/^\s+/, "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return { facts: facts as Fact[] | null, verdict: paragraphs[0] ?? "", rest: paragraphs.slice(1), followups };
}

/**
 * cal.com's fact card: big figures with a label. A figure fades in once the streamed prose
 * mentions it; when the answer settles, figures the prose never mentions are dropped.
 */
function FactCard({ facts, prose, settled }: { facts: Fact[]; prose: string; settled: boolean }) {
  const plain = prose.replace(/\*\*/g, "");
  const said = new Set(facts.filter((fact) => plain.includes(fact.value)).map((fact) => fact.value));
  const shown = settled ? facts.filter((fact) => said.has(fact.value)) : facts;
  if (!shown.length) return null;
  return (
    <dl
      aria-label="Key figures"
      className="rounded-[16px] bg-[var(--ask-card,color-mix(in_srgb,var(--color-hp-ink)_4%,transparent))] m-0 grid grid-cols-[repeat(var(--facts),minmax(0,1fr))] gap-x-6 gap-y-3 px-5 py-4 max-sm:grid-cols-1"
      data-ask-facts
      style={{ "--facts": shown.length } as CSSProperties}
    >
      {shown.map((fact) => (
        <div
          key={fact.value}
          className={cn(
            "min-w-0 transition-opacity duration-150 ease-out motion-reduce:transition-none",
            !said.has(fact.value) && "opacity-0",
          )}
          data-ask-fact={fact.value}
        >
          <dt className="sr-only">{fact.label}</dt>
          <dd className="m-0 truncate font-display text-[26px] text-hp-ink tabular-nums leading-none max-tablet:text-[22px]">
            {fact.value}
          </dd>
          <dd aria-hidden="true" className="m-0 mt-1.5 truncate text-[13px] text-hp-muted leading-snug">
            {fact.label}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The pages an answer points to, as cal.com's link rows (→ on this site, ↗ into the demo app). */
function LinkList({ links, onNavigate }: { links: AskLink[]; onNavigate?: () => void }) {
  return (
    <section aria-label="Pages" className="border-hp-line-2 border-t pt-3">
      <ul className="m-0 grid list-none gap-0.5 p-0">
        {links.map((link) => (
          <li key={link.title} className="min-w-0">
            <a
              className={cn("-mx-2 flex min-w-0 items-center gap-3 rounded-[10px] px-2 py-2 no-underline", ROW_HOVER, FOCUS_RING)}
              href={link.href}
              onClick={onNavigate}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] text-hp-ink" dir="auto">
                  {link.title}
                </span>
                <span className="block truncate text-[13px] text-hp-muted">{link.where}</span>
              </span>
              {opensDemo(link.href) ? (
                <ArrowUpRightIcon className="size-4 shrink-0 text-hp-muted" />
              ) : (
                <ArrowRightIcon className="size-4 shrink-0 text-hp-muted" />
              )}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AskAnswer({
  text,
  settled,
  note,
  links = [],
  next,
  onFollowup,
  onNavigate,
}: {
  text: string;
  settled: boolean;
  note?: ReactNode;
  links?: AskLink[];
  next?: { label: string; href: string };
  onFollowup?: (question: string) => void;
  onNavigate?: () => void;
}) {
  const { facts, verdict, rest, followups } = parse(text, settled);
  return (
    <div className="grid gap-4" data-ask-answer="true">
      {verdict ? (
        <div data-ask-verdict="true">
          <p className="m-0 text-balance font-display text-[20px] text-hp-ink leading-[1.25] max-sm:text-[18px]" dir="auto">
            {inline(verdict)}
          </p>
        </div>
      ) : null}
      {facts && (rest.length || settled) ? (
        <FactCard facts={facts} prose={`${verdict}\n${rest[0] ?? ""}`} settled={settled} />
      ) : null}
      {rest.length ? (
        <div className="text-[15px] text-hp-muted leading-[1.55]" data-ask-body="true">
          {rest.map((paragraph, i) => (
            <p key={i} className="m-0 text-pretty [&+*]:mt-3" dir="auto">
              {inline(paragraph)}
            </p>
          ))}
        </div>
      ) : null}
      {note}
      {settled && links.length ? <LinkList links={links} onNavigate={onNavigate} /> : null}
      {settled && next ? (
        <div className="flex">
          <a className={cn(NEXT_BUTTON, FOCUS_RING)} href={next.href} onClick={onNavigate}>
            <span className="truncate" data-ask-next>
              {next.label}
            </span>
            <ArrowRightIcon className="size-4 shrink-0" />
          </a>
        </div>
      ) : null}
      {settled && onFollowup && followups.length ? (
        <ul aria-label="Ask next" className="m-0 flex list-none flex-wrap gap-2 p-0" data-ask-followups="true">
          {followups.map((question) => (
            <li key={question} className="min-w-0 max-w-full">
              <button
                className={cn(
                  "min-h-8 max-w-full truncate rounded-[10px] bg-[color-mix(in_srgb,var(--color-hp-ink)_5%,transparent)] px-3 py-1.5 text-start text-[13px] text-hp-body transition-colors duration-100 ease-out hover:bg-[color-mix(in_srgb,var(--color-hp-ink)_9%,transparent)] hover:text-hp-ink motion-reduce:transition-none",
                  FOCUS_RING,
                )}
                dir="auto"
                onClick={() => onFollowup(question)}
                type="button"
              >
                {question}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
