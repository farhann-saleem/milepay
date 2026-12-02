"use client";

// ProgressHook: the dashed ring that traces the open story row's rounded border, from the
// top centre down both sides to the bottom centre, as a countdown to the next story.
// Rewritten from cal.com's `ProgressHook` (2-f0rgupknzun.js).
import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const SIDES = ["right", "left"] as const;
/** Ring drawing speed: 200 px of border per second, clamped to [minMs, maxMs]. */
const PX_PER_SECOND = 200;
/** Fade-out of the finished ring before `onEnd` fires. */
const FADE_MS = 160;

type Geometry = { line: number; ms: number; width: number; height: number; heads: [string, string] };

function cssNumber(styles: CSSStyleDeclaration, name: string, fallback: number) {
  const value = Number.parseFloat(styles.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

type ProgressHookProps = {
  minMs: number;
  maxMs?: number;
  /** Freezes the ring (row off-screen or tab hidden). Hover and keyboard focus also pause it via CSS. */
  paused: boolean;
  /** Start progress, 0..1. */
  from?: number;
  onEnd?: () => void;
  className?: string;
};

export function ProgressHook({ minMs, maxMs = 20_000, paused, from = 0, onEnd, className }: ProgressHookProps) {
  const [start] = useState(from);
  const hostRef = useRef<HTMLSpanElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const id = useId();
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  // The CSS duration is fixed at first measure; later resizes retime the running animation instead.
  const [duration, setDuration] = useState<number | null>(null);

  // Measure the row and build the two half-ring paths (right and left), re-measuring on resize.
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const measure = () => {
      const styles = getComputedStyle(host);
      const line = cssNumber(styles, "--line", 4);
      const bend = cssNumber(styles, "--bend", 24 + line) - line;
      const width = host.offsetWidth;
      const height = host.offsetHeight;
      const half = line / 2;
      const r = Math.max(0, Math.min(bend - half, height / 2 - half, width / 2 - half));
      const [left, top, right, bottom] = [r + half, r + half, width - r - half, height - r - half];
      const [midX, lowY] = [width / 2, height - half];
      const arc = (x: number, y: number, sweep: 0 | 1) => `A${r} ${r} 0 0 ${sweep} ${x} ${y}`;
      const perimeter = 2 * (right - left) + 2 * (bottom - top) + 2 * Math.PI * r;
      const ms = Math.min(maxMs, Math.max(minMs, (perimeter / PX_PER_SECOND) * 1000));
      setDuration((current) => current ?? ms);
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
    observer.observe(host);
    return () => observer.disconnect();
  }, [minMs, maxMs]);

  // After a resize changes the length, keep the current progress but use the new duration.
  useLayoutEffect(() => {
    if (!geometry) return;
    for (const path of svgRef.current?.querySelectorAll("path") ?? []) {
      const animation = path.getAnimations()[0];
      if (!animation?.effect) continue;
      const { duration: current, progress } = animation.effect.getComputedTiming();
      if (current !== geometry.ms) {
        animation.effect.updateTiming({ duration: geometry.ms, delay: 0 });
        animation.currentTime = (progress ?? 0) * geometry.ms;
      }
    }
  }, [geometry]);

  // When the ring completes, fade it out, then tell the rows to open the next story.
  const finish = () => {
    svgRef.current
      ?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: "ease-out", fill: "forwards" })
      .finished.then(() => onEndRef.current?.())
      .catch(() => {});
  };

  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 z-[1] [--bend:calc(var(--radius-3xl)+var(--line))] [--line:4px] [--stroke:color-mix(in_oklab,var(--color-hp-ink)_16%,var(--color-hp-field))] max-tablet:[--line:3px]",
        className,
      )}
      ref={hostRef}
    >
      {geometry && (
        <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" ref={svgRef}>
          <defs>
            {/* Each half-ring is clipped to its own half so the round caps never cross the centre. */}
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
          {SIDES.map((side, index) => (
            <path
              className={cn(
                "animate-hp-ring group-hover/row:[animation-play-state:paused] group-has-[:focus-visible]/row:[animation-play-state:paused]",
                paused && "[animation-play-state:paused]",
              )}
              clipPath={`url(#${id}-${index})`}
              d={geometry.heads[index]}
              data-progress-hook
              fill="none"
              key={side}
              onAnimationEnd={index === 0 ? finish : undefined}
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
