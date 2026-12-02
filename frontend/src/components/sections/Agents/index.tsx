"use client";

// "Try to cheat. The server says no.": intro + the request/response box on the left; on the right an
// attack picker and a console that acts out one attempt, the refusal, and the log entry it leaves.
import { useState } from "react";
import { cn } from "@/lib/cn";
import { useArrived, useStill } from "@/lib/motion";
import { AttackIcon, AttackKeys } from "./AgentKeys";
import { AgentStoryChat, enter, leave } from "./AgentStoryChat";
import { type AttackId, type Story, stories } from "./data";
import { AgentsIntro, reveal } from "./Intro";
import { reached, type RunStep, useAgentRun, useTyped } from "./useAgentRun";

const card = "rounded-[18px] bg-hp-raised shadow-hp-raised";
const cardRow =
  "flex items-center gap-4 text-[13px] leading-[1.35] font-normal tabular-nums max-tablet:flex-wrap max-tablet:gap-x-2.5 max-tablet:gap-y-2";
const cardTitle =
  "min-w-0 flex-1 [&>b]:block [&>b]:truncate [&>b]:font-semibold [&>b]:text-hp-ink [&>span]:block [&>span]:truncate [&>span]:text-hp-subtle";

const icon = {
  lock: "M5 7V5a3 3 0 0 1 6 0v2M4 7h8a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z",
  check: "m3.5 8.5 3 3 6-7",
  log: "M4 3.5h8M4 6.5h8M4 9.5h5M3 1.5h10a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z",
};

/** What the attempt targeted, as it stands afterwards; its state flips to the final word once logged. */
function TargetCard({ story, step }: { story: Story; step: RunStep }) {
  const settled = reached(step, "confirmed");
  const { target } = story;
  return (
    <div className={cn(leave, card, "px-4 pt-3 pb-3.5 max-tablet:p-3", reached(step, "booked") && enter)}>
      <p className="mt-0 mb-2.5 text-xs leading-none font-medium text-hp-muted">After the attempt</p>
      <div className={cardRow}>
        <span className="min-w-[92px] flex-none whitespace-nowrap max-tablet:w-20 [&>b]:block [&>b]:font-semibold [&>b]:text-hp-ink [&>span]:block [&>span]:text-hp-subtle">
          <b>{target.id}</b>
          <span>{target.amount}</span>
        </span>
        <span className={cardTitle}>
          <b>{target.title}</b>
          <span>{target.parties}</span>
        </span>
        {/* Plain status text with an icon (no badge): "Checking" until the log confirms, then the outcome. */}
        <span
          className="inline-flex min-w-[84px] flex-none items-center justify-end gap-1.5 text-xs leading-none font-medium text-hp-ink max-tablet:min-w-[78px]"
          role="status"
        >
          <AttackIcon d={settled ? icon.check : icon.lock} size={14} />
          <span className="animate-hp-swap motion-reduce:animate-none" key={settled ? "done" : "wait"}>
            {settled ? target.state : "Checking"}
          </span>
        </span>
      </div>
    </div>
  );
}

/** The activity log entry the refusal writes; appears at "calling". */
function LogCard({ story, step }: { story: Story; step: RunStep }) {
  return (
    <div className={cn(leave, card, "px-4 pt-3 pb-3.5 max-tablet:p-3", reached(step, "calling") && enter)}>
      <p className="mt-0 mb-2.5 text-xs leading-none font-medium text-hp-muted">Activity log</p>
      <div className={cardRow}>
        <span
          aria-hidden="true"
          className="grid size-8 flex-none place-items-center rounded-[9px] bg-hp-raised text-hp-ink shadow-hp-raised"
        >
          <AttackIcon d={icon.log} size={16} />
        </span>
        <span className={cardTitle}>
          <b>Blocked attempt recorded</b>
          <span>{story.log}, which nobody can edit</span>
        </span>
        <span className="flex-none font-medium text-hp-body max-tablet:basis-full max-tablet:pl-11">
          {reached(step, "confirmed") ? "Chain intact" : "Writing the entry"}
        </span>
      </div>
    </div>
  );
}

export function Agents() {
  const [panelRef, arrived] = useArrived<HTMLDivElement>();
  const reduced = useStill();
  const [attack, setAttack] = useState<AttackId>("release");
  // Bumped on every pick so the story replays even when the same attack is picked again.
  const [picks, setPicks] = useState(0);
  const story = stories[attack];
  // The story plays once when the panel scrolls into view, and again after every pick.
  const step = useAgentRun(arrived, reduced, picks, story.prompt);
  const typed = useTyped(reached(step, "prompt"), reduced, story.prompt);

  return (
    <section id="security"
      aria-label="Try to cheat"
      className="page-measure section-y group/section grid grid-cols-2 items-center gap-16 max-desktop:grid-cols-1 max-desktop:gap-10"
      data-in={arrived || undefined}
    >
      <AgentsIntro story={story} />
      <div
        className={cn(
          reveal,
          "grid gap-4 rounded-[28px] bg-hp-plate p-7 shadow-hp-plate max-tablet:rounded-[22px] max-tablet:p-4",
        )}
        data-step={step}
        ref={panelRef}
        style={{ "--i": 2 } as React.CSSProperties}
      >
        <AttackKeys
          className="pt-1 pb-3 max-tablet:[zoom:0.8]"
          onPick={(next) => {
            setAttack(next);
            setPicks((n) => n + 1);
          }}
          pickLabel={(name) => `Try: ${name}`}
          // No key looks pressed until the first request appears (or the visitor picks one).
          pressed={picks > 0 || reached(step, "prompt") ? attack : undefined}
          size={40}
        />
        <AgentStoryChat attack={attack} step={step} story={story} typed={typed} />
        <TargetCard step={step} story={story} />
        <LogCard step={step} story={story} />
      </div>
    </section>
  );
}
