"use client";

// Version 2, client review. Sara's Overview at Northwind Media: the cursor clicks Review on
// EditSide Studio's submitted final cut, the protected (watermarked) preview opens with the
// server's tax breakdown, the cursor clicks Approve and release. The preview closes, the row
// turns Released, In escrow drops, Paid goes up, the rail ticks and a toast shows the money
// reaching EditSide.
import { useRef } from "react";
import { motion } from "motion/react";
import { Face } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { CheckIcon, LockIcon } from "@/components/app/icons";
import {
  AppPage,
  BTN_BLUE,
  BTN_WHITE,
  CARD,
  Count,
  Cursor,
  CursorRest,
  EASE_HP,
  KpiStrip,
  Lately,
  Money,
  NextStep,
  PRESSED,
  RowTable,
  SWAP,
  TitleRow,
  Toast,
  pkr,
  useFit,
  useTimeline,
} from "./kit";
import { C_KPI, C_NEXT, C_RECENT, C_ROWS, FINAL_CUT } from "./data";
import type { SceneProps } from "./types";

const STEPS = ["rest", "in", "toReview", "pressReview", "open", "toApprove", "pressApprove", "approved", "released", "hold"] as const;
const WAITS = { in: 380, toReview: 1300, pressReview: 850, open: 170, toApprove: 1100, pressApprove: 850, approved: 170, released: 650, hold: 2000 };

const WATERMARK = "MILEPAY · NOT APPROVED";

