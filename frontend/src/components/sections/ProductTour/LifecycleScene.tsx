"use client";

// Scene 2: the same milestone's transaction log. The milestone moves Draft → Funded → Submitted →
// Released one step at a time: the state track lights the current step and each step's log entry
// slides in, then the chain check confirms "Chain intact". Same timing and motion as cal.com's
// ChatGPT scene (header, items fading/sliding in one by one, a field at the bottom).
import type { CSSProperties } from "react";
import { Face } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { LockIcon, ShieldCheckIcon } from "./icons";
import { LOG_ENTRIES, LOG_STEPS, LOG_STEP_MS, MILESTONE, STATES } from "./data";
import { useStepRun } from "./hooks";

/** MilePay's lock tile. */
export function MilePayKey({ size }: { size: number }) {
  return (
    <img
      alt=""
      aria-hidden="true"
      className="shrink-0 rounded-[calc(var(--size)*12/56)]"
      decoding="async"
      height={size}
      loading="lazy"
      src="/milepay/tile.svg"
      style={{ "--size": `${size}px` } as CSSProperties}
      width={size}
    />
  );
}

/** Transaction log. Plays while `active`, rewinds when it leaves, `onDone` once sealed. */
export function LifecycleScene({ active, onDone }: { active: boolean; onDone: () => void }) {
  const { step, at } = useStepRun(LOG_STEPS, LOG_STEP_MS, active, onDone);
  // The lit state: the latest step reached (it stays on Released once the chain is checked).
  const current = at("sealed") ? STATES.length - 1 : STATES.findIndex((state) => state.id === step);
  return (
    <div className="flex size-full flex-col bg-hp-surface text-hp-text" data-product-panel-run={at("sealed") ? "booked" : "playing"}>
      <div className="flex h-12 shrink-0 items-center gap-2.5 border-hp-line border-b px-4">
        <MilePayKey size={26} />
        <span className="min-w-0 truncate font-medium text-[14px]">
          Transaction log
          <span className="text-hp-subtle max-tablet:hidden"> · {MILESTONE.title}</span>
        </span>
        <span
          className={cn(
            "ms-auto flex shrink-0 items-center gap-1.5 text-[12px] text-hp-subtle transition-colors ease-hp duration-200",
            at("sealed") && "text-hp-ink",
          )}
        >
          <ShieldCheckIcon className="size-3.5" strokeWidth={1.75} />
          {at("sealed") ? "Chain intact" : "Checking chain"}
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-5 max-tablet:p-4">
        {/* State track: the lit step moves along as the milestone advances. */}
        <div
          className={cn(
            "flex flex-wrap gap-2 opacity-0 transition-opacity max-tablet:gap-1.5 duration-200 ease-out",
            at("draft") && "opacity-100",
          )}
        >
          {STATES.map((state, i) => (
            <span
              key={state.id}
              className={cn(
                "flex h-9 items-center gap-2 rounded-md bg-hp-surface px-3 text-[14px] shadow-[inset_0_0_0_1px_var(--color-hp-line)] transition-colors duration-100 ease-out max-tablet:h-8 max-tablet:px-2 max-tablet:text-[12px]",
                i === current && "bg-hp-slot-selected text-hp-on-ink",
                i < current && "text-hp-subtle",
              )}
              data-state-chip={state.id}
            >
              {state.label}
            </span>
          ))}
        </div>
        {/* Log entries slide up one per step; each carries its fingerprint. */}
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {LOG_ENTRIES.map(({ state, icon: Icon, title, who, actor, detail, hash }) => (
            <li
              key={state}
              className={cn(
                "flex items-center gap-3 rounded-xl bg-hp-surface px-3 py-1.5 opacity-0 shadow-[inset_0_0_0_1px_var(--color-hp-line)] transition-[opacity,translate] duration-300 ease-out max-tablet:items-start",
                at(state) ? "translate-y-0 opacity-100" : "translate-y-1",
              )}
            >
              {/* Who did it: their photo (both photos for the agreed draft), or the event icon for the system. */}
              {actor === "both" ? (
                <span aria-hidden="true" className="relative size-7 shrink-0">
                  <Face className="absolute top-0 left-0" size={18} who="sara" />
                  <Face className="absolute right-0 bottom-0" ring size={18} who="hamza" />
                </span>
              ) : actor ? (
                <Face className="size-7" who={actor} />
              ) : (
                <span className="inline-grid size-7 shrink-0 place-items-center rounded-full bg-hp-field text-hp-ink">
                  <Icon className="size-3.5" strokeWidth={1.75} />
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 text-[13px] leading-5">
                <span className="font-medium text-[14px]">{title}</span>
                <span className="text-hp-subtle tabular-nums">{who}</span>
              </span>
              <span className="shrink-0 text-[13px] text-hp-subtle tabular-nums max-desktop:hidden">{detail}</span>
              <span className="shrink-0 font-mono text-[12px] text-hp-subtle max-tablet:hidden">{hash}</span>
            </li>
          ))}
        </ol>
        <div className="mt-auto flex h-11 shrink-0 items-center gap-2 rounded-[12px] bg-hp-field ps-4 pe-1.5 text-[14px] text-hp-subtle max-tablet:text-[13px]">
          <span className="min-w-0 truncate">
            Written once. Nobody can edit it<span className="max-tablet:hidden">, not even MilePay</span>.
          </span>
          <span className="ms-auto inline-grid size-8 shrink-0 place-items-center rounded-full bg-hp-ink text-hp-on-ink">
            <LockIcon className="size-4" strokeWidth={2} />
          </span>
        </div>
      </div>
    </div>
  );
}
