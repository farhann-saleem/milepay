"use client";

// "Released per month" card in the contractor's panel: a monthly area chart of PKR released,
// PKR in escrow and PKR disputed. Rebuilt as plain SVG from cal.com's visx AreaChart with the
// same scales, curve, margins, reveal and ids; only the data and labels are MilePay's.
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { niceDomain, naturalArea, naturalLine, ticks } from "./chartMath";
import { MONTHS, pkr, type Month } from "./data";

type SeriesKey = "released" | "escrow" | "disputed";

/** Legend entries (plain text with a colour dot, no badges). */
const LEGEND: { key: SeriesKey; label: string; color: string }[] = [
  { key: "released", label: "Released", color: "var(--chart-1)" },
  { key: "escrow", label: "In escrow", color: "var(--chart-2)" },
  { key: "disputed", label: "Disputed", color: "var(--chart-5)" },
];
const SERIES = LEGEND;

const MARGIN = { top: 10, right: 24, bottom: 34, left: 40 };
/** The reveal: a clip rect grows left to right over 1.1s with an expo in-out ease. */
const REVEAL = { type: "tween" as const, duration: 1.1, ease: [0.85, 0, 0.15, 1] as [number, number, number, number] };
const REVEAL_MS = 1100;
/** Extra room around the plot that the reveal clip also covers. */
const CLIP_PAD = 24;

const CARD_FRAME_CLASS =
  "relative flex flex-col rounded-2xl border bg-card not-dark:bg-clip-padding text-card-foreground shadow-xs/5 [--clip-bottom:-1rem] [--clip-top:-1rem] before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-2xl)-1px)] before:bg-muted/72 before:shadow-[0_1px_--theme(--color-black/4%)] has-data-[slot=table-container]:overflow-hidden *:data-[slot=card]:-m-px *:data-[slot=table-container]:-m-px *:data-[slot=table-container]:w-[calc(100%+2px)] *:not-first:data-[slot=card]:rounded-t-xl *:not-last:data-[slot=card]:rounded-b-xl *:data-[slot=card]:bg-clip-padding *:data-[slot=card]:shadow-none *:data-[slot=card]:before:hidden *:not-first:data-[slot=card]:before:rounded-t-[calc(var(--radius-xl)-1px)] *:not-last:data-[slot=card]:before:rounded-b-[calc(var(--radius-xl)-1px)] dark:before:shadow-[0_-1px_--theme(--color-white/6%)] *:data-[slot=card]:[clip-path:inset(var(--clip-top)_1px_var(--clip-bottom)_1px_round_calc(var(--radius-2xl)-1px))] *:data-[slot=card]:last:[--clip-bottom:1px] *:data-[slot=card]:first:[--clip-top:1px] [--chart-1:oklch(0.32_0.03_186.385)] [--chart-2:oklch(0.722_0.074_184.698)] [--chart-3:oklch(0.704_0.14_45.128)] [--chart-5:oklch(0.58_0.2_25.291)] dark:[--chart-1:oklch(1_0_186.385)] dark:[--chart-5:oklch(0.839_0.218_25.291)] @container w-full min-w-0";

/** "Released per month" card. The chart itself only mounts once `drawn` (the result step). */
export function TrendChart({ data = MONTHS, drawn = true, compact = false }: { data?: Month[]; drawn?: boolean; compact?: boolean }) {
  return (
    <div className={CARD_FRAME_CLASS} data-slot="card-frame">
      <div
        className="relative grid auto-rows-min grid-rows-[auto_auto] flex-col items-start gap-x-4 px-6 py-4 has-data-[slot=card-frame-action]:grid-cols-[auto_minmax(0,1fr)] @max-lg:has-data-[slot=card-frame-action]:grid-cols-1 @max-lg:gap-y-2"
        data-slot="card-frame-header"
      >
        <div className="self-center font-semibold text-sm" data-slot="card-frame-title">
          Released per month
          {/* Only November is seeded demo data; earlier months illustrate the chart. */}
          <span className="ms-2 font-normal text-[12px] text-hp-muted">Example data</span>
        </div>
        {!compact && (
          <div
            className="col-start-2 nth-3:row-span-2 nth-3:row-start-1 inline-flex self-center w-full min-w-0 justify-self-stretch @max-lg:col-start-1"
            data-slot="card-frame-action"
          >
            <Legend />
          </div>
        )}
      </div>
      <div
        aria-label={`Released per month: ${data.map((m) => `${m.label} PKR ${pkr(m.released)}`).join(", ")}`}
        className={cn(
          "relative shrink-0 rounded-xl border bg-card p-2 [&_*]:pointer-events-none",
          compact ? "h-[140px]" : "h-[200px]",
        )}
        data-trend-chart="true"
        role="img"
      >
        {drawn && <AreaChart compact={compact} data={data} />}
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="ml-auto flex w-max items-center gap-3 overflow-hidden">
      {LEGEND.map((item) => (
        <span className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground text-xs" key={item.label}>
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
          <span className="truncate leading-4">{item.label}</span>
        </span>
      ))}
    </div>
  );
}

