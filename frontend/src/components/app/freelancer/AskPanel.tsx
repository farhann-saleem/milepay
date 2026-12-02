"use client";

// LoopAI's assistant card as "Ask MilePay": greeting, four live suggestion tiles, FAQ prompts
// and an ask box. Answers are computed locally (./ask.ts): your numbers from the store, then
// MilePay's FAQ. Nothing is sent anywhere.
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentType, type FormEvent, type ReactNode, type SVGProps } from "react";
import { cn } from "@/lib/cn";
import { useKpis, usePriorityTasks, useTaxLedger } from "@/lib/milepay/hooks";
import type { User } from "@/lib/milepay/types";
import { Button } from "../Button";
import { ArrowUpRightIcon, ChevronLeftIcon, ChevronRightIcon, LockIcon, SparkIcon } from "../icons";
import { CARD, FOCUS_RING, INPUT } from "../styles";
import { ASK_SUGGESTED, ASK_TILES, answer, type AskReply } from "./ask";
import { useClientRows } from "./data";
import { ClockIcon, ReceiptIcon, SendIcon } from "./icons";
import { REVEAL, stagger } from "./motion";

const TILE_ICON: ComponentType<SVGProps<SVGSVGElement>>[] = [SparkIcon, LockIcon, ReceiptIcon, ClockIcon];

/** **bold** → <strong>. */
function Rich({ text }: { text: string }) {
  const parts = text.split("**");
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <strong className="font-semibold text-hp-ink" key={i}>
            {p}
          </strong>
        ) : (
          p
        ),
      )}
    </>
  );
}

