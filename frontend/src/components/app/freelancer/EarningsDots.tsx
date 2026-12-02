"use client";

// LoopAI's dot-matrix earnings chart with a richer hover card than the shared DotMatrixChart:
// two stacked series (released in green, newly locked in escrow in blue), and a value card next
// to the hovered column with both amounts and the tax. Keyboard: focus the plot, ← → Home End.
import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/milepay/format";
import { TONE } from "../styles";

export interface EarningsColumn {
  key: string;
  label: string;
  /** Longer label for the hover card ("Mon, Nov 14" / "November 2026"). */
  title?: string;
  released: number;
  locked: number;
  tax?: number;
}

const INK = TONE.released.dot;
const GREY = TONE.escrow.dot;
const EMPTY = "bg-hp-ink/[0.05]";

/** 1, 2, 2.5 or 5 × 10^n, at least `raw`. */
function niceUnit(raw: number): number {
  if (!(raw > 0)) return 10_000;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

export function EarningsDots({
  columns,
  rows = 10,
  releasedLabel = "Released",
  lockedLabel = "Locked in escrow",
  label = "Earnings",
  className,
}: {
  columns: EarningsColumn[];
  rows?: number;
  releasedLabel?: string;
  lockedLabel?: string;
  label?: string;
  className?: string;
}) {
  const id = useId();
  const max = Math.max(0, ...columns.map((c) => c.released + c.locked));
  const step = niceUnit(max / rows);
  const scaleMax = step * rows;
  const every = Math.max(1, Math.ceil(columns.length / 7));

  const fallback = useMemo(() => {
    for (let i = columns.length - 1; i >= 0; i--) if (columns[i]!.released + columns[i]!.locked > 0) return i;
    return columns.length - 1;
  }, [columns]);
  const [hover, setHover] = useState<number | null>(null);
  const active = Math.min(hover ?? fallback, columns.length - 1);

  const [shown, setShown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const dotsFor = (c: EarningsColumn) => {
    const out: ("ink" | "grey")[] = [];
    const r = c.released > 0 ? Math.max(1, Math.round(c.released / step)) : 0;
    const l = c.locked > 0 ? Math.max(1, Math.round(c.locked / step)) : 0;
    for (let k = 0; k < r && out.length < rows; k++) out.push("ink");
    for (let k = 0; k < l && out.length < rows; k++) out.push("grey");
    return out;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const to = e.key === "ArrowRight" ? active + 1 : e.key === "ArrowLeft" ? active - 1 : e.key === "Home" ? 0 : e.key === "End" ? columns.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setHover(Math.max(0, Math.min(columns.length - 1, to)));
  };

  const current = columns[active];
  const currentDots = current ? dotsFor(current).length : 0;
  const right = active > (columns.length - 1) / 2;
  const fmt = (n: number) => formatPKR(n, { compact: true });

  return (
    <div className={cn("grid min-w-0 gap-3", className)}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        {/* y axis */}
        <div aria-hidden="true" className="relative w-12 text-right text-[11px] leading-none whitespace-nowrap text-hp-muted tabular-nums">
          {[1, 0.5, 0].map((f) => (
            <span className="absolute right-0 -translate-y-1/2" key={f} style={{ top: `${(1 - f) * 100}%` }}>
              {fmt(scaleMax * f)}
            </span>
          ))}
        </div>

        {/* plot */}
        <div
          aria-label={`${label}. Use the arrow keys to read each period.`}
          className="relative grid min-w-0 rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-hp-raised"
          data-in={shown ? "" : undefined}
          onBlur={() => setHover(null)}
          onKeyDown={onKeyDown}
          onMouseLeave={() => setHover(null)}
          role="group"
          style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
          tabIndex={0}
        >
          {[0, 0.5, 1].map((f) => (
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-dashed border-hp-line" key={f} style={{ top: `${f * 100}%` }} />
          ))}
          {columns.map((c, ci) => {
            const dots = dotsFor(c);
            const on = ci === active;
            return (
              <div
                aria-hidden="true"
                className={cn(
                  "relative flex cursor-default flex-col-reverse items-center gap-[3px] rounded-full px-[1.5px] py-[3px] transition-colors duration-150 ease-out",
                  on && "bg-hp-ink/[0.06]",
                )}
                id={`${id}-col-${ci}`}
                key={c.key}
                onMouseEnter={() => setHover(ci)}
              >
                {Array.from({ length: rows }, (_, ri) => {
                  const tone = dots[ri];
                  return (
                    <span
                      className={cn(
                        "aspect-square w-full max-w-3.5 rounded-full transition-[scale,background-color,opacity] ease-hp motion-reduce:transition-none",
                        "scale-0 [[data-in]_&]:scale-100 motion-reduce:scale-100",
                        tone ? (tone === "ink" ? INK : GREY) : EMPTY,
                        on && tone && ri === dots.length - 1 && "ring-2 ring-hp-ink/20",
                      )}
                      key={ri}
                      style={{ transitionDuration: "600ms, 150ms, 150ms", transitionDelay: `${ci * 14 + ri * 24}ms, 0ms, 0ms` }}
                    />
                  );
                })}
              </div>
            );
          })}

          {/* hover card, beside the active column at the top of its stack */}
          {current ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-10 grid min-w-[164px] gap-1 rounded-[12px] bg-hp-raised px-3 py-2 text-[12px] leading-4 whitespace-nowrap text-hp-ink shadow-hp-raised transition-[left,top,transform] duration-300 ease-hp motion-reduce:transition-none"
              style={{
                left: `${((active + (right ? 0 : 1)) / columns.length) * 100}%`,
                top: `clamp(0px, calc(${(1 - currentDots / rows) * 100}% - 12px), calc(100% - 76px))`,
                transform: right ? "translateX(calc(-100% - 8px))" : "translateX(8px)",
              }}
            >
              <span className="font-semibold">{current.title ?? current.label}</span>
              <span className="flex items-center justify-between gap-4 tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-hp-muted">
                  <span className={cn("size-2 rounded-full", INK)} />
                  {releasedLabel}
                </span>
                <span className="font-medium">{formatPKR(current.released)}</span>
              </span>
              <span className="flex items-center justify-between gap-4 tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-hp-muted">
                  <span className={cn("size-2 rounded-full", GREY)} />
                  {lockedLabel}
                </span>
                <span className="font-medium">{formatPKR(current.locked)}</span>
              </span>
              {current.tax ? (
                <span className="flex items-center justify-between gap-4 text-hp-muted tabular-nums">
                  <span className="pl-3.5">Tax</span>
                  <span>{formatPKR(current.tax)}</span>
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* x axis */}
        <div />
        <div aria-hidden="true" className="mt-2 grid text-[11px] leading-4 text-hp-muted" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
          {columns.map((c, ci) => (
            <span className={cn("overflow-visible text-center whitespace-nowrap", ci === active && "font-semibold text-hp-ink")} key={c.key}>
              {ci === active || (ci % every === 0 && Math.abs(ci - active) > every / 2 + 0.5) ? c.label : ""}
            </span>
          ))}
        </div>
      </div>

      <p className="m-0 text-[12px] leading-4 text-hp-muted">1 dot = {formatPKR(step, { compact: true })}</p>

      <p aria-live="polite" className="sr-only">
        {current ? `${current.title ?? current.label}: ${releasedLabel} ${formatPKR(current.released)}, ${lockedLabel} ${formatPKR(current.locked)}` : ""}
      </p>
      {/* tables ignore width/overflow, so the visually hidden table sits in a clipped div */}
      <div className="sr-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">{releasedLabel}</th>
            <th scope="col">{lockedLabel}</th>
          </tr>
        </thead>
        <tbody>
          {columns.map((c) => (
            <tr key={c.key}>
              <th scope="row">{c.title ?? c.label}</th>
              <td>{formatPKR(c.released)}</td>
              <td>{formatPKR(c.locked)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
