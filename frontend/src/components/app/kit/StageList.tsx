"use client";

// Milestones as compact rows grouped by stage ("Your turn", "Waiting", "Paid") instead of a
// table: the other side's photo, the title, status, date, amount and the next step as a small
// blue button when it is the viewer's turn. Each row opens the milestone through one stretched
// link (the title); the button is a separate link above it.
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatDate, formatDue, formatNumber } from "@/lib/milepay/format";
import type { MilestoneRow } from "@/lib/milepay/selectors";
import { Avatar } from "../Avatar";
import { isOverdue } from "../freelancer/data";
import { Money } from "../Money";
import { StatusText } from "../StatusText";
import { rowVerb } from "./data";
import { ChevronRight } from "./icons";
import { U_BTN_BLUE_SM } from "./PersonCard";
import { U_CARD, U_FOCUS } from "./tokens";

const statusOf = (r: MilestoneRow) => (r.contract.status === "pending" ? "pending" : r.state);
const statusLabel = (r: MilestoneRow) =>
  r.contract.status === "pending" ? (r.contract.createdBy === r.counterparty?.id ? "Invitation" : "Sent") : undefined;

function dateOf(r: MilestoneRow, now: number): { text: string; late?: boolean } {
  const m = r.milestone;
  if (r.state === "released") return { text: formatDate(m.releasedAt, now) };
  if ((r.state === "submitted" || r.state === "approved") && m.submittedAt) return { text: formatDate(m.submittedAt, now) };
  if (!m.due) return { text: "No date" };
  return { text: formatDue(m.due, now), late: isOverdue(r, now) };
}

export type Stage = "turn" | "progress" | "paid";
export const STAGE_TITLE: Record<Stage, string> = { turn: "Your turn", progress: "Waiting", paid: "Paid" };
export const stageOf = (r: MilestoneRow): Stage => (r.needsYou ? "turn" : r.state === "released" ? "paid" : "progress");

/** One milestone row. */
export function StageRow({ row, now, showPerson = true }: { row: MilestoneRow; now: number; showPerson?: boolean }) {
  const verb = rowVerb(row.nextStep);
  const other = row.counterparty;
  const date = dateOf(row, now);
  const sub = showPerson ? (other?.name ?? "") : `Contract #${row.contract.no}`;
  return (
    <li
      className={cn(
        "relative grid min-h-[60px] items-center gap-x-3 border-b border-(--u-line) px-4 py-2.5 last:border-b-0 transition-colors duration-150 ease-out hover:bg-(--u-hover)",
        "has-[a[data-row-link]:focus-visible]:bg-(--u-hover) has-[a[data-row-link]:focus-visible]:shadow-[inset_0_0_0_2px_var(--u-blue-ink)]",
        showPerson
          ? "grid-cols-[32px_minmax(0,1fr)_auto] @min-[620px]:grid-cols-[32px_minmax(0,1fr)_136px_92px_112px_84px]"
          : "grid-cols-[minmax(0,1fr)_auto] @min-[620px]:grid-cols-[minmax(0,1fr)_136px_92px_112px_84px]",
      )}
    >
      {showPerson ? <Avatar name={other?.contact?.name ?? other?.name ?? "?"} size={32} src={other?.avatar ?? other?.contact?.avatar} /> : null}
      <span className="grid min-w-0 gap-0.5">
        <Link
          className="truncate rounded-[4px] text-[14px] leading-5 font-medium text-(--u-ink) no-underline outline-none after:absolute after:inset-0 after:content-['']"
          data-row-link=""
          href={row.href}
        >
          {row.milestone.title}
        </Link>
        <span className="truncate text-[12px] leading-4 text-(--u-muted)">
          {sub}
          {/* on narrow cards status and date move under the title */}
          <span className="@min-[620px]:hidden">
            {sub ? " · " : ""}
            <span className={cn(date.late && "font-medium text-destructive-foreground")}>{date.text}</span>
          </span>
        </span>
        <span className="@min-[620px]:hidden">
          <StatusText className="text-[12px] leading-4" disputed={row.disputed} label={statusLabel(row)} state={statusOf(row)} />
        </span>
      </span>
      <span className="hidden min-w-0 overflow-hidden @min-[620px]:block">
        <StatusText className="text-[13px] leading-[18px]" disputed={row.disputed} label={statusLabel(row)} state={statusOf(row)} />
      </span>
      <span className={cn("hidden text-[13px] leading-[18px] whitespace-nowrap tabular-nums @min-[620px]:block", date.late ? "font-medium text-destructive-foreground" : "text-(--u-muted)")}>
        {date.text}
      </span>
      <span className="grid justify-items-end gap-1.5 @min-[620px]:contents">
        <Money amount={row.milestone.amount} className="text-right text-[14px] leading-5 font-semibold text-(--u-ink)" />
        <span className="flex items-center justify-end">
          {verb ? (
            <Link aria-label={`${verb}: ${row.milestone.title}`} className={cn(U_BTN_BLUE_SM, "h-[30px] min-w-[72px]")} href={row.href}>
              {verb}
            </Link>
          ) : (
            <ChevronRight aria-hidden="true" className="hidden size-4 text-(--u-muted) @min-[620px]:block" />
          )}
        </span>
      </span>
    </li>
  );
}

