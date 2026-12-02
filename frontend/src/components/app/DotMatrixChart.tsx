"use client";

import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/milepay/format";
import { TONE as COLOUR } from "./styles";

export type DotTone = "ink" | "muted" | "accent" | "released" | "escrow" | "tax";

export interface DotSeries {
  key: string;
  label: string;
  tone: DotTone;
}

export interface DotColumn {
  key: string;
  /** X-axis label ("Nov 14", "Nov"). */
  label: string;
  /** One value per series, stacked bottom → top in `series` order. */
  values: number[];
}

const TONE: Record<DotTone, string> = {
  ink: "bg-hp-ink",
  muted: "bg-[color-mix(in_oklab,var(--color-hp-ink)_28%,var(--color-hp-plate))]",
  accent: "bg-hp-accent",
  released: COLOUR.released.dot,
  escrow: COLOUR.escrow.dot,
  tax: COLOUR.tax.dot,
};
const SWATCH: Record<DotTone, string> = TONE;

/**
 * LoopAI's dot-matrix chart in MilePay's palette: each column is a period, each dot is `unit`
 * PKR, series stack bottom → top (e.g. released in ink, escrow in muted). Hover, focus or the
 * arrow keys select a column: its dots turn accent and a value card appears. Dots pop in with a
 * stagger on mount (instant with reduced motion). A visually hidden table carries the numbers.
 *
 * ```tsx
 * <DotMatrixChart
 *   series={[{ key: "released", label: "Released", tone: "ink" }, { key: "escrow", label: "In escrow", tone: "muted" }]}
 *   columns={buckets.map((b) => ({ key: b.key, label: b.label, values: [b.released, b.funded] }))}
 * />
 * ```
 */
