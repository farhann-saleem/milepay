"use client";

// "Ask anything else": the last FAQ row. It makes no network calls: the question is matched against
// MilePay's FAQ text on the page and the answer plays cal.com's states: "Reading the FAQ" (orb
// sweeps), then the answer streams in (orb ripples), with a Stop button while busy.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useOnScreen, useStill } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { faqRowClass } from "./FaqAccordion";
import { ParticleOrb } from "./ParticleOrb";
import { askCopy, askTiming, fallbackAnswer, faqs, followups, synonyms } from "./data";

type Status = "idle" | "thinking" | "streaming" | "done" | "stopped";
type AskState = { question: string; text: string; status: Status };

const IDLE: AskState = { question: "", text: "", status: "idle" };

const STOP_WORDS = new Set([
  "the", "and", "for", "how", "can", "who", "are", "you", "your", "what", "does", "with", "that", "this", "from",
  "have", "about", "which", "there", "their", "they", "will", "when", "where", "why", "its", "any", "not", "but",
  "get", "has", "was", "our", "out", "all",
]);

/** Lower-case words of 3+ letters, minus filler words, with a plural "s" trimmed. */
const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .map((w) => (w.length > 4 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));

/**
 * Picks the FAQ answer that best matches the question (first sentence as the headline), or the
 * fallback. A word found in a question counts 3, in that question's synonyms 2, in its answer 1.
 */
function answerFor(question: string) {
  const asked = new Set(words(question));
  let best: { score: number; answer: string } = { score: 0, answer: "" };
  for (const faq of faqs) {
    const inQuestion = new Set(words(faq.question));
    const inSynonyms = new Set(words((synonyms[faq.key] ?? []).join(" ")));
    const inAnswer = new Set(words(faq.answer));
    let score = 0;
    for (const w of asked) score += inQuestion.has(w) ? 3 : inSynonyms.has(w) ? 2 : inAnswer.has(w) ? 1 : 0;
    if (score > best.score) best = { score, answer: faq.answer };
  }
  if (best.score < 2) return fallbackAnswer;
  const [, headline = best.answer, rest = ""] = /^(.+?[.?!])\s+([\s\S]*)$/.exec(best.answer) ?? [];
  return rest ? `${headline}\n\n${rest}` : headline;
}

/**
 * Local version of cal.com's `useAsk`: same statuses and stop behaviour. With `whole` (reduced
 * motion) the text is not revealed piece by piece; it appears in one go when finished.
 */
function useLocalAsk({ whole }: { whole: boolean }) {
  const [state, setState] = useState<AskState>(IDLE);
  const timers = useRef<number[]>([]);
  const streamed = useRef("");
  const clear = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);

  const ask = useCallback(
    (raw: string) => {
      const question = raw.trim();
      if (!question) return;
      clear();
      streamed.current = "";
      setState({ question, text: "", status: "thinking" });
      const full = answerFor(question);
      const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
      const stream = (shown: number) => {
        const text = full.slice(0, shown);
        streamed.current = text;
        if (shown >= full.length) {
          clear();
          setState((s) => ({ ...s, text: full, status: "done" }));
          return;
        }
        if (!whole) setState((s) => ({ ...s, text, status: "streaming" }));
        later(() => stream(shown + askTiming.chunkSize), askTiming.chunkEvery);
      };
      later(() => stream(askTiming.chunkSize), askTiming.thinking);
    },
    [whole],
  );

  const stop = useCallback(() => {
    clear();
    setState((s) => (s.status === "thinking" || s.status === "streaming" ? { ...s, text: streamed.current, status: "stopped" } : s));
  }, []);

  return { ...state, ask, stop, busy: state.status === "thinking" || state.status === "streaming" };
}

