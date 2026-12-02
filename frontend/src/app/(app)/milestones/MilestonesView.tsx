"use client";

// /milestones (both roles): every milestone on your contracts as compact rows grouped by stage
// ("Your turn", "In progress", "Paid"), with underlined filter tabs and a search field. A filtered
// tab shows one list. First-time state when there is nothing yet.
import { useState } from "react";
import { useContractCount } from "@/components/app/kit/data";
import { useNewContract } from "@/components/app/kit/NewContract";
import { Page } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { StageList } from "@/components/app/kit/StageList";
import { UEmpty, USearch } from "@/components/app/kit/Table";
import { U_BTN_BLUE } from "@/components/app/kit/tokens";
import { Tabs } from "@/components/app/Tabs";
import { useMilestoneRows, useMilestoneTabCounts, useNow, useSession } from "@/lib/milepay/hooks";
import type { MilestoneTab } from "@/lib/milepay/selectors";

const EMPTY: Record<MilestoneTab, { title: string; sub: string }> = {
  all: { title: "No milestones yet", sub: "" },
  needs_you: { title: "Nothing to do right now", sub: "" },
  active: { title: "Nothing in progress", sub: "" },
  completed: { title: "Nothing paid yet", sub: "" },
  disputed: { title: "No disputes", sub: "" },
};

export function MilestonesView() {
  const { user } = useSession();
  const now = useNow();
  const contracts = useContractCount();
  const counts = useMilestoneTabCounts();
  const [tab, setTab] = useState<MilestoneTab>("all");
  const [search, setSearch] = useState("");
  const rows = useMilestoneRows({ tab, search });
  const { open } = useNewContract();
  if (!user) return null;
  const client = user.role === "client";

  if (contracts === 0)
    return (
      <Page rail={null} title="Milestones">
        <div className="max-w-[760px]">
          <PageFirstTime page="milestones" />
        </div>
      </Page>
    );

  const empty = search ? (
    <UEmpty sub="Try a name, a milestone or a contract number like 0042." title={`Nothing matches “${search}”`} />
  ) : (
    <UEmpty sub={EMPTY[tab].sub} title={EMPTY[tab].title} />
  );

  return (
    <Page
      actions={
        <button className={U_BTN_BLUE} onClick={open} type="button">
          {client ? "Invite a freelancer" : "New contract"}
        </button>
      }
      title="Milestones"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-(--u-line)">
        <Tabs
          className="min-w-0 border-b-0"
          idPrefix="ml"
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
          onValueChange={setTab}
          value={tab}
        />
        <USearch className="mb-1.5 w-60 max-tablet:w-full" label="Search milestones" onChange={setSearch} placeholder="Search milestones" value={search} />
      </div>
      <div aria-labelledby={`ml-${tab}`} role="tabpanel">
        <StageList empty={empty} grouped={tab === "all"} label={tab === "all" ? "Milestones" : "Milestones in this tab"} now={now} paidLimit={search ? 50 : 5} rows={rows} />
      </div>
    </Page>
  );
}
