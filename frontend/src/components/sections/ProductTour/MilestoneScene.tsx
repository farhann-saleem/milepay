"use client";

// Scene 1: the client's milestone page at milepay.app/milestones/m2. A fake cursor plays the
// watermarked preview, then clicks "Approve & release": the watermark drops, the state moves from
// Submitted to Released and a "PKR 150,000 released" card springs in. Same layout and motion as
// cal.com's booking-page scene (details | main | actions, cursor, confirmation card).
import { useRef } from "react";
import { motion } from "motion/react";
import { MarkWithFace } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { Check, LockIcon, PlayGlyph, ShieldCheckIcon } from "./icons";
import { MILESTONE, STATES, type MilestoneState, type ReleasePhase } from "./data";
import { reached, useCursorTarget } from "./hooks";

/* ---------------------------------------------------------- page pieces */

const DETAIL_ROW = "flex items-center gap-2.5 text-sm leading-[21px] font-medium text-hp-body";

function DetailIcon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" className="shrink-0 text-hp-subtle" fill="none" height="14" viewBox="0 0 16 16" width="14">
      <path d={d} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.4" />
    </svg>
  );
}

/** Left column: client, milestone title, what was delivered, escrow, income type, revisions. */
function DetailsPanel({ released }: { released: boolean }) {
  return (
    <div className="animate-hp-swap p-5 text-hp-text motion-reduce:animate-none w-[281px] shrink-0 border-r border-hp-line max-tablet:w-auto max-tablet:border-r-0 max-tablet:border-b max-tablet:[&_[data-event-detail]]:hidden">
      <MarkWithFace company={MILESTONE.company} size={24} who={MILESTONE.contact} />
      <p className="mt-2 mb-0 text-sm leading-[21px] font-medium text-hp-subtle">
        {MILESTONE.client} · {MILESTONE.contract}
      </p>
      <h4 className="mt-1 mb-0 font-display text-xl leading-6">{MILESTONE.title}</h4>
      <p className="mt-2 mb-0 text-sm leading-5 font-normal text-hp-subtle" data-event-detail="true">
        {MILESTONE.description}
      </p>
      <div className="mt-5 grid gap-2.5" data-event-detail="true">
        <div className={DETAIL_ROW}>
          <DetailIcon d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3.5 7h9v7h-9z" />
          <span className="tabular-nums">
            {MILESTONE.amount} {released ? "released" : "in escrow"}
          </span>
        </div>
        <div className={DETAIL_ROW}>
          <DetailIcon d="M14.5 8a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM1.5 8h13M8 1.5c1.7 1.8 2.5 4 2.5 6.5S9.7 12.7 8 14.5C6.3 12.7 5.5 10.5 5.5 8S6.3 3.3 8 1.5Z" />
          <span>{MILESTONE.income}</span>
        </div>
        <div className={DETAIL_ROW}>
          <DetailIcon d="M13.5 8A5.5 5.5 0 1 1 11.9 4M13.5 2v3h-3" />
          <span>{MILESTONE.revisions}</span>
        </div>
        <div className="ms-6 flex gap-1" aria-hidden="true">
          <span className="h-1 w-12 rounded-full bg-hp-ink/70" />
          <span className="h-1 w-12 rounded-full bg-hp-ink/70" />
        </div>
      </div>
    </div>
  );
}

