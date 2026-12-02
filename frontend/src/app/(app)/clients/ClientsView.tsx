"use client";

// /clients (freelancer): every client as a card, like LoopAI's "Manage Clients": a photo with a
// ring for the share of milestones paid, the name, the contact and work, then Locked, Paid and
// Status, and the next step as a small blue button when it's your turn. A short KPI strip and
// underlined filters sit above. First-time state when there are no clients yet.
import { useMemo, useState } from "react";
import { useClientRows, WAITING, YOUR_MOVE, type ClientRow, type HealthKey } from "@/components/app/freelancer/data";
import { rowVerb } from "@/components/app/kit/data";
import { useNewContract } from "@/components/app/kit/NewContract";
import { KpiStrip, Page } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { paidLabel, paidShare, personLine, usePersonColor } from "@/components/app/kit/people";
import { PeopleGrid, PersonCard, type Figure } from "@/components/app/kit/PersonCard";
import { UEmpty, USearch } from "@/components/app/kit/Table";
import { U_BTN_BLUE, U_CARD } from "@/components/app/kit/tokens";
import { Money } from "@/components/app/Money";
import { Tabs } from "@/components/app/Tabs";
import { COUNTRIES } from "@/lib/milepay/constants";
import { formatNumber, formatRelative } from "@/lib/milepay/format";
import { useMilestoneRows, useNow, useSession } from "@/lib/milepay/hooks";
import type { MilestoneRow } from "@/lib/milepay/selectors";

type Filter = "all" | "export" | "domestic" | "mine" | "waiting";

/** One or two plain words for the card's Status figure. */
export const HEALTH_SHORT: Record<HealthKey, { text: string; tone?: Figure["tone"] }> = {
  overdue: { text: "Overdue", tone: "blue" },
  your_move: { text: "Your turn", tone: "blue" },
  disputed: { text: "Disputed" },
  invited: { text: "Invited", tone: "muted" },
  funding: { text: "Unfunded", tone: "muted" },
  on_track: { text: "On track" },
  paid: { text: "All paid" },
};
const isExport = (c: ClientRow) => c.user.country !== "PK";

export function ClientsView() {
  const { user } = useSession();
  const now = useNow();
  const all = useClientRows();
  const needsYou = useMilestoneRows({ tab: "needs_you" });
  const colorOf = usePersonColor();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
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
        className="grid-cols-3 max-tablet:grid-cols-3"
        items={[
          { label: "Locked", value: <Money amount={escrow} compact /> },
          { label: "Paid", value: <Money amount={released} compact /> },
          { label: "Your turn", value: formatNumber(counts.mine), tone: counts.mine ? "blue" : "ink" },
        ]}
      />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-(--u-line)">
        <Tabs
          className="min-w-0 border-b-0"
          idPrefix="cl"
          items={(
            [
              { value: "all", label: "All", count: counts.all },
              { value: "mine", label: "Your turn", count: counts.mine },
              { value: "waiting", label: "Waiting", count: counts.waiting },
              { value: "export", label: "Abroad", count: counts.export },
              { value: "domestic", label: "Pakistan", count: counts.domestic },
            ] as { value: Filter; label: string; count: number }[]
          ).filter((t) => t.value === "all" || t.value === filter || t.count > 0)}
          label="Client filter"
          onValueChange={setFilter}
          value={filter}
        />
        <USearch className="mb-1.5 w-60 max-tablet:w-full" label="Search clients" onChange={setSearch} placeholder="Search clients" value={search} />
      </div>

      <div aria-labelledby={`cl-${filter}`} role="tabpanel">
        {rows.length === 0 ? (
          <div className={U_CARD}>
            <UEmpty sub="Try another name, city or filter." title="No clients match" />
          </div>
        ) : (
          <PeopleGrid label="Clients">
            {rows.map((c, i) => {
              const next = nextFor.get(c.user.id);
              const verb = next ? rowVerb(next.nextStep) : null;
              const { paid, total, share } = paidShare(c);
              const status = HEALTH_SHORT[c.health.key];
              return (
                <PersonCard
                  action={next && verb ? { href: next.href, label: verb, ariaLabel: `${verb}: ${next.milestone.title}` } : null}
                  color={colorOf(c.user.id)}
                  figures={[
                    { label: "Locked", value: <Money amount={c.inEscrow} compact />, tone: c.inEscrow ? "ink" : "muted" },
                    { label: "Paid", value: <Money amount={c.released} compact />, tone: c.released ? "ink" : "muted" },
                    { label: "Status", value: <span title={c.health.hint}>{status.text}</span>, tone: status.tone },
                  ]}
                  href={c.href}
                  index={i}
                  key={c.user.id}
                  line={personLine(c.user, c.contracts[0]?.workType ?? c.user.hiresFor?.[0])}
                  quiet={`Active ${formatRelative(c.lastActivity, now)}`}
                  ringLabel={paidLabel(paid, total)}
                  share={share}
                  user={c.user}
                />
              );
            })}
          </PeopleGrid>
        )}
      </div>
    </Page>
  );
}
