"use client";

// The terms of an invitation, as one card: who sent it, each milestone (title, due, amount),
// the total, and one line about revisions and the protected preview.
import { formatDate, formatPKR } from "@/lib/milepay/format";
import type { Contract, Milestone, User } from "@/lib/milepay/types";
import { Avatar } from "../Avatar";
import { Rise } from "./motion";

export function ContractSummary({
  contract,
  milestones,
  from,
  fromRole,
  now,
  line,
}: {
  contract: Contract;
  milestones: Milestone[];
  from: User | null;
  fromRole: "client" | "freelancer";
  now: number;
  /** One short line under the total. */
  line?: string;
}) {
  const total = milestones.reduce((s, m) => s + m.amount, 0);
  const name = from?.name ?? (fromRole === "client" ? "Your client" : "Your freelancer");
  return (
    <Rise>
      <div className="grid min-w-0 grid-cols-1 overflow-hidden rounded-[12px] border border-(--u-line) bg-(--u-card)">
        <div className="flex min-w-0 items-center gap-3 px-4 py-3.5">
          <Avatar name={name} size={36} src={from?.avatar} />
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-[15px] leading-[22px] font-medium text-(--u-ink)">{contract.title}</p>
            <p className="m-0 truncate text-[13px] leading-5 text-(--u-muted)">
              {name} · {fromRole}
            </p>
          </div>
        </div>
        <ul className="m-0 grid list-none p-0">
          {milestones.map((m) => (
            <li className="flex min-w-0 items-baseline gap-3 border-t border-(--u-line) px-4 py-3 text-[14px] leading-5" key={m.id}>
              <span className="min-w-0 flex-1 truncate text-(--u-ink)">{m.title}</span>
              {m.due ? <span className="shrink-0 text-[13px] text-(--u-muted) tabular-nums max-tablet:hidden">{formatDate(m.due, now)}</span> : null}
              <span className="shrink-0 font-medium text-(--u-ink) tabular-nums">{formatPKR(m.amount)}</span>
            </li>
          ))}
          <li className="flex items-baseline justify-between gap-3 border-t border-(--u-line) bg-(--u-plate) px-4 py-3 text-[14px] leading-5">
            <span className="font-medium text-(--u-ink)">Total</span>
            <span className="font-semibold text-(--u-ink) tabular-nums">{formatPKR(total)}</span>
          </li>
        </ul>
        {line ? <p className="m-0 border-t border-(--u-line) px-4 py-3 text-[13px] leading-5 text-(--u-muted)">{line}</p> : null}
      </div>
    </Rise>
  );
}
