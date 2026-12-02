"use client";

// Version 5, payday. EditSide Studio's Overview while Northwind Media reviews the final cut. The
// rail ticks "Sara approved", the row turns Approved, and the PKR 150,000 splits on the server:
// the gross flies up into Released, the PKR 375 tax into Tax, In escrow drops, the row turns
// Released and the rail ticks the payment. The cursor opens the receipt: gross, tax at 0.25%
// with PSEB, net to you and the ledger entry.
import { useRef } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { ShieldIcon } from "@/components/app/icons";
import {
  AppPage,
  BTN_BLUE,
  CARD,
  Count,
  Cursor,
  CursorRest,
  EASE_HP,
  KpiStrip,
  Lately,
  Money,
  NextStep,
  RowTable,
  TitleRow,
  pkr,
  useAnchor,
  useFit,
  useTimeline,
  type RowData,
} from "./kit";
import { F_KPI, F_NEXT, F_RECENT, F_ROWS, FINAL_CUT } from "./data";
import type { SceneProps } from "./types";

const STEPS = ["rest", "in", "approved", "split", "landed", "toReceipt", "press", "receipt", "hold"] as const;
const WAITS = { in: 380, approved: 1700, split: 900, landed: 900, toReceipt: 900, press: 900, receipt: 170, hold: 2400 };

/** An amount flying from the row up into a KPI cell. */
function Flyer({ from, to, go, label, delay = 0 }: { from: { x: number; y: number } | null; to: { x: number; y: number } | null; go: boolean; label: string; delay?: number }) {
  if (!from || !to) return null;
  return (
    <motion.span
      animate={go ? { x: [from.x, to.x], y: [from.y, to.y], opacity: [0, 1, 1, 0], scale: [1, 1, 0.9, 0.8] } : { x: from.x, y: from.y, opacity: 0 }}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-20 -translate-x-1/2 -translate-y-1/2"
      initial={false}
      transition={go ? { duration: 0.9, delay, ease: EASE_HP, opacity: { duration: 0.9, delay, times: [0, 0.1, 0.75, 1] } } : { duration: 0 }}
    >
      <span className="block rounded-[8px] bg-(--u-blue) px-2.5 py-1 text-[12px] leading-4 font-semibold whitespace-nowrap text-white shadow-[0_8px_20px_-8px_rgb(0_0_0/0.4)] tabular-nums">
        {label}
      </span>
    </motion.span>
  );
}

/** The receipt that opens from the row's Receipt button. */
function Receipt({ open, at }: { open: boolean; at: { x: number; y: number } | null }) {
  const { tier } = useFit();
  const narrow = tier === "narrow";
  // Above the row, so it covers neither the row nor its button (phones: along the bottom).
  return (
    <div
      className={cn("pointer-events-none absolute z-20", narrow ? "inset-x-4 bottom-4" : "w-[300px] -translate-y-full")}
      style={!narrow && at ? { left: at.x - 150, top: at.y - 26 } : undefined}
    >
    <motion.div
      animate={open ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 12, scale: 0.97 }}
      className={cn(CARD, "origin-bottom p-4 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_24px_48px_-20px_rgb(0_0_0/0.4)]")}
      initial={false}
      transition={open ? { type: "spring", stiffness: 380, damping: 32 } : { duration: 0.15, ease: "easeIn" }}
    >
      <p className="m-0 text-[15px] leading-5 font-semibold">Receipt · Final cut, colour, captions</p>
      <p className="m-0 text-[12px] leading-4 text-(--u-muted)">Northwind Media · Contract #0042 · 2 Dec</p>
      <dl className="m-0 mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 border-t border-(--u-line) pt-3 text-[13px] leading-[18px] tabular-nums [&_dd]:m-0 [&_dd]:text-right [&_dt]:text-(--u-muted)">
        <dt>Milestone</dt>
        <dd>{pkr(FINAL_CUT.gross)}</dd>
        <dt>Tax, {FINAL_CUT.rate}</dt>
        <dd>{pkr(FINAL_CUT.tax)}</dd>
        <dt className="font-medium text-(--u-ink)!">Paid to you</dt>
        <dd className="font-semibold">{pkr(FINAL_CUT.net)}</dd>
      </dl>
      <p className="m-0 mt-3 flex items-center gap-1.5 text-[12px] leading-4 text-(--u-muted)">
        <ShieldIcon className="size-3.5 shrink-0" />
        Ledger entry {FINAL_CUT.entry}, chain intact
      </p>
    </motion.div>
    </div>
  );
}

