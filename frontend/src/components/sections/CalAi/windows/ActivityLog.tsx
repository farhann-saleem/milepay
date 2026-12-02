// "Activity log" tab: the log nobody can edit with its hash chain (prototype route #/log as the
// contractor). The scripted run writes entry 34: 1 = the row pops in, 2 = the server hashes it
// (typing dots), 3 = its fingerprint appears, the link to entry 33 lights up and the chain check
// reads "Chain intact".
import { cn } from "@/lib/cn";
import { LOG_ROWS, pkr } from "../data";
import { Lucide } from "../icons";
import { POP, ToolStep, Typing } from "../ui";
import { AppSidebar, BrowserFrame, CARD, PageHeading, TONE } from "./chrome";

/** Columns: #, When, Event, Milestone, By, Amount, Fingerprint, Previous (fewer when narrow). */
const ROW =
  "grid grid-cols-[24px_82px_minmax(0,1.25fr)_minmax(0,1.4fr)_minmax(0,1fr)_58px_78px_78px] items-center gap-x-3 px-3 @max-[760px]/main:grid-cols-[24px_82px_minmax(0,1fr)_58px_78px_78px] @max-[600px]/main:grid-cols-[20px_minmax(0,1fr)_72px_72px] @max-[600px]/main:gap-x-2";
/** Hidden when narrow (When, Amount) and, sooner, when medium (Milestone, By). */
const WIDE = "@max-[600px]/main:hidden";
const WIDER = "@max-[760px]/main:hidden";
/** The fingerprint link between a new entry's "Previous" and the entry before it. */
const LINKED = "rounded-[4px] bg-hp-tint/[0.09] text-hp-ink shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-hp-tint)_9%,transparent)]";

export function ActivityLog({ step, className }: { step: number; className?: string }) {
  const written = step >= 1;
  const hashed = step >= 3;
  const rows = written ? LOG_ROWS : LOG_ROWS.slice(1);
  return (
    <BrowserFrame className={className} title="Activity | MilePay" url="milepay.app/log">
      <div className="flex h-full min-h-0 bg-hp-surface text-hp-ink">
        <AppSidebar current="Activity" role="contractor" />
        <div className="@container/main flex min-w-0 flex-1 flex-col gap-3 overflow-hidden p-5 @max-[720px]:p-4 [&>*]:shrink-0">
          <PageHeading
            action={
              <span className="flex h-5 shrink-0 items-center @max-[480px]/main:hidden">
                {hashed ? (
                  <span className={cn("flex items-center gap-1 text-[11.5px]", TONE.ok)}>
                    <Lucide className="size-3" name="circleCheck" />
                    Chain intact · 34 entries
                  </span>
                ) : (
                  <ToolStep label="Checking the chain" state="working" />
                )}
              </span>
            }
            description="Everything that happened on your contracts, in order. This log can't be edited or deleted, by anyone."
            title="Activity"
          />
          <div className={cn(CARD, "flex flex-col overflow-hidden text-[11.5px]")}>
            <div className={cn(ROW, "h-8 border-hp-line-2 border-b text-[11px] text-hp-muted")}>
              <span>#</span>
              <span className={WIDE}>When</span>
              <span>Event</span>
              <span className={WIDER}>Milestone</span>
              <span className={WIDER}>By</span>
              <span className={cn(WIDE, "text-end")}>Amount</span>
              <span>Fingerprint</span>
              <span>Previous</span>
            </div>
            {rows.map((row, i) => {
              const fresh = written && row.n === 34;
              const linkedPrev = hashed && row.n === 34;
              const linkedHash = hashed && row.n === 33;
              return (
                <div
                  className={cn(
                    ROW,
                    "h-9 shrink-0 transition-colors ease-hp duration-700",
                    i > 0 && "border-hp-line-2 border-t",
                    fresh && POP,
                    fresh && !hashed && "bg-hp-tint/[0.05]",
                  )}
                  key={row.n}
                >
                  <span className="text-hp-muted tabular-nums">{row.n}</span>
                  <span className={cn(WIDE, "truncate tabular-nums")}>{row.when}</span>
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-[6px] text-hp-subtle shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
                      <Lucide className="size-3" name={row.icon} />
                    </span>
                    <span className="truncate">{row.event}</span>
                  </span>
                  <span className={cn(WIDER, "truncate text-hp-body")}>{row.milestone}</span>
                  <span className={cn(WIDER, "truncate text-hp-body")}>{row.by}</span>
                  <span className={cn(WIDE, "text-end tabular-nums")}>{row.amount ? pkr(row.amount) : ""}</span>
                  <span className={cn("w-fit font-mono text-[10.5px] text-hp-body transition-[background-color,box-shadow] ease-hp duration-500", linkedHash && LINKED)}>
                    {fresh && !hashed ? <Typing /> : row.hash}
                  </span>
                  <span className={cn("w-fit font-mono text-[10.5px] text-hp-muted transition-[background-color,box-shadow] ease-hp duration-500", linkedPrev && LINKED)}>
                    {row.prev}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}
