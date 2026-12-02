"use client";

// /clients/[id] (freelancer): one client's whole relationship in one place. A header card in
// the people card style (photo with the paid ring, name, contact and work, Locked, Paid,
// Status, Tax), the milestones grouped by stage, the contracts, a 6 month money timeline and
// the activity log.
import Link from "next/link";
import { use, useMemo, useState } from "react";
import { Button } from "@/components/app/Button";
import { Panel } from "@/components/app/Card";
import { EmptyState, ErrorState } from "@/components/app/EmptyState";
import { useClientMoney, useClientRows, monthlyBuckets, placeOf, dayLabel, timeOf } from "@/components/app/freelancer/data";
import { EarningsDots } from "@/components/app/freelancer/EarningsDots";
import { MailIcon } from "@/components/app/freelancer/icons";
import { ShowMore } from "@/components/app/freelancer/parts";
import { InboxIcon, LockIcon, UnlockIcon } from "@/components/app/icons";
import { ContractList } from "@/components/app/kit/ContractList";
import { rowVerb } from "@/components/app/kit/data";
import { BackLink } from "@/components/app/kit/PersonHeader";
import { paidLabel, paidShare, personLine, usePersonColor } from "@/components/app/kit/people";
import { U_BTN_BLUE_SM } from "@/components/app/kit/PersonCard";
import { PersonHeader } from "@/components/app/kit/PersonHeader";
import { StageList } from "@/components/app/kit/StageList";
import { U_BTN_WHITE } from "@/components/app/kit/tokens";
import { Money } from "@/components/app/Money";
import { FOCUS_RING } from "@/components/app/styles";
import { cn } from "@/lib/cn";
import { formatDate, formatPKR, formatRelative } from "@/lib/milepay/format";
import { useCounterparty, useNow, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import type { CounterpartyDetail, TimelineItem } from "@/lib/milepay/selectors";
import type { ClientRow } from "@/components/app/freelancer/data";
import { HEALTH_SHORT } from "../ClientsView";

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
  return <Profile detail={detail} meId={user.id} now={now} row={row} />;
}

function Profile({ detail, row, now, meId }: { detail: CounterpartyDetail; row: ClientRow; now: number; meId: string }) {
  const c = detail.user;
  const colorOf = usePersonColor();
  const color = colorOf(c.id);
  const { paid, total, share } = paidShare(row);
  const since = detail.contracts.reduce((min, k) => (k.createdAt < min ? k.createdAt : min), detail.contracts[0]?.createdAt ?? "");
  const contact = c.contact?.name ?? c.name;
  const next = row.rows.find((r) => r.needsYou);
  const verb = next ? rowVerb(next.nextStep) : null;
  const status = HEALTH_SHORT[row.health.key];

  return (
    <div className="grid grid-cols-1 gap-6">
      <BackLink href={routes.clients} label="Clients" />
      <PersonHeader
        actions={
          <>
            {next && verb ? (
              <Link aria-label={`${verb}: ${next.milestone.title}`} className={cn(U_BTN_BLUE_SM, "h-10 rounded-[10px] px-5 text-[14px]")} href={next.href}>
                {verb}
              </Link>
            ) : null}
            <a className={U_BTN_WHITE} href={`mailto:${c.email}`}>
              <MailIcon />
              Email {contact.split(" ")[0]}
            </a>
          </>
        }
        color={color}
        extra={
          <span className="text-[13px] leading-5 text-(--u-muted)">
            {placeOf(c)} · client since {formatDate(since, now)}
          </span>
        }
        figures={[
          { label: "Locked", value: <Money amount={row.inEscrow} />, tone: row.inEscrow ? "ink" : "muted" },
          { label: "Paid", value: <Money amount={row.released} />, tone: row.released ? "ink" : "muted" },
          { label: "Status", value: <span title={row.health.hint}>{status.text}</span>, tone: status.tone },
          { label: "Tax", value: <Money amount={row.tax} />, tone: row.tax ? "ink" : "muted" },
        ]}
        line={personLine(c, detail.contracts[0]?.workType ?? c.hiresFor?.[0])}
        ringLabel={paidLabel(paid, total)}
        share={share}
        user={c}
      />

      <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-6 max-desktop:grid-cols-1">
        <div className="grid min-w-0 gap-6">
          <StageList now={now} paidLimit={5} rows={row.rows} showPerson={false} />
          <section aria-labelledby="contracts-title" className="grid gap-2.5">
            <h2 className="m-0 text-[15px] leading-5 font-semibold text-(--u-ink)" id="contracts-title">
              Contracts
            </h2>
            <ContractList color={color} details={detail.contractDetails} meId={meId} now={now} />
          </section>
        </div>

        <div className="grid min-w-0 gap-4">
          <Panel id="money" title="Money timeline">
            <MoneyTimeline clientId={c.id} now={now} />
          </Panel>
          <Panel id="activity" title="Activity">
            <Activity items={detail.timeline} now={now} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