/** The protected preview of the submitted cut: watermark, file line, tax breakdown, decision. */
function ReviewSheet({ open, approved, pressing }: { open: boolean; approved: boolean; pressing: boolean }) {
  const { tier } = useFit();
  const narrow = tier === "narrow";
  return (
    <motion.div
      animate={open ? { opacity: 1 } : { opacity: 0 }}
      className={cn("absolute inset-0 z-10 grid place-items-center bg-black/35 p-6", !open && "pointer-events-none", narrow && "p-3")}
      initial={false}
      transition={{ duration: open ? 0.3 : 0.2, ease: EASE_HP }}
    >
      <motion.div
        animate={open ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 20, scale: 0.97 }}
        className={cn(CARD, "w-full overflow-hidden shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)]", narrow ? "max-w-[400px]" : "max-w-[660px]")}
        initial={false}
        transition={open ? { type: "spring", stiffness: 380, damping: 34 } : { duration: 0.18, ease: "easeIn" }}
      >
        <div className="flex items-center gap-3 border-b border-(--u-line) px-5 py-3.5">
          <Face size={32} who="hamza" />
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-[15px] leading-5 font-semibold">Final cut, colour, captions</p>
            <p className="m-0 truncate text-[13px] leading-[18px] text-(--u-muted)">EditSide Studio · Contract #0042 · Video</p>
          </div>
        </div>
        <div className={cn("grid gap-4 p-4", narrow ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_230px]")}>
          <div className="relative aspect-video overflow-hidden rounded-[10px] bg-(--u-plate)">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" className="absolute inset-0 size-full object-cover" decoding="async" loading="lazy" src="/milepay/film/photographer-street-tall.webp" />
            <span className="absolute inset-0 bg-black/30" />
            <span className="absolute inset-x-0 top-0 h-16 bg-linear-to-b from-black/55 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-black/55 to-transparent" />
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 flex -rotate-12 flex-col items-center justify-center gap-5 transition-[opacity,scale] duration-500 ease-hp",
                approved ? "scale-105 opacity-0" : "opacity-100",
              )}
            >
              {[0, 1, 2].map((r) => (
                <span className={cn("flex gap-6 text-[12px] leading-none font-semibold tracking-[0.06em] whitespace-nowrap text-white/45", r === 1 && "-translate-x-12")} key={r}>
                  <span>{WATERMARK}</span>
                  <span>{WATERMARK}</span>
                </span>
              ))}
            </span>
            <span className={cn("absolute top-2.5 left-3 flex items-center gap-1.5 text-[12px] leading-4 font-medium text-white", SWAP)} key={String(approved)}>
              {approved ? <CheckIcon className="size-3.5" /> : <LockIcon className="size-3.5" />}
              {approved ? "Approved, watermark off" : "Watermarked until you approve"}
            </span>
            <span className="absolute inset-x-3 bottom-2.5 text-[11px] leading-4 text-white/90 tabular-nums">final_cut_v3.mp4 · 08:24</span>
          </div>
          <div className="grid content-start gap-3">
            <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-[13px] leading-[18px] tabular-nums [&_dd]:m-0 [&_dd]:text-right [&_dt]:text-(--u-muted)">
              <dt>Milestone</dt>
              <dd>{pkr(FINAL_CUT.gross)}</dd>
              <dt>Tax, {FINAL_CUT.rate}</dt>
              <dd>{pkr(FINAL_CUT.tax)}</dd>
              <dt className="font-medium text-(--u-ink)!">EditSide gets</dt>
              <dd className="font-semibold">{pkr(FINAL_CUT.net)}</dd>
            </dl>
            <p className="m-0 text-[12px] leading-4 text-(--u-muted)">Worked out on the server. 2 of 2 revisions used.</p>
            <span className={cn(BTN_BLUE, "w-full", pressing && PRESSED)} data-cursor="approve">
              <span className={cn("inline-flex items-center gap-1.5", SWAP)} key={String(approved)}>
                {approved && <CheckIcon />}
                {approved ? "Released" : "Approve and release"}
              </span>
            </span>
            <span className={cn(BTN_WHITE, "w-full", narrow && "hidden")}>Request change</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Scene2({ active, playing, onDone }: SceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const t = useTimeline(STEPS, WAITS, active, playing, onDone);
  const on = t.at("in");
  const open = t.at("open") && !t.at("released");
  const approved = t.at("approved");
  const released = t.at("released");

  const editside = released ? { ...C_ROWS.editside, status: "released" as const, action: "Receipt", quiet: true } : C_ROWS.editside;
  const rows = [editside, C_ROWS.bilal, C_ROWS.ayesha, C_ROWS.priya];
  const recent = [
    ...(released
      ? [{ id: "cr-released", time: "09:55", title: "You released PKR 150,000 to EditSide Studio", sub: `They get ${pkr(FINAL_CUT.net)} · ${pkr(FINAL_CUT.tax)} tax`, face: "hamza" as const }]
      : []),
    ...C_RECENT,
  ];
  const next = released ? C_NEXT.slice(1) : C_NEXT;
  const step = released
    ? { title: "Fund Checkout API and tests", sub: "Bilal Ahmed is waiting for PKR 120,000", label: "Fund" }
    : { title: "Review Final cut, colour, captions", sub: "EditSide Studio submitted final_cut_v3.mp4", label: "Review" };

  const cursor = t.at("hold") ? null : t.at("toApprove") ? "approve" : t.at("toReview") ? "review" : on ? "rest" : null;

  return (
    <AppPage
      inbox={released ? 1 : 2}
      main={
        <>
          <TitleRow action={<span className={BTN_BLUE}>Invite a freelancer</span>} on={on} />
          <KpiStrip
            items={[
              { label: "In escrow", value: <Money value={released ? C_KPI.escrow - FINAL_CUT.gross : C_KPI.escrow} />, flash: released && !t.at("hold") },
              { label: "Paid, 30 days", value: <Money value={released ? C_KPI.paid + FINAL_CUT.gross : C_KPI.paid} />, flash: released && !t.at("hold") },
              { label: "Waiting for you", value: <Count value={released ? 1 : C_KPI.waiting} />, tone: "blue" },
              { label: "Freelancers", value: C_KPI.people },
            ]}
            on={on}
          />
          <NextStep count={released ? 1 : 2} label={step.label} on={on} sub={step.sub} title={step.title} />
          <RowTable
            on={on}
            render={(row) => (row.id === editside.id ? { cursor: "review", pressed: t.is("pressReview"), highlight: released && !t.at("hold") } : {})}
            rows={rows}
            who="Freelancer"
          />
        </>
      }
      overlay={
        <>
          <ReviewSheet approved={approved} open={open} pressing={t.is("pressApprove")} />
          <Toast shown={released}>
            <span className="flex items-center">
              <Face ring size={26} who="sara" />
              <span className="mx-1.5 text-[13px] text-(--u-muted)" aria-hidden="true">
                to
              </span>
              <Face ring size={26} who="hamza" />
            </span>
            <span className="grid">
              <span className="text-[13px] leading-[18px] font-semibold tabular-nums">{pkr(FINAL_CUT.net)} sent to EditSide Studio</span>
              <span className="text-[12px] leading-4 text-(--u-muted) tabular-nums">
                {pkr(FINAL_CUT.tax)} tax recorded · ledger entry {FINAL_CUT.entry}
              </span>
            </span>
          </Toast>
          <CursorRest />
          <Cursor pressing={t.is("pressReview") || t.is("pressApprove")} root={root} target={cursor} />
        </>
      }
      rail={<Lately next={next} on={on} recent={recent} />}
      role="client"
      root={root}
    />
  );
}
