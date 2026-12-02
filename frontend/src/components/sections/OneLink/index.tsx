"use client";

// Section markup generated from cal.com's homepage (tools/html2jsx.mjs), then made interactive by hand.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { useArrived, useOnScreen, useStill } from "@/lib/motion";
import { BookedChat, LinkChat } from "./AgentChat";
import {
  BOOKED_AT,
  CHAPTERS,
  EMAIL_MS,
  FACT,
  FIRST_VISIBLE,
  LINK_AT,
  PHOTOS,
  THREAD,
  chapterMs,
  chapterStart,
  nextChapterStart,
  type Chapter,
  type ChapterKey,
} from "./data";
import { InboxList } from "./Inbox";
import { Print } from "./Print";
import { ProgressHook } from "./ProgressHook";

/** Panels cross-fade: the leaving one fades/blurs out in 150 ms, the arriving one in 350 ms after 100 ms. */
const PANEL = "self-end opacity-0 blur-[4px] transition-[opacity,filter] duration-150 ease-in [grid-area:1/1] motion-reduce:transition-none";
const PANEL_ON = "opacity-100 blur-none delay-[100ms] duration-[350ms] ease-hp";
const PHOTO = "absolute inset-0 transition-opacity duration-[600ms] ease-out motion-reduce:transition-none";

/**
 * The story counter. Once the section has scrolled in (and while on screen), it adds a message
 * every 650 ms until the thread is full; from there the progress ring moves it on (`advance`).
 * A chapter picked by hover/focus/tap pins the counter to that chapter; letting go resumes from
 * there. Reduced motion shows the released chapter.
 */
function useStory(arrived: boolean, onScreen: boolean, still: boolean, picked: Chapter | null) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (picked) setAt(chapterStart(picked.key));
  }, [picked]);
  useEffect(() => {
    if (!arrived || !onScreen || still || picked || at >= LINK_AT - 1) return;
    const timer = window.setTimeout(() => setAt(at + 1), EMAIL_MS);
    return () => window.clearTimeout(timer);
  }, [arrived, onScreen, still, picked, at]);
  const advance = useCallback(() => setAt(nextChapterStart), []);
  return [picked ? chapterStart(picked.key) : still ? BOOKED_AT : at, advance] as const;
}

/** Live offsetHeight of an element (so the panel can animate its height between faces). */
function useHeight(element: HTMLElement | null) {
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    if (!element) return;
    const measure = () => setHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return height;
}

function Title() {
  return (
    <h2 className="m-0 text-hp-ink font-display text-balance text-[56px] leading-[1.05] max-desktop:text-[44px] max-tablet:text-[34px] max-tablet:hyphens-auto max-tablet:[hyphenate-limit-chars:14_6_6] max-tablet:[overflow-wrap:anywhere]">
      <span className="block">Getting paid took a month of reminders.</span>{" "}
      <span className="block">Now it's one lock.</span>
    </h2>
  );
}

/** Chapter body that opens (grid rows 0fr -> 1fr) when its chapter is current. */
function ChapterBody({ on, children }: { on: boolean; children: string }) {
  return (
    <span
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-200 ease-hp motion-reduce:transition-none",
        on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
      )}
    >
      <span className="overflow-hidden">
        <span className="block max-w-[46ch] pt-2 text-pretty text-[15px] text-muted-foreground leading-[1.45]">{children}</span>
      </span>
    </span>
  );
}

type ChapterRowProps = {
  chapter: Chapter;
  current: boolean;
  /** Show the progress ring (current, auto-playing chapter). */
  ring: boolean;
  ringFrom: number;
  ringPaused: boolean;
  onRingEnd: () => void;
  onHover: (chapter: Chapter | null) => void;
  onFocusVisible: (chapter: Chapter | null) => void;
  onTap: (chapter: Chapter) => void;
  touchRef: RefObject<boolean>;
};

/**
 * A chapter button. Mouse hover and keyboard focus preview the chapter while held; a tap
 * (touch/pen) toggles it on or off. Mouse clicks do nothing extra.
 */
function ChapterRow({ chapter, current, ring, ringFrom, ringPaused, onRingEnd, onHover, onFocusVisible, onTap, touchRef }: ChapterRowProps) {
  return (
    <li aria-current={current ? "step" : undefined} className="group/row relative">
      {ring && (
        <ProgressHook
          className="max-md:[--bend:calc(var(--radius-2xl)+var(--line))]"
          from={ringFrom}
          minMs={chapterMs(chapter.key)}
          onEnd={onRingEnd}
          paused={ringPaused}
        />
      )}
      <button
        className={cn(
          "relative block w-full cursor-pointer overflow-hidden rounded-3xl px-6 py-5 text-left text-inherit outline-none transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-foreground focus-visible:outline-offset-2 max-md:rounded-2xl max-md:px-5 max-md:py-4",
          current ? "bg-hp-surface shadow-[inset_0_0_0_1px_var(--color-hp-hairline)]" : "bg-hp-field hover:bg-hp-line",
        )}
        onBlur={() => onFocusVisible(null)}
        onClick={() => {
          if (touchRef.current) onTap(chapter);
        }}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) onFocusVisible(chapter);
        }}
        onPointerDown={(event) => {
          touchRef.current = event.pointerType !== "mouse";
        }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") onHover(chapter);
        }}
        onPointerLeave={() => onHover(null)}
        type="button"
      >
        <span
          className={cn(
            "block text-balance font-display text-[22px] leading-[1.15] transition-colors duration-200 ease-out max-md:text-[19px]",
            current ? "text-foreground" : "text-hp-muted",
          )}
        >
          {chapter.title}
        </span>
        <ChapterBody on={current}>{chapter.body}</ChapterBody>
      </button>
    </li>
  );
}