export function FaqAsk() {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  const still = useStill();
  const answer = useLocalAsk({ whole: still });
  const { status, busy } = answer;
  const submit = (q: string) => {
    if (q.trim() && !busy) answer.ask(q);
  };

  return (
    <div className={cn(faqRowClass, "py-2 pr-5 pl-4 max-md:py-1 max-md:pr-4 max-md:pl-3")} data-faq-ask ref={ref}>
      <form
        className="flex items-center gap-3 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
      >
        {/* The orb only runs while the row is on screen: idle, sweeping while reading, rippling while answering. */}
        <span aria-hidden="true" className="size-8 shrink-0 text-foreground">
          {onScreen && (
            <ParticleOrb
              brightnessScale={1.25}
              decorative
              dotScale={1.4}
              minOpacity={0.6}
              particleCount={56}
              size={32}
              state={status === "thinking" ? "analyzing" : status === "streaming" ? "talking" : "idle"}
            />
          )}
        </span>
        <label className="sr-only" htmlFor="faq-ask">
          {askCopy.label}
        </label>
        <input
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent py-1 font-display text-[20px] text-foreground outline-none placeholder:text-muted-foreground max-md:text-[17px]"
          dir="auto"
          id="faq-ask"
          maxLength={300}
          onChange={(e) => setValue(e.target.value)}
          placeholder={askCopy.label}
          value={value}
        />
        {busy ? (
          <button
            aria-label={askCopy.stop}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-colors duration-100 ease-out active:bg-foreground/85"
            key="stop"
            onClick={answer.stop}
            type="button"
          >
            <SquareIcon />
          </button>
        ) : (
          // Send turns dark once there is something to ask.
          <button
            aria-label={askCopy.ask}
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full transition-[background-color,color] duration-150 ease-out enabled:active:opacity-85",
              value.trim() ? "bg-foreground text-background" : "bg-(--faq-toggle,var(--color-muted)) text-muted-foreground",
            )}
            disabled={!value.trim()}
            key="send"
            type="submit"
          >
            <ArrowRightIcon />
          </button>
        )}
      </form>
      {status === "thinking" || (still && status === "streaming") ? (
        <p aria-live="polite" className="animate-pulse pb-5 pl-11 text-muted-foreground text-sm" data-ask-reading>
          {askCopy.reading}
        </p>
      ) : null}
      {answer.text ? (
        <div
          aria-busy={busy}
          aria-live="polite"
          className="faq-answer pr-12 pb-5 pl-11 [--ask-card:var(--color-hp-raised)] max-md:pr-1 max-md:pl-0"
        >
          <AskAnswer
            asked={answer.question}
            note={status === "stopped" ? <p className="m-0 text-[14px] text-hp-muted">{askCopy.stopped}</p> : null}
            onFollowup={(q) => {
              setValue(q);
              submit(q);
            }}
            settled={status === "done" || status === "stopped"}
            text={answer.text}
          />
        </div>
      ) : null}
      {status === "stopped" && !answer.text ? (
        <p className="m-0 pr-12 pb-5 pl-11 text-[14px] text-hp-muted max-md:pr-1 max-md:pl-0">{askCopy.stopped}</p>
      ) : null}
    </div>
  );
}

const focusRing = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-hp-ink)]";

/**
 * The answer card, simplified from cal.com's `AskAnswer`: the first paragraph is the headline,
 * the rest is body text; follow-up questions appear once the answer has settled.
 */
function AskAnswer({
  text,
  settled,
  note,
  onFollowup,
  asked,
}: {
  asked: string;
  text: string;
  settled: boolean;
  note: ReactNode;
  onFollowup: (question: string) => void;
}) {
  const [verdict = "", ...rest] = text.split(/\n\s*\n/);
  // Suggest two questions other than the one just asked.
  const next = followups.filter((q) => q.toLowerCase() !== asked.trim().toLowerCase()).slice(0, 2);
  return (
    <div className="grid gap-4" data-ask-answer>
      {verdict ? (
        <div data-ask-verdict>
          <p className="m-0 text-balance font-display text-[20px] text-hp-ink leading-[1.25] max-sm:text-[18px]" dir="auto">
            {verdict}
          </p>
        </div>
      ) : null}
      {rest.length ? (
        <div className="text-[15px] text-hp-muted leading-[1.55]" data-ask-body>
          {rest.map((paragraph, i) => (
            <p className="m-0 text-pretty [&+*]:mt-3" dir="auto" key={i}>
              {paragraph}
            </p>
          ))}
        </div>
      ) : null}
      {note}
      {settled && next.length ? (
        <ul aria-label={askCopy.askNext} className="m-0 flex list-none flex-wrap gap-2 p-0" data-ask-followups>
          {next.map((q) => (
            <li className="min-w-0 max-w-full" key={q}>
              <button
                className={cn(
                  "min-h-8 max-w-full truncate rounded-[10px] bg-[color-mix(in_srgb,var(--color-hp-ink)_5%,transparent)] px-3 py-1.5 text-start text-[13px] text-hp-body transition-colors duration-100 ease-out hover:bg-[color-mix(in_srgb,var(--color-hp-ink)_9%,transparent)] hover:text-hp-ink motion-reduce:transition-none",
                  focusRing,
                )}
                dir="auto"
                onClick={() => onFollowup(q)}
                type="button"
              >
                {q}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="lucide lucide-arrow-right size-4"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function SquareIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="lucide lucide-square size-3 fill-current"
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
    </svg>
  );
}
