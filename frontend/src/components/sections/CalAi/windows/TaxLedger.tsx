// "Tax ledger" tab: the contractor's tax-compliance ledger (prototype route #/ledger): IT export
// and domestic totals, ledger health ("Chain intact") and the released milestones. The scripted
// run writes one release: 1 = the row lands, 2 = the server works out the tax (typing dots),
// 3 = tax and net appear and the totals move.
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { LEDGER_ROWS, pkr } from "../data";
import { Lucide } from "../icons";
import { POP, ToolStep, Typing, reveal } from "../ui";
import { AppSidebar, BrowserFrame, CARD, PageHeading, TONE } from "./chrome";

const sum = (rows: typeof LEDGER_ROWS, key: "gross" | "tax" | "net") => rows.reduce((total, r) => total + r[key], 0);

function Line({ label, children, tone }: { label: string; children: ReactNode; tone?: string }) {
  return (
    <p className="m-0 flex justify-between gap-2 text-[11.5px] @max-[600px]/main:hidden">
      <span className="text-hp-body">{label}</span>
      <span className={cn("tabular-nums", tone)}>{children}</span>
    </p>
  );
}

function SumCard({
  title,
  status,
  amount,
  lines,
  note,
  className,
}: {
  title: string;
  status: ReactNode;
  amount: string;
  lines: ReactNode;
  note: string;
  className?: string;
}) {
  return (
    <div className={cn(CARD, "flex flex-col gap-1.5 p-3", className)}>
      <p className="m-0 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
        <span className="font-semibold text-[13px]">{title}</span>
        <span className="flex items-center gap-1 text-[11px]">{status}</span>
      </p>
      <p className="m-0 whitespace-nowrap font-display text-[20px] tabular-nums leading-tight @max-[600px]/main:text-[17px]">{amount}</p>
      {lines}
      <p className="m-0 mt-0.5 text-[10.5px] text-hp-muted leading-snug @max-[600px]/main:hidden">{note}</p>
    </div>
  );
}

/** Columns: Released, Milestone, Client, Type, Gross, Rate, Tax, Net, Entry (fewer when narrow). */
const ROW =
  "grid grid-cols-[48px_minmax(0,1.5fr)_minmax(0,1.3fr)_64px_60px_44px_40px_60px_44px] items-center gap-x-2 px-3 @max-[760px]/main:grid-cols-[48px_minmax(0,1.5fr)_minmax(0,1.3fr)_60px_44px_40px_60px] @max-[600px]/main:grid-cols-[42px_minmax(0,1fr)_56px_34px_56px]";
/** Type and Entry columns drop out first, then Client and Rate. */
const WIDER = "@max-[760px]/main:hidden";

