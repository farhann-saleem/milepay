"use client";

// The /architecture plate (cal.com's Discover plate): a scaled browser window over a dithered desk
// photo. When it scrolls into view the request bar types a request, the actor/state pills fill in,
// the cards fly up into place, the trace walks the checks (Auth session → Role guard → State machine
// → Tax function → Ledger) and stops red at the node that refuses it, the result lands in the trace
// card and the live feed, and a notification drops in. Then the next request is typed (cycling
// 403 → 200 → 409) while the plate stays on screen.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useArrived, useOnScreen, useStill } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { FeedCard, LayersCard, TraceCard } from "./DiscoverCard";
import { DiscoverSearch } from "./DiscoverSearch";
import { BanIcon, CheckIcon } from "./icons";
import { Print } from "./Print";
import {
  NODES,
  PLATE_PAD,
  SIDE_ROOM,
  WINDOW,
  cardEntrances,
  feedRow,
  requests,
  seedFeed,
  stack,
  timeline,
  wallpaper,
  type FeedRow,
  type TracedRequest,
} from "./data";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Ease-out-cubic progress of `p` between `from` and `to`. */
const easeBetween = (p: number, from: number, to: number) => 1 - (1 - clamp01((p - from) / (to - from))) ** 3;

/**
 * Plays the timeline on arrival (progress rises linearly to `end`), holds, then starts the next
 * request. Pauses off-screen and resumes where it stopped; reduced motion shows the first request
 * finished and does not cycle.
 */
function usePlayback() {
  const [ref, arrived] = useArrived<HTMLDivElement>("20%");
  const onScreen = useOnScreen(ref);
  const still = useStill();
  const [run, setRun] = useState(0);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  useEffect(() => {
    if (still) {
      setProgress(timeline.end);
      return;
    }
    if (!arrived || !onScreen) return;
    let frame = 0;
    let hold = 0;
    const span = timeline.duration / timeline.end;
    const start = performance.now() - progressRef.current * span;
    const step = (now: number) => {
      const p = Math.min(timeline.end, (now - start) / span);
      progressRef.current = p;
      setProgress(p);
      if (p < timeline.end) frame = requestAnimationFrame(step);
      else
        hold = window.setTimeout(() => {
          progressRef.current = 0;
          setProgress(0);
          setRun((r) => r + 1);
        }, timeline.hold);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(hold);
    };
  }, [arrived, onScreen, still, run]);
  return { ref, run, progress };
}

export function DiscoverPreview({ narrowHeight = "560px", className }: { narrowHeight?: string; className?: string }) {
  const { ref, run, progress } = usePlayback();
  return (
    <div className={className} ref={ref}>
      <DiscoverPlate className="max-w-none" narrowHeight={narrowHeight} p={progress} run={run} />
    </div>
  );
}

/** Feed rows: every request that has landed (newest first) on top of the seeded rows. */
function feedRows(run: number, landed: boolean): FeedRow[] {
  const count = run + (landed ? 1 : 0);
  const done = Array.from({ length: count }, (_, n) => {
    const r = requests[n % requests.length] as TracedRequest;
    return { ...feedRow(r), key: `${r.key}-${n}` };
  }).reverse();
  return [...done, ...seedFeed].slice(0, 3);
}

/**
 * The plate at progress `p`. The window is drawn at 1040×720 and scaled to fit the plate width;
 * under 720px wide it switches to the phone layout and fills the plate instead.
 */
