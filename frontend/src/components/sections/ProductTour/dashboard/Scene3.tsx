"use client";

// Version 3, first contract. A new freelancer (EditSide Studio) sees unfair.so's first time
// hero: a grey panel with a milestone card and faces around it, "Your first contract", one lead
// line, three numbered steps and the blue button. The cursor clicks New contract: step 1 ticks
// and the card fills in. Northwind Media locks the money (the client's step): the bar fills and
// step 2 ticks. Then the hero folds away into the real dashboard: KPIs, next step and rows.
import { useRef } from "react";
import { motion } from "motion/react";
import { CompanyMark, Face, type PersonKey } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { CalendarSmall } from "@/components/app/kit/icons";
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
  pkr,
  useFit,
  useTimeline,
  type RowData,
} from "./kit";
import { F_ROWS } from "./data";
import type { SceneProps } from "./types";

const STEPS = ["rest", "in", "toWrite", "pressWrite", "written", "locked", "fold", "hold"] as const;
const WAITS = { in: 380, toWrite: 1200, pressWrite: 850, written: 170, locked: 1500, fold: 1700, hold: 2200 };

const STEP_TEXT = ["Write the contract and its milestones", "Your client locks the money in escrow", "Submit the work, get paid when they approve"];

const FACES: { who: PersonKey; left: string; top: string; size: number }[] = [
  { who: "sara", left: "22%", top: "6%", size: 34 },
  { who: "james", left: "6%", top: "52%", size: 32 },
  { who: "zara", left: "82%", top: "22%", size: 34 },
  { who: "daniel", left: "74%", top: "78%", size: 30 },
];

/** The milestone card inside the grey panel: fills in as the contract is written and funded. */
function MiniMilestone({ written, locked }: { written: boolean; locked: boolean }) {
  return (
    <div className="relative z-1 w-[min(330px,82%)] rounded-[12px] border border-(--u-line) bg-(--u-card) p-3.5 text-(--u-ink) shadow-[0_1px_2px_rgb(0_0_0/0.04),0_10px_24px_-14px_rgb(0_0_0/0.18)]">
      <div className="flex items-center gap-2.5">
        <span className="grid w-10 shrink-0 justify-items-center rounded-[8px] border border-(--u-line) py-1 leading-none">
          <span className="text-[10px] font-medium text-(--u-muted) uppercase">Dec</span>
          <span className="mt-0.5 text-[15px] font-semibold tabular-nums">15</span>
        </span>
        <span className="grid min-w-0">
          <span className="flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold">
            <CalendarSmall className="size-3.5 text-(--u-muted)" />
            Due Tuesday, 15 Dec
          </span>
          <span className="truncate text-[12px] leading-4 text-(--u-muted)">{written ? "Contract #0042 · Northwind Media" : "Your first client"}</span>
        </span>
      </div>
      <p className={cn("m-0 mt-2.5 truncate text-[14px] leading-5 font-semibold", SWAP)} key={String(written)}>
        {written ? "Final cut, colour, captions" : "Your first milestone"}
      </p>
      <div className="mt-2.5 flex items-center justify-between text-[12px] leading-4 tabular-nums">
        <span className="flex items-center gap-1 text-(--u-muted)">
          <LockIcon className="size-3" />
          {locked ? "Locked by Sara" : "Not locked yet"}
        </span>
        <span>
          <b className="font-semibold">{pkr(locked ? 150_000 : 0)}</b>
          <span className="text-(--u-muted)"> of {pkr(written ? 150_000 : 0)}</span>
        </span>
      </div>
      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-(--u-line)">
        <span
          className="block h-full rounded-full bg-(--u-blue) transition-[width] duration-[900ms] ease-hp motion-reduce:transition-none"
          style={{ width: locked ? "100%" : "0%" }}
        />
      </span>
    </div>
  );
}