export function TaxLedger({ step, className }: { step: number; className?: string }) {
  const landed = step >= 1;
  const taxed = step >= 3;
  const rows = landed ? LEDGER_ROWS : LEDGER_ROWS.slice(1);
  const counted = taxed ? LEDGER_ROWS : LEDGER_ROWS.slice(1);
  const gross = sum(counted, "gross");
  const tax = sum(counted, "tax");
  const net = sum(counted, "net");
  return (
    <BrowserFrame className={className} title="Tax ledger | MilePay" url="milepay.app/ledger">
      <div className="flex h-full min-h-0 bg-hp-surface text-hp-ink">
        <AppSidebar current="Tax ledger" role="contractor" />
        <div className="@container/main flex min-w-0 flex-1 flex-col gap-3 overflow-hidden p-5 @max-[720px]:p-4 [&>*]:shrink-0">
          <PageHeading
            action={
              <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[8px] bg-hp-ink-2 px-2.5 font-medium text-[11.5px] text-hp-on-ink @max-[600px]/main:hidden">
                <Lucide className="size-3.5" name="download" />
                Download for filing (CSV)
              </span>
            }
            description="Every released milestone, with its tax worked out on the server. Entries can't be changed after they're written."
            title="Tax ledger"
          />
          <div className="grid grid-cols-3 gap-2.5 @max-[600px]/main:grid-cols-2">
            <SumCard
              amount={`PKR ${pkr(gross)}`}
              lines={
                <>
                  <Line label="Released">{counted.length} milestones</Line>
                  <Line label="Tax">PKR {pkr(tax)}</Line>
                  <Line label="Net to you" tone={TONE.ok}>
                    PKR {pkr(net)}
                  </Line>
                </>
              }
              note="Clients abroad + your PSEB registration. The 0.25% is a final tax on this income."
              status={
                <span className={cn("flex items-center gap-1", TONE.ok)}>
                  <Lucide className="size-3" name="circleCheck" />
                  PSEB 0.25% final
                </span>
              }
              title="IT export"
            />
            <SumCard
              amount="PKR 0"
              className="@max-[600px]/main:hidden"
              lines={
                <>
                  <Line label="Released">0 milestones</Line>
                  <Line label="Tax">PKR 0</Line>
                  <Line label="Not yet released">PKR 120,000</Line>
                </>
              }
              note="Clients in Pakistan. Rates shown are examples, set by the admin until verified."
              status={<span className="text-hp-muted">Sales tax + withholding</span>}
              title="Domestic"
            />
            <SumCard
              amount="34 entries"
              lines={
                <>
                  <Line label="Checked">just now</Line>
                  <Line label="Edit attempts refused">0</Line>
                  <Line label="Last fingerprint">
                    <span className="font-mono text-[10.5px]">#d7a2…0428</span>
                  </Line>
                </>
              }
              note="Each entry carries the fingerprint of the one before, so any change would break the chain."
              status={
                <span className={cn("flex items-center gap-1", TONE.ok)}>
                  <Lucide className="size-3" name="circleCheck" />
                  Chain intact
                </span>
              }
              title="Ledger health"
            />
          </div>
          <div className={cn(CARD, "flex flex-col overflow-hidden text-[11.5px]")}>
            <div className="flex min-h-9 items-center gap-3 px-3">
              <span className="shrink-0 text-hp-muted @max-[600px]/main:hidden">Released milestones</span>
              <span className={cn("min-w-0 flex-1", reveal(step >= 2))}>
                <ToolStep
                  label={taxed ? "Tax written by the server: 0.25% export" : "Working out the tax on the server"}
                  state={taxed ? "complete" : "working"}
                />
              </span>
              <span className="flex shrink-0 items-center gap-1 text-hp-muted @max-[860px]/main:hidden">
                <Lucide className="size-3" name="lock" />
                View only. Written by the server at release.
              </span>
            </div>
            <div className={cn(ROW, "h-7 border-hp-line-2 border-y text-[11px] text-hp-muted")}>
              <span>Released</span>
              <span>Milestone</span>
              <span className="@max-[600px]/main:hidden">Client</span>
              <span className={WIDER}>Type</span>
              <span className="text-end">Gross</span>
              <span className="@max-[600px]/main:hidden text-end">Rate</span>
              <span className="text-end">Tax</span>
              <span className="text-end">Net</span>
              <span className={cn(WIDER, "text-end")}>Entry</span>
            </div>
            {rows.map((row, i) => {
              const fresh = landed && i === 0;
              const pending = fresh && !taxed;
              return (
                <div
                  className={cn(
                    ROW,
                    "h-8 border-hp-line-2 border-b transition-colors ease-hp duration-700",
                    fresh && POP,
                    fresh && !taxed && "bg-hp-tint/[0.05]",
                  )}
                  key={row.entry}
                >
                  <span className="tabular-nums">{row.date}</span>
                  <span className="truncate">{row.milestone}</span>
                  <span className="@max-[600px]/main:hidden truncate text-hp-body">{row.client}</span>
                  <span className={cn(WIDER, "truncate text-hp-body")}>IT export</span>
                  <span className="text-end tabular-nums">{pkr(row.gross)}</span>
                  <span className="@max-[600px]/main:hidden text-end tabular-nums">0.25%</span>
                  <span className="text-end tabular-nums">{pending ? <Typing /> : pkr(row.tax)}</span>
                  <span className="text-end tabular-nums">{pending ? <Typing /> : pkr(row.net)}</span>
                  <span className={cn(WIDER, "text-end font-mono text-[10.5px] text-hp-muted")}>{row.entry}</span>
                </div>
              );
            })}
            <div className={cn(ROW, "h-8 font-semibold")}>
              <span>Total</span>
              <span />
              <span className="@max-[600px]/main:hidden" />
              <span className={WIDER} />
              <span className="text-end tabular-nums">{pkr(gross)}</span>
              <span className="@max-[600px]/main:hidden" />
              <span className="text-end tabular-nums">{pkr(tax)}</span>
              <span className="text-end tabular-nums">{pkr(net)}</span>
              <span className={WIDER} />
            </div>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}
