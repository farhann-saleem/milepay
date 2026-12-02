"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export type CodeTab = {
  label: string;
  code: string;
  /** "prompt" renders plain prose; anything else is syntax-highlighted. */
  language?: string;
  /** Custom panel content instead of code (no copy button). */
  content?: React.ReactNode;
};

const KEYWORDS = new Set([
  "import",
  "export",
  "default",
  "function",
  "return",
  "from",
  "const",
  "await",
  "async",
  "new",
  "GET",
  "POST",
  "PATCH",
  "PUT",
  "DELETE",
  "curl",
  "HTTP",
  "UPDATE",
  "SET",
  "WHERE",
  "ERROR",
]);

type Kind = "kw" | "str" | "key" | "tag" | "num" | "flag" | "comment" | "punct" | "plain";

const KIND: Record<Kind, string> = {
  kw: "font-semibold text-hp-ink",
  str: "text-[#15803d] dark:text-[#4ade80]",
  key: "text-hp-ink",
  tag: "text-[#b45309] dark:text-[#fbbf24]",
  num: "text-hp-accent",
  flag: "text-hp-subtle",
  comment: "text-hp-muted",
  punct: "text-hp-subtle",
  plain: "text-hp-body",
};

/** Splits one line of code into coloured tokens (strings, keys, tags, flags, numbers, keywords, comments). */
export function tokenize(line: string): { text: string; kind: Kind }[] {
  const comment = /^(\s*)(\/\/.*|#.*)$/.exec(line);
  if (comment)
    return [
      { text: comment[1] ?? "", kind: "plain" },
      { text: comment[2] ?? "", kind: "comment" },
    ];
  const tokens: { text: string; kind: Kind }[] = [];
  for (const match of line.matchAll(
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')(\s*:)?|(<\/?[A-Za-z][\w.]*|\/>|<\/?>)|(\s--?[a-zA-Z][\w-]*)|(\b\d[\d.:TZ-]*\b)|([A-Za-z_$][\w$]*)|(\s+)|(.)/g,
  )) {
    const [text, str, colon, tag, flag, num, word, space] = match;
    if (str) {
      tokens.push({ text: str, kind: colon ? "key" : "str" });
      if (colon) tokens.push({ text: colon, kind: "punct" });
    } else if (tag) tokens.push({ text, kind: "tag" });
    else if (flag) tokens.push({ text, kind: "flag" });
    else if (num) tokens.push({ text, kind: "num" });
    else if (word) tokens.push({ text, kind: KEYWORDS.has(word) ? "kw" : "plain" });
    else if (space) tokens.push({ text, kind: "plain" });
    else tokens.push({ text, kind: "punct" });
  }
  return tokens;
}

function CopyIcon() {
  return (
    <svg
      aria-hidden="true"
      className="lucide lucide-copy size-4"
      fill="none"
      height="24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect height="14" rx="2" ry="2" width="14" x="8" y="8" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      className="lucide lucide-check size-4"
      fill="none"
      height="24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/** Copies `text`; the icon turns into a check (and screen readers hear "Copied") for 1.6s. */
export function CopyCode({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      aria-label={copied ? "Copied" : "Copy code"}
      className="flex size-8 shrink-0 items-center justify-center rounded-lg text-hp-muted transition-colors duration-100 ease-out hover:bg-hp-tint/[0.06] hover:text-hp-ink"
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        });
      }}
      type="button"
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}

/**
 * Moves a highlight pill under the element matching `selector` inside the track. The first time
 * it appears it only fades in (no slide); after that it glides (see `.sliding-pill` CSS). Follows
 * resizes of the track.
 */