/** Measures its box like visx's ParentSize: on the ResizeObserver callback, in the next frame. */
function useParentSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        setSize((s) => (s.width === width && s.height === height ? s : { width, height })),
      );
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return [ref, size] as const;
}

type Scales = {
  width: number;
  height: number;
  innerWidth: number;
  innerHeight: number;
  yMax: number;
  y: (value: number) => number;
  xs: number[];
};

/** Scales: y is [0, 1.1 x max] made "nice"; x spreads the months evenly. */
function scalesFor(data: Month[], width: number, height: number): Scales {
  const innerWidth = width - MARGIN.left - MARGIN.right;
  const innerHeight = height - MARGIN.top - MARGIN.bottom;
  const max = Math.max(...data.flatMap((m) => SERIES.map((s) => m[s.key])));
  const [, yMax] = niceDomain(0, max <= 0 ? 100 : 1.1 * max);
  return {
    width,
    height,
    innerWidth,
    innerHeight,
    yMax,
    y: (v) => innerHeight * (1 - v / yMax),
    xs: data.map((_, i) => innerWidth * (i / (data.length - 1))),
  };
}

function AreaChart({ data, compact }: { data: Month[]; compact: boolean }) {
  const [ref, { width, height }] = useParentSize();
  const reduced = useReducedMotion() ?? false;
  const scales = width >= 10 && height >= 10 ? scalesFor(data, width, height) : null;
  return (
    <div className="relative w-full h-full" style={{ aspectRatio: "auto", touchAction: "none" }}>
      <div ref={ref} style={{ position: "relative", width: "100%", height: "100%" }}>
        {scales && (
          <div style={{ position: "absolute", inset: "0px" }}>
            <PlotSvg compact={compact} data={data} reveal={!reduced} scales={scales} />
          </div>
        )}
      </div>
      {/* Axis labels are HTML laid over the SVG (cal.com portals them here). */}
      {scales && <YAxis numTicks={compact ? 3 : 5} scales={scales} />}
      {scales && <XAxis data={data} scales={scales} />}
    </div>
  );
}

