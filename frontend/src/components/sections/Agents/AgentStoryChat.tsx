// MilePay's request console, acting out one attempt to cheat and the server's refusal step by step.
import { cn } from "@/lib/cn";
import { MilePayKey } from "./AgentKeys";
import type { AttackId, Story } from "./data";
import { reached, type RunStep } from "./useAgentRun";

/** Hidden state of a story part: slightly lower and transparent; leaves fast (150ms ease-in). */
export const leave =
  "translate-y-2 opacity-0 transition-[opacity,transform] duration-150 ease-in motion-reduce:transition-none";
/** Shown state: in place and opaque; arrives in 300ms. */
export const enter = "translate-y-0 opacity-100 duration-300 ease-hp-quad";

/** Blocked state (the design's red), readable on both themes. */
export const blocked = "text-[#b91c1c] dark:text-[#f87171]";

function SendIcon({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("grid flex-none place-items-center", className)}>
      <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 16" width="14">
        <path
          d="M8 13V3M3.5 7.5 8 3l4.5 4.5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    </span>
  );
}

function Cross() {
  return (
    <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 16" width="14">
      <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

type Skin = {
  frame: string;
  head: string;
  ask: string;
  answer: string;
  composer: string;
  send: string;
};

/** The MilePay request console. Signed-in attempts use the app's own surface; a direct edit opens a dark console. */
const app: Skin = {
  frame: "rounded-[18px] bg-hp-surface text-hp-text shadow-hp-raised",
  head: "border-b border-hp-line",
  ask: "max-w-[340px] justify-self-end rounded-[18px] bg-hp-field px-4 py-2.5 font-mono text-[13px]",
  answer: "text-hp-subtle",
  composer: "rounded-[28px] bg-hp-surface shadow-[0_0_0_1px_var(--color-hp-line)]",
  send: "size-8 rounded-full bg-hp-ink text-hp-on-ink",
};

const skins: Record<AttackId, Skin> = {
  release: app,
  skip: app,
  peek: app,
  tamper: {
    frame: "dark rounded-xl bg-[#181818] text-[#e4e4e4] shadow-[0_0_0_1px_#2a2a2a,0_8px_24px_rgba(0,0,0,0.12)]",
    head: "border-b border-[#2a2a2a]",
    ask: "justify-self-stretch rounded-md border border-[#2f2f2f] bg-[#1f1f1f] px-3 py-2 font-mono text-[13px]",
    answer: "text-[#a0a0a0]",
    composer: "rounded-lg border border-[#2f2f2f] bg-[#1f1f1f]",
    send: "size-7 rounded-full bg-[#e4e4e4] text-[#181818]",
  },
};

/** One of the stacked status lines; only the current one is shown. */
const statusLine = (shown: boolean) =>
  cn(
    "translate-y-1 opacity-0 transition-[opacity,transform] duration-150 ease-in [grid-area:1/1] motion-reduce:transition-none",
    shown && enter,
  );

export function AgentStoryChat({
  attack,
  story,
  step,
  typed,
}: {
  attack: AttackId;
  story: Story;
  step: RunStep;
  /** How many characters of the request have been typed. */
  typed: number;
}) {
  const skin = skins[attack];
  const { prompt } = story;
  const status = reached(step, "booked") ? "booked" : reached(step, "slots") ? "found" : "search";
  return (
    <div
      className={cn(
        skin.frame,
        "grid min-h-[320px] grid-rows-[auto_auto_auto_1fr_auto] gap-3.5 px-4 pt-3.5 pb-4 max-tablet:min-h-[376px] max-tablet:px-3 max-tablet:pt-3 max-tablet:pb-3",
      )}
      data-attack-chat={attack}
    >
      <div className={cn("flex h-9 items-center gap-2 pb-3 text-[13px] leading-none font-semibold", skin.head)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" className="size-5 rounded-[5px]" height={20} src="/milepay/icon.svg" width={20} />
        <b className="flex items-center gap-1.5 font-semibold">MilePay</b>
        <span className={cn("ml-auto min-w-0 truncate font-medium", skin.answer)}>{story.session}</span>
      </div>
      {/* The request, typed in with a caret; the untyped rest is kept (transparent) so the bubble doesn't resize. */}
      <p
        className={cn(
          leave,
          "m-0 translate-y-3 text-sm leading-[1.45] font-medium [overflow-wrap:anywhere]",
          skin.ask,
          reached(step, "prompt") && enter,
        )}
      >
        {prompt.slice(0, typed)}
        {typed < prompt.length && (
          <span
            aria-hidden="true"
            className="-mr-[1.5px] -mb-[0.2em] inline-block h-[1.1em] w-[1.5px] bg-current"
          />
        )}
        <span className="text-transparent">{prompt.slice(typed)}</span>
      </p>
      {/* Server status: a shimmering "sending" line, then the checks, then the refusal. */}
      <div className={cn(leave, "flex items-center gap-2.5", reached(step, "search") && enter)}>
        <MilePayKey size={22} />
        <span className={cn("grid text-sm leading-[1.3] font-medium", skin.answer)}>
          <span
            className={cn(
              statusLine(status === "search"),
              status === "search" &&
                "animate-hp-shimmer bg-[linear-gradient(90deg,var(--color-hp-muted)_35%,var(--color-hp-ink)_50%,var(--color-hp-muted)_65%)] bg-[length:250%_100%] bg-clip-text text-transparent motion-reduce:animate-none",
            )}
          >
            {story.search}
          </span>
          <span className={statusLine(status === "found")}>{story.found}</span>
          <span className={statusLine(status === "booked")}>{story.refused}</span>
        </span>
      </div>
      {/* The checks, with the one that refuses picked out; then the refusal in the same spot. */}
      <div className="grid items-start pl-8 max-tablet:pl-0 [&>*]:[grid-area:1/1]">
        <ul
          aria-label="Server checks"
          className={cn(
            leave,
            "m-0 flex list-none flex-wrap gap-2 self-start p-0",
            reached(step, "booked") ? "-translate-y-1" : reached(step, "slots") && enter,
          )}
        >
          {/* Plain text checks (no chips): ✓ passed, ✕ the one that refuses, shown when it's picked. */}
          {story.checks.map((check, i) => {
            const refused = check === story.fail && reached(step, "pick");
            return (
              <li
                className={cn(
                  "flex items-center gap-1.5 py-[9px] pe-2 text-[13px] leading-none font-medium text-hp-body tabular-nums transition-colors duration-100 ease-out motion-reduce:transition-none",
                  refused && "text-red-400",
                )}
                key={check}
                style={{ "--i": String(i) } as React.CSSProperties}
              >
                <svg aria-hidden="true" className="size-3.5 flex-none" fill="none" viewBox="0 0 16 16">
                  {refused ? (
                    <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
                  ) : (
                    <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                  )}
                </svg>
                {check}
              </li>
            );
          })}
        </ul>
        <div
          className={cn(
            leave,
            "flex items-center gap-3 rounded-xl bg-hp-raised px-3.5 py-3 text-[13px] leading-[1.4] font-normal tabular-nums shadow-[inset_0_0_0_1px_var(--color-hp-line)]",
            reached(step, "booked") && enter,
          )}
          role="status"
        >
          <span
            aria-hidden="true"
            className={cn("grid size-7 flex-none place-items-center rounded-full bg-hp-field", blocked)}
          >
            <Cross />
          </span>
          <span className="grid min-w-0 gap-0.5">
            <b className="font-mono text-sm leading-[1.3] font-semibold text-hp-ink">
              <span className={blocked}>{story.status}</span> {story.code}
            </b>
            <span className="text-pretty text-hp-subtle">{story.message}</span>
          </span>
        </div>
      </div>
      <div aria-hidden="true" className={cn("flex h-12 items-center gap-2 ps-4 pe-2 text-sm", skin.composer)}>
        <span className={cn("min-w-0 flex-1 truncate", skin.answer)}>Try another request</span>
        <SendIcon className={skin.send} />
      </div>
    </div>
  );
}
