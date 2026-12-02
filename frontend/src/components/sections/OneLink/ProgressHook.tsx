"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const SIDES = ["right", "left"] as const;

function cssNumber(style: CSSStyleDeclaration, name: string, fallback: number) {
  const value = Number.parseFloat(style.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

type Ring = { line: number; ms: number; width: number; height: number; heads: [string, string] };

type ProgressHookProps = {
  /** Shortest time the ring may take; longer rows draw at 200 px/s. */
  minMs: number;
  maxMs?: number;
  paused?: boolean;
  /** Progress (0-1) the ring starts at. */
  from?: number;
  onEnd?: () => void;
  className?: string;
};

/**
 * Progress ring around the current step (cal.com's `ProgressHook`). Two strokes start at the
 * top centre and run down each side to meet at the bottom, drawn with the `hp-ring` CSS
 * animation. It pauses while the row is hovered/focused or `paused`; when it completes it
 * fades out over 160 ms and calls `onEnd`.
 */
export function ProgressHook({ minMs, maxMs = 20_000, paused, from = 0, onEnd, className }: ProgressHookProps) {
  const [start] = useState(from);
  const boxRef = useRef<HTMLSpanElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const id = useId();
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const [ring, setRing] = useState<Ring | null>(null);
  const [duration, setDuration] = useState<number | null>(null);

  // Measure the row and build both stroke paths (rounded-rect halves); re-measure on resize.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const style = getComputedStyle(box);
      const line = cssNumber(style, "--line", 4);
      const bend = cssNumber(style, "--bend", 24 + line) - line;
      const width = box.offsetWidth;
      const height = box.offsetHeight;
      const half = line / 2;
      const radius = Math.max(0, Math.min(bend - half, height / 2 - half, width / 2 - half));
      const [left, top, right, bottom] = [radius + half, radius + half, width - radius - half, height - radius - half];
      const [midX, lowY] = [width / 2, height - half];
      const arc = (x: number, y: number, sweep: number) => `A${radius} ${radius} 0 0 ${sweep} ${x} ${y}`;
      const perimeter = 2 * (right - left) + 2 * (bottom - top) + 2 * Math.PI * radius;
      const ms = Math.min(maxMs, Math.max(minMs, (perimeter / 200) * 1000));
      setDuration((d) => d ?? ms);
      setRing({
        line,
        ms,
        width,
        height,
        heads: [
          `M${midX} ${half}H${right}${arc(width - half, top, 1)}V${bottom}${arc(right, lowY, 1)}H${midX}`,
          `M${midX} ${half}H${left}${arc(half, top, 0)}V${bottom}${arc(left, lowY, 0)}H${midX}`,
        ],
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [minMs, maxMs]);

  // After a resize changes the ring length, keep the running animation at the same progress.
  useLayoutEffect(() => {
    if (!ring) return;
    for (const path of svgRef.current?.querySelectorAll("path") ?? []) {
      const animation = path.getAnimations()[0];
      if (!animation?.effect) continue;
      const { duration: current, progress } = animation.effect.getComputedTiming();
      if (current !== ring.ms) {
        animation.effect.updateTiming({ duration: ring.ms, delay: 0 });
        animation.currentTime = (progress ?? 0) * ring.ms;
      }
    }
  }, [ring]);

  const finish = () =>
    svgRef.current
      ?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-out", fill: "forwards" })
      .finished.then(() => onEndRef.current?.())
      .catch(() => {});

  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 z-[1] [--bend:calc(var(--radius-3xl)+var(--line))] [--line:4px] [--stroke:color-mix(in_oklab,var(--color-hp-ink)_16%,var(--color-hp-field))] max-tablet:[--line:3px]",
        className,
      )}
      ref={boxRef}
    >
      {ring && (
        <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" ref={svgRef}>
          <defs>
            <clipPath id={`${id}-0`}>
              <rect height={ring.height + 2 * ring.line} width={ring.width / 2 + ring.line} x={ring.width / 2} y={-ring.line} />
            </clipPath>
            <clipPath id={`${id}-1`}>
              <rect height={ring.height + 2 * ring.line} width={ring.width / 2 + ring.line} x={-ring.line} y={-ring.line} />
            </clipPath>
          </defs>
          {SIDES.map((side, i) => (
            <path
              key={side}
              className={cn(
                "animate-hp-ring group-hover/row:[animation-play-state:paused] group-has-[:focus-visible]/row:[animation-play-state:paused]",
                paused && "[animation-play-state:paused]",
              )}
              clipPath={`url(#${id}-${i})`}
              d={ring.heads[i]}
              data-progress-hook
              fill="none"
              onAnimationEnd={i === 0 ? finish : undefined}
              pathLength={1}
              stroke="var(--stroke)"
              strokeDasharray="1 2"
              strokeLinecap="round"
              strokeWidth={ring.line}
              style={{
                animationDuration: `${duration}ms`,
                animationDelay: `${-start * (duration ?? 0)}ms`,
                animationTimingFunction: "cubic-bezier(0.37, 0, 0.63, 1)",
              }}
            />
          ))}
        </svg>
      )}
    </span>
  );
}