export function DotMatrixChart({
  series,
  columns,
  rows = 10,
  unit,
  formatValue = (n) => formatPKR(n, { compact: true }),
  label = "Chart",
  showLegend = true,
  labelEvery,
  defaultSelected,
  className,
}: {
  series: DotSeries[];
  columns: DotColumn[];
  /** Dots per column at the top of the scale. */
  rows?: number;
  /** Value of one dot. Defaults to a round number so the tallest column fits in `rows`. */
  unit?: number;
  formatValue?: (n: number) => string;
  /** Accessible name. */
  label?: string;
  showLegend?: boolean;
  /** Print every n-th x label (default: about 7 labels). */
  labelEvery?: number;
  /** Column selected on load (default: the last non-empty column). */
  defaultSelected?: number;
  className?: string;
}) {
  const id = useId();
  const max = Math.max(0, ...columns.map((c) => c.values.reduce((s, v) => s + v, 0)));
  const step = unit ?? niceUnit(max / rows);
  const scaleMax = step * rows;
  const every = labelEvery ?? Math.max(1, Math.ceil(columns.length / 7));

  const fallback = useMemo(() => {
    for (let i = columns.length - 1; i >= 0; i--) if (columns[i]!.values.some((v) => v > 0)) return i;
    return columns.length - 1;
  }, [columns]);
  const [selected, setSelected] = useState<number | null>(null);
  const active = selected ?? defaultSelected ?? fallback;

  // Pop the dots in after mount (CSS transition keyed off data-in).
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const dotsFor = (c: DotColumn) => {
    const out: DotTone[] = [];
    c.values.forEach((v, si) => {
      const n = v > 0 ? Math.max(1, Math.round(v / step)) : 0;
      for (let k = 0; k < n && out.length < rows; k++) out.push(series[si]?.tone ?? "ink");
    });
    return out;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const to = e.key === "ArrowRight" ? active + 1 : e.key === "ArrowLeft" ? active - 1 : e.key === "Home" ? 0 : e.key === "End" ? columns.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setSelected(Math.max(0, Math.min(columns.length - 1, to)));
  };

  const current = columns[active];
  const total = current ? current.values.reduce((s, v) => s + v, 0) : 0;

  return (
    <div className={cn("grid min-w-0 gap-4", className)}>
      {showLegend ? (
        <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-[13px] leading-5 text-hp-body">
          {series.map((s) => (
            <li className="inline-flex items-center gap-2" key={s.key}>
              <span aria-hidden="true" className={cn("size-2.5 rounded-full", SWATCH[s.tone])} />
              {s.label}
            </li>
          ))}
          <li className="inline-flex items-center gap-2 text-hp-muted">1 dot = {formatValue(step)}</li>
        </ul>
      ) : null}

      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        {/* y axis */}
        <div aria-hidden="true" className="relative w-14 text-right text-[11px] leading-none whitespace-nowrap text-hp-muted tabular-nums">
          {[1, 0.5, 0].map((f) => (
            <span className="absolute right-0 -translate-y-1/2" key={f} style={{ top: `${(1 - f) * 100}%` }}>
              {formatValue(scaleMax * f)}
            </span>
          ))}
        </div>

        {/* plot */}
        <div
          aria-activedescendant={`${id}-col-${active}`}
          aria-label={`${label}. Use the arrow keys to read each period.`}
          className="relative grid min-w-0 rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
          data-in={shown ? "" : undefined}
          onKeyDown={onKeyDown}
          onMouseLeave={() => setSelected(null)}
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
                onFocus={() => setSelected(ci)}
                onMouseEnter={() => setSelected(ci)}
              >
                {Array.from({ length: rows }, (_, ri) => {
                  const tone = dots[ri];
                  return (
                    <span
                      className={cn(
                        "aspect-square w-full max-w-3.5 rounded-full transition-[scale,background-color,opacity] ease-hp motion-reduce:transition-none",
                        "scale-0 [[data-in]_&]:scale-100 motion-reduce:scale-100",
                        tone ? TONE[tone] : "bg-hp-ink/[0.045]",
                        on && tone && ri === dots.length - 1 && "ring-2 ring-hp-ink/20",
                      )}
                      key={ri}
                      style={{
                        transitionDuration: "450ms, 200ms, 200ms",
                        // Stagger only the pop-in (scale); colour changes on hover stay instant.
                        transitionDelay: `${ci * 18 + ri * 28}ms, 0ms, 0ms`,
                      }}
                    />
                  );
                })}
              </div>
            );
          })}

          {/* value card for the active column */}
          {current && total > 0 ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-[10px] bg-hp-raised px-2.5 py-1.5 text-[12px] leading-4 whitespace-nowrap text-hp-ink shadow-hp-raised transition-[left] duration-200 ease-hp motion-reduce:transition-none"
              style={{ left: `clamp(48px, ${((active + 0.5) / columns.length) * 100}%, calc(100% - 48px))` }}
            >
              <span className="font-semibold tabular-nums">{formatValue(total)}</span>
              <span className="text-hp-muted"> · {current.label}</span>
            </div>
          ) : null}
        </div>

        {/* x axis */}
        <div />
        <div
          aria-hidden="true"
          className="mt-2 grid text-[11px] leading-4 text-hp-muted"
          style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
        >
          {columns.map((c, ci) => (
            <span
              className={cn("overflow-visible text-center whitespace-nowrap", ci === active && "font-semibold text-hp-ink")}
              key={c.key}
            >
              {ci === active || (ci % every === 0 && Math.abs(ci - active) > every / 2) ? c.label : ""}
            </span>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {current ? `${current.label}: ${series.map((s, i) => `${s.label} ${formatValue(current.values[i] ?? 0)}`).join(", ")}` : ""}
      </p>
      {/* Tables ignore sr-only's 1px box, so the clipping lives on a wrapper (else it widens phones). */}
      <div className="sr-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {columns.map((c) => (
            <tr key={c.key}>
              <th scope="row">{c.label}</th>
              {series.map((s, i) => (
                <td key={s.key}>{formatValue(c.values[i] ?? 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

/** 1, 2, 2.5 or 5 × 10^n, at least `raw`. */
function niceUnit(raw: number): number {
  if (!(raw > 0)) return 1000;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}