function useSlidingPill(selector: string, current: number) {
  const track = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const el = pill.current;
      if (!el) return;
      const target = track.current?.querySelector<HTMLElement>(selector);
      if (!target) {
        el.dataset.visible = "false";
        return;
      }
      const appearing = el.dataset.visible !== "true";
      if (appearing) el.style.transitionProperty = "opacity";
      el.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
      el.style.width = `${target.offsetWidth}px`;
      el.style.height = `${target.offsetHeight}px`;
      if (appearing) {
        el.getBoundingClientRect(); // flush so the jump isn't animated
        el.style.transitionProperty = "";
      }
      el.dataset.visible = "true";
    };
    place();
    const observer = new ResizeObserver(place);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
  }, [selector, current]);
  return { track, pill };
}

/**
 * Tabbed code box (compact variant: no title row, copy button in the tab bar). Tabs follow the
 * ARIA tabs pattern: arrow keys / Home / End move between tabs (wrapping) and focus follows.
 */
export function CodeTabs({ tabs, title }: { tabs: CodeTab[]; title?: string }) {
  const [current, setCurrent] = useState(0);
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const { track, pill } = useSlidingPill('[aria-selected="true"]', current);
  const tab = tabs[current] ?? tabs[0];
  if (!tab) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const target = ({ ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 } as Record<
      string,
      number
    >)[e.key];
    if (target === undefined) return;
    e.preventDefault();
    const next = (target + tabs.length) % tabs.length;
    setCurrent(next);
    buttons.current[next]?.focus();
  };

  const lines = tab.code.replace(/\n$/, "").split("\n");
  const isPrompt = tab.language === "prompt";

  return (
    <div
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-hp-line-2 bg-hp-surface text-left"
      data-code
    >
      <div className="flex items-center gap-3 border-hp-line-2 border-b px-3 py-2.5">
        <div
          aria-label={title ?? "Code samples"}
          className="relative isolate -my-1 flex min-w-0 flex-1 gap-1 overflow-x-auto py-1"
          ref={track}
          role="tablist"
        >
          <span
            aria-hidden="true"
            className="sliding-pill pointer-events-none absolute top-0 left-0 -z-10 rounded-lg bg-hp-tint/[0.07]"
            ref={pill}
          />
          {tabs.map((t, i) => {
            const selected = i === current;
            return (
              <button
                aria-controls={`${id}-panel`}
                aria-selected={selected}
                className={cn(
                  "h-8 shrink-0 rounded-lg px-3 text-[13px] leading-none font-medium whitespace-nowrap transition-colors duration-100 ease-out",
                  selected ? "text-hp-ink" : "text-hp-muted hover:text-hp-ink",
                )}
                id={`${id}-tab-${i}`}
                key={t.label}
                onClick={() => setCurrent(i)}
                onKeyDown={onKeyDown}
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                role="tab"
                tabIndex={selected ? 0 : -1}
                type="button"
              >
                {t.label}
              </button>
            );
          })}
        </div>
        <div className="-my-1 -me-1.5">{tab.content ? <div className="size-8" /> : <CopyCode text={tab.code} />}</div>
      </div>
      <div aria-labelledby={`${id}-tab-${current}`} className="relative grid min-h-0" id={`${id}-panel`} role="tabpanel">
        <div className="flex min-w-0 flex-col">
          {tab.content ? (
            <div className="h-[136px] overflow-auto px-5 py-4 max-sm:h-[156px] max-sm:px-4">{tab.content}</div>
          ) : (
            <pre
              className={cn(
                "m-0 overflow-auto px-5 pt-3 pb-5 text-[12.5px] leading-[21px] max-sm:px-4",
                "h-[136px] pt-4 whitespace-pre-wrap max-sm:h-[156px]",
                isPrompt ? "font-sans text-sm leading-[1.5] text-hp-ink" : "font-mono",
              )}
              data-language={tab.language}
              tabIndex={0}
            >
              {lines.map((line, i) => (
                <span className={cn("flex", "whitespace-pre-wrap")} key={i}>
                  <span className="min-w-0">
                    {isPrompt
                      ? line
                      : tokenize(line).map((token, j) => (
                          <span className={KIND[token.kind]} key={j}>
                            {token.text}
                          </span>
                        ))}
                  </span>
                </span>
              ))}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
