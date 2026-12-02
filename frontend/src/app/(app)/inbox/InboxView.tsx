"use client";

// /inbox (both roles): what the other side (and MilePay) did on your contracts, grouped by
// day, newest first, with LoopAI's two-pane layout: the list, and on wide screens the selected
// update with its milestone and recent history. Opening the inbox clears the bell; what was new
// on arrival keeps its dot for this visit until you open it.
import Link from "next/link";
import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { Avatar } from "@/components/app/Avatar";
import { Button } from "@/components/app/Button";
import { Card } from "@/components/app/Card";
import { EmptyState } from "@/components/app/EmptyState";
import { categoryOf, dayLabel, timeOf, type InboxCategory } from "@/components/app/freelancer/data";
import { MessageIcon } from "@/components/app/freelancer/icons";
import { REVEAL, stagger } from "@/components/app/freelancer/motion";
import { Fact, ShowMore } from "@/components/app/freelancer/parts";
import { ArrowUpRightIcon, InboxIcon, LockIcon, SnowflakeIcon, SparkIcon, UnlockIcon, UploadIcon } from "@/components/app/icons";
import { Money } from "@/components/app/Money";
import { Page } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { StatusText } from "@/components/app/StatusText";
import { FOCUS_RING } from "@/components/app/styles";
import { Tabs } from "@/components/app/Tabs";
import { U_BTN_WHITE } from "@/components/app/kit/tokens";
import { cn } from "@/lib/cn";
import { WORK_TYPES } from "@/lib/milepay/constants";
import { formatDue, formatRelative } from "@/lib/milepay/format";
import { useInbox, useMilestone, useNow, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import type { InboxItem } from "@/lib/milepay/selectors";
import { markInboxRead } from "@/lib/milepay/store";
import type { LedgerEvent, User } from "@/lib/milepay/types";

type Filter = "all" | "unread" | InboxCategory;

/** True from 1200px up (two panes). */
function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1200px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

function EventBadge({ event }: { event: LedgerEvent }) {
  const Icon =
    event === "released" ? UnlockIcon : event === "funded" ? LockIcon : event === "submitted" ? UploadIcon : event.startsWith("dispute") ? SnowflakeIcon : MessageIcon;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full bg-hp-raised shadow-hp-raised",
        event === "released" ? "text-success-foreground" : event.startsWith("dispute") ? "text-destructive-foreground" : "text-hp-ink",
      )}
    >
      <Icon className="size-2.5" strokeWidth={2.5} />
    </span>
  );
}

function Face({ item, size = 40 }: { item: InboxItem; size?: number }) {
  return (
    <span className="relative shrink-0">
      {item.actor ? (
        <Avatar name={item.actor.contact?.name ?? item.actor.name} size={size} src={item.actor.avatar} />
      ) : (
        <span className="grid place-items-center rounded-full bg-hp-ink text-hp-on-ink" style={{ width: size, height: size }}>
          <SparkIcon className="size-4" />
        </span>
      )}
      <EventBadge event={item.entry.event} />
    </span>
  );
}

/* ------------------------------------------------------------------- list */

/** "Northwind Media funded Shorts pack" → "Funded Shorts pack" (the name is already above it). */
function shortTitle(item: InboxItem) {
  const name = item.actor?.name;
  if (!name || !item.title.startsWith(name + " ")) return item.title;
  const rest = item.title.slice(name.length + 1);
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

function Row({ item, unread, selected, now, onOpen }: { item: InboxItem; unread: boolean; selected: boolean; now: number; onOpen: (e: MouseEvent, item: InboxItem) => void }) {
  return (
    <Link
      aria-current={selected ? "true" : undefined}
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-[12px] px-3 py-2.5 no-underline transition-colors duration-150 hover:bg-(--u-hover)",
        selected && "bg-(--u-plate) shadow-[inset_0_0_0_1px_var(--u-line)] hover:bg-(--u-plate)",
        FOCUS_RING,
      )}
      href={item.href}
      onClick={(e) => onOpen(e, item)}
    >
      <Face item={item} />
      <span className="grid min-w-0 gap-0.5">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className={cn("truncate text-[14px] leading-5 text-hp-ink", unread ? "font-semibold" : "font-medium")}>{item.actor?.name ?? "MilePay"}</span>
          <span className="shrink-0 text-[12px] leading-4 text-hp-muted tabular-nums">{timeOf(item.entry.at)}</span>
        </span>
        <span className={cn("line-clamp-2 text-[14px] leading-5", unread ? "text-hp-ink" : "text-hp-body")}>{shortTitle(item)}</span>
        {item.detail ? <span className="truncate text-[13px] leading-5 text-hp-muted">{item.detail}</span> : null}
      </span>
      <span className="flex h-5 items-center">
        {unread ? (
          <span className="size-2 rounded-full bg-(--u-blue)">
            <span className="sr-only">Unread</span>
          </span>
        ) : (
          <span className="text-[12px] leading-4 text-hp-muted">{formatRelative(item.entry.at, now).replace(" ago", "")}</span>
        )}
      </span>
    </Link>
  );
}

