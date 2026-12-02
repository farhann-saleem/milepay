"use client";

// /freelancers (client): everyone you hire, the mirror of /clients, in unfair.so's Creators
// table: KPI strip, underlined filters, search, one row per freelancer (work, location, on time,
// escrow, paid) and the next step as a dark button. First-time state when nobody is hired yet.
import { useMemo, useState } from "react";
import { formatOnTime, useOnTime } from "@/components/app/client/data";
import { placeOf, workOf } from "@/components/app/client/freelancerInfo";
import { rowVerb } from "@/components/app/kit/data";
import { useNewContract } from "@/components/app/kit/NewContract";
import { KpiStrip, Page } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { DotText, UCardGrid, UEmpty, UPerson, UPersonCard, URowAction, USearch, UTable, UTd, UTh, UTr, UTwoLine, UViewSwitch, type UView } from "@/components/app/kit/Table";
import { U_BTN_BLUE } from "@/components/app/kit/tokens";
import { Money } from "@/components/app/Money";
import { Tabs } from "@/components/app/Tabs";
import { formatNumber } from "@/lib/milepay/format";
import { useCounterparties, useMilestoneRows, useSession } from "@/lib/milepay/hooks";
import type { MilestoneRow } from "@/lib/milepay/selectors";

type Filter = "all" | "needs_you" | "escrow";

export function FreelancersView() {
  const { user } = useSession();
  const rows = useCounterparties();
  const onTime = useOnTime();
  const needs = useMilestoneRows({ tab: "needs_you" });
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<UView>("table");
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
    return { paid, escrow, rate: n ? Math.round((on / n) * 100) : null, n };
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

  const agencies = rows.filter((r) => (r.user.teamSize ?? 1) > 1).length;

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
        items={[
          { label: "Freelancers", value: formatNumber(rows.length) },
          { label: "Paid to them", value: <Money amount={totals.paid} /> },
          { label: "In escrow", value: <Money amount={totals.escrow} /> },
          { label: "On time", value: totals.rate === null ? "Not yet" : `${totals.rate}%` },
        ]}
      />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-(--u-line)">
        <Tabs
          className="min-w-0 border-b-0"
          idPrefix="fl"
          items={[
            { value: "all", label: "All", count: rows.length },
            { value: "needs_you", label: "Needs you", count: nextFor.size },
            { value: "escrow", label: "Money in escrow", count: rows.filter((r) => r.inEscrow > 0).length },
          ]}
          label="Filter freelancers"
          onValueChange={setFilter}
          value={filter}
        />
        <div className="mb-1.5 flex items-center gap-2 max-tablet:w-full">
          <USearch className="w-60 max-tablet:min-w-0 max-tablet:flex-1" label="Search freelancers" onChange={setQuery} placeholder="Search freelancers" value={query} />
          <UViewSwitch onChange={setView} value={view} />
        </div>
      </div>

      <div aria-labelledby={`fl-${filter}`} role="tabpanel">
        {view === "cards" ? (
          filtered.length === 0 ? (
            <div className="rounded-[16px] border border-(--u-line) bg-(--u-card)">
              <UEmpty sub={query ? `Nobody matches “${query}”.` : "Nobody in this view right now."} title="No matches" />
            </div>
          ) : (
            <UCardGrid label="Freelancers">
              {filtered.map((r) => {
                const next = nextFor.get(r.user.id);
                const verb = next ? rowVerb(next.nextStep) : null;
                const rate = onTime[r.user.id]?.rate;
                return (
                  <UPersonCard
                    action={next && verb ? { href: next.href, label: verb, ariaLabel: `${verb}: ${next.milestone.title}` } : { href: r.href, label: "Open", quiet: true, ariaLabel: `Open ${r.user.name}` }}
                    figures={[
                      { label: "In escrow", value: <Money amount={r.inEscrow} /> },
                      { label: "Paid", value: <Money amount={r.released} /> },
                    ]}
                    href={r.href}
                    key={r.user.id}
                    status={
                      rate != null ? (
                        <DotText tone={rate >= 0.8 ? "released" : "tax"}>{formatOnTime(onTime[r.user.id])}</DotText>
                      ) : (
                        <span className="text-[13px] leading-[18px] text-(--u-muted)">No due dates yet</span>
                      )
                    }
                    sub={`${workOf(r.user)} · ${placeOf(r.user)}`}
                    user={r.user}
                  />
                );
              })}
            </UCardGrid>
          )
        ) : (
        <UTable label="Freelancers">
          <thead>
            <tr>
              <UTh className="w-[28%] @max-[540px]:w-auto">Freelancer</UTh>
              <UTh className="w-[20%]" hide="narrow">
                Location
              </UTh>
              <UTh className="w-[11%]" hide="narrow">
                On time
              </UTh>
              <UTh align="right" className="w-[14%]" hide="phone">
                In escrow
              </UTh>
              <UTh align="right" className="w-[14%] @max-[540px]:w-[112px]">
                Paid
              </UTh>
              <UTh className="w-[124px]">
                <span className="sr-only">Next step</span>
              </UTh>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <UEmpty sub={query ? `Nobody matches “${query}”.` : "Nobody in this view right now."} title="No matches" />
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const next = nextFor.get(r.user.id);
                const verb = next ? rowVerb(next.nextStep) : null;
                const team = (r.user.teamSize ?? 1) > 1 ? `Agency of ${r.user.teamSize}` : "Solo";
                return (
                  <UTr href={r.href} key={r.user.id}>
                    <UTd>
                      <UPerson href={r.href} sub={`${workOf(r.user)} · ${team}`} user={r.user} />
                    </UTd>
                    <UTd hide="narrow">
                      <UTwoLine main={placeOf(r.user)} sub={r.user.pseb?.trim() ? "PSEB registered" : "Not PSEB registered"} />
                    </UTd>
                    <UTd className="tabular-nums" hide="narrow">
                      {onTime[r.user.id]?.rate != null ? (
                        <DotText tone={(onTime[r.user.id]?.rate ?? 0) >= 0.8 ? "released" : "tax"}>{formatOnTime(onTime[r.user.id])}</DotText>
                      ) : (
                        <span className="text-(--u-muted)">Not yet</span>
                      )}
                    </UTd>
                    <UTd align="right" hide="phone">
                      <Money amount={r.inEscrow} className={r.inEscrow ? "" : "text-(--u-muted)"} />
                    </UTd>
                    <UTd align="right">
                      <Money amount={r.released} className="font-medium" />
                    </UTd>
                    <UTd>
                      {next && verb ? (
                        <URowAction ariaLabel={`${verb}: ${next.milestone.title}`} href={next.href} label={verb} />
                      ) : (
                        <URowAction ariaLabel={`Open ${r.user.name}`} href={r.href} label="Open" quiet />
                      )}
                    </UTd>
                  </UTr>
                );
              })
            )}
          </tbody>
        </UTable>
        )}
      </div>
    </Page>
  );
}
