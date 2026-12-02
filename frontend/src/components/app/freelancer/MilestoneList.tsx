"use client";

// The "Manage milestones" rows: a LoopAI-density table from 1024px up, stacked cards below.
// Every row opens /milestones/[id] (the whole row is clickable; the title is the real link).
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { WORK_TYPES } from "@/lib/milepay/constants";
import { formatDate, formatDue } from "@/lib/milepay/format";
import type { MilestoneRow } from "@/lib/milepay/selectors";
import { Money } from "../Money";
import { StatusText } from "../StatusText";
import { Table, TBody, TD, TH, THead, TR } from "../Table";
import { FOCUS_RING } from "../styles";
import { isOverdue } from "./data";
import { REVEAL, stagger } from "./motion";
import { PersonCell } from "./parts";

function DueText({ row, now }: { row: MilestoneRow; now: number }) {
  const m = row.milestone;
  if (row.state === "released") return <span className="text-hp-body">Paid {formatDate(m.releasedAt, now)}</span>;
  if (!m.due) return <span className="text-hp-muted">No date</span>;
  const late = isOverdue(row, now);
  return (
    <span className="grid">
      <span className={cn("text-hp-body", late && "font-medium text-destructive-foreground")}>{formatDue(m.due, now)}</span>
      <span className="text-[12px] leading-4 text-hp-muted">{formatDate(m.due, now)}</span>
    </span>
  );
}

/**
 * Between 1200 and 1365px the dashboard's main column is at its narrowest (the side column
 * sits next to it), so the work type column steps aside there; it's on the cards and profile.
 */
const SQUEEZED = "desktop:max-[1365px]:hidden";

const statusOf = (r: MilestoneRow) => (r.contract.status === "pending" ? "pending" : r.state);
/** Shorter text for a contract nobody accepted yet (fits the status column). */
const statusLabel = (r: MilestoneRow) =>
  r.contract.status === "pending" ? (r.contract.createdBy === r.counterparty?.id ? "Needs your acceptance" : `Waiting for ${r.counterparty?.name ?? "them"} to accept`) : undefined;

function Sub({ row }: { row: MilestoneRow }) {
  return (
    <span className="block truncate text-[13px] leading-5 text-hp-muted">
      #{row.contract.no} · M{row.milestone.n}
      {row.nextStep ? <span className="font-medium text-hp-accent-ink"> · {row.nextStep}</span> : null}
    </span>
  );
}

export function MilestoneList({
  rows,
  now,
  showClient = true,
  empty,
  animate = true,
}: {
  rows: MilestoneRow[];
  now: number;
  /** Hide the client column (on a client's own profile). */
  showClient?: boolean;
  empty?: ReactNode;
  animate?: boolean;
}) {
  const router = useRouter();
  if (!rows.length) return <>{empty}</>;
  const rv = (i: number) => (animate ? { className: REVEAL, style: stagger(i, 0, 40) } : { className: "", style: undefined });

  return (
    <>
      {/* table, 1024px and up */}
      <div className="max-lg:hidden">
        <Table className="table-fixed">
          <THead>
            <TR>
              {showClient ? <TH className="w-[24%]">Client</TH> : null}
              <TH className={showClient ? "w-[27%]" : "w-[38%]"}>Milestone</TH>
              <TH className={cn("w-[15%]", showClient && SQUEEZED)}>Work type</TH>
              <TH className="w-[12%]">Due</TH>
              <TH align="right" className="w-[12%]">
                Amount
              </TH>
              <TH className="w-[136px] pl-5">Status</TH>
            </TR>
          </THead>
          <TBody>
            {rows.map((r, i) => {
              const a = rv(i);
              return (
                <TR
                  className={cn("cursor-pointer", a.className)}
                  interactive
                  key={r.milestone.id}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("a")) return;
                    router.push(r.href);
                  }}
                  style={a.style}
                >
                  {showClient ? (
                    <TD className="h-16">
                      <PersonCell user={r.counterparty} />
                    </TD>
                  ) : null}
                  <TD className="h-16">
                    <Link className={cn("block truncate rounded-sm font-medium text-hp-ink no-underline hover:underline", FOCUS_RING)} href={r.href}>
                      {r.milestone.title}
                    </Link>
                    <Sub row={r} />
                  </TD>
                  <TD className={cn("truncate text-hp-body", showClient && SQUEEZED)}>{WORK_TYPES[r.workType].person}</TD>
                  <TD className="text-[14px] whitespace-nowrap tabular-nums">
                    <DueText now={now} row={r} />
                  </TD>
                  <TD align="right" className="font-medium">
                    <Money amount={r.milestone.amount} />
                  </TD>
                  <TD className="pl-5">
                    <StatusText disputed={r.disputed} label={statusLabel(r)} state={statusOf(r)} />
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </div>

      {/* stacked cards below 1024px (two columns from 810px) */}
      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 tablet:grid-cols-2 lg:hidden">
        {rows.map((r, i) => {
          const a = rv(i);
          return (
            <li className={a.className} key={r.milestone.id} style={a.style}>
              <Link
                className={cn(
                  "grid h-full content-between gap-3 rounded-[14px] bg-hp-plate p-4 text-hp-ink no-underline shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] transition-colors duration-150 hover:bg-foreground/[0.04]",
                  FOCUS_RING,
                )}
                href={r.href}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] leading-5 font-medium">{r.milestone.title}</span>
                    <Sub row={r} />
                  </span>
                  <Money amount={r.milestone.amount} className="shrink-0 text-[14px] leading-5 font-medium" />
                </span>
                {showClient ? <PersonCell size={28} sub={WORK_TYPES[r.workType].person} user={r.counterparty} /> : null}
                <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] leading-5 tabular-nums">
                  <StatusText disputed={r.disputed} label={statusLabel(r)} state={statusOf(r)} />
                  <span className="text-hp-muted">
                    {r.state === "released" ? `Paid ${formatDate(r.milestone.releasedAt, now)}` : (r.state === "submitted" || r.state === "approved") && r.milestone.submittedAt ? `Submitted ${formatDate(r.milestone.submittedAt, now)}` : r.milestone.due ? `Due ${formatDue(r.milestone.due, now)}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