function Reply({ reply, onAsk }: { reply: AskReply; onAsk: (q: string) => void }) {
  return (
    <div className="grid gap-3">
      <p className={cn(REVEAL, "m-0 ml-auto max-w-[85%] rounded-[14px] rounded-br-[6px] bg-hp-ink px-3 py-2 text-[14px] leading-5 text-hp-on-ink")}>{reply.question}</p>
      <div className={cn(REVEAL, "grid gap-3")} style={stagger(1, 0, 120)}>
        <p className="m-0 text-[12px] leading-4 text-hp-muted">
          {reply.source === "live" ? "From your demo data" : reply.source === "faq" ? "From MilePay's FAQ" : "Not sure"}
        </p>
        <p className="m-0 text-[15px] leading-6 font-medium text-hp-ink">{reply.verdict}</p>
        {reply.body.map((b, i) => (
          <p className="m-0 text-[14px] leading-6 text-hp-body" key={i}>
            <Rich text={b} />
          </p>
        ))}
        {reply.lines?.length ? (
          <ul className="m-0 grid list-none gap-0 overflow-hidden rounded-[12px] bg-hp-plate p-0 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
            {reply.lines.map((l, i) => {
              const inner = (
                <>
                  <span className="min-w-0 truncate text-hp-body">{l.label}</span>
                  <span className="shrink-0 font-medium text-hp-ink tabular-nums">{l.value}</span>
                </>
              );
              const cls = "flex min-h-10 items-center justify-between gap-3 px-3 py-2 text-[13px] leading-5";
              return (
                <li className="border-b border-hp-line last:border-b-0" key={i}>
                  {l.href ? (
                    <Link className={cn(cls, "no-underline transition-colors hover:bg-foreground/[0.04]", FOCUS_RING)} href={l.href}>
                      {inner}
                    </Link>
                  ) : (
                    <span className={cls}>{inner}</span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
        {reply.links.length ? (
          <div className="flex flex-wrap gap-2">
            {reply.links.map((l) => (
              <Button href={l.href} key={l.href} size="sm" tone="gray">
                {l.label}
                <ArrowUpRightIcon />
              </Button>
            ))}
          </div>
        ) : null}
        <div className="grid gap-1 pt-1">
          <p className="m-0 text-[12px] leading-4 text-hp-muted">Ask next</p>
          {reply.followups.map((f) => (
            <button
              className={cn("flex w-fit items-center gap-1 rounded-md text-left text-[14px] leading-6 text-hp-ink underline decoration-hp-line underline-offset-4 transition-colors hover:decoration-hp-ink", FOCUS_RING)}
              key={f}
              onClick={() => onAsk(f)}
              type="button"
            >
              {f}
              <ChevronRightIcon className="size-3.5 text-hp-muted" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AskPanel({ user, className }: { user: User; className?: string }) {
  const kpis = useKpis();
  const tasks = usePriorityTasks();
  const clients = useClientRows();
  const ledger = useTaxLedger();
  const [text, setText] = useState("");
  const [reply, setReply] = useState<AskReply | null>(null);
  const [thinking, setThinking] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const first = (user.contact?.name ?? user.name).split(" ")[0];

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const ask = (question: string) => {
    const q = question.trim();
    if (!q) return;
    setText("");
    setThinking(q);
    if (timer.current) clearTimeout(timer.current);
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(
      () => {
        setReply(answer(q, { user, kpis, tasks, clients, ledger }));
        setThinking(null);
        scroller.current?.scrollTo({ top: 0 });
      },
      reduce ? 0 : 450,
    );
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(text);
  };

  let body: ReactNode;
  if (thinking) {
    body = (
      <div aria-live="polite" className="grid gap-3">
        <p className="m-0 ml-auto max-w-[85%] rounded-[14px] rounded-br-[6px] bg-hp-ink px-3 py-2 text-[14px] leading-5 text-hp-on-ink">{thinking}</p>
        <p className="m-0 inline-flex items-center gap-2 text-[14px] leading-5 text-hp-muted">
          <span aria-hidden="true" className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <span className="size-1.5 animate-pulse rounded-full bg-hp-muted motion-reduce:animate-none" key={i} style={{ animationDelay: `${i * 150}ms` }} />
            ))}
          </span>
          Checking your numbers…
        </p>
      </div>
    );
  } else if (reply) {
    body = (
      <div aria-live="polite">
        <Reply onAsk={ask} reply={reply} />
      </div>
    );
  } else {
    body = (
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-2">
          {ASK_TILES.map((t, i) => {
            const Icon = TILE_ICON[i]!;
            return (
              <button
                className={cn(
                  REVEAL,
                  "flex min-h-[88px] flex-col items-start justify-between gap-3 rounded-[14px] bg-hp-raised p-3 text-left shadow-hp-raised transition-[background-color,translate] duration-150 ease-out hover:-translate-y-px hover:bg-hp-surface-2 motion-reduce:hover:translate-y-0",
                  FOCUS_RING,
                )}
                key={t}
                onClick={() => ask(t)}
                style={stagger(i, 300, 70)}
                type="button"
              >
                <span aria-hidden="true" className="grid size-7 place-items-center rounded-[8px] bg-hp-ink text-hp-on-ink">
                  <Icon className="size-3.5" strokeWidth={2.25} />
                </span>
                <span className="text-[13px] leading-5 font-medium text-hp-ink">{t}</span>
              </button>
            );
          })}
        </div>
        <div className="grid gap-1">
          <p className="m-0 text-[12px] leading-4 text-hp-muted">Or ask about MilePay</p>
          {ASK_SUGGESTED.map((s) => (
            <button
              className={cn("flex w-fit items-center gap-1 rounded-md text-left text-[14px] leading-6 text-hp-body transition-colors hover:text-hp-ink", FOCUS_RING)}
              key={s}
              onClick={() => ask(s)}
              type="button"
            >
              {s}
              <ChevronRightIcon className="size-3.5 text-hp-muted" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby="ask-title" className={cn(CARD, "flex min-w-0 flex-col bg-hp-plate p-5 max-tablet:p-4", className)} id="ask">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-[13px] leading-5 text-hp-muted">Hi, {first}</p>
          <h2 className="m-0 font-display text-[22px] leading-7 font-semibold text-hp-ink" id="ask-title">
            {reply || thinking ? "Ask MilePay" : "How can I help you?"}
          </h2>
        </div>
        {reply ? (
          <Button
            onClick={() => {
              setReply(null);
              setThinking(null);
            }}
            size="sm"
            tone="ghost"
          >
            <ChevronLeftIcon />
            Suggestions
          </Button>
        ) : (
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-hp-ink text-hp-on-ink">
            <SparkIcon className="size-4" />
          </span>
        )}
      </header>

      <div className="mt-4 max-h-[440px] min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]" ref={scroller}>
        {body}
      </div>

      <form className="mt-4 grid gap-2" onSubmit={onSubmit}>
        <label className="relative block">
          <span className="sr-only">Ask MilePay</span>
          <input
            className={cn(INPUT, "h-11 rounded-[14px] pr-12 text-[14px]")}
            maxLength={200}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask about escrow, tax, a client…"
            value={text}
          />
          <button
            aria-label="Ask"
            className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-[10px] bg-hp-ink text-hp-on-ink transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:outline-none disabled:opacity-40"
            disabled={!text.trim()}
            type="submit"
          >
            <SendIcon className="size-3.5" />
          </button>
        </label>
        <p className="m-0 text-[12px] leading-4 text-hp-muted">Answers come from your demo data and MilePay&apos;s FAQ. Nothing leaves your browser.</p>
      </form>
    </section>
  );
}
