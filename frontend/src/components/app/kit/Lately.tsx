"use client";

// The right rail, unfair.so's "Lately, with Unfair agent" as "Lately, with MilePay":
// RECENT · n (time, blue check, title, sub line, the other side's face) from the real
// hash-chained activity log, then NEXT · n (empty circle, your next step, a blue link).
// A first-time account sees what it did so far and its first step. Under 1200px the page puts
// the rail below the main column.
import Link from "next/link";
import { cn } from "@/lib/cn";
import { useNow, usePriorityTasks, useSession } from "@/lib/milepay/hooks";
import type { PriorityTask } from "@/lib/milepay/selectors";
import { Avatar } from "../Avatar";
import { shortTime, TASK_VERB, useContractCount, useRecentActivity } from "./data";
import { CheckDot, ChevronRight, OpenDot, SparkMark } from "./icons";
import { useNewContract } from "./NewContract";
import { U_EYEBROW, U_LINK_BLUE, U_REVEAL } from "./tokens";


/** Row grid: time, mark, text, link. */
const ROW = "grid grid-cols-[44px_18px_minmax(0,1fr)_auto] items-start gap-x-3 py-2";

function Time({ children }: { children: string }) {
  return <span className="pt-px text-[12px] leading-[18px] text-(--u-muted) tabular-nums">{children}</span>;
}

export function Lately({ className }: { className?: string }) {
  const { user } = useSession();
  const now = useNow();
  const recent = useRecentActivity(4);
  const tasks = usePriorityTasks();
  const contracts = useContractCount();
  const { open } = useNewContract();
  if (!user) return null;

  const first = contracts === 0;
  const next: PriorityTask[] = tasks.slice(0, 2);
  const joined = { title: "You joined MilePay", sub: user.role === "freelancer" ? "Your client locks the money before you start" : "Money is released only when you approve." };

  return (
    <section aria-labelledby="lately-title" className={cn("min-w-0", U_REVEAL, className)}>
      <h2 className="m-0 flex items-center gap-2 text-[17px] leading-6 font-semibold text-(--u-ink)" id="lately-title">
        <SparkMark className="size-[22px] text-(--u-blue-ink)" />
        Lately, with MilePay
      </h2>

      <div className="mt-4 border-b border-(--u-line) pb-3">
        <h3 className={cn(U_EYEBROW, "m-0 mb-1 pl-1")}>Recent · {first ? 1 : recent.length}</h3>
        <ul className="m-0 list-none p-0">
          {first ? (
            <li className={ROW}>
              <Time>{shortTime(user.createdAt, now)}</Time>
              <CheckDot className="mt-px" />
              <span className="min-w-0">
                <span className="block text-[13px] leading-[18px] text-(--u-ink)">{joined.title}</span>
                <span className="block truncate text-[12px] leading-4 text-(--u-muted)">{joined.sub}</span>
              </span>
              <span />
            </li>
          ) : (
            recent.map((item) => (
              <li className={ROW} key={item.entry.id}>
                <Time>{shortTime(item.entry.at, now)}</Time>
                <CheckDot className="mt-px" />
                <Link className="min-w-0 rounded-[6px] no-underline outline-none hover:[&>span:first-child]:underline focus-visible:ring-2 focus-visible:ring-(--u-blue-ink)" href={item.href}>
                  <span className="flex min-w-0 items-start gap-1.5 text-[13px] leading-[18px] text-(--u-ink)">
                    {item.actor && !item.mine ? <Avatar className="mt-px" name={item.actor.contact?.name ?? item.actor.name} size={16} src={item.actor.avatar} /> : null}
                    <span className="line-clamp-2 min-w-0">{item.title}</span>
                  </span>
                  {item.detail ? <span className="block truncate text-[12px] leading-4 text-(--u-muted)">{item.detail}</span> : null}
                </Link>
                <span />
              </li>
            ))
          )}
        </ul>
      </div>

      <div className="pt-3">
        <h3 className={cn(U_EYEBROW, "m-0 mb-1 pl-1")}>Next · {first ? 1 : next.length}</h3>
        <ul className="m-0 list-none p-0">
          {first ? (
            <li className={ROW}>
              <span />
              <OpenDot className="mt-px" />
              <span className="min-w-0">
                <span className="block text-[13px] leading-[18px] text-(--u-ink)">Your first contract goes out</span>
                <span className="block truncate text-[12px] leading-4 text-(--u-muted)">Set the milestones as you write</span>
              </span>
              <button className={U_LINK_BLUE} onClick={open} type="button">
                Write
                <ChevronRight className="size-3.5" />
              </button>
            </li>
          ) : next.length ? (
            next.map((t) => (
              <li className={ROW} key={t.id}>
                <span />
                <OpenDot className="mt-px" />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] leading-[18px] text-(--u-ink)">{t.title}</span>
                  <span className="block truncate text-[12px] leading-4 text-(--u-muted)">{t.detail}</span>
                </span>
                <Link aria-label={`${TASK_VERB[t.kind]}: ${t.title}`} className={U_LINK_BLUE} href={t.href}>
                  {TASK_VERB[t.kind]}
                  <ChevronRight className="size-3.5" />
                </Link>
              </li>
            ))
          ) : (
            <li className={ROW}>
              <span />
              <OpenDot className="mt-px" />
              <span className="min-w-0">
                <span className="block text-[13px] leading-[18px] text-(--u-ink)">Nothing needs you</span>
                <span className="block truncate text-[12px] leading-4 text-(--u-muted)">New steps land here first</span>
              </span>
              <span />
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
