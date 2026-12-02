// "Client" tab: Northwind Media's review page for milestone m2 of contract #0042
// (prototype route #/m/m2 as the client). The scripted run is the approval:
// 1 = the client presses Approve, 2 = the server checks submitted -> approved,
// 3 = released: the stepper completes, the watermark drops and the release is written to the log.
import { cn } from "@/lib/cn";
import { MILESTONE, MILESTONE_LOG, STAGES, pkr } from "../data";
import { Lucide, type IconName } from "../icons";
import { POP, ToolStep, Typing, reveal } from "../ui";
import { APP_BUTTON, AppSidebar, BrowserFrame, CARD, PageHeading, TONE } from "./chrome";

/** Five-state stepper. `reached` = how many states are done; `current` pulses while the server works. */
function Stepper({ reached, working }: { reached: number; working: boolean }) {
  return (
    <ol className={cn(CARD, "m-0 flex list-none items-center gap-2 px-3 py-2")}>
      {STAGES.map((stage, i) => {
        const done = i < reached;
        const current = i === reached;
        return (
          <li className={cn("flex min-w-0 items-center gap-2", i > 0 && "flex-1")} key={stage.label}>
            {i > 0 && <span className={cn("h-px min-w-3 flex-1", done ? "bg-hp-ink/40" : "bg-hp-line-2")} />}
            <span
              className={cn(
                "grid size-[18px] shrink-0 place-items-center rounded-full text-[9.5px] tabular-nums transition-colors ease-hp duration-300",
                done
                  ? "bg-hp-ink text-hp-on-ink"
                  : current
                    ? "shadow-[inset_0_0_0_1.5px_var(--color-amber-500)]"
                    : "text-hp-muted shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]",
              )}
            >
              {done ? (
                <Lucide className="size-2.5" name="check" strokeWidth={3} />
              ) : current ? (
                <span className={cn("size-1.5 rounded-full bg-amber-500", working && "as-pulse")} />
              ) : (
                i + 1
              )}
            </span>
            <span
              className={cn(
                "shrink-0 whitespace-nowrap text-[11.5px]",
                done || current ? "font-medium text-hp-ink" : "text-hp-muted",
                i !== Math.min(reached, STAGES.length - 1) && "@max-[720px]:hidden",
              )}
              title={done ? stage.time : undefined}
            >
              {stage.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const WATERMARKS = [
  "left-[3%] top-[58%]",
  "left-[34%] top-[36%]",
  "left-[62%] top-[14%]",
  "left-[6%] top-[82%]",
  "left-[38%] top-[64%]",
  "left-[66%] top-[42%]",
];

/** The delivered video: a darkened full-colour still (warm, like cal.com's photos), "MILEPAY · NOT APPROVED" watermark until approval, player bar. */
function Preview({ released }: { released: boolean }) {
  return (
    <div className="relative aspect-video max-h-[208px] w-full overflow-hidden rounded-[12px] bg-hp-well shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" className="absolute inset-0 size-full object-cover brightness-[0.62]" decoding="async" loading="lazy" src="/milepay/film/photographer-street-tall.webp" />
      {/* Scrims under the status label and the player bar: the photo has bright patches there (AA contrast). */}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-14 bg-linear-to-b from-black/60 via-black/35 to-transparent" />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-black/50 to-transparent" />
      <span
        className={cn(
          "pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none",
          released && "opacity-0",
        )}
      >
        {WATERMARKS.map((place) => (
          <span
            className={cn(
              "absolute -translate-y-1/2 -rotate-12 whitespace-nowrap font-semibold text-[clamp(11px,3cqw,17px)] text-white/45 tracking-[0.06em]",
              place,
            )}
            key={place}
          >
            MILEPAY · NOT APPROVED
          </span>
        ))}
      </span>
      <span
        className={cn(
          "absolute top-2.5 left-3 flex items-center gap-1.5 font-medium text-[11px]",
          released ? "text-emerald-300" : "text-amber-300",
        )}
      >
        <Lucide className="size-3" name={released ? "lockOpen" : "lock"} />
        {released ? "Released · clean file unlocked" : "Watermarked until released"}
      </span>
      <span className="absolute inset-x-3 bottom-2.5 flex items-center gap-2.5 text-[10.5px] text-white tabular-nums">
        <Lucide className="size-2.5 fill-current" name="play" />
        03:12
        <span className="relative h-[3px] flex-1 rounded-full bg-white/25">
          <span className="absolute inset-y-0 left-0 w-[38%] rounded-full bg-white" />
        </span>
        <span className="truncate">08:24 · {MILESTONE.file}</span>
      </span>
    </div>
  );
}

/** "Your decision": approve (pressed at step 1, working at 2, done at 3), change request, dispute. */
function DecisionCard({ step }: { step: number }) {
  const released = step >= 3;
  return (
    <div className={cn(CARD, "flex flex-col gap-2 p-3")}>
      <div>
        <p className="m-0 font-semibold text-[13px]">Your decision</p>
        <p className="m-0 mt-0.5 text-[11.5px] text-hp-muted leading-snug">
          Approving releases the money and removes the watermark.
        </p>
      </div>
      <span
        className={cn(
          "flex h-8 items-center justify-center gap-1.5 rounded-[8px] font-medium text-[12px] transition-[background-color,color,box-shadow,transform] duration-150 ease-hp motion-reduce:transition-none",
          released
            ? "bg-hp-tint/[0.06] text-hp-muted"
            : "bg-hp-ink-2 text-hp-on-ink",
          step === 1 && "scale-[0.98] shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-hp-ink)_25%,transparent)]",
        )}
      >
        {released && <Lucide className="size-3.5" name="check" strokeWidth={2.5} />}
        <span className={cn(step === 2 && "as-shimmer")}>
          {released ? `Released PKR ${pkr(MILESTONE.amount)}` : step === 2 ? "Approving…" : `Approve & release PKR ${pkr(MILESTONE.amount)}`}
        </span>
      </span>
      <span className={cn("flex h-5 items-center", reveal(step >= 2))}>
        <ToolStep
          label={released ? "Approved, then released by the system" : "Server check: submitted → approved"}
          state={released ? "complete" : "working"}
        />
      </span>
      <span className="grid grid-cols-2 gap-2">
        <span className={cn(APP_BUTTON, "h-8")}>Request change</span>
        <span className={cn(APP_BUTTON, "h-8")}>Raise a dispute</span>
      </span>
      <p className="m-0 text-[10.5px] text-hp-muted">Both included revisions are used, so a change is paid. A dispute freezes the money.</p>
    </div>
  );
}

function TaxCard() {
  return (
    <div className={cn(CARD, "flex flex-col gap-1.5 p-3 text-[11.5px]")}>
      <p className="m-0 font-semibold text-[13px]">Tax breakdown</p>
      <p className="m-0 text-hp-muted leading-snug">Calculated on the server. IT export, client in the US.</p>
      <p className="m-0 mt-1 flex justify-between gap-2">
        <span className="text-hp-body">Milestone amount</span>
        <span className="tabular-nums">PKR {pkr(MILESTONE.amount)}</span>
      </p>
      <p className="m-0 flex justify-between gap-2 border-hp-line-2 border-b pb-1.5">
        <span className="text-hp-body">PSEB final tax 0.25%</span>
        <span className="tabular-nums">− PKR {MILESTONE.tax}</span>
      </p>
      <p className="m-0 flex items-baseline justify-between gap-2">
        <span className="font-medium">{MILESTONE.contractor} receives</span>
        <span className={cn("font-semibold text-[13px] tabular-nums", TONE.ok)}>PKR {pkr(MILESTONE.net)}</span>
      </p>
    </div>
  );
}

function LogEntry({ icon, title, meta, hash, className }: { icon: IconName; title: string; meta: string; hash: string; className?: string }) {
  return (
    <li className={cn("flex items-start gap-2", className)}>
      <span className="grid size-[22px] shrink-0 place-items-center rounded-[6px] text-hp-subtle shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
        <Lucide className="size-3" name={icon} />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block font-medium text-[11.5px]">{title}</span>
        <span className="block truncate text-[10.5px] text-hp-muted">{meta}</span>
      </span>
      <span className="shrink-0 font-mono text-[10px] text-hp-muted">{hash}</span>
    </li>
  );
}

/** The milestone's transaction log; the approval and release entries pop in on top. */
function LogCard({ step }: { step: number }) {
  return (
    <div className={cn(CARD, "flex min-h-0 flex-col gap-2.5 overflow-hidden p-3")}>
      <p className="m-0 flex items-baseline justify-between gap-3">
        <span className="font-semibold text-[13px]">Transaction log</span>
        <span className="truncate text-[11px] text-hp-muted @max-[720px]:hidden">Written once. Nobody can edit it, not even MilePay.</span>
      </p>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {step === 2 && (
          <li className={cn(POP, "flex h-[22px] items-center gap-2 text-[11px] text-hp-muted")}>
            <span className="grid size-[22px] place-items-center rounded-[6px] shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
              <Typing />
            </span>
            Writing the entry…
          </li>
        )}
        {step >= 3 && (
          <>
            <LogEntry className={POP} hash="#e41b" icon="lockOpen" meta={`MilePay · 1 Dec, 11:05 · PKR ${pkr(MILESTONE.amount)}`} title="Released" />
            <LogEntry className={POP} hash="#a90c" icon="check" meta="Northwind Media · 1 Dec, 11:05" title="Approved by client" />
          </>
        )}
        {MILESTONE_LOG.map((entry) => (
          <LogEntry hash={entry.hash} icon={entry.icon} key={entry.hash} meta={entry.meta} title={entry.title} />
        ))}
      </ul>
    </div>
  );
}

export function ClientReview({ step, className }: { step: number; className?: string }) {
  const released = step >= 3;
  const reached = released ? STAGES.length : step === 2 ? 3 : 2;
  return (
    <BrowserFrame className={className} title="Final cut, colour, captions | MilePay" url="milepay.app/m/m2">
      <div className="flex h-full min-h-0 bg-hp-surface text-hp-ink">
        <AppSidebar current="Home" role="client" />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden p-5 @max-[720px]:p-4 [&>*]:shrink-0">
          <div className="flex flex-col gap-1.5">
            <p className="m-0 truncate text-[11px] text-hp-muted">Home / {MILESTONE.contract} / Milestone</p>
            <PageHeading
              action={
                <span className={cn("flex shrink-0 items-center gap-1 font-medium text-[11.5px]", released ? TONE.ok : TONE.wait)}>
                  <Lucide className="size-3" name={released ? "lockOpen" : "lock"} />
                  {released ? "Released" : "Submitted"}
                </span>
              }
              description={
                released
                  ? `Approved. PKR ${pkr(MILESTONE.net)} went to ${MILESTONE.contractor} after tax.`
                  : `${MILESTONE.contractor} submitted ${MILESTONE.file}. PKR ${pkr(MILESTONE.amount)} is in escrow until you decide.`
              }
              title={MILESTONE.title}
            />
          </div>
          <Stepper reached={reached} working={step === 2} />
          <p
            className={cn(
              "m-0 truncate rounded-[8px] px-3 py-1.5 text-[11.5px] transition-colors ease-hp duration-300",
              released ? "bg-hp-tint/[0.06] text-hp-body" : "bg-hp-ink-2 text-hp-on-ink",
            )}
          >
            <strong className="font-semibold">{released ? "Done:" : "Your turn:"}</strong>{" "}
            {released ? "the money is released and the clean file is unlocked." : "Review the work and approve."}
          </p>
          <Preview released={released} />
          <LogCard step={step} />
        </div>
        <aside className="flex w-[300px] shrink-0 flex-col gap-3 overflow-hidden border-hp-line-2 border-s p-4 @max-[720px]:hidden [&>*]:shrink-0">
          <DecisionCard step={step} />
          <TaxCard />
        </aside>
      </div>
    </BrowserFrame>
  );
}
