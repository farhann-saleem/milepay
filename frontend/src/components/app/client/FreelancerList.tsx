"use client";

// The dashboard's compact "Your freelancers" list: photo, what they do, what you've paid them
// and what is locked for them right now. Each row opens the profile.
import Link from "next/link";
import { formatRelative } from "@/lib/milepay/format";
import { useCounterparties, useNow } from "@/lib/milepay/hooks";
import { Avatar } from "../Avatar";
import { EmptyState } from "../EmptyState";
import { ChevronRightIcon, UsersIcon } from "../icons";
import { Money } from "../Money";
import { formatOnTime, useOnTime } from "./data";
import { placeOf, workOf } from "./freelancerInfo";

export function FreelancerList({ limit = 5 }: { limit?: number }) {
  const rows = useCounterparties();
  const onTime = useOnTime();
  const now = useNow();
  if (!rows.length)
    return (
      <EmptyState
        body="Freelancers show up here once you accept or send a contract."
        className="py-6"
        icon={<UsersIcon />}
        title="No freelancers yet"
      />
    );
  return (
    <ul className="-mx-2 m-0 grid list-none gap-1 p-0">
      {rows.slice(0, limit).map((r) => (
        <li key={r.user.id}>
          <Link
            className="group grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-[12px] px-2 py-2.5 no-underline transition-colors duration-150 ease-out hover:bg-foreground/4 focus-visible:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            href={r.href}
          >
            <Avatar name={r.user.name} size={40} src={r.user.avatar} />
            <span className="min-w-0">
              <span className="block truncate text-[14px] leading-5 font-medium text-hp-ink">
                {r.user.name}
              </span>
              <span className="block truncate text-[13px] leading-5 text-hp-muted">
                {workOf(r.user)} · {placeOf(r.user).split(",")[0]}
              </span>
              <span className="block truncate text-[12px] leading-4 text-hp-muted">
                {onTime[r.user.id]?.total
                  ? `On time ${formatOnTime(onTime[r.user.id])}`
                  : "No deliveries yet"}{" "}
                · active {formatRelative(r.lastActivity, now)}
              </span>
            </span>
            <span className="text-right">
              <span className="block text-[14px] leading-5 whitespace-nowrap text-hp-ink">
                <Money amount={r.released} className="font-medium" compact />{" "}
                <span className="text-[12px] text-hp-muted">paid</span>
              </span>
              <span className="block text-[12px] leading-4 whitespace-nowrap text-hp-muted tabular-nums">
                {r.inEscrow ? (
                  <>
                    <Money amount={r.inEscrow} compact /> locked
                  </>
                ) : (
                  "none locked"
                )}
              </span>
            </span>
            <ChevronRightIcon
              aria-hidden="true"
              className="size-4 text-hp-muted transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