/** Draft → Funded → Submitted → Approved → Released, with the current step ringed. */
function Stepper({ current }: { current: MilestoneState }) {
  const at = STATES.findIndex((state) => state.id === current);
  return (
    <ol className="m-0 flex list-none items-center gap-1 p-0 text-[11px] leading-4 font-medium">
      {STATES.map((state, i) => {
        const done = i < at || current === "released";
        const now = i === at && current !== "released";
        return (
          <li key={state.id} className={cn("flex items-center gap-1", i > 0 && "flex-1")} data-state-step={state.id}>
            {i > 0 && (
              <span
                className={cn(
                  "h-px min-w-1 flex-1 transition-colors ease-hp duration-300",
                  i <= at ? "bg-hp-ink/60" : "bg-hp-line-2",
                )}
              />
            )}
            <span
              className={cn(
                "inline-grid size-3.5 shrink-0 place-items-center rounded-full transition-[background-color,color,box-shadow] ease-hp duration-300",
                done
                  ? "bg-hp-ink text-hp-on-ink"
                  : now
                    ? "shadow-[inset_0_0_0_1.5px_var(--color-hp-ink)]"
                    : "text-hp-subtle shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]",
              )}
            >
              {done ? <Check size={10} /> : now ? <i className="size-1.5 rounded-full bg-hp-ink" /> : null}
            </span>
            {/* On phones only the current step keeps its label. */}
            <span
              className={cn(
                "whitespace-nowrap",
                done || now ? "text-hp-ink" : "text-hp-subtle",
                i !== at && "max-tablet:hidden",
              )}
            >
              {state.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Middle column: the state stepper over the watermarked preview of the delivered cut. */
function PreviewPanel({ playing, released }: { playing: boolean; released: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col px-5 pt-[26px] pb-5 max-tablet:px-4 max-tablet:pt-4 max-tablet:pb-3">
      <Stepper current={released ? "released" : "submitted"} />
      <div className="relative mt-5 aspect-video w-full overflow-hidden rounded-lg bg-hp-field max-tablet:mt-4">
        <img
          alt=""
          className="absolute inset-0 size-full object-cover"
          decoding="async"
          loading="lazy"
          src={MILESTONE.preview}
        />
        <span className="absolute inset-0 bg-black/25" />
        {/* Scrims under the status label and the player controls: the photo has bright patches there (AA contrast). */}
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-20 bg-linear-to-b from-black/55 via-black/30 to-transparent" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-black/45 to-transparent" />
        {/* The watermark: lifts off once the milestone is released. */}
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-0 flex -rotate-12 flex-col items-center justify-center gap-6 transition-[opacity,scale] duration-500 ease-out",
            released ? "scale-105 opacity-0" : "opacity-100",
          )}
        >
          {[0, 1, 2].map((row) => (
            <span
              key={row}
              className={cn(
                "flex gap-8 text-[15px] leading-none font-semibold tracking-[0.06em] whitespace-nowrap text-white/45 max-tablet:text-[12px]",
                row === 1 && "-translate-x-16",
              )}
            >
              <span>{MILESTONE.watermark}</span>
              <span>{MILESTONE.watermark}</span>
              <span>{MILESTONE.watermark}</span>
            </span>
          ))}
        </span>
        <span className="absolute top-3 left-3 flex items-center gap-1.5 text-[12px] leading-4 font-medium text-white">
          {released ? <Check size={12} /> : <LockIcon className="size-3" />}
          {released ? "Approved, watermark removed" : "Watermarked until approved"}
        </span>
        {/* Player controls. */}
        <span className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 text-[11px] leading-none text-white tabular-nums">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/20" data-cursor-target="play">
            <PlayGlyph className="size-3" playing={playing} />
          </span>
          <span>{MILESTONE.playhead}</span>
          <span className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
            <span
              className={cn(
                "absolute inset-y-0 left-0 rounded-full bg-white transition-[width] ease-linear",
                playing ? "w-[64%] duration-[2400ms]" : "w-[38%] duration-150",
              )}
            />
          </span>
          <span data-cursor-target="rest">{MILESTONE.length}</span>
        </span>
      </div>
      <p className="mt-3 mb-0 truncate text-[13px] leading-5 text-hp-subtle max-tablet:mt-2">
        {MILESTONE.file} · from {MILESTONE.contractor} · 1 Dec
      </p>
    </div>
  );
}

const ACTION =
  "flex h-10 items-center justify-center gap-2 rounded-md text-sm leading-none font-medium transition-[background-color,color] duration-100 ease-out max-tablet:text-[13px]";

/** Right column: the client's decision and the server's tax breakdown. */
function DecisionPanel({ approved }: { approved: boolean }) {
  return (
    <div className="w-[236px] shrink-0 border-l border-hp-line px-4 pt-[26px] pb-5 max-desktop:w-auto max-desktop:basis-full max-desktop:border-t max-desktop:border-l-0 max-desktop:p-5 max-tablet:basis-auto max-tablet:px-4 max-tablet:pt-3 max-tablet:pb-4">
      <div className="flex items-center justify-between">
        <p className="m-0 text-base leading-4 font-medium text-hp-subtle">
          <strong className="font-semibold text-hp-text">Your</strong> decision
        </p>
        <span className="text-xs leading-none font-medium text-hp-subtle tabular-nums">0 revisions left</span>
      </div>
      <ul className="mt-[18px] mb-0 grid list-none gap-2 p-0 max-desktop:mt-4 max-desktop:grid-cols-3 max-tablet:grid-cols-2">
        <li className={cn(ACTION, "bg-hp-slot-selected text-hp-on-ink")} data-cursor-target="approve">
          {approved && <Check size={14} />}
          {approved ? "Released" : `Approve & release`}
        </li>
        <li className={cn(ACTION, "bg-hp-surface text-hp-text shadow-[inset_0_0_0_1px_var(--color-hp-line)]")}>
          <span>
            Request change<span className="max-tablet:hidden"> (paid)</span>
          </span>
        </li>
        <li
          className={cn(
            ACTION,
            "bg-hp-surface text-hp-text shadow-[inset_0_0_0_1px_var(--color-hp-line)] max-tablet:hidden",
          )}
        >
          Raise a dispute
        </li>
      </ul>
      <dl className="mt-4 mb-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 border-t border-hp-line pt-3.5 text-[12px] leading-4 tabular-nums max-desktop:hidden [&_dd]:m-0 [&_dd]:text-right [&_dd]:text-hp-text [&_dt]:text-hp-subtle">
        <dt>Milestone</dt>
        <dd>{MILESTONE.amount}</dd>
        <dt>{MILESTONE.taxLabel}</dt>
        <dd>− {MILESTONE.tax}</dd>
        <dt className="font-medium text-hp-text!">Freelancer gets</dt>
        <dd className="font-semibold">{MILESTONE.net}</dd>
      </dl>
      <p className="mt-2 mb-0 text-[11px] leading-4 text-hp-subtle max-desktop:hidden">Calculated on the server.</p>
    </div>
  );
}

/** Contents of the release card (rendered only once released). */
function ReleasedDetails() {
  return (
    <>
      <span aria-hidden="true" className="inline-grid size-10 place-items-center rounded-full bg-hp-field text-hp-ink">
        <Check size={16} />
      </span>
      <h3 className="mt-3.5 mb-0 font-display text-xl leading-6 text-balance">{MILESTONE.amount} released</h3>
      <p className="mt-2 mb-0 text-sm leading-5 font-normal text-pretty text-hp-subtle">
        The watermark is off, and the release and its tax are written to the log.
      </p>
      <dl className="mt-5 mb-0 grid grid-cols-[56px_1fr] gap-x-4 gap-y-3 border-t border-hp-line pt-5 text-left text-sm leading-5 font-normal [&_dd]:m-0 [&_dd]:text-hp-body [&_dd]:tabular-nums [&_dt]:font-semibold">
        <dt>What</dt>
        <dd>
          {MILESTONE.title} for {MILESTONE.client}
        </dd>
        <dt>Paid</dt>
        <dd>
          {MILESTONE.net} to {MILESTONE.contractor}
        </dd>
        <dt>Tax</dt>
        <dd>
          {MILESTONE.tax}, {MILESTONE.taxLabel}
        </dd>
        <dt>Log</dt>
        <dd className="flex flex-wrap items-center gap-x-1.5">
          Entry {MILESTONE.entry}
          <span className="inline-flex items-center gap-1 text-hp-subtle">
            <ShieldCheckIcon className="size-3.5" strokeWidth={1.75} />
            Chain intact
          </span>
        </dd>
      </dl>
    </>
  );
}

const CURSOR = { width: 20, height: 22, viewBox: "0 0 20 22" };

/** The milestone page plus its simulated client. */
export function MilestoneScene({ phase, reduced }: { phase: ReleasePhase; reduced: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const released = reached(phase, "released");
  const approved = reached(phase, "approve");
  const playing = reached(phase, "play");
  const cursor = useCursorTarget(rootRef, phase, reduced);
  const pressing = phase === "pressPlay" || phase === "pressApprove";

  return (
    <div className="relative size-full bg-hp-surface" ref={rootRef}>
      {/* The page dims behind the release card once released. */}
      <div
        className={cn(
          "flex h-full max-desktop:flex-wrap max-tablet:flex-col max-tablet:flex-nowrap [&>*]:transition-opacity [&>*]:duration-300 [&>*]:ease-out",
          released && "[&>*]:opacity-30",
        )}
      >
        <DetailsPanel released={approved} />
        <PreviewPanel playing={playing && !approved} released={approved} />
        <DecisionPanel approved={approved} />
      </div>

      {/* Release card: springs up when released, drops away quickly when the scene resets. */}
      <motion.div
        animate={released ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 24, scale: 0.98 }}
        className="pointer-events-none absolute inset-0 m-auto h-fit w-[min(380px,calc(100%-24px))] rounded-[18px] bg-hp-raised p-6 text-center text-hp-text shadow-hp-raised max-tablet:p-5"
        initial={false}
        role="status"
        transition={released ? { type: "spring", stiffness: 380, damping: 32 } : { duration: 0.15, ease: "easeIn" }}
      >
        {released && <ReleasedDetails />}
      </motion.div>

      {/* Fake cursor: springs between targets, shrinks while "clicking", fades out once released
          and back in (after a short delay) when the scene resets. */}
      {cursor && (
        <motion.svg
          animate={{ x: cursor.x, y: cursor.y, scale: pressing ? 0.86 : 1, opacity: released ? 0 : 1 }}
          aria-hidden="true"
          className="theme-light pointer-events-none absolute top-0 left-0 drop-shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
          height={CURSOR.height}
          initial={false}
          transition={{
            x: { type: "spring", stiffness: 140, damping: 22 },
            y: { type: "spring", stiffness: 140, damping: 22 },
            scale: { duration: 0.1 },
            opacity: phase === "idle" ? { duration: 0.2, delay: 0.3 } : { duration: 0.2 },
          }}
          viewBox={CURSOR.viewBox}
          width={CURSOR.width}
        >
          <path d="M2 1.5 17 12l-6.6 1.2L7 19.8z" fill="#111" stroke="#fff" strokeLinejoin="round" strokeWidth="1.5" />
        </motion.svg>
      )}
    </div>
  );
}