function DiscoverPlate({
  p,
  run,
  maxScale = 1,
  narrowHeight,
  className,
}: {
  p: number;
  run: number;
  maxScale?: number;
  narrowHeight: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ narrow: false, width: WINDOW.width + SIDE_ROOM });
  // Track the plate width to pick the layout and the window scale.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setBox({ narrow: el.clientWidth < 720, width: el.clientWidth });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { narrow } = box;
  const scale = Math.min(maxScale, (box.width - SIDE_ROOM) / WINDOW.width);
  const notify = easeBetween(p, ...timeline.notify);
  const request = requests[run % requests.length] as TracedRequest;
  const refused = request.status >= 400;
  return (
    <div
      className={cn("relative isolate w-full max-w-[1200px] overflow-hidden rounded-[24px] bg-hp-plate md:rounded-[28px]", className)}
      ref={ref}
      style={{ height: narrow ? narrowHeight : WINDOW.height * scale + 2 * PLATE_PAD }}
    >
      <Wallpaper />
      <div
        className={narrow ? "absolute inset-2" : "absolute left-1/2 -translate-x-1/2"}
        inert
        style={narrow ? undefined : { top: PLATE_PAD, height: WINDOW.height * scale, width: WINDOW.width * scale }}
      >
        <div
          className="h-full origin-top-left"
          style={narrow ? undefined : { height: WINDOW.height, width: WINDOW.width, transform: `scale(${scale})` }}
        >
          <ArchitectureWindow narrow={narrow} p={p} request={request} run={run} />
        </div>
      </div>
      <TraceNotification
        body={`${request.actor} → ${request.query}. Written to request_log.`}
        className={cn("absolute z-20", narrow ? "inset-x-5 top-5 w-auto" : "top-6 left-6 xl:top-10 xl:left-10")}
        refused={refused}
        style={{ opacity: notify, transform: `translateY(${-((1 - notify) * 16)}px)` }}
        title={refused ? `${request.status} refused at ${NODES[request.stop]}` : `${request.status} OK · passed every check`}
      />
    </div>
  );
}

/** Faded, dithered photo behind the window. */
function Wallpaper() {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-hp-plate" data-wallpaper-layer>
      <Print className="absolute inset-0 opacity-[0.42]" photo={wallpaper} />
    </div>
  );
}

/** Progress at which trace node `i` is reached. */
const nodeAt = (i: number) => timeline.trace[0] + ((timeline.trace[1] - timeline.trace[0]) * i) / (NODES.length - 1);

