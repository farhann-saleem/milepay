"use client";

// "Ask MilePay" for clients (LoopAI's assistant panel): suggested questions as small cards and
// an ask box. Answers are worked out on this device: questions about your own review queue,
// escrow, payments, funding or freelancers are answered from your demo data; anything else from
// MilePay's FAQ (src/components/sections/AskCorner/faq.ts). Nothing is sent anywhere.
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { findAnswer } from "@/components/sections/AskCorner/faq";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/milepay/format";
import { useCounterparties, useKpis, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { Button } from "../Button";
import { Input } from "../Field";
import {
  CircleCheckIcon,
  LockIcon,
  ShieldIcon,
  SnowflakeIcon,
  SparkIcon,
} from "../icons";
import {
  formatOnTime,
  useFundingQueue,
  useOnTime,
  usePaymentRows,
  useReviewQueue,
} from "./data";
import { ArrowUpIcon } from "./icons";

interface Answer {
  question: string;
  verdict: string;
  body: string[];
  link?: { label: string; href: string };
  source: "data" | "faq" | "none";
}

const SUGGESTIONS: { q: string; label: string; Icon: typeof LockIcon }[] = [
  {
    q: "What's waiting for my review?",
    label: "What's waiting for me?",
    Icon: CircleCheckIcon,
  },
  {
    q: "How much is locked in escrow?",
    label: "How much is locked?",
    Icon: LockIcon,
  },
  {
    q: "Who pays the tax on a release?",
    label: "Who pays the tax?",
    Icon: ShieldIcon,
  },
  {
    q: "What if we disagree?",
    label: "What if we disagree?",
    Icon: SnowflakeIcon,
  },
];

/** `**bold**` → <strong>. */
function rich(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong className="font-medium text-hp-ink" key={i}>
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));
const plural = (n: number, one: string, many = one + "s") =>
  `${n} ${n === 1 ? one : many}`;