/** A card of rows. */
export function StageRows({ rows, now, showPerson, label, limit }: { rows: MilestoneRow[]; now: number; showPerson?: boolean; label: string; limit?: number }) {
  const [all, setAll] = useState(false);
  const shown = limit && !all ? rows.slice(0, limit) : rows;
  return (
    <div className={cn(U_CARD, "@container overflow-hidden")}>
      <ul aria-label={label} className="m-0 list-none p-0">
        {shown.map((r) => (
          <StageRow key={r.milestone.id} now={now} row={r} showPerson={showPerson} />
        ))}
      </ul>
      {limit && rows.length > limit ? (
        <div className="border-t border-(--u-line) px-4 py-2.5">
          <button
            aria-expanded={all}
            className={cn("cursor-pointer rounded-[6px] text-[13px] leading-5 font-semibold text-(--u-blue-ink) hover:underline", U_FOCUS)}
            onClick={() => setAll((v) => !v)}
            type="button"
          >
            {all ? "Show less" : `Show all ${formatNumber(rows.length)}`}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Milestones grouped by stage. `grouped={false}` shows one plain card (a filtered tab).
 * Paid shows the newest `paidLimit` with a "Show all" toggle.
 */
export function StageList({
  rows,
  now,
  showPerson = true,
  grouped = true,
  empty,
  paidLimit = 5,
  label = "Milestones",
  headingLevel = 2,
}: {
  rows: MilestoneRow[];
  now: number;
  showPerson?: boolean;
  grouped?: boolean;
  empty?: ReactNode;
  paidLimit?: number;
  label?: string;
  headingLevel?: 2 | 3;
}) {
  if (!rows.length) return <div className={U_CARD}>{empty}</div>;
  if (!grouped) return <StageRows label={label} now={now} rows={rows} showPerson={showPerson} />;
  const H = headingLevel === 2 ? "h2" : "h3";
  const stages = (["turn", "progress", "paid"] as const).map((s) => ({ s, rows: rows.filter((r) => stageOf(r) === s) })).filter((g) => g.rows.length);
  return (
    <div className="grid gap-6">
      {stages.map((g) => (
        <section aria-labelledby={`stage-${g.s}`} className="grid gap-2.5" key={g.s}>
          <H className="m-0 flex items-baseline gap-1.5 text-[15px] leading-5 font-semibold text-(--u-ink)" id={`stage-${g.s}`}>
            {g.s === "turn" ? <span aria-hidden="true" className="size-2 translate-y-[-1px] self-center rounded-full bg-(--u-blue)" /> : null}
            {STAGE_TITLE[g.s]}{" "}
            <span className="font-normal text-(--u-muted) tabular-nums">{formatNumber(g.rows.length)}</span>
          </H>
          <StageRows label={STAGE_TITLE[g.s]} limit={g.s === "paid" ? paidLimit : undefined} now={now} rows={g.rows} showPerson={showPerson} />
        </section>
      ))}
    </div>
  );
}
