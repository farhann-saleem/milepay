"use client";

// The view switcher: four tabs (Client, Freelancer, Tax ledger, Activity log), a caption line and
// a plate showing that MilePay screen with one milestone moving through it.
//
// Behaviour (same as cal.com):
// - Tabs walk on their own. The selected tab shows a dotted ring that traces its outline over
//   6.1s, fades out (160ms) and moves to the next tab, wrapping around.
// - The ring pauses while the section hasn't been reached, is off-screen, the browser tab is
//   hidden, focus is inside the switcher, or the pointer is over the tab row.
// - Clicking a tab (or ArrowLeft / ArrowRight in the tab row) selects it and stops the walk for 5s.
// - Every time the selected tab changes, its window replays the scripted run from the start.
// - With reduced motion there is no walk and every window shows the finished result.
import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { useOnScreen, useStill } from "@/lib/motion";
import { VIEWS, WALK_MS, type ViewKey } from "./data";
import { useScriptRun, useWalk } from "./hooks";
import { ProgressHook } from "./ProgressHook";
import { ActivityLog } from "./windows/ActivityLog";
import { ClientReview } from "./windows/ClientReview";
import { ContractorDashboard } from "./windows/ContractorDashboard";
import { TaxLedger } from "./windows/TaxLedger";

const TAB_CLASS =
  "relative h-9 shrink-0 rounded-[10px] px-4 font-medium text-[14px] max-tablet:px-2.5 max-tablet:text-[13px] transition-colors duration-100 ease-out focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none";

function ViewWindow({ view, step, className }: { view: ViewKey; step: number; className?: string }) {
  if (view === "client") return <ClientReview className={className} step={step} />;
  if (view === "contractor") return <ContractorDashboard className={className} step={step} />;
  if (view === "ledger") return <TaxLedger className={className} step={step} />;
  return <ActivityLog className={className} step={step} />;
}

export function CalAiTabs({ seen }: { seen: boolean }) {
  const still = useStill();
  const walk = useWalk(VIEWS.length);
  const view = VIEWS[walk.at] ?? VIEWS[0]!;
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  const step = useScriptRun(seen, still, walk.at);
  const auto = walk.walking && !still;

  // Arrow keys move the selection (wrapping) and focus follows it.
  const onKeyDown = (event: KeyboardEvent) => {
    const target = { ArrowRight: (walk.at + 1) % VIEWS.length, ArrowLeft: (walk.at - 1 + VIEWS.length) % VIEWS.length }[
      event.key
    ];
    if (target === undefined) return;
    event.preventDefault();
    walk.pick(target);
    ref.current?.querySelectorAll<HTMLElement>("[role=tab]")[target]?.focus();
  };

  return (
    <div
      className="grid gap-6"
      data-calai-auto={auto ? "" : undefined}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      ref={ref}
    >
      <div
        aria-label="Views of one milestone"
        className="group/row flex w-fit max-w-full gap-1 overflow-x-auto rounded-[14px] bg-hp-tint/[0.05] p-1"
        onKeyDown={onKeyDown}
        role="tablist"
      >
        {VIEWS.map((v, i) => {
          const selected = i === walk.at;
          return (
            <button
              aria-selected={selected}
              className={cn(
                TAB_CLASS,
                selected ? "bg-hp-surface text-hp-ink shadow-hp-raised" : "text-hp-subtle hover:text-hp-ink",
              )}
              data-calai-tab={v.key}
              key={v.key}
              onClick={() => walk.pick(i)}
              role="tab"
              tabIndex={selected ? 0 : -1}
              type="button"
            >
              {selected && auto && (
                <ProgressHook
                  className="[--bend:calc(10px+var(--line))] [--line:2px] [--stroke:color-mix(in_oklab,var(--color-hp-ink)_35%,var(--color-hp-page))] max-tablet:[--line:2px] dark:[--stroke:color-mix(in_oklab,var(--color-hp-ink)_35%,var(--color-hp-page))]"
                  minMs={WALK_MS}
                  onEnd={walk.next}
                  paused={!seen || !onScreen || focused}
                />
              )}
              {v.name}
            </button>
          );
        })}
      </div>
      <p className="m-0 text-[15px] text-hp-body">{view.line}</p>
      <div
        data-calai-plate=""
        className="grid h-[620px] place-items-center rounded-[28px] bg-hp-plate p-6 shadow-hp-plate max-tablet:h-[600px] max-tablet:p-3"
      >
        <ViewWindow className="h-full w-full max-w-[1040px]" step={step} view={view.key} />
      </div>
    </div>
  );
}
