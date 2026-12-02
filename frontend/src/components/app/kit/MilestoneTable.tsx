"use client";

// Milestones in unfair.so's Creators table: the other side (avatar, name, handle), the
// milestone, status as icon + text, due, amount, and the row's next step as a dark button
// ("Review", "Fund", "Submit"), or a quiet "Open" when nothing waits on you.
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { WORK_TYPES } from "@/lib/milepay/constants";
import { formatDate, formatDue } from "@/lib/milepay/format";
import type { MilestoneRow } from "@/lib/milepay/selectors";
import type { Role } from "@/lib/milepay/types";
import { isOverdue } from "../freelancer/data";
import { Money } from "../Money";
import { StatusText } from "../StatusText";
import { rowVerb } from "./data";
import { UPerson, URowAction, UTable, UTd, UTh, UTr } from "./Table";
import { U_FOCUS } from "./tokens";

const statusOf = (r: MilestoneRow) => (r.contract.status === "pending" ? "pending" : r.state);
const statusLabel = (r: MilestoneRow) =>
  r.contract.status === "pending" ? (r.contract.createdBy === r.counterparty?.id ? "Invitation" : "Sent") : undefined;

function Due({ row, now }: { row: MilestoneRow; now: number }) {
  const m = row.milestone;
  if (row.state === "released") return <span className="text-(--u-muted)">Paid {formatDate(m.releasedAt, now)}</span>;
  if ((row.state === "submitted" || row.state === "approved") && m.submittedAt) return <span className="text-(--u-muted)">Submitted {formatDate(m.submittedAt, now)}</span>;
  if (!m.due) return <span className="text-(--u-muted)">No date</span>;
  return <span className={cn(isOverdue(row, now) ? "font-medium text-destructive-foreground" : "text-(--u-ink)")}>{formatDue(m.due, now)}</span>;
}

export function MilestoneTable({
  rows,
  now,
  viewer,
  empty,
  showPerson = true,
  label = "Milestones",
}: {
  rows: MilestoneRow[];
  now: number;
  viewer: Role;
  empty?: ReactNode;
  showPerson?: boolean;
  label?: string;
}) {
  return (
    <UTable label={label}>
      <thead>
        <tr>
          {showPerson ? (
            <UTh hide="phone">{viewer === "freelancer" ? "Client" : "Freelancer"}</UTh>
          ) : null}
          <UTh>Milestone</UTh>
          <UTh className="w-[128px]" hide="phone">
            Status
          </UTh>
          <UTh className="w-[96px]" hide="medium">
            Due
          </UTh>
          <UTh align="right" className="w-[112px]">
            Amount
          </UTh>
          <UTh className="w-[124px]">
            <span className="sr-only">Next step</span>
          </UTh>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={6}>{empty}</td>
          </tr>
        ) : (
          rows.map((r) => {
            const verb = rowVerb(r.nextStep);
            const other = r.counterparty;
            return (
              <UTr href={r.href} key={r.milestone.id}>
                {showPerson ? (
                  <UTd hide="phone">
                    <UPerson sub={other?.contact && other.contact.name !== other.name ? other.contact.name : WORK_TYPES[r.workType].person} user={other} />
                  </UTd>
                ) : null}
                <UTd>
                  <span className="grid min-w-0">
                    <Link className={cn("truncate rounded-[4px] text-[13px] leading-[18px] text-(--u-ink) no-underline hover:underline", U_FOCUS)} href={r.href} tabIndex={-1}>
                      {r.milestone.title}
                    </Link>
                    <span className="truncate text-[12px] leading-4 text-(--u-muted)">
                      <span className="@min-[541px]:hidden">{other?.name} · </span>#{r.contract.no} · M{r.milestone.n}
                    </span>
                  </span>
                </UTd>
                <UTd className="overflow-hidden" hide="phone">
                  <StatusText className="text-[13px] leading-[18px]" disputed={r.disputed} label={statusLabel(r)} state={statusOf(r)} />
                </UTd>
                <UTd className="whitespace-nowrap tabular-nums" hide="medium">
                  <Due now={now} row={r} />
                </UTd>
                <UTd align="right">
                  <Money amount={r.milestone.amount} className="font-medium" />
                </UTd>
                <UTd>
                  <URowAction
                    ariaLabel={`${verb ?? "Open"}: ${r.milestone.title}`}
                    href={r.href}
                    label={verb ?? "Open"}
                    quiet={!verb}
                  />
                </UTd>
              </UTr>
            );
          })
        )}
      </tbody>
    </UTable>
  );
}