export function AskPanel() {
  const { user } = useSession();
  const review = useReviewQueue();
  const funding = useFundingQueue();
  const people = useCounterparties();
  const onTime = useOnTime();
  const payments = usePaymentRows();
  const kpis = useKpis();
  const [value, setValue] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [thinking, setThinking] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!user) return null;
  const firstName = (user.contact?.name ?? user.name).split(" ")[0];

  /** Answer from the client's own data when the question is about it, else the FAQ. */
  const answerFor = (question: string): Answer => {
    const q = question.toLowerCase();
    const escrowNow = kpis.items.find((k) => k.key === "escrow")?.value ?? 0;
    const paid30 = kpis.items.find((k) => k.key === "paid");

    if (has(q, "review", "waiting", "approve", "submitted", "deliver")) {
      const open = review.filter((r) => !r.frozen);
      if (!open.length)
        return {
          question,
          source: "data",
          verdict: "Nothing is waiting for your review.",
          body: [
            "When a freelancer submits work it appears in your review queue with a protected preview.",
          ],
        };
      return {
        question,
        source: "data",
        verdict: `${plural(open.length, "delivery is", "deliveries are")} waiting for you.`,
        body: open
          .slice(0, 3)
          .map(
            (r) =>
              `**${r.milestone.title}** from ${r.freelancer?.name}: ${formatPKR(r.milestone.amount)}, ${r.revisions.used} of ${r.revisions.included} revisions used${r.revisions.left === 0 ? " (the next request becomes a paid change request)" : ""}.`,
          ),
        link: { label: "Go to the review queue", href: "/payments#review" },
      };
    }
    if (has(q, "tax")) {
      return {
        question,
        source: "data",
        verdict:
          "The freelancer pays it. You pay exactly the milestone amount.",
        body: [
          "MilePay works the tax out on the server when money is released: **0.25%** PSEB final tax for a freelancer registered with PSEB working for a client abroad, example admin rates otherwise.",
          "It's shown on your receipts for your records only; it never changes what you pay.",
        ],
        link: { label: "See receipts", href: routes.payments },
      };
    }
    if (has(q, "how much", "locked", "in escrow") && !has(q, "where")) {
      const locked = people.filter((p) => p.inEscrow > 0);
      return {
        question,
        source: "data",
        verdict: `${formatPKR(escrowNow)} is locked in escrow right now.`,
        body: [
          ...locked.map((p) => `${p.user.name}: **${formatPKR(p.inEscrow)}**`),
          "It's only released when you approve the work, or frozen if someone disputes.",
        ],
        link: { label: "See every movement", href: routes.payments },
      };
    }
    if (has(q, "paid", "spent", "spend", "pay ")) {
      const total = payments
        .filter((p) => p.kind === "released")
        .reduce((s, p) => s + p.amount, 0);
      return {
        question,
        source: "data",
        verdict: `You paid ${formatPKR(paid30?.value ?? 0)} in the last 30 days.`,
        body: [
          `The 30 days before: ${formatPKR(paid30?.previous ?? 0)}. In total you've released **${formatPKR(total)}** across ${plural(payments.filter((p) => p.kind === "released").length, "milestone")}.`,
        ],
        link: { label: "Download payments CSV", href: routes.payments },
      };
    }
    if (has(q, "fund", "draft", "lock")) {
      const toLock = funding.filter(
        (f) => f.kind === "fund" || f.kind === "fund_change",
      );
      return {
        question,
        source: "data",
        verdict: toLock.length
          ? `${plural(toLock.length, "milestone")} need${toLock.length === 1 ? "s" : ""} your lock.`
          : "Nothing needs funding right now.",
        body: toLock.length
          ? toLock
              .slice(0, 3)
              .map(
                (f) =>
                  `**${f.milestones[0]?.title}** for ${f.freelancer?.name}: ${formatPKR(f.amount)}`,
              )
          : ["Every agreed milestone is already locked in escrow."],
        link: toLock.length
          ? { label: "Go to Needs funding", href: "/payments#funding" }
          : undefined,
      };
    }
    if (
      has(
        q,
        "freelancer",
        "who do i",
        "who works",
        "team",
        "on time",
        "on-time",
      )
    ) {
      return {
        question,
        source: "data",
        verdict: `You work with ${plural(people.length, "freelancer")}.`,
        body: people.map(
          (p) =>
            `**${p.user.name}**: ${formatPKR(p.released)} paid, ${formatPKR(p.inEscrow)} locked, ${onTime[p.user.id]?.total ? `on time ${formatOnTime(onTime[p.user.id])}` : "no deliveries yet"}.`,
        ),
        link: { label: "All freelancers", href: routes.freelancers },
      };
    }
    const entry = findAnswer(question);
    if (entry) {
      const [verdict = "", ...body] = entry.answer;
      return {
        question,
        source: "faq",
        verdict,
        body: body.map((b) => b.replace(/contractor/gi, "freelancer")),
      };
    }
    return {
      question,
      source: "none",
      verdict: "I can only answer from your contracts and MilePay's FAQ here.",
      body: [
        "Try asking about your **review queue**, **escrow**, **payments**, **funding**, **freelancers**, **tax** or **disputes**.",
      ],
    };
  };

  const ask = (question: string) => {
    const text = question.trim();
    if (!text) return;
    window.clearTimeout(timer.current);
    setThinking(true);
    setAnswer(null);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    timer.current = window.setTimeout(
      () => {
        setAnswer(answerFor(text));
        setThinking(false);
      },
      reduced ? 0 : 450,
    );
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(value);
    setValue("");
  };

  return (
    <div className="grid gap-4">
      <div className="text-center">
        <p className="m-0 text-[14px] leading-5 text-hp-muted">
          Hi {firstName}
        </p>
        <p className="m-0 font-display text-[22px] leading-7 font-semibold text-hp-ink">
          What do you want to check?
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {SUGGESTIONS.map(({ q, label, Icon }) => (
          <button
            className="grid min-h-[76px] content-between gap-3 rounded-[12px] bg-hp-raised p-3 text-left text-[13px] leading-5 font-medium text-hp-ink shadow-hp-raised transition-[background-color,translate] duration-150 ease-out hover:-translate-y-px hover:bg-hp-surface-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            key={q}
            onClick={() => ask(q)}
            type="button"
          >
            <Icon
              aria-hidden="true"
              className="size-4 text-hp-accent-ink"
              strokeWidth={2.25}
            />
            {label}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="min-h-0">
        {thinking ? (
          <p className="m-0 flex items-center gap-2 rounded-[12px] bg-hp-raised px-3.5 py-3 text-[13px] leading-5 text-hp-muted shadow-hp-raised">
            <SparkIcon
              aria-hidden="true"
              className="size-4 animate-pulse motion-reduce:animate-none"
            />
            Looking through your contracts…
          </p>
        ) : answer ? (
          <div className="grid gap-2 rounded-[12px] bg-hp-raised px-3.5 py-3 shadow-hp-raised animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
            <p className="m-0 text-[12px] leading-4 text-hp-muted">
              {answer.question}
            </p>
            <p className="m-0 text-[15px] leading-5 font-medium text-hp-ink">
              {answer.verdict}
            </p>
            {answer.body.map((b, i) => (
              <p className="m-0 text-[13px] leading-5 text-hp-body" key={i}>
                {rich(b)}
              </p>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[12px] leading-4 text-hp-muted">
                {answer.source === "data"
                  ? "From your demo data"
                  : answer.source === "faq"
                    ? "From MilePay's FAQ"
                    : "No match"}
              </span>
              {answer.link ? (
                <Link
                  className="text-[13px] leading-5 font-medium text-hp-ink underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
                  href={answer.link.href}
                >
                  {answer.link.label}
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <form
        className="flex items-center gap-2"
        onSubmit={onSubmit}
        role="search"
      >
        <label className="sr-only" htmlFor="ask-milepay">
          Ask MilePay
        </label>
        <Input
          autoComplete="off"
          className={cn("h-10 rounded-[12px]")}
          id="ask-milepay"
          maxLength={200}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ask about escrow, payments, tax…"
          ref={inputRef}
          value={value}
        />
        <Button
          aria-label="Ask"
          disabled={!value.trim()}
          size="icon"
          tone="dark"
          type="submit"
        >
          <ArrowUpIcon />
        </Button>
      </form>
      <p className="m-0 text-center text-[12px] leading-4 text-hp-muted">
        Answered on this device. Nothing you type is sent anywhere.
      </p>
    </div>
  );
}
