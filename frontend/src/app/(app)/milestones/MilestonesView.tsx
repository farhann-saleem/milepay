"use client";

// /milestones (both roles): every milestone on your contracts in one table, with underlined
// filter tabs and a search field. First-time state when there is nothing yet.
import { useState } from "react";
import { useContractCount } from "@/components/app/kit/data";
import { MilestoneTable } from "@/components/app/kit/MilestoneTable";
import { useNewContract } from "@/components/app/kit/NewContract";
import { Page } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { UEmpty, USearch } from "@/components/app/kit/Table";
import { U_BTN_BLUE } from "@/components/app/kit/tokens";
import { Tabs } from "@/components/app/Tabs";
import { useMilestoneRows, useMilestoneTabCounts, useNow, useSession } from "@/lib/milepay/hooks";
import type { MilestoneTab } from "@/lib/milepay/selectors";

const EMPTY: Record<MilestoneTab, { title: string; sub: string }> = {
  all: { title: "No milestones yet", sub: "Start a contract to add the first one." },
  needs_you: { title: "Nothing needs you", sub: "Work to hand in, reviews and funding show up here." },
  active: { title: "No active milestones", sub: "Start a contract to get one going." },
  completed: { title: "Nothing released yet", sub: "Milestones land here once they are approved." },
  disputed: { title: "No disputes", sub: "Money only freezes when someone raises one." },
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
          items={[
            { value: "all", label: "All", count: counts.all },
            { value: "needs_you", label: "Needs you", count: counts.needs_you },
            { value: "active", label: "Active", count: counts.active },
            { value: "completed", label: "Released", count: counts.completed },
            { value: "disputed", label: "Disputed", count: counts.disputed },
          ]}
          label="Milestone filter"
          onValueChange={setTab}
          value={tab}
        />
        <USearch className="mb-1.5 w-60 max-tablet:w-full" label="Search milestones" onChange={setSearch} placeholder="Search milestones" value={search} />
      </div>
      <div aria-labelledby={`ml-${tab}`} role="tabpanel">
        <MilestoneTable empty={empty} now={now} rows={rows} viewer={user.role} />
      </div>
    </Page>
  );
}
