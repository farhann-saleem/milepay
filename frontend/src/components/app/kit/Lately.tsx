"use client";

// The right rail: "Recent activity", the newest events on the user's milestones (time, blue
// check, one line, the other side's face). A first-time account sees that it joined. Under
// 1200px the page puts the rail below the main column. The next step lives in the page's own
// next-step card, so it is not repeated here.
import Link from "next/link";
import { cn } from "@/lib/cn";
import type { User } from "@/lib/milepay/types";
import { useNow, useSession } from "@/lib/milepay/hooks";
import { Avatar } from "../Avatar";
import { shortTime, useContractCount, useRecentActivity } from "./data";
import { CheckDot, SparkMark } from "./icons";
import { U_REVEAL } from "./tokens";

/** Row grid: time, mark, a fixed 16px face slot (empty on your own events), text. Every row's
 *  text starts at the same x, and all three share the 18px first line. */
const ROW = "grid grid-cols-[44px_18px_16px_minmax(0,1fr)] items-start gap-x-2.5 py-2";

function Time({ children }: { children: string }) {
  return <span className="text-[12px] leading-[18px] text-(--u-muted) tabular-nums">{children}</span>;
}

/** The face slot: 16px, centred on the first text line. */
function Face({ actor }: { actor?: User | null }) {
  return <span className="flex h-[18px] items-center">{actor ? <Avatar name={actor.contact?.name ?? actor.name} size={16} src={actor.avatar} /> : null}</span>;
}

export function Lately({ className }: { className?: string }) {
  const { user } = useSession();
  const now = useNow();
  const recent = useRecentActivity(5);
  const contracts = useContractCount();
  if (!user) return null;

  const first = contracts === 0;

  return (
    <section aria-labelledby="lately-title" className={cn("min-w-0", U_REVEAL, className)}>
      <h2 className="m-0 flex items-center gap-2 text-[17px] leading-6 font-semibold text-(--u-ink)" id="lately-title">
        <SparkMark className="size-[22px] text-(--u-blue-ink)" />
        Recent activity
      </h2>

      <ul className="m-0 mt-3 list-none p-0">
        {first ? (
          <li className={ROW}>
            <Time>{shortTime(user.createdAt, now)}</Time>
            <CheckDot />
            <Face />
            <span className="text-[13px] leading-[18px] text-(--u-ink)">You joined MilePay</span>
          </li>
        ) : (
          recent.map((item) => (
            <li className={ROW} key={item.entry.id}>
              <Time>{shortTime(item.entry.at, now)}</Time>
              <CheckDot />
              <Face actor={item.actor && !item.mine ? item.actor : null} />
              <Link
                className="min-w-0 rounded-[6px] text-[13px] leading-[18px] text-(--u-ink) no-underline outline-none hover:underline focus-visible:ring-2 focus-visible:ring-(--u-blue-ink)"
                href={item.href}
              >
                <span className="line-clamp-2 min-w-0">{item.title}</span>
              </Link>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