/* ----------------------------------------------------------------- detail */

function Detail({ item, now, viewer }: { item: InboxItem; now: number; viewer: User }) {
  const ms = useMilestone(item.milestone?.id ?? "");
  const other = ms?.counterparty ?? item.actor;
  const freelancer = viewer.role === "freelancer";
  return (
    <Card className={cn(REVEAL, "grid gap-5 p-5")} key={item.id} variant="flat">
      <header className="flex items-center gap-3">
        <Face item={item} size={44} />
        <div className="grid min-w-0">
          <p className="m-0 truncate text-[15px] leading-5 font-semibold text-hp-ink">{item.actor?.name ?? "MilePay"}</p>
          <p className="m-0 truncate text-[13px] leading-5 text-hp-muted">
            {item.actor?.contact?.name && item.actor.contact.name !== item.actor.name ? `${item.actor.contact.name} · ` : ""}
            {new Date(item.entry.at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}
          </p>
        </div>
      </header>

      <div className="grid gap-2">
        <h2 className="m-0 text-[17px] leading-6 font-semibold text-(--u-ink)">{item.title}</h2>
        {item.detail ? <p className="m-0 text-[14px] leading-6 text-hp-body">{item.detail}</p> : null}
      </div>

      {ms ? (
        <div className="grid gap-4 rounded-[12px] border border-(--u-line) bg-(--u-plate) p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="m-0 text-[12px] leading-4 text-hp-muted tabular-nums">
                #{ms.contract.no} · M{ms.milestone.n} · {WORK_TYPES[ms.workType].label}
              </p>
              <p className="m-0 truncate text-[15px] leading-6 font-medium text-hp-ink">{ms.milestone.title}</p>
            </div>
            <Money amount={ms.milestone.amount} className="shrink-0 text-[15px] leading-6 font-semibold text-hp-ink" />
          </div>
          <dl className="m-0 grid grid-cols-2 gap-3">
            <Fact label="Status now">
              <StatusText
                disputed={ms.milestone.disputed}
                label={ms.contract.status === "pending" ? (ms.can.accept ? "Needs your acceptance" : `Waiting for ${other?.name ?? "them"} to accept`) : undefined}
                state={ms.contract.status === "pending" ? "pending" : ms.milestone.state}
              />
            </Fact>
            <Fact label={ms.milestone.state === "released" ? "Released" : ms.milestone.submittedAt && (ms.milestone.state === "submitted" || ms.milestone.state === "approved") ? "Submitted" : "Due"}>
              {ms.milestone.state === "released"
                ? formatRelative(ms.milestone.releasedAt, now)
                : ms.milestone.submittedAt && (ms.milestone.state === "submitted" || ms.milestone.state === "approved")
                  ? formatRelative(ms.milestone.submittedAt, now)
                  : ms.milestone.due
                    ? formatDue(ms.milestone.due, now)
                    : "No date"}
            </Fact>
            <Fact label="Revisions">
              {ms.revisions.used} of {ms.revisions.included} used
            </Fact>
            <Fact label="Next step">{ms.nextStep ?? (ms.milestone.state === "released" ? "Done" : ms.milestone.disputed ? "Waiting for admin" : `With ${freelancer ? "the client" : "the freelancer"}`)}</Fact>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button href={item.href} size="sm" tone="dark">
              {ms.nextStep ?? "Open milestone"}
              <ArrowUpRightIcon />
            </Button>
            {other ? (
              <Button href={routes.counterparty(viewer.role, other.id)} size="sm" tone="gray">
                {other.name}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {ms && ms.timeline.length > 1 ? (
        <section className="grid gap-2">
          <h3 className="m-0 text-[13px] leading-5 font-medium text-hp-muted">On this milestone</h3>
          <ol className="m-0 grid list-none p-0">
            {[...ms.timeline]
              .reverse()
              .slice(0, 5)
              .map((t) => (
                <li
                  className="relative grid gap-0.5 py-1.5 pl-5 before:absolute before:top-[13px] before:left-[3px] before:size-[7px] before:rounded-full before:bg-hp-muted aria-[current=true]:before:bg-hp-accent"
                  aria-current={t.entry.id === item.entry.id ? "true" : undefined}
                  key={t.entry.id}
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={cn("min-w-0 text-[13px] leading-5", t.entry.id === item.entry.id ? "font-medium text-hp-ink" : "text-hp-body")}>{t.title}</span>
                    <span className="shrink-0 text-[12px] leading-4 text-hp-muted tabular-nums">{formatRelative(t.entry.at, now)}</span>
                  </span>
                </li>
              ))}
          </ol>
        </section>
      ) : null}
    </Card>
  );
}

/* ------------------------------------------------------------------- page */

export function InboxView() {
  const { user } = useSession();
  const { items, unread, readAt } = useInbox();
  const now = useNow();
  const wide = useWide();
  const [filter, setFilter] = useState<Filter>("all");
  // What was unread when the page opened (the store is marked read right away so the bell
  // clears); items keep their dot for this visit until opened.
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || seenAt !== null) return;
    setSeenAt(readAt);
    if (unread) markInboxRead();
  }, [user, readAt, unread, seenAt]);

  const isUnread = (it: InboxItem) => !opened.has(it.id) && (seenAt === null ? it.unread : it.entry.at > seenAt);
  const counts = useMemo(() => {
    const c = { all: items.length, unread: 0, money: 0, work: 0, disputes: 0 };
    for (const it of items) {
      c[categoryOf(it.entry.event)] += 1;
      if (!opened.has(it.id) && (seenAt === null ? it.unread : it.entry.at > seenAt)) c.unread += 1;
    }
    return c;
  }, [items, opened, seenAt]);

  const [more, setMore] = useState(false);
  const LIMIT = 20;
  const matching = items.filter((it) => (filter === "all" ? true : filter === "unread" ? isUnread(it) : categoryOf(it.entry.event) === filter));
  const shown = more ? matching : matching.slice(0, LIMIT);
  const groups: { day: string; items: InboxItem[] }[] = [];
  for (const it of shown) {
    const day = dayLabel(it.entry.at, now);
    const g = groups.at(-1);
    if (g && g.day === day) g.items.push(it);
    else groups.push({ day, items: [it] });
  }
  const selected = shown.find((i) => i.id === selectedId) ?? shown[0] ?? null;

  if (!user) return null;
  const freelancer = user.role === "freelancer";

  if (!items.length)
    return (
      <Page title="Inbox">
        <div className="max-w-[760px]">
          <PageFirstTime page="inbox" />
        </div>
      </Page>
    );

  const onOpen = (e: MouseEvent, item: InboxItem) => {
    setOpened((s) => new Set(s).add(item.id));
    if (wide && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      setSelectedId(item.id);
    }
  };

  return (
    <Page
      actions={
        counts.unread ? (
          <button className={U_BTN_WHITE} onClick={() => setOpened(new Set(items.map((i) => i.id)))} type="button">
            Mark all as read
          </button>
        ) : null
      }
      title="Inbox"
    >

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,440px)] items-start gap-4 max-desktop:grid-cols-1">
        <Card className={cn(REVEAL, "min-w-0 px-2 pt-2 pb-2")} style={stagger(1, 60)} variant="flat">
          <div className="px-3">
            <Tabs
              idPrefix="ib"
              items={[
                { value: "all", label: "All", count: counts.all },
                { value: "unread", label: "Unread", count: counts.unread },
                { value: "money", label: "Money", count: counts.money },
                { value: "work", label: "Work", count: counts.work },
                { value: "disputes", label: "Disputes", count: counts.disputes },
              ]}
              label="Inbox filter"
              onValueChange={(v) => {
                setFilter(v);
                setMore(false);
              }}
              value={filter}
            />
          </div>
          <div aria-labelledby={`ib-${filter}`} className="pt-2" key={filter} role="tabpanel">
            {groups.length ? (
              groups.map((g, gi) => (
                <section className="grid gap-0.5 pb-2" key={g.day}>
                  <h2 className="m-0 px-3 pt-3 pb-1 text-[11px] leading-4 font-medium tracking-[0.06em] text-(--u-muted) uppercase">{g.day}</h2>
                  <ul className="m-0 grid list-none p-0">
                    {g.items.map((it, i) => (
                      <li className={REVEAL} key={it.id} style={stagger(Math.min(gi * 3 + i, 14), 0, 35)}>
                        <Row item={it} now={now} onOpen={onOpen} selected={wide && selected?.id === it.id} unread={isUnread(it)} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))
            ) : (
              <EmptyState
                body={
                  filter === "unread"
                    ? "Everything's read."
                    : filter === "disputes"
                      ? "Money is only frozen when someone raises a dispute."
                      : `Updates from your ${freelancer ? "clients" : "freelancers"} show up here.`
                }
                icon={<InboxIcon />}
                title={filter === "unread" ? "You're up to date" : "Nothing here yet"}
              />
            )}
            <div className="px-2">
              <ShowMore noun="updates" onToggle={() => setMore((m) => !m)} open={more} shown={LIMIT} total={matching.length} />
            </div>
          </div>
        </Card>

        <div className="sticky top-6 min-w-0 max-desktop:hidden">{selected ? <Detail item={selected} now={now} viewer={user} /> : null}</div>
      </div>
    </Page>
  );
}