/** unfair's first time hero card for the freelancer's first contract. */
function FirstContract({ ticks, pressing, written, locked }: { ticks: number; pressing: boolean; written: boolean; locked: boolean }) {
  const { tier } = useFit();
  const narrow = tier === "narrow";
  return (
    <section className={cn(CARD, "overflow-hidden")}>
      <div className={cn("relative grid place-items-center bg-(--u-plate)", narrow ? "h-[160px]" : "h-[164px]")}>
        {FACES.map((f, i) => (
          <span className={cn("absolute animate-in fade-in-0 zoom-in-90 duration-500 ease-hp fill-mode-both motion-reduce:animate-none", narrow && i === 1 && "hidden")} key={f.who} style={{ left: f.left, top: f.top, animationDelay: `${200 + i * 70}ms` }}>
            <Face className="ring-2 ring-(--u-card)" size={f.size} who={f.who} />
          </span>
        ))}
        <MiniMilestone locked={locked} written={written} />
      </div>
      <div className={cn("grid", narrow ? "px-5 pt-4 pb-5" : "px-7 pt-5 pb-6")}>
        <h4 className="m-0 font-display text-[28px] leading-[1.2] font-normal tracking-[-0.03em]">Your first contract</h4>
        <p className="m-0 mt-2 max-w-[440px] text-[15px] leading-[22px] text-(--u-muted)">Your client locks the money before you start. You get paid the moment they approve.</p>
        <ol className="m-0 mt-4 grid list-none gap-2 p-0">
          {STEP_TEXT.map((text, i) => {
            const done = i < ticks;
            return (
              <li className="flex items-start gap-2.5 text-[14px] leading-5" key={text}>
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full text-[13px] leading-none font-semibold tabular-nums transition-colors duration-300 ease-hp",
                    done ? "bg-(--u-blue) text-white" : "bg-(--u-blue-soft) text-(--u-blue-ink)",
                  )}
                >
                  {done ? <CheckIcon className={cn("size-3", SWAP)} strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn("transition-colors duration-300", done ? "text-(--u-muted) line-through decoration-(--u-muted)/50" : "text-(--u-ink)")}>{text}</span>
              </li>
            );
          })}
        </ol>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <span className={cn(BTN_BLUE, pressing && PRESSED)} data-cursor="write">
            New contract
          </span>
          <span className={cn(BTN_WHITE, narrow && "hidden")}>Invite your client</span>
        </div>
      </div>
    </section>
  );
}

export function Scene3({ active, playing, onDone }: SceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const t = useTimeline(STEPS, WAITS, active, playing, onDone);
  const on = t.at("in");
  const written = t.at("written");
  const locked = t.at("locked");
  const fold = t.at("fold");

  const finalCut: RowData = { ...F_ROWS.finalCut, status: "funded", action: "Submit", quiet: false };
  const shorts: RowData = { ...F_ROWS.shorts, status: "draft", action: "Open", quiet: true };

  const recent = [
    ...(locked ? [{ id: "ft-locked", time: "09:52", title: "Northwind Media locked PKR 150,000", sub: "Final cut, colour, captions", face: "sara" as const }] : []),
    ...(written ? [{ id: "ft-sent", time: "09:41", title: "Contract #0042 sent to Northwind Media", sub: "2 milestones · PKR 200,000" }] : []),
    { id: "ft-joined", time: "09:30", title: "You joined MilePay", sub: "Your client locks the money before you start" },
  ];
  const next = fold
    ? [{ id: "ft-submit", title: "Submit work", sub: "Final cut · Northwind Media", link: "Submit" }]
    : locked
      ? [{ id: "ft-start", title: "Start the work", sub: "The money is safe in escrow", link: "Open" }]
      : written
        ? [{ id: "ft-wait", title: "Northwind Media locks the money", sub: "We let you know the moment it lands", link: "View" }]
        : [{ id: "ft-write", title: "Your first contract goes out", sub: "Set the milestones as you write", link: "Write" }];

  const cursor = t.at("locked") ? null : t.at("toWrite") ? "write" : on ? "rest" : null;

  return (
    <AppPage
      inbox={fold ? 2 : written ? 1 : 0}
      main={
        <>
          <TitleRow action={fold ? <span className={cn(BTN_BLUE, SWAP)}>New contract</span> : undefined} on={on} />
          {/* The hero folds away; the dashboard grows in where it was. */}
          <motion.div
            animate={fold ? { height: 0, opacity: 0, scale: 0.98 } : { height: "auto", opacity: 1, scale: 1 }}
            className="origin-top overflow-hidden"
            initial={false}
            transition={{ duration: 0.6, ease: EASE_HP }}
          >
            <div className={cn("transition-[opacity,translate] duration-500 ease-hp motion-reduce:transition-none", on ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0")} style={{ transitionDelay: on ? "60ms" : "0ms" }}>
              <FirstContract locked={locked} pressing={t.is("pressWrite")} ticks={locked ? 2 : written ? 1 : 0} written={written} />
            </div>
          </motion.div>
          {fold && (
            <>
              <KpiStrip
                i={2}
                items={[
                  { label: "In escrow", value: <Money value={150_000} /> },
                  { label: "Released, 30 days", value: <Money value={0} /> },
                  { label: "Waiting for you", value: <Count value={1} />, tone: "blue" },
                  { label: "Tax, 30 days", value: <Money value={0} /> },
                ]}
                on={t.at("fold")}
              />
              <NextStep i={4} label="Submit" on sub="Northwind Media locked PKR 150,000 in escrow" title="Submit Final cut, colour, captions" />
              <RowTable i={6} on render={() => ({})} rows={[finalCut, shorts]} who="Client" />
            </>
          )}
        </>
      }
      overlay={
        <>
          <CursorRest />
          <Cursor pressing={t.is("pressWrite")} root={root} target={cursor} />
        </>
      }
      rail={<Lately next={next} on={on} recent={recent} />}
      role="freelancer"
      root={root}
    />
  );
}