function PlotSvg({ data, scales, compact, reveal }: { data: Month[]; scales: Scales; compact: boolean; reveal: boolean }) {
  const { width, height, innerWidth, innerHeight, yMax, y, xs } = scales;
  const id = useId();
  const clipId = `chart-area-grow-clip-${id.replace(/:/g, "")}`;

  // While revealing, the clip rect animates; after 1.1s the chart is "ready" and the clip is static.
  const [revealing, setRevealing] = useState(reveal);
  useEffect(() => {
    if (!revealing) return;
    const timer = window.setTimeout(() => setRevealing(false), REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [revealing]);

  const clipWidth = Math.max(0, innerWidth + 2 * CLIP_PAD);
  const clipHeight = innerHeight + 2 * CLIP_PAD;

  return (
    <svg aria-hidden="true" className="overflow-visible" height={height} width={width}>
      {reveal && (
        <defs>
          <clipPath id={clipId}>
            {revealing ? (
              <motion.rect
                animate={{ width: clipWidth }}
                height={clipHeight}
                initial={{ width: 0 }}
                transition={REVEAL}
                width={clipWidth}
                x={-CLIP_PAD}
                y={-CLIP_PAD}
              />
            ) : (
              <rect height={clipHeight} width={clipWidth} x={-CLIP_PAD} y={-CLIP_PAD} />
            )}
          </clipPath>
        </defs>
      )}
      <rect fill="transparent" height={height} width={width} x={0} y={0} />
      <g
        transform={`translate(${MARGIN.left},${MARGIN.top})`}
        style={{ cursor: revealing ? "default" : "crosshair", touchAction: "none" }}
      >
        <rect fill="transparent" height={innerHeight} width={innerWidth} x={0} y={0} />
        <GridRows rows={ticks(0, yMax, compact ? 2 : 4).map(y)} width={innerWidth} height={innerHeight} />
        <g clipPath={reveal ? `url(#${clipId})` : undefined}>
          {SERIES.map((series) => (
            <AreaSeries
              color={series.color}
              fillOpacity={series.key === "released" ? 0.12 : 0}
              height={innerHeight}
              key={series.key}
              name={series.key}
              width={innerWidth}
              xs={xs}
              ys={data.map((m) => y(m[series.key]))}
            />
          ))}
        </g>
      </g>
    </svg>
  );
}

/** Value labels down the left margin. */
function YAxis({ scales, numTicks }: { scales: Scales; numTicks: number }) {
  const { yMax, y } = scales;
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute overflow-hidden" style={{ top: -12, bottom: -12, left: 0, width: MARGIN.left }}>
        {ticks(0, yMax, numTicks).map((value) => (
          <div
            className="absolute flex h-0 items-center"
            key={value}
            style={{
              top: y(value) + MARGIN.top + 12,
              right: 0,
              justifyContent: "flex-end",
              paddingRight: 8,
              opacity: 1,
              transform: "none",
            }}
          >
            <span className="whitespace-nowrap text-chart-label text-xs">
              {value >= 1000 ? `${Number((value / 1000).toFixed(1))}k` : String(value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Three month labels along the bottom: first, middle and the current month. */
function XAxis({ data, scales }: { data: Month[]; scales: Scales }) {
  const label = (i: number) => data[i]!.label;
  return (
    <div className="pointer-events-none absolute inset-0">
      {evenIndices(data.length, 3).map((i) => (
        <div
          className="absolute"
          key={i}
          style={{
            left: scales.xs[i]! + MARGIN.left,
            bottom: 12,
            width: 0,
            display: "flex",
            justifyContent: "center",
            transition: "left 500ms cubic-bezier(0.85, 0, 0.15, 1)",
          }}
        >
          <span className="whitespace-nowrap text-chart-label text-xs" style={{ opacity: 1, transition: "opacity 0.4s ease-in-out" }}>
            {label(i)}
          </span>
        </div>
      ))}
    </div>
  );
}

/** `count` indices spread evenly over `length` items, always including the first and last. */
function evenIndices(length: number, count: number) {
  const last = length - 1;
  if (last <= 0) return [0];
  return [...new Set(Array.from({ length: count }, (_, i) => Math.round((i / (count - 1)) * last)))];
}

/** Dashed horizontal grid lines, faded at both ends. */
function GridRows({ rows, width, height }: { rows: number[]; width: number; height: number }) {
  const id = useId();
  const maskId = `grid-rows-fade-${id}`;
  return (
    <g className="chart-grid">
      <defs>
        <linearGradient id={`${maskId}-gradient`} x1="0%" x2="100%" y1="0%" y2="0%">
          <FadeStops color="white" edge={10} />
        </linearGradient>
        <mask id={maskId}>
          <rect fill={`url(#${maskId}-gradient)`} height={height} width={width} x="0" y="0" />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <g className="visx-group visx-rows" transform="translate(0, 0)">
          {rows.map((rowY) => (
            <line
              className="visx-line"
              fill="transparent"
              key={rowY}
              shapeRendering="crispEdges"
              stroke="var(--chart-grid)"
              strokeDasharray="4,4"
              strokeOpacity="1"
              strokeWidth="1"
              x1="0"
              x2={width}
              y1={rowY}
              y2={rowY}
            />
          ))}
        </g>
      </g>
    </g>
  );
}

/** Gradient stops: transparent at both ends, solid between `edge`% and (100 - `edge`)%. */
function FadeStops({ color, edge }: { color: string; edge: number }) {
  return (
    <>
      <stop offset="0%" style={{ stopColor: color, stopOpacity: 0 }} />
      <stop offset={`${edge}%`} style={{ stopColor: color, stopOpacity: 1 }} />
      <stop offset={`${100 - edge}%`} style={{ stopColor: color, stopOpacity: 1 }} />
      <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
    </>
  );
}

/** One series: optional gradient fill plus a 2px line, both faded at the left and right edges. */
function AreaSeries({
  name,
  xs,
  ys,
  color,
  fillOpacity,
  width,
  height,
}: {
  name: SeriesKey;
  xs: number[];
  ys: number[];
  color: string;
  fillOpacity: number;
  width: number;
  height: number;
}) {
  const id = useId();
  const gradientId = `area-gradient-${name}-${id}`;
  const strokeGradientId = `area-stroke-gradient-${name}-${id}`;
  const edgeMaskId = `area-edge-mask-${name}-${id}`;
  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0%" x2="0%" y1="0%" y2="100%">
          <stop offset="0%" style={{ stopColor: color, stopOpacity: fillOpacity }} />
          <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
        </linearGradient>
        <linearGradient gradientUnits="userSpaceOnUse" id={strokeGradientId} x1="0" x2={width} y1="0" y2="0">
          <FadeStops color={color} edge={15} />
        </linearGradient>
        <linearGradient gradientUnits="userSpaceOnUse" id={`${edgeMaskId}-gradient`} x1="0" x2={width} y1="0" y2="0">
          <FadeStops color="white" edge={15} />
        </linearGradient>
        {/* User-space units so a flat series (zero height bounding box) is not masked away. */}
        <mask height={height + 2 * CLIP_PAD} id={edgeMaskId} maskUnits="userSpaceOnUse" width={width} x="0" y={-CLIP_PAD}>
          <rect fill={`url(#${edgeMaskId}-gradient)`} height={height + 2 * CLIP_PAD} width={width} x="0" y={-CLIP_PAD} />
        </mask>
      </defs>
      <g style={{ opacity: 1 }}>
        <g mask={`url(#${edgeMaskId})`}>
          {fillOpacity > 0 && <path className="visx-area-closed" d={naturalArea(xs, ys, height)} fill={`url(#${gradientId})`} />}
          <path
            className="visx-linepath"
            d={naturalLine(xs, ys)}
            fill="transparent"
            strokeLinecap="round"
            stroke={color}
            strokeWidth="2"
          />
        </g>
      </g>
    </>
  );
}