export function Scene5({ active, playing, onDone }: SceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const t = useTimeline(STEPS, WAITS, active, playing, onDone);
  const on = t.at("in");
  const approved = t.at("approved");
  const split = t.at("split");
  const landed = t.at("landed");

  const finalCut: RowData = landed
    ? { ...F_ROWS.finalCut, status: "released", action: "Receipt", quiet: true, handle: "Paid 2 Dec" }
    : approved
      ? { ...F_ROWS.finalCut, status: "approved" }
      : F_ROWS.finalCut;
  const rows = [finalCut, F_ROWS.podcast, F_ROWS.thumbs, F_ROWS.captions];

  const recent = [
    ...(landed ? [{ id: "p-paid", time: "09:55", title: `${pkr(FINAL_CUT.net)} released to you`, sub: `${pkr(FINAL_CUT.tax)} tax, ${FINAL_CUT.rate} · entry ${FINAL_CUT.entry}` }] : []),
    ...(approved ? [{ id: "p-approved", time: "09:55", title: "Northwind Media approved Final cut", sub: "Watermark off, money on its way", face: "sara" as const }] : []),
    ...F_RECENT,
  ];

  const from = useAnchor(root, "row-amount", on);
  const toReleased = useAnchor(root, "kpi-released", on);
  const toTax = useAnchor(root, "kpi-tax", on);
  const go = split && !landed;

  const cursor = t.at("hold") ? null : t.at("toReceipt") ? "receipt" : on ? "rest" : null;
  const flash = landed && !t.at("toReceipt");

  return (
    <AppPage
      inbox={approved ? 5 : 4}
      main={
        <>
          <TitleRow action={<span className={BTN_BLUE}>New contract</span>} on={on} />
          <KpiStrip
            items={[
              { label: "In escrow", value: <Money value={landed ? F_KPI.escrow - FINAL_CUT.gross : F_KPI.escrow} />, flash },
              { label: "Released, 30 days", value: <Money value={landed ? F_KPI.released + FINAL_CUT.gross : F_KPI.released} />, flash, anchor: "kpi-released" },
              { label: "Waiting for you", value: <Count value={F_KPI.waiting} />, tone: "blue" },
              { label: "Tax, 30 days", value: <Money value={landed ? F_KPI.tax + FINAL_CUT.tax : F_KPI.tax} />, flash, anchor: "kpi-tax" },
            ]}
            on={on}
          />
          <NextStep count={F_KPI.waiting} label="Submit" on={on} sub="Lumen Studios · PKR 250,000 in escrow" title="Submit Podcast edit, ep. 12 to 14" />
          <RowTable
            on={on}
            render={(row) =>
              row.id === finalCut.id ? { highlight: approved && !t.at("toReceipt"), cursor: "receipt", pressed: t.is("press"), amountAnchor: "row-amount" } : {}
            }
            rows={rows}
            who="Client"
          />
        </>
      }
      overlay={
        <>
          <Flyer from={from} go={go} label={pkr(FINAL_CUT.gross)} to={toReleased} />
          <Flyer delay={0.12} from={from} go={go} label={`${pkr(FINAL_CUT.tax)} tax`} to={toTax} />
          <Receipt at={from} open={t.at("receipt")} />
          <CursorRest />
          <Cursor pressing={t.is("press")} root={root} target={cursor} />
        </>
      }
      rail={<Lately next={F_NEXT} on={on} recent={recent} />}
      role="freelancer"
      root={root}
    />
  );
}
