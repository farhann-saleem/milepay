// "Contractor" tab: EditSide Studio's home (prototype route #/app as the contractor): KPI tiles,
// "Needs you" and "Waiting on others", with a "Paid to you" panel docked on the right. The panel
// plays the scripted run: the headline, the server reading the ledger, then the summary and the
// "Released per month" chart drawing in (cal.com's trend chart, now in PKR).
import { cn } from "@/lib/cn";
import { KPIS, PAID_SUMMARY, TODOS, WAITING, pkr } from "../data";
import { Lucide } from "../icons";
import { TrendChart } from "../TrendChart";
import { PROSE, ToolStep, reveal } from "../ui";
import { APP_BUTTON, AppSidebar, BrowserFrame, CARD, PageHeading } from "./chrome";

function KpiTiles() {
  return (
    <div className="grid grid-cols-3 gap-2.5 @max-[420px]/main:grid-cols-1">
      {KPIS.map((kpi) => (
        <div className={cn(CARD, "p-3")} key={kpi.label}>
          <p className="m-0 text-[11px] text-hp-muted leading-tight">{kpi.label}</p>
          <p className="m-0 mt-1 whitespace-nowrap font-display text-[19px] tabular-nums leading-tight">PKR {pkr(kpi.value)}</p>
          <p className="m-0 mt-1 text-[10.5px] text-hp-muted leading-tight">{kpi.note}</p>
        </div>
      ))}
    </div>
  );
}

function CardHead({ title, count, note }: { title: string; count: number; note: string }) {
  return (
    <div>
      <p className="m-0 flex items-baseline gap-1.5 font-display text-[14px]">
        {title}
        <span className="font-sans text-[11px] text-hp-muted tabular-nums">{count}</span>
      </p>
      <p className="m-0 mt-0.5 text-[11px] text-hp-muted">{note}</p>
    </div>
  );
}

function NeedsYou() {
  return (
    <div className={cn(CARD, "flex flex-col gap-2.5 p-3")}>
      <CardHead count={TODOS.length} note="Do these to keep things moving." title="Needs you" />
      <ul className="m-0 flex list-none flex-col p-0 [&>li+li]:border-hp-line-2 [&>li+li]:border-t">
        {TODOS.map((todo) => (
          <li className="flex gap-2.5 py-2" key={todo.title}>
            <span className="grid size-[22px] shrink-0 place-items-center rounded-[6px] text-hp-subtle shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
              <Lucide className="size-3" name={todo.icon} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
              <span className="min-w-0 max-w-full leading-tight">
                <span className="block truncate font-medium text-[12px]">{todo.title}</span>
                <span className="block truncate text-[11px] text-hp-muted">{todo.meta}</span>
              </span>
              <span className={APP_BUTTON}>{todo.action}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function WaitingOnOthers() {
  return (
    <div className={cn(CARD, "flex flex-col gap-2.5 p-3")}>
      <CardHead count={WAITING.length} note="No action needed from you." title="Waiting on others" />
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {WAITING.map((item) => (
          <li className="flex gap-2.5" key={item.title}>
            <span className="grid size-[22px] shrink-0 place-items-center rounded-[6px] text-hp-subtle shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
              <Lucide className="size-3" name="clock" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-medium text-[12px]">{item.title}</span>
              <span className="block truncate text-[11px] text-hp-muted">{item.meta}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The docked "Paid to you" panel. New content stacks from the bottom; the top fades out. */
function PaidPanel({ step, className }: { step: number; className?: string }) {
  const done = step >= 3;
  return (
    <section className={cn("relative flex min-h-0 flex-col overflow-hidden bg-popover text-start text-foreground", className)}>
      <header className="flex shrink-0 items-center gap-2 px-4 py-2.5">
        <Lucide className="size-4 text-muted-foreground" name="chartColumn" />
        <h2 className="m-0 min-w-0 flex-1 truncate font-semibold text-foreground text-sm">Paid to you</h2>
        <span className="flex h-7 items-center gap-1 rounded-[8px] bg-hp-tint/[0.06] px-2.5 font-medium text-[11.5px]">
          Last 6 months
          <Lucide className="size-3 text-hp-subtle" name="chevronsUpDown" />
        </span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_24px)]">
        <div className="flex shrink-0 flex-col gap-2.5 px-4 pb-4">
          <p className={cn("m-0 font-display text-[17px] leading-snug", reveal(step >= 1))}>{PAID_SUMMARY.lead}</p>
          <span className={reveal(step >= 2)}>
            <ToolStep
              label={done ? "Read 34 ledger entries · chain intact" : "Reading your tax ledger"}
              state={done ? "complete" : "working"}
            />
          </span>
          <div className={cn("flex flex-col gap-3", reveal(done))}>
            <div className={PROSE}>
              <ul>
                {PAID_SUMMARY.points.map(([label, text]) => (
                  <li key={label}>
                    <strong>{label}:</strong> {text}
                  </li>
                ))}
              </ul>
            </div>
            <TrendChart drawn={done} />
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContractorDashboard({ step, className }: { step: number; className?: string }) {
  return (
    <BrowserFrame className={className} title="Home | MilePay" url="milepay.app/app">
      <div className="flex h-full min-h-0 bg-hp-surface text-hp-ink">
        <AppSidebar current="Home" role="contractor" />
        <div className="@container/main flex min-w-0 flex-1 flex-col gap-3 overflow-hidden p-5 @max-[720px]:hidden [&>*]:shrink-0">
          <PageHeading
            action={<span className={cn(APP_BUTTON, "@max-[480px]/main:hidden")}>+ Add a client</span>}
            description="Freelancer account. Clients lock the money before you start, and you get paid when they approve."
            title="Good morning, EditSide."
          />
          <KpiTiles />
          <NeedsYou />
          <WaitingOnOthers />
        </div>
        <PaidPanel
          className="w-[380px] shrink-0 border-hp-line-2 border-s @max-[720px]:w-full @max-[720px]:border-s-0"
          step={step}
        />
      </div>
    </BrowserFrame>
  );
}