export function OneLink() {
  const [rootRef, arrived] = useArrived<HTMLDivElement>();
  const onScreen = useOnScreen(rootRef);
  const still = useStill();
  // Chapter picked by mouse hover, keyboard focus, or a touch tap (in that priority).
  const [hovered, setHovered] = useState<Chapter | null>(null);
  const [focused, setFocused] = useState<Chapter | null>(null);
  const [tapped, setTapped] = useState<Chapter | null>(null);
  const touchRef = useRef(false);
  const picked = hovered ?? focused ?? tapped;
  const [at, advance] = useStory(arrived, onScreen, still, picked);

  const shown = Math.min(THREAD.length, FIRST_VISIBLE + at);
  const state: ChapterKey = at >= BOOKED_AT ? "booked" : at >= LINK_AT ? "link" : "thread";
  const currentChapter = [...CHAPTERS].reverse().find((chapter) => at >= chapter.from) ?? CHAPTERS[0];

  // The card animates its height to fit whichever panel is showing.
  const panels = useRef<Partial<Record<ChapterKey, HTMLElement | null>>>({});
  const [activePanel, setActivePanel] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setActivePanel(panels.current[state] ?? null), [state]);
  const height = useHeight(activePanel);

  return (
    <section id="escrow" className="page-measure section-y">
      <div className="[--row:60px]" data-state={state} ref={rootRef}>
        <div className="grid grid-cols-2 items-center gap-16 max-desktop:gap-8 max-tablet:grid-cols-1 max-tablet:gap-5">
          <div className="grid gap-10 max-tablet:gap-4">
            <Title />
            <div className="grid gap-5">
              <ol className="m-0 grid list-none gap-2 p-0">
                {CHAPTERS.map((chapter) => {
                  const current = chapter === currentChapter;
                  return (
                    <ChapterRow
                      key={chapter.key}
                      chapter={chapter}
                      current={current}
                      onFocusVisible={setFocused}
                      onHover={setHovered}
                      onRingEnd={advance}
                      onTap={(c) => setTapped((prev) => (prev === c ? null : c))}
                      ring={current && !still && picked === null}
                      // The thread ring starts part-way, matching how many emails have arrived.
                      ringFrom={chapter.key === "thread" ? at / LINK_AT : 0}
                      ringPaused={!onScreen || !arrived}
                      touchRef={touchRef}
                    />
                  );
                })}
              </ol>
            </div>
            <p className="m-0 text-sm leading-normal font-medium text-pretty text-hp-body tabular-nums [&_b]:font-semibold [&_b]:text-hp-ink max-w-[440px] max-tablet:hidden">
              <b>{FACT.lead}</b> {FACT.text}
            </p>
          </div>
          <figure className="relative m-0 aspect-[4/5] max-h-[calc(100vh-96px)] w-full justify-self-end overflow-hidden rounded-3xl [--rows:5] max-desktop:[--rows:4] max-tablet:aspect-[4/4.4] max-tablet:max-h-[56vh] max-tablet:justify-self-stretch max-tablet:[--rows:3]">
            {/* Background photo switches to the freelancer walking out once the money is paid. */}
            <Print className={cn(PHOTO, state === "booked" && "opacity-0")} crop={{ x: 0.36 }} photo={PHOTOS.waiting} />
            <Print className={cn(PHOTO, state !== "booked" && "opacity-0")} crop={{ x: 0.5 }} photo={PHOTOS.paid} />
            <div
              className="overflow-hidden rounded-2xl bg-hp-raised text-hp-ink shadow-hp-raised transition-[height] duration-[450ms] ease-hp motion-reduce:transition-none absolute right-5 bottom-5 left-5 grid grid-cols-[minmax(0,1fr)] content-end items-end max-desktop:right-3.5 max-desktop:bottom-3.5 max-desktop:left-3.5"
              style={height === undefined ? undefined : { height }}
            >
              <section
                aria-hidden={state !== "thread"}
                aria-label="Messages"
                className={cn(PANEL, "overflow-hidden", state === "thread" && PANEL_ON)}
                ref={(el) => {
                  panels.current.thread = el;
                }}
              >
                <InboxList shown={shown} />
              </section>
              <section
                aria-hidden={state !== "link"}
                aria-label="Milestone funded"
                className={cn(PANEL, state === "link" && PANEL_ON)}
                ref={(el) => {
                  panels.current.link = el;
                }}
              >
                <LinkChat on={state === "link"} />
              </section>
              <section
                aria-hidden={state !== "booked"}
                aria-label="Milestone released"
                className={cn(PANEL, state === "booked" && PANEL_ON)}
                ref={(el) => {
                  panels.current.booked = el;
                }}
              >
                <BookedChat on={state === "booked"} />
              </section>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
