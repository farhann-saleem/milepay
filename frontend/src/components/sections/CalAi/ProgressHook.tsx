"use client";

// A dotted ring that traces the outline of its parent (here: the selected tab) from the top
// centre down both sides to the bottom centre. When it finishes it fades out and calls `onEnd`.
// Copied from cal.com's ProgressHook so the section stays self-contained.
import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const SIDES = ["right", "left"] as const;

type Geometry = { line: number; ms: number; width: number; height: number; heads: [string, string] };

function cssNumber(style: CSSStyleDeclaration, name: string, fallback: number) {
  const value = Number.parseFloat(style.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

export function ProgressHook({
  minMs,
  maxMs = 20000,
  paused,
  from = 0,
  onEnd,
  className,
}: {
  minMs: number;
  maxMs?: number;
  paused?: boolean;
  /** Start part-way through (0..1). */
  from?: number;
  onEnd?: () => void;
  className?: string;
}) {
  const [start] = useState(from);
  const box = useRef<HTMLSpanElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const id = useId();
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  // The duration is fixed by the first measurement; later resizes keep the progress.
  const [duration, setDuration] = useState<number | null>(null);

  // Measure the parent box and build the two half-outlines (right and left), each starting at
  // the top centre. Duration grows with the perimeter (200px/s) but stays within [minMs, maxMs].
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const style = getComputedStyle(el);
      const line = cssNumber(style, "--line", 4);
      const bend = cssNumber(style, "--bend", 24 + line) - line;
      const width = el.offsetWidth;
      const height = el.offsetHeight;
      const half = line / 2;
      const r = Math.max(0, Math.min(bend - half, height / 2 - half, width / 2 - half));
      const [left, top, right, bottom] = [r + half, r + half, width - r - half, height - r - half];
      const [midX, lowY] = [width / 2, height - half];
      const arc = (x: number, y: number, sweep: number) => `A${r} ${r} 0 0 ${sweep} ${x} ${y}`;
      const ms = Math.min(
        maxMs,
        Math.max(minMs, ((2 * (right - left) + 2 * (bottom - top) + 2 * Math.PI * r) / 200) * 1000),
      );
      setDuration((d) => d ?? ms);
      setGeometry({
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
    observer.observe(el);
    return () => observer.disconnect();
  }, [minMs, maxMs]);

  // After a resize changes the ideal duration, retime the running animations in place.
  useLayoutEffect(() => {
    if (!geometry) return;
    for (const path of svg.current?.querySelectorAll("path") ?? []) {
      const animation = path.getAnimations()[0];
      if (!animation?.effect) continue;
      const { duration: current, progress } = animation.effect.getComputedTiming();
      if (current !== geometry.ms) {
        animation.effect.updateTiming({ duration: geometry.ms, delay: 0 });
        animation.currentTime = (progress ?? 0) * geometry.ms;
      }
    }
  }, [geometry]);

  // When the ring completes: fade it out over 160ms, then hand over to the next tab.
  const finish = () =>
    svg.current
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
      ref={box}
    >
      {geometry && (
        <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" ref={svg}>
          <defs>
            <clipPath id={`${id}-0`}>
              <rect
                height={geometry.height + 2 * geometry.line}
                width={geometry.width / 2 + geometry.line}
                x={geometry.width / 2}
                y={-geometry.line}
              />
            </clipPath>
            <clipPath id={`${id}-1`}>
              <rect
                height={geometry.height + 2 * geometry.line}
                width={geometry.width / 2 + geometry.line}
                x={-geometry.line}
                y={-geometry.line}
              />
            </clipPath>
          </defs>
          {/* Hovering the tab row, or keyboard focus inside it, pauses the ring (CSS). */}
          {SIDES.map((side, i) => (
            <path
              className={cn(
                "animate-hp-ring group-hover/row:[animation-play-state:paused] group-has-[:focus-visible]/row:[animation-play-state:paused]",
                paused && "[animation-play-state:paused]",
              )}
              clipPath={`url(#${id}-${i})`}
              d={geometry.heads[i]}
              data-progress-hook="true"
              fill="none"
              key={side}
              onAnimationEnd={i === 0 ? finish : undefined}
              pathLength={1}
              stroke="var(--stroke)"
              strokeDasharray="1 2"
              strokeLinecap="round"
              strokeWidth={geometry.line}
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
