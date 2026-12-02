"use client";

// /freelancers (client): everyone you hire as a card, the mirror of /clients (LoopAI's "Manage
// Clients"): a photo with a ring for the share of milestones paid, the name, the contact and
// work, then Locked, Paid and On time, and the next step as a small blue button when it's your
// turn. A short KPI strip and underlined filters sit above. First-time state when nobody is hired.
import { useMemo, useState } from "react";
import { formatOnTime, useOnTime } from "@/components/app/client/data";
import { placeOf, workOf } from "@/components/app/client/freelancerInfo";
import { rowVerb } from "@/components/app/kit/data";
import { useNewContract } from "@/components/app/kit/NewContract";
import { KpiStrip, Page } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { paidLabel, paidShare, personLine, usePersonColor } from "@/components/app/kit/people";
import { PeopleGrid, PersonCard } from "@/components/app/kit/PersonCard";
import { UEmpty, USearch } from "@/components/app/kit/Table";
import { U_BTN_BLUE, U_CARD } from "@/components/app/kit/tokens";
import { Money } from "@/components/app/Money";
import { Tabs } from "@/components/app/Tabs";
import { formatRelative } from "@/lib/milepay/format";
import { useCounterparties, useMilestoneRows, useNow, useSession } from "@/lib/milepay/hooks";
import type { MilestoneRow } from "@/lib/milepay/selectors";

type Filter = "all" | "needs_you" | "escrow";

export function FreelancersView() {
  const { user } = useSession();
  const now = useNow();
  const rows = useCounterparties();
  const onTime = useOnTime();
  const needs = useMilestoneRows({ tab: "needs_you" });
  const colorOf = usePersonColor();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const { open } = useNewContract();

  const nextFor = useMemo(() => {
    const m = new Map<string, MilestoneRow>();
    for (const r of needs) if (r.counterparty && !m.has(r.counterparty.id)) m.set(r.counterparty.id, r);
    return m;
  }, [needs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "escrow" && r.inEscrow <= 0) return false;
      if (filter === "needs_you" && !nextFor.has(r.user.id)) return false;
      if (q && !`${r.user.name} ${workOf(r.user)} ${placeOf(r.user)} ${r.user.contact?.name ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, filter, query, nextFor]);

  const totals = useMemo(() => {
    let paid = 0;
    let escrow = 0;
    let on = 0;
    let n = 0;
    for (const r of rows) {
      paid += r.released;
      escrow += r.inEscrow;
      on += onTime[r.user.id]?.onTime ?? 0;
      n += onTime[r.user.id]?.total ?? 0;
    }
    return { paid, escrow, rate: n ? Math.round((on / n) * 100) : null };
  }, [rows, onTime]);

  if (!user) return null;

  if (!rows.length)
    return (
      <Page title="Freelancers">
        <div className="max-w-[1000px]">
          <PageFirstTime page="people" />
        </div>
      </Page>
    );

  return (
    <Page
      actions={
        <button className={U_BTN_BLUE} onClick={open} type="button">
          Invite a freelancer
        </button>
      }
      title="Freelancers"
    >
      <KpiStrip
        className="grid-cols-3 max-tablet:grid-cols-3"
        items={[
          { label: "Locked", value: <Money amount={totals.escrow} compact /> },
          { label: "Paid", value: <Money amount={totals.paid} compact /> },
          { label: "On time", value: totals.rate === null ? "Not yet" : `${totals.rate}%` },
        ]}
      />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-(--u-line)">
        <Tabs
          className="min-w-0 border-b-0"
          idPrefix="fl"
          items={[
            { value: "all", label: "All", count: rows.length },
            { value: "needs_you", label: "Your turn", count: nextFor.size },
            { value: "escrow", label: "Locked", count: rows.filter((r) => r.inEscrow > 0).length },
          ]}
          label="Filter freelancers"
          onValueChange={setFilter}
          value={filter}
        />
        <USearch className="mb-1.5 w-60 max-tablet:w-full" label="Search freelancers" onChange={setQuery} placeholder="Search freelancers" value={query} />
      </div>

      <div aria-labelledby={`fl-${filter}`} role="tabpanel">
        {filtered.length === 0 ? (
          <div className={U_CARD}>
            <UEmpty sub={query ? `Nobody matches “${query}”.` : "Nobody in this view right now."} title="No matches" />
          </div>
        ) : (
          <PeopleGrid label="Freelancers">
            {filtered.map((r, i) => {
              const next = nextFor.get(r.user.id);
              const verb = next ? rowVerb(next.nextStep) : null;
              const { paid, total, share } = paidShare(r);
              const ot = onTime[r.user.id];
              return (
                <PersonCard
                  action={next && verb ? { href: next.href, label: verb, ariaLabel: `${verb}: ${next.milestone.title}` } : null}
                  color={colorOf(r.user.id)}
                  figures={[
                    { label: "Locked", value: <Money amount={r.inEscrow} compact />, tone: r.inEscrow ? "ink" : "muted" },
                    { label: "Paid", value: <Money amount={r.released} compact />, tone: r.released ? "ink" : "muted" },
                    { label: "On time", value: formatOnTime(ot), tone: ot?.rate == null ? "muted" : "ink" },
                  ]}
                  href={r.href}
                  index={i}
                  key={r.user.id}
                  line={personLine(r.user, r.user.workType ?? r.contracts[0]?.workType)}
                  quiet={`Active ${formatRelative(r.lastActivity, now)}`}
                  ringLabel={paidLabel(paid, total)}
                  share={share}
                  user={r.user}
                />
              );
            })}
          </PeopleGrid>
        )}
      </div>
    </Page>
  );
}
