"use client";

// /clients (freelancer): every client in unfair.so's Creators table. KPI strip, underlined
// filters, search, then one row per client with where they are (export or domestic), contracts,
// escrow, released and how it's going, plus the next step as a dark button. First-time state
// when there are no clients yet.
import { useMemo, useState } from "react";
import { useClientRows, WAITING, YOUR_MOVE, type ClientRow, type HealthKey } from "@/components/app/freelancer/data";
import { rowVerb } from "@/components/app/kit/data";
import { useNewContract } from "@/components/app/kit/NewContract";
import { KpiStrip, Page } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { DotText, UCardGrid, UEmpty, UPerson, UPersonCard, URowAction, USearch, UTable, UTd, UTh, UTr, UTwoLine, UViewSwitch, type DotTone, type UView } from "@/components/app/kit/Table";
import { U_BTN_BLUE } from "@/components/app/kit/tokens";
import { Money } from "@/components/app/Money";
import { Tabs } from "@/components/app/Tabs";
import { COUNTRIES, INCOME_TYPE_LABEL, TAX_RATES } from "@/lib/milepay/constants";
import { formatNumber, formatRate } from "@/lib/milepay/format";
import { useMilestoneRows, useSession } from "@/lib/milepay/hooks";
import type { MilestoneRow } from "@/lib/milepay/selectors";

type Filter = "all" | "export" | "domestic" | "mine" | "waiting";

const HEALTH_DOT: Record<HealthKey, DotTone> = {
  disputed: "disputed",
  overdue: "tax",
  your_move: "review",
  invited: "muted",
  funding: "muted",
  on_track: "escrow",
  paid: "released",
};
const isExport = (c: ClientRow) => c.user.country !== "PK";

function contractsLine(c: ClientRow) {
  return c.activeContracts ? `${formatNumber(c.activeContracts)} active` : `${formatNumber(c.pendingContracts)} invitation${c.pendingContracts === 1 ? "" : "s"}`;
}

