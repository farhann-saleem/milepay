"use client";

// /clients/[id] (freelancer): one client's whole relationship in one place. Header with the
// contact, place, income type and health; money totals; contracts with progress; milestones;
// a 6-month money timeline (released vs locked) with the latest movements; and the activity log.
import Link from "next/link";
import { use, useMemo, useState } from "react";
import { Avatar } from "@/components/app/Avatar";
import { Button } from "@/components/app/Button";
import { Card, Panel } from "@/components/app/Card";
import { EmptyState, ErrorState } from "@/components/app/EmptyState";
import { useClientMoney, useClientRows, monthlyBuckets, placeOf, dayLabel, timeOf } from "@/components/app/freelancer/data";
import { EarningsDots } from "@/components/app/freelancer/EarningsDots";
import { MailIcon } from "@/components/app/freelancer/icons";
import { MilestoneList } from "@/components/app/freelancer/MilestoneList";
import { REVEAL, stagger } from "@/components/app/freelancer/motion";
import { Fact, HealthText, IncomeTypeText, ShowMore, SplitBar, StatCard } from "@/components/app/freelancer/parts";
import { ChevronLeftIcon, InboxIcon, LockIcon, UnlockIcon } from "@/components/app/icons";
import { Money } from "@/components/app/Money";
import { StatusText } from "@/components/app/StatusText";
import { FOCUS_RING } from "@/components/app/styles";
import { Tabs } from "@/components/app/Tabs";
import { cn } from "@/lib/cn";
import { WORK_TYPES } from "@/lib/milepay/constants";
import { formatDate, formatNumber, formatPKR, formatRelative } from "@/lib/milepay/format";
import { useCounterparty, useNow, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import type { CounterpartyDetail, TimelineItem } from "@/lib/milepay/selectors";
import type { Contract, Milestone } from "@/lib/milepay/types";
import type { ClientRow } from "@/components/app/freelancer/data";

/* ------------------------------------------------------------- contracts */

function ContractCard({ contract, milestones, now, i }: { contract: Contract; milestones: Milestone[]; now: number; i: number }) {
  const total = milestones.reduce((s, m) => s + m.amount, 0);
  const released = milestones.filter((m) => m.state === "released").reduce((s, m) => s + m.amount, 0);
  const escrow = milestones.filter((m) => ["funded", "submitted", "approved"].includes(m.state)).reduce((s, m) => s + m.amount, 0);
  return (
    <li className={cn(REVEAL, "grid gap-4 rounded-[14px] bg-hp-plate p-4 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]")} style={stagger(i, 0, 70)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="m-0 text-[13px] leading-5 text-hp-muted tabular-nums">
            Contract #{contract.no} · {WORK_TYPES[contract.workType].label}
          </p>
          <p className="m-0 truncate text-[15px] leading-6 font-medium text-hp-ink">{contract.title}</p>
        </div>
        {contract.status === "pending" ? (
          <StatusText label={contract.createdBy === contract.freelancer ? "Waiting for the client to accept" : "Needs your acceptance"} state="pending" />
        ) : (
          <span className="text-[13px] leading-5 font-medium text-hp-ink">Active</span>
        )}
      </div>
      <div className="grid gap-2">
        <SplitBar
          label={`${formatPKR(released)} released, ${formatPKR(escrow)} in escrow, of ${formatPKR(total)}`}
          parts={[
            { value: released, tone: "released" },
            { value: escrow, tone: "escrow" },
            { value: Math.max(0, total - released - escrow), tone: "faint" },
          ]}
        />
        <p className="m-0 text-[13px] leading-5 text-hp-muted tabular-nums">
          <span className="font-medium text-hp-ink">{formatPKR(released)}</span> of {formatPKR(total)} released · {formatPKR(escrow)} in escrow
        </p>
      </div>
      <ul className="m-0 grid list-none p-0">
        {milestones.map((m) => (
          <li className="border-t border-hp-line first:border-t-0" key={m.id}>
            <Link
              className={cn("grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 rounded-[8px] py-2 no-underline transition-colors hover:bg-foreground/[0.03] tablet:grid-cols-[minmax(0,1fr)_112px_150px]", FOCUS_RING)}
              href={routes.milestone(m.id)}
            >
              <span className="min-w-0 truncate text-[14px] leading-5 text-hp-ink">
                <span className="text-hp-muted tabular-nums">M{m.n} </span>
                {m.title}
              </span>
              <Money amount={m.amount} className="text-right text-[14px] leading-5 font-medium text-hp-ink" />
              <span className="col-span-2 tablet:col-span-1">
                <StatusText disputed={m.disputed} state={contract.status === "pending" ? "pending" : m.state} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <dl className="m-0 grid grid-cols-3 gap-3 border-t border-hp-line pt-3 max-tablet:grid-cols-2">
        <Fact label="Revisions included">{contract.revisions} per milestone</Fact>
        <Fact label="Tax treatment">
          <IncomeTypeText type={contract.type} />
        </Fact>
        <Fact label="Started">{formatDate(contract.createdAt, now)}</Fact>
      </dl>
    </li>
  );
}

/* --------------------------------------------------------------- activity */

function Activity({ items, now }: { items: TimelineItem[]; now: number }) {
  const [open, setOpen] = useState(false);
  const LIMIT = 8;
  const shown = open ? items : items.slice(0, LIMIT);
  const groups: { day: string; items: TimelineItem[] }[] = [];
  for (const it of shown) {
    const day = dayLabel(it.entry.at, now);
    const g = groups.at(-1);
    if (g && g.day === day) g.items.push(it);
    else groups.push({ day, items: [it] });
  }
  if (!items.length) return <EmptyState body="Everything you and this client do is logged here." icon={<InboxIcon />} title="No activity yet" />;
  return (
    <div className="grid gap-4">
      {groups.map((g) => (
        <section className="grid gap-1" key={g.day}>
          <h3 className="m-0 text-[12px] leading-4 font-medium text-hp-muted">{g.day}</h3>
          <ol className="m-0 grid list-none p-0">
            {g.items.map((it) => (
              <li className="relative pl-6 before:absolute before:top-3 before:bottom-0 before:left-[5px] before:w-px before:bg-hp-line last:before:hidden" key={it.entry.id}>
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-[9px] left-0 size-[11px] rounded-full border-2 border-hp-raised",
                    it.entry.event === "released" ? "bg-success-foreground" : it.entry.event === "dispute_raised" ? "bg-destructive-foreground" : it.mine ? "bg-hp-ink" : "bg-hp-muted",
                  )}
                />
                <Link className={cn("grid gap-0.5 rounded-[8px] py-1.5 no-underline", FOCUS_RING)} href={it.href}>
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 text-[14px] leading-5 text-hp-ink">{it.title}</span>
                    <time className="shrink-0 text-[12px] leading-4 text-hp-muted tabular-nums" dateTime={it.entry.at}>
                      {timeOf(it.entry.at)}
                    </time>
                  </span>
                  {it.detail ? <span className="truncate text-[13px] leading-5 text-hp-muted">{it.detail}</span> : null}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <ShowMore noun="events" onToggle={() => setOpen((o) => !o)} open={open} shown={LIMIT} total={items.length} />
    </div>
  );
}

/* ------------------------------------------------------------------ money */

function MoneyTimeline({ clientId, now }: { clientId: string; now: number }) {
  const moves = useClientMoney(clientId);
  const buckets = useMemo(() => monthlyBuckets(moves, now, 6), [moves, now]);
  if (!moves.length) return <EmptyState body="Funding and releases with this client show up here." icon={<LockIcon />} title="No money moved yet" />;
  return (
    <div className="grid gap-5">
      <EarningsDots
        columns={buckets.map((b) => ({ key: b.key, label: b.label, title: new Date(b.start).toLocaleDateString("en-US", { month: "long", year: "numeric" }), released: b.released, locked: b.locked, tax: b.tax }))}
        label="Released and locked per month with this client"
        rows={8}
      />
      <ul className="m-0 grid list-none p-0">
        {moves.slice(0, 5).map((m) => (
          <li className="border-t border-hp-line" key={m.entry.id}>
            <Link className={cn("flex min-h-12 items-center gap-3 rounded-[8px] py-2 no-underline", FOCUS_RING)} href={routes.milestone(m.milestone.id)}>
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full bg-hp-plate", m.kind === "released" ? "text-success-foreground" : "text-hp-ink")}>
                {m.kind === "released" ? <UnlockIcon className="size-3.5" /> : <LockIcon className="size-3.5" />}
              </span>
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-[14px] leading-5 text-hp-ink">{m.kind === "released" ? "Released to you" : "Locked in escrow"}</span>
                <span className="truncate text-[12px] leading-4 text-hp-muted">
                  {m.milestone.title} · {formatRelative(m.entry.at, now)}
                </span>
              </span>
              <span className="grid shrink-0 text-right">
                <Money amount={m.amount} className="text-[14px] leading-5 font-medium text-hp-ink" />
                {m.net !== undefined ? <span className="text-[12px] leading-4 text-hp-muted tabular-nums">net {formatPKR(m.net)}</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------- page */

export function ClientView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useSession();
  const detail = useCounterparty(id);
  const row = useClientRows().find((r) => r.user.id === id) ?? null;
  const now = useNow();
  if (!user) return null;
  if (!detail || !row)
    return (
      <ErrorState
        action={<Button href={routes.clients}>All clients</Button>}
        body="It doesn't exist, or you don't work with this client (404: not visible to you)."
        title="Client not found"
      />
    );
  return <Profile detail={detail} now={now} row={row} />;
}

function Profile({ detail, row, now }: { detail: CounterpartyDetail; row: ClientRow; now: number }) {
  const c = detail.user;
  const [tab, setTab] = useState<"open" | "released" | "all">("open");
  const ms = row.rows.filter((r) => (tab === "all" ? true : tab === "released" ? r.state === "released" : r.state !== "released"));
  const since = detail.contracts.reduce((min, k) => (k.createdAt < min ? k.createdAt : min), detail.contracts[0]?.createdAt ?? "");
  const releasedCount = row.rows.filter((r) => r.state === "released").length;
  const escrowCount = row.rows.filter((r) => ["funded", "submitted", "approved"].includes(r.state)).length;
  const draftCount = row.rows.filter((r) => r.state === "draft").length;
  const contact = c.contact?.name ?? c.name;

  return (
    <div className="grid gap-6">
      <Link
        className={cn("-mb-2 -ml-1 inline-flex w-fit items-center gap-1 rounded-md px-1 text-[13px] leading-5 text-hp-muted no-underline transition-colors hover:text-hp-ink", FOCUS_RING)}
        href={routes.clients}
      >
        <ChevronLeftIcon className="size-3.5" />
        Clients
      </Link>

      <Card className={cn(REVEAL, "grid gap-5 p-6 max-tablet:p-4")} variant="flat">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="max-tablet:size-14!" name={contact} size={72} src={c.avatar} />
            <div className="grid min-w-0 gap-1">
              <h1 className="truncate m-0 font-display text-[32px] leading-[1.2] font-normal tracking-[-0.03em] text-(--u-ink) max-tablet:text-[28px]">{c.name}</h1>
              <p className="m-0 truncate text-[14px] leading-5 text-hp-body">
                {contact}
                {c.contact?.title ? `, ${c.contact.title}` : ""} · {placeOf(c)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button href={`mailto:${c.email}`} prefetch={false} tone="gray">
              <MailIcon />
              Email {contact.split(" ")[0]}
            </Button>
          </div>
        </div>
        <dl className="m-0 grid grid-cols-4 gap-4 border-t border-hp-line pt-4 max-desktop:grid-cols-2">
          <Fact label="Tax treatment">
            {row.incomeTypes.map((t, i) => (
              <span key={t}>
                {i ? ", " : ""}
                <IncomeTypeText type={t} />
              </span>
            ))}
          </Fact>
          <Fact label="Health">
            <HealthText health={row.health} />
          </Fact>
          <Fact label="Client since">{formatDate(since, now)}</Fact>
          <Fact label="Last activity">{formatRelative(row.lastActivity, now)}</Fact>
        </dl>
        <p className="m-0 text-[13px] leading-5 text-hp-muted">{row.health.hint}</p>
      </Card>

      <div className="grid grid-cols-4 gap-4 max-desktop:grid-cols-2 max-tablet:grid-cols-1">
        {[
          { label: "Released to you", value: <Money amount={row.released} />, note: `${formatNumber(releasedCount)} milestones paid` },
          { label: "In escrow", value: <Money amount={row.inEscrow} />, note: `${formatNumber(escrowCount)} funded, not released yet` },
          { label: "Waiting for funding", value: <Money amount={row.unfunded} />, note: draftCount ? `${draftCount} drafted, not funded` : "Nothing to chase" },
          { label: "Tax withheld", value: <Money amount={row.tax} />, note: `Net ${formatPKR(row.released - row.tax)} after tax` },
        ].map((s, i) => (
          <StatCard className={REVEAL} key={s.label} label={s.label} note={s.note} style={stagger(i, 80, 70)} value={s.value} />
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_400px] items-start gap-4 max-desktop:grid-cols-1">
        <div className="grid min-w-0 gap-4">
          <Panel className={REVEAL} id="contracts" title="Contracts">
            <ul className="m-0 grid list-none gap-3 p-0">
              {detail.contractDetails.map((d, i) => (
                <ContractCard contract={d.contract} i={i} key={d.contract.id} milestones={d.milestones} now={now} />
              ))}
            </ul>
          </Panel>

          <Panel className={REVEAL} id="client-milestones" title="Milestones">
            <Tabs
              className="mb-2"
              idPrefix="cm"
              items={[
                { value: "open", label: "Open", count: row.rows.filter((r) => r.state !== "released").length },
                { value: "released", label: "Released", count: releasedCount },
                { value: "all", label: "All", count: row.rows.length },
              ]}
              label="Milestones with this client"
              onValueChange={setTab}
              value={tab}
            />
            <div aria-labelledby={`cm-${tab}`} className="max-tablet:pt-2" role="tabpanel">
              <MilestoneList
                empty={<EmptyState body={tab === "released" ? "Nothing released yet." : "Every milestone is released."} icon={<InboxIcon />} title="Nothing here" />}
                key={tab}
                now={now}
                rows={ms}
                showClient={false}
              />
            </div>
          </Panel>
        </div>

        <div className="grid min-w-0 gap-4">
          <Panel className={REVEAL} id="money" title="Money timeline">
            <MoneyTimeline clientId={c.id} now={now} />
          </Panel>
          <Panel className={REVEAL} id="activity" title="Activity">
            <Activity items={detail.timeline} now={now} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
