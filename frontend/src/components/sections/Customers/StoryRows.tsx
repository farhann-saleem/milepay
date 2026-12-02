"use client";

// StoryRows: the demo-scenario accordion (cal.com's customer story rows). One row is open at a time; a dashed ring traces
// the open row and, when it completes, the next story opens (looping). The ring pauses while
// the rows are off-screen, the tab is hidden, or the row is hovered / keyboard-focused, and
// is not shown at all with reduced motion. Rewritten from cal.com's `StoryRows`.
import { useRef, useState, type RefObject } from "react";
import { Accordion } from "@base-ui/react/accordion";
import { useOnScreen, useStill } from "@/lib/motion";
import { CompanyMark, Face } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { scenarios, type Scenario } from "./data";
import { ProgressHook } from "./ProgressHook";
import { Print } from "./Print";
import { Chevron, GRAY_BUTTON } from "./ui";

/** How long the ring takes per row: border length at 200px/s, clamped to 8-18s. */
const RING = { minMs: 8_000, maxMs: 18_000 };

const ROW_CLASS =
  "last:border-b-0 group/row relative rounded-3xl border-0 bg-hp-field transition-colors duration-150 ease-out hover:not-data-open:bg-hp-line";
const TRIGGER_CLASS =
  "flex flex-1 cursor-pointer justify-between text-left font-medium text-sm outline-none transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-64 data-panel-open:*:data-[slot=accordion-indicator]:rotate-180 items-center gap-5 rounded-3xl p-4 text-inherit [font:inherit] max-tablet:gap-3 max-tablet:p-3 **:data-[slot=accordion-indicator]:box-content **:data-[slot=accordion-indicator]:size-3.5 **:data-[slot=accordion-indicator]:translate-y-0 **:data-[slot=accordion-indicator]:rounded-full **:data-[slot=accordion-indicator]:bg-hp-raised **:data-[slot=accordion-indicator]:p-[11px] **:data-[slot=accordion-indicator]:text-hp-ink **:data-[slot=accordion-indicator]:opacity-100 **:data-[slot=accordion-indicator]:duration-[450ms] **:data-[slot=accordion-indicator]:ease-hp";
const PANEL_CLASS =
  "h-(--accordion-panel-height) overflow-hidden text-muted-foreground text-sm transition-[height] duration-200 ease-in-out data-ending-style:h-0 data-starting-style:h-0";

export function StoryRows({ className }: { className?: string }) {
  // Base UI types the root as a div; it renders the <ul> below.
  const listRef = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(listRef);
  const still = useStill();
  const [open, setOpen] = useState<string | undefined>(scenarios[0]?.key);

  // Auto-advance: open the story after the current one (wrapping to the first).
  const openNext = () => {
    const index = scenarios.findIndex((story) => story.key === open);
    setOpen(scenarios[(index + 1) % scenarios.length]?.key);
  };

  return (
    // Clicking / pressing Enter or Space on a row header toggles it; Base UI animates the
    // panel height (450ms, ease-hp) and handles arrow-key focus between headers.
    <Accordion.Root
      className={cn(
        "m-0 grid list-none gap-3 p-0 **:data-[slot=accordion-panel]:duration-[450ms] **:data-[slot=accordion-panel]:ease-hp",
        className,
      )}
      data-slot="accordion"
      onValueChange={(value) => setOpen(value[0] as string | undefined)}
      ref={listRef}
      render={<ul />}
      value={open ? [open] : []}
    >
      {scenarios.map((story) => (
        <Accordion.Item
          className={ROW_CLASS}
          data-slot="accordion-item"
          key={story.key}
          render={<li />}
          value={story.key}
        >
          {story.key === open && !still && <ProgressHook {...RING} onEnd={openNext} paused={!onScreen} />}
          <StoryHeader story={story} />
          <Accordion.Panel className={PANEL_CLASS} data-slot="accordion-panel" keepMounted>
            <div className="p-0">
              <StoryFigure near={listRef} story={story} />
              <p className="m-0 px-5 pt-3.5 pb-5 text-sm leading-[1.4] font-medium text-hp-muted max-tablet:px-4 max-tablet:pt-3 max-tablet:pb-4">
                <b className="font-semibold text-hp-ink">Milestones</b> {story.milestones}
              </p>
            </div>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

function StoryHeader({ story }: { story: Scenario }) {
  return (
    <Accordion.Header className="flex">
      <Accordion.Trigger className={TRIGGER_CLASS} data-slot="accordion-trigger">
        {/* The client company's mark, with its contact's photo on the corner. */}
        <span aria-hidden="true" className="relative size-12 shrink-0 max-tablet:size-10">
          <CompanyMark className="size-full" company={story.company} />
          <Face
            className="absolute -right-1.5 -bottom-1.5 size-[22px] max-tablet:size-5"
            ring
            who={story.contact}
          />
        </span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="text-[13px] leading-[1.2] font-medium text-hp-muted">
            <b className="font-semibold text-hp-ink">Example</b> · {story.parties}
            <span className="max-tablet:hidden"> · {story.kind}</span>
          </span>
          <span className="font-display text-2xl leading-[1.1] text-balance text-hp-ink max-tablet:text-lg">
            {story.headline}
          </span>
        </span>
        <ChevronDownIcon />
      </Accordion.Trigger>
    </Accordion.Header>
  );
}

function StoryFigure({ story, near }: { story: Scenario; near: RefObject<Element | null> }) {
  return (
    <figure className="relative mx-4 my-0 aspect-[16/7] overflow-hidden rounded-2xl max-desktop:aspect-video max-tablet:mx-3 max-tablet:aspect-[4/3]">
      <Print className="absolute inset-0" near={near} photo={story.photo} />
      <figcaption className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-[linear-gradient(to_top,rgba(17,17,17,0.55),transparent)] p-4 max-tablet:p-3">
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {story.stats.map((stat) => (
            <li
              className={cn(
                "inline-flex h-9 items-center rounded-[12px] bg-hp-surface px-3.5 text-[13px] leading-none font-medium whitespace-nowrap text-hp-muted",
                stat.hideOnPhone && "max-tablet:hidden",
              )}
              data-stat="true"
              key={stat.label}
            >
              <span className="inline-flex items-baseline gap-1.5 [text-box:trim-both_cap_alphabetic]">
                <b className="font-display text-[17px] leading-none text-hp-ink">{stat.value}</b>
                <span>{stat.label}</span>
              </span>
            </li>
          ))}
        </ul>
        <a className={GRAY_BUTTON} data-slot="button" href={story.href}>
          {story.cta} <Chevron />
        </a>
      </figcaption>
    </figure>
  );
}

/** Lucide chevron-down; rotates 180deg while its row is open (via the trigger's classes). */
function ChevronDownIcon() {
  return (
    <svg
      aria-hidden="true"
      className="lucide lucide-chevron-down pointer-events-none size-4 shrink-0 translate-y-0.5 opacity-80 transition-transform duration-200 ease-in-out"
      data-slot="accordion-indicator"
      fill="none"
      height="24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
