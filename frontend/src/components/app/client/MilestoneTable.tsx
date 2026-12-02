"use client";

// Every milestone the client pays for, LoopAI's "Manage" table: underlined filter tabs
// (Needs you · In progress · Paid · Disputed · All), a table on wide screens and stacked
// cards under 810px.
import Link from "next/link";
import { useState } from "react";
import { WORK_TYPES } from "@/lib/milepay/constants";
import { formatDate, formatDue } from "@/lib/milepay/format";
import {
  useMilestoneRows,
  useMilestoneTabCounts,
  useNow,
} from "@/lib/milepay/hooks";
import type { MilestoneRow, MilestoneTab } from "@/lib/milepay/selectors";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { EmptyState } from "../EmptyState";
import { InboxIcon } from "../icons";
import { Money } from "../Money";
import { StatusText } from "../StatusText";
import { Table, TBody, TD, TH, THead, TR } from "../Table";
import { Tabs } from "../Tabs";

const EMPTY: Record<MilestoneTab, string> = {
  needs_you:
    "Nothing needs you right now: no deliveries to review and nothing to fund.",
  active: "No milestones in progress.",
  completed: "Nothing paid yet. Released milestones show up here.",
  disputed: "No disputes. Money is only frozen when someone raises one.",
  all: "No milestones yet.",
};

function when(r: MilestoneRow, now: number) {
  return r.state === "released"
    ? `Paid ${formatDate(r.milestone.releasedAt, now)}`
    : r.milestone.due
      ? `Due ${formatDue(r.milestone.due, now)}`
      : "No due date";
}

const status = (r: MilestoneRow) => (
  <StatusText
    disputed={r.disputed}
    state={r.contract.status === "pending" ? "pending" : r.state}
  />
);

export function MilestoneTable({ limit = 8 }: { limit?: number }) {
  const now = useNow();
  const [tab, setTab] = useState<MilestoneTab>("needs_you");
  const [showAll, setShowAll] = useState(false);
  const rows = useMilestoneRows({ tab });
  const counts = useMilestoneTabCounts();
  const visible = showAll ? rows : rows.slice(0, limit);

  return (
    <div className="grid grid-cols-1 gap-2">
      <Tabs
        idPrefix="cms"
        items={[
          { value: "needs_you", label: "Needs you", count: counts.needs_you },
          { value: "active", label: "In progress", count: counts.active },
          { value: "completed", label: "Paid", count: counts.completed },
          { value: "disputed", label: "Disputed", count: counts.disputed },
          { value: "all", label: "All", count: counts.all },
        ]}
        label="Filter milestones"
        onValueChange={(v) => {
          setTab(v);
          setShowAll(false);
        }}
        value={tab}
      />
      <div aria-labelledby={`cms-${tab}`} role="tabpanel">
        {!rows.length ? (
          <EmptyState
            body={EMPTY[tab]}
            className="py-8"
            icon={<InboxIcon />}
            title="All clear"
          />
        ) : (
          <>
            {/* wide: table */}
            <div className="max-tablet:hidden">
              <Table>
                <THead>
                  <TR>
                    <TH>Freelancer</TH>
                    <TH>Milestone</TH>
                    <TH>Work type</TH>
                    <TH>When</TH>
                    <TH align="right">Amount</TH>
                    <TH>Status</TH>
                  </TR>
                </THead>
                <TBody>
                  {visible.map((r) => (
                    <TR interactive key={r.milestone.id}>
                      <TD className="max-w-[180px]">
                        <span className="flex items-center gap-2.5">
                          <Avatar
                            name={r.counterparty?.name ?? "?"}
                            size={32}
                            src={r.counterparty?.avatar}
                          />
                          <span className="truncate font-medium">
                            {r.counterparty?.name}
                          </span>
                        </span>
                      </TD>
                      <TD className="max-w-[260px]">
                        <Link
                          className="block truncate font-medium text-hp-ink no-underline outline-none hover:underline focus-visible:underline"
                          href={r.href}
                        >
                          {r.milestone.title}
                        </Link>
                        <span className="block truncate text-[13px] text-hp-muted">
                          #{r.contract.no} ·{" "}
                          {r.nextStep ? (
                            <span className="font-medium text-hp-accent-ink">
                              {r.nextStep}
                            </span>
                          ) : (
                            r.contract.title
                          )}
                        </span>
                      </TD>
                      <TD className="whitespace-nowrap text-hp-body">
                        {WORK_TYPES[r.workType].person}
                      </TD>
                      <TD className="whitespace-nowrap text-hp-body tabular-nums">
                        {when(r, now)}
                      </TD>
                      <TD align="right">
                        <Money amount={r.milestone.amount} />
                      </TD>
                      <TD>{status(r)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
            {/* narrow: cards */}
            <ul className="m-0 grid list-none gap-2 p-0 pt-2 tablet:hidden">
              {visible.map((r) => (
                <li key={r.milestone.id}>
                  <Link
                    className="grid gap-2 rounded-[12px] bg-hp-plate p-3 no-underline shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] transition-colors duration-150 hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    href={r.href}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <Avatar
                          name={r.counterparty?.name ?? "?"}
                          size={24}
                          src={r.counterparty?.avatar}
                        />
                        <span className="truncate text-[13px] leading-5 text-hp-body">
                          {r.counterparty?.name}
                        </span>
                      </span>
                      {status(r)}
                    </span>
                    <span className="text-[15px] leading-5 font-medium text-hp-ink">
                      {r.milestone.title}
                    </span>
                    <span className="flex items-center justify-between gap-3 text-[13px] leading-5 text-hp-muted">
                      <span className="truncate">
                        #{r.contract.no} ·{" "}
                        {r.nextStep ? (
                          <span className="font-medium text-hp-accent-ink">
                            {r.nextStep}
                          </span>
                        ) : (
                          when(r, now)
                        )}
                      </span>
                      <Money
                        amount={r.milestone.amount}
                        className="font-medium text-hp-ink"
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {rows.length > limit ? (
              <div className="pt-3">
                <Button
                  onClick={() => setShowAll((v) => !v)}
                  size="sm"
                  tone="ghost"
                >
                  {showAll ? "Show fewer" : `Show all ${rows.length}`}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