/** The trace row (cal.com's day tabs): nodes light up in order and the refusing node turns red. */
function TraceRow({ p, request, narrow }: { p: number; request: TracedRequest; narrow: boolean }) {
  const refused = request.status >= 400;
  return (
    <div
      aria-label="Request trace"
      className={cn(
        "flex items-center whitespace-nowrap font-display leading-none",
        narrow ? "mt-5 flex-wrap gap-x-3 gap-y-2 text-[16px]" : "mt-7 gap-2 text-[24px]",
      )}
      role="list"
    >
      {NODES.map((node, i) => {
        const reached = i <= request.stop && p >= nodeAt(i);
        const stoppedHere = refused && reached && i === request.stop;
        const wireLit = i < request.stop && p >= nodeAt(i + 1);
        return (
          <span className="contents" key={node} role="listitem">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 transition-colors duration-200 ease-out motion-reduce:transition-none",
                stoppedHere ? "text-red-700 dark:text-red-400" : reached ? "text-hp-ink" : "text-hp-subtle",
              )}
              data-node-state={stoppedHere ? "stop" : reached ? "hit" : "idle"}
            >
              {stoppedHere ? (
                <BanIcon className={narrow ? "size-4" : "size-5"} strokeWidth={2.5} />
              ) : (
                // Idle nodes keep an empty icon slot so the row does not shift as nodes light up.
                <CheckIcon className={cn(narrow ? "size-4" : "size-5", !reached && "opacity-0")} strokeWidth={2.75} />
              )}
              {node}
            </span>
            {i < NODES.length - 1 && !narrow ? (
              <span
                aria-hidden="true"
                className={cn(
                  "h-0.5 shrink-0 rounded-full transition-colors duration-200 ease-out motion-reduce:transition-none",
                  "w-5",
                  wireLit ? "bg-hp-ink" : "bg-hp-line-2",
                )}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

/** The /architecture page inside the window at progress `p`. */
function ArchitectureWindow({ p, narrow, request, run }: { p: number; narrow: boolean; request: TracedRequest; run: number }) {
  const typed = Math.round(request.query.length * clamp01((p - timeline.typeFrom) / timeline.typeFor));
  const read = p >= timeline.read;
  const landed = p >= timeline.book;
  // Cards fly in on the first request only; later requests keep them in place.
  const entry = run === 0 ? p : 1;
  const cards = [
    { key: "trace", node: <TraceCard landed={landed} landscape={narrow} read={read} request={request} typed={request.query.slice(0, typed)} /> },
    { key: "feed", node: <FeedCard landscape={narrow} rows={feedRows(run, landed)} /> },
    { key: "layers", node: <LayersCard landscape={narrow} /> },
  ];
  return (
    <div className="relative h-full" data-trace={landed ? request.status : "open"}>
      <div className="relative h-full overflow-hidden rounded-[28px] bg-hp-surface shadow-[0_0_0_1px_var(--color-hp-line),0_40px_80px_-40px_rgba(0,0,0,0.35)]">
        <div className={cn("flex h-full flex-col", narrow ? "px-3.5 pt-6" : "px-9 pt-8")}>
          <p className={cn("m-0 text-center font-display text-hp-ink leading-none", narrow ? "text-[28px]" : "text-[36px]")}>
            Stack &amp; API flow
          </p>
          <p className={cn("m-0 mt-2.5 text-center text-hp-muted", narrow ? "text-[12px] leading-[1.4]" : "text-[14px]")}>{stack}</p>
          <DiscoverSearch
            className={cn("mx-auto w-full", narrow ? "mt-4" : "mt-5 max-w-[800px]")}
            stacked={narrow}
            state={{
              what: request.query.slice(0, typed),
              where: read ? request.actor : "Any actor",
              face: read ? request.face : undefined,
              when: read ? request.state : "Any state",
              read,
              typing: p >= timeline.typeFrom && p < timeline.read,
            }}
          />
          <TraceRow narrow={narrow} p={p} request={request} />
          <div className={cn(narrow ? "mt-4 flex gap-4 [&>*]:w-[min(88%,320px)] [&>*]:shrink-0" : "mt-6 grid grid-cols-3 gap-6")}>
            {cards.map((card, i) => (
              <div className="grid [&>*]:[grid-area:1/1]" key={card.key}>
                <CardSkeleton p={entry} start={timeline.cardStarts[i] ?? 0} />
                <div className="will-change-transform" style={cardMotion(entry, p, i, narrow)}>
                  {card.node}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Card `i` flies up from below (tilted, 90% size) as its slot in the timeline comes up. While the
 * request is traced the trace card grows by 4% and the others dim a little, until the result lands.
 */
function cardMotion(entry: number, p: number, i: number, narrow: boolean): CSSProperties {
  const start = timeline.cardStarts[i] ?? 0;
  const t = easeBetween(entry, start, start + timeline.cardFor);
  const from = cardEntrances[i] ?? { x: 0, y: 200, rotate: 0 };
  const x = narrow ? 0 : from.x;
  const focus = easeBetween(p, ...timeline.focus) - easeBetween(p, timeline.book, timeline.book + 0.08);
  return {
    opacity: t * (i === 0 ? 1 : 1 - 0.35 * focus),
    transform: `translate(${x * (1 - t)}px, ${from.y * (1 - t)}px) rotate(${from.rotate * (1 - t)}deg) scale(${(0.9 + 0.1 * t) * (i === 0 ? 1 + 0.04 * focus : 1)})`,
  };
}

/** Grey placeholder under each card; fades out quickly as the card arrives. */
function CardSkeleton({ p, start }: { p: number; start: number }) {
  return (
    <div aria-hidden="true" style={{ opacity: 1 - easeBetween(p, start, start + timeline.skeletonFor) }}>
      <div className="aspect-[16/9] rounded-3xl bg-hp-chip/70 sm:aspect-[4/3]" />
      <div className="mt-7 h-3.5 w-2/5 rounded-full bg-hp-chip/70" />
      <div className="mt-2.5 h-3.5 w-3/5 rounded-full bg-hp-chip/50" />
    </div>
  );
}

/** iOS-style notification that drops in once the result has landed. */
function TraceNotification({
  title,
  body,
  refused,
  className,
  style,
}: {
  title: string;
  body: string;
  refused: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn(
        "flex w-[338px] items-start gap-3 rounded-[22px] bg-hp-surface p-3 text-hp-text shadow-[0_0_0_1px_var(--color-hp-line-2),0_14px_32px_-18px_rgba(0,0,0,0.4)]",
        className,
      )}
      style={style}
    >
      <img
        alt=""
        className="size-9 shrink-0 rounded-[9px] shadow-none"
        decoding="async"
        height={56}
        loading="lazy"
        src="/milepay/tile.svg"
        width={56}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn("font-semibold text-[13px]", refused && "text-red-700 dark:text-red-400")}>{title}</span>
          <span className="shrink-0 text-[11px] text-hp-subtle">now</span>
        </span>
        <span className="mt-0.5 block text-pretty break-words text-[13px] leading-[1.35]">{body}</span>
      </span>
    </div>
  );
}
