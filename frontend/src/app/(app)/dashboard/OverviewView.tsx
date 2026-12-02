"use client";

// /dashboard for both roles, in unfair.so's layout: the page title, then either the first-time
// state (no contracts yet) or, with data, one KPI strip, a compact next step and the milestones
// table; "Recent activity" on the right (below the page under 1200px).
import Link from "next/link";
import { useState } from "react";
import { isActionable, TASK_VERB, useContractCount } from "@/components/app/kit/data";
import { Lately } from "@/components/app/kit/Lately";
import { MilestoneTable } from "@/components/app/kit/MilestoneTable";
import { useNewContract } from "@/components/app/kit/NewContract";
import { KpiStrip, NextStep, Page, type KpiCell } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { UEmpty } from "@/components/app/kit/Table";
import { U_BTN_BLUE, U_LINK_BLUE } from "@/components/app/kit/tokens";
import { Money } from "@/components/app/Money";
import { Tabs } from "@/components/app/Tabs";
import { formatNumber } from "@/lib/milepay/format";
import { routes } from "@/lib/milepay/routes";
import { useKpis, useMilestoneRows, useMilestoneTabCounts, useNow, usePriorityTasks, useSession } from "@/lib/milepay/hooks";
import type { MilestoneTab } from "@/lib/milepay/selectors";

type Tab = MilestoneTab;
const LIMIT = 8;

const EMPTY: Record<Tab, { title: string; sub: string }> = {
  all: { title: "No milestones yet", sub: "" },
  needs_you: { title: "Nothing to do right now", sub: "" },
  active: { title: "Nothing in progress", sub: "" },
  completed: { title: "Nothing paid yet", sub: "" },
  disputed: { title: "No disputes", sub: "" },
};

export function OverviewView() {
  const { user } = useSession();
  const now = useNow();
  const contracts = useContractCount();
  const kpis = useKpis();
  const tasks = usePriorityTasks();
  const counts = useMilestoneTabCounts();
  const [picked, setPicked] = useState<Tab | null>(null);
  const [copied, setCopied] = useState(false);
  const tab: Tab = picked ?? (counts.needs_you ? "needs_you" : "all");
  const rows = useMilestoneRows({ tab });
  const { open } = useNewContract();
  if (!user) return null;

  const client = user.role === "client";
  const first = contracts === 0;
  const k = (key: string) => kpis.items.find((x) => x.key === key)?.value ?? 0;
  const next = tasks.find((t) => isActionable(t.kind));
  const waiting = next ? null : tasks.find((t) => t.kind === "awaiting_acceptance");
  const copyInvite = () => {
    if (!waiting) return;
    const link = `${window.location.origin}${routes.invite(waiting.contract.id, client ? "freelancer" : "client", waiting.counterparty?.email)}`;
    navigator.clipboard?.writeText(link).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };

  // One list for both numbers: the KPI and the next-step card count the same actionable tasks.
  const mine = tasks.filter((t) => isActionable(t.kind));
  const cells: KpiCell[] = client
    ? [
        { label: "Locked", value: <Money amount={k("escrow")} /> },
        { label: "Paid (30 days)", value: <Money amount={k("paid")} /> },
        { label: "Your turn", value: formatNumber(mine.length), tone: mine.length ? "blue" : "ink" },
        { label: "Freelancers", value: formatNumber(k("freelancers")) },
      ]
    : [
        { label: "Locked for you", value: <Money amount={k("escrow")} /> },
        { label: "Paid (30 days)", value: <Money amount={k("released")} /> },
        { label: "Your turn", value: formatNumber(mine.length), tone: mine.length ? "blue" : "ink" },
        { label: "Tax (30 days)", value: <Money amount={k("tax")} /> },
      ];

  return (
    <Page
      actions={
        first ? null : (
          <button className={U_BTN_BLUE} onClick={open} type="button">
            {client ? "Invite a freelancer" : "New contract"}
          </button>
        )
      }
      rail={<Lately />}
      title="Overview"
    >
      {first ? (
        <PageFirstTime page="dashboard" />
      ) : (
        <>
          <KpiStrip items={cells} />
          {next ? (
            <NextStep
              action={{ label: TASK_VERB[next.kind], href: next.href }}
              sub={next.detail}
              title={next.title}
            />
          ) : waiting ? (
            <NextStep
              action={{ label: copied ? "Link copied" : "Copy invite link", onClick: copyInvite }}
              title={waiting.title}
            />
          ) : null}
          <section aria-labelledby="ms-title" className="grid min-w-0 grid-cols-1 gap-3">
            <div className="flex flex-wrap items-end justify-between gap-x-4">
              <h2 className="sr-only" id="ms-title">
                Milestones
              </h2>
              <Tabs
                className="min-w-0 flex-1 border-(--u-line)"
                idPrefix="ov"
                items={(
                  [
                    { value: "all", label: "All", count: counts.all },
                    { value: "needs_you", label: "Your turn", count: counts.needs_you },
                    { value: "active", label: "In progress", count: counts.active },
                    { value: "completed", label: "Paid", count: counts.completed },
                    { value: "disputed", label: "Disputed", count: counts.disputed },
                  ] as const
                ).filter((t) => t.value === "all" || t.value === tab || t.count > 0)}
                label="Milestone filter"
                onValueChange={setPicked}
                value={tab}
              />
            </div>
            <div aria-labelledby={`ov-${tab}`} role="tabpanel">
              <MilestoneTable empty={<UEmpty sub={EMPTY[tab].sub} title={EMPTY[tab].title} />} now={now} rows={rows.slice(0, LIMIT)} viewer={user.role} />
            </div>
            {rows.length > LIMIT ? (
              <Link className={U_LINK_BLUE} href="/milestones">
                See all {rows.length} milestones
              </Link>
            ) : null}
          </section>
        </>
      )}
    </Page>
  );
}