export function ClientsView() {
  const { user } = useSession();
  const all = useClientRows();
  const needsYou = useMilestoneRows({ tab: "needs_you" });
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<UView>("table");
  const { open } = useNewContract();

  const nextFor = useMemo(() => {
    const m = new Map<string, MilestoneRow>();
    for (const r of needsYou) if (r.counterparty && !m.has(r.counterparty.id)) m.set(r.counterparty.id, r);
    return m;
  }, [needsYou]);

  const counts = useMemo(
    () => ({
      all: all.length,
      export: all.filter(isExport).length,
      domestic: all.filter((c) => !isExport(c)).length,
      mine: all.filter((c) => YOUR_MOVE.includes(c.health.key)).length,
      waiting: all.filter((c) => WAITING.includes(c.health.key)).length,
    }),
    [all],
  );
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter(
      (c) =>
        (filter === "all" ||
          (filter === "export" ? isExport(c) : filter === "domestic" ? !isExport(c) : filter === "mine" ? YOUR_MOVE.includes(c.health.key) : WAITING.includes(c.health.key))) &&
        (!q || `${c.user.name} ${c.user.contact?.name ?? ""} ${c.user.city ?? ""} ${COUNTRIES[c.user.country]?.name ?? ""}`.toLowerCase().includes(q)),
    );
  }, [all, filter, search]);

  if (!user) return null;

  if (!all.length)
    return (
      <Page title="Clients">
        <div className="max-w-[1000px]">
          <PageFirstTime page="people" />
        </div>
      </Page>
    );

  const released = all.reduce((s, c) => s + c.released, 0);
  const escrow = all.reduce((s, c) => s + c.inEscrow, 0);

  return (
    <Page
      actions={
        <button className={U_BTN_BLUE} onClick={open} type="button">
          New contract
        </button>
      }
      title="Clients"
    >
      <KpiStrip
        items={[
          { label: "Clients", value: formatNumber(counts.all) },
          { label: "In escrow", value: <Money amount={escrow} /> },
          { label: "Released", value: <Money amount={released} /> },
          { label: "Your move", value: formatNumber(counts.mine), tone: counts.mine ? "blue" : "ink" },
        ]}
      />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-(--u-line)">
        <Tabs
          className="min-w-0 border-b-0"
          idPrefix="cl"
          items={(
            [
              { value: "all", label: "All", count: counts.all },
              { value: "mine", label: "Your move", count: counts.mine },
              { value: "waiting", label: "Waiting", count: counts.waiting },
              { value: "export", label: "Abroad", count: counts.export },
              { value: "domestic", label: "Pakistan", count: counts.domestic },
            ] as { value: Filter; label: string; count: number }[]
          ).filter((t) => t.value === "all" || t.value === filter || t.count > 0)}
          label="Client filter"
          onValueChange={setFilter}
          value={filter}
        />
        <div className="mb-1.5 flex items-center gap-2 max-tablet:w-full">
          <USearch className="w-60 max-tablet:min-w-0 max-tablet:flex-1" label="Search clients" onChange={setSearch} placeholder="Search clients" value={search} />
          <UViewSwitch onChange={setView} value={view} />
        </div>
      </div>

      <div aria-labelledby={`cl-${filter}`} role="tabpanel">
        {view === "cards" ? (
          rows.length === 0 ? (
            <div className="rounded-[16px] border border-(--u-line) bg-(--u-card)">
              <UEmpty sub="Try another name, city or filter." title="No clients match" />
            </div>
          ) : (
            <UCardGrid label="Clients">
              {rows.map((c) => {
                const next = nextFor.get(c.user.id);
                const verb = next ? rowVerb(next.nextStep) : null;
                return (
                  <UPersonCard
                    action={next && verb ? { href: next.href, label: verb, ariaLabel: `${verb}: ${next.milestone.title}` } : { href: c.href, label: "Open", quiet: true, ariaLabel: `Open ${c.user.name}` }}
                    figures={[
                      { label: "In escrow", value: <Money amount={c.inEscrow} /> },
                      { label: "Released", value: <Money amount={c.released} /> },
                    ]}
                    href={c.href}
                    key={c.user.id}
                    status={
                      <span title={c.health.hint}>
                        <DotText tone={HEALTH_DOT[c.health.key]}>{c.health.label}</DotText>
                      </span>
                    }
                    sub={`${COUNTRIES[c.user.country]?.name ?? c.user.country} · ${contractsLine(c)}`}
                    user={c.user}
                  />
                );
              })}
            </UCardGrid>
          )
        ) : (
        <UTable label="Clients">
          <thead>
            <tr>
              <UTh className="w-[26%] @max-[540px]:w-auto">Client</UTh>
              <UTh className="w-[17%]" hide="narrow">
                Country
              </UTh>
              <UTh className="w-[13%]" hide="narrow">
                Contracts
              </UTh>
              <UTh align="right" className="w-[14%]" hide="phone">
                In escrow
              </UTh>
              <UTh align="right" className="w-[14%] @max-[540px]:w-[112px]">
                Released
              </UTh>
              <UTh className="w-[16%]" hide="phone">
                Status
              </UTh>
              <UTh className="w-[124px]">
                <span className="sr-only">Next step</span>
              </UTh>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <UEmpty sub="Try another name, city or filter." title="No clients match" />
                </td>
              </tr>
            ) : (
              rows.map((c) => {
                const next = nextFor.get(c.user.id);
                const verb = next ? rowVerb(next.nextStep) : null;
                const type = c.incomeTypes[0];
                return (
                  <UTr href={c.href} key={c.user.id}>
                    <UTd>
                      <UPerson href={c.href} sub={c.user.contact?.name ?? c.user.email} user={c.user} />
                    </UTd>
                    <UTd hide="narrow">
                      <UTwoLine
                        main={COUNTRIES[c.user.country]?.name ?? c.user.country}
                        sub={type ? `${INCOME_TYPE_LABEL[type]} · ${formatRate(TAX_RATES[type].reduce((s, l) => s + l.rate, 0))}` : undefined}
                      />
                    </UTd>
                    <UTd hide="narrow">
                      <UTwoLine main={contractsLine(c)} sub={`${formatNumber(c.milestones)} milestones`} />
                    </UTd>
                    <UTd align="right" hide="phone">
                      <Money amount={c.inEscrow} className={c.inEscrow ? "" : "text-(--u-muted)"} />
                    </UTd>
                    <UTd align="right">
                      <Money amount={c.released} className="font-medium" />
                    </UTd>
                    <UTd hide="phone">
                      <span title={c.health.hint}>
                        <DotText tone={HEALTH_DOT[c.health.key]}>{c.health.label}</DotText>
                      </span>
                    </UTd>
                    <UTd>
                      {next && verb ? (
                        <URowAction ariaLabel={`${verb}: ${next.milestone.title}`} href={next.href} label={verb} />
                      ) : (
                        <URowAction ariaLabel={`Open ${c.user.name}`} href={c.href} label="Open" quiet />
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
