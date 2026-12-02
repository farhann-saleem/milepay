"use client";

// Contracts with one person as compact rows: number and title, one muted line, and how much of
// it is paid as a thin bar in the person's ring colour. The milestones themselves are listed
// above in the stage list, so this stays short.
import { cn } from "@/lib/cn";
import { formatDate, formatPKR } from "@/lib/milepay/format";
import type { Contract, Milestone } from "@/lib/milepay/types";
import { StatusText } from "../StatusText";
import { SHORT_WORK } from "./people";
import { U_CARD } from "./tokens";

export function ContractList({
  details,
  now,
  meId,
  color,
}: {
  details: { contract: Contract; milestones: Milestone[] }[];
  now: number;
  meId: string;
  color: string;
}) {
  const sorted = [...details].sort((a, b) => b.contract.createdAt.localeCompare(a.contract.createdAt));
  return (
    <ul aria-label="Contracts" className={cn(U_CARD, "@container m-0 list-none overflow-hidden p-0")}>
      {sorted.map(({ contract: c, milestones }) => {
        const total = milestones.reduce((s, m) => s + m.amount, 0);
        const paid = milestones.filter((m) => m.state === "released").reduce((s, m) => s + m.amount, 0);
        const share = total ? paid / total : 0;
        return (
          <li className="grid items-center gap-x-6 gap-y-2 border-b border-(--u-line) px-4 py-3 last:border-b-0 @min-[560px]:grid-cols-[minmax(0,1fr)_200px]" key={c.id}>
            <span className="grid min-w-0 gap-0.5">
              <span className="truncate text-[14px] leading-5 font-medium text-(--u-ink)">
                <span className="text-(--u-muted) tabular-nums">#{c.no}</span> {c.title}
              </span>
              <span className="truncate text-[12px] leading-4 text-(--u-muted)">
                {SHORT_WORK[c.workType]} · {c.revisions} revision{c.revisions === 1 ? "" : "s"} each · since {formatDate(c.createdAt, now)}
              </span>
            </span>
            {c.status === "pending" ? (
              <span className="@min-[560px]:justify-self-end">
                <StatusText className="text-[13px] leading-[18px]" label={c.createdBy === meId ? "Not accepted yet" : "Invitation"} state="pending" />
              </span>
            ) : (
              <span className="grid gap-1.5">
                <span className="text-[12px] leading-4 text-(--u-muted) tabular-nums @min-[560px]:text-right">
                  <span className="font-semibold text-(--u-ink)">{formatPKR(paid, { compact: true })}</span> of {formatPKR(total, { compact: true })} paid
                </span>
                <span
                  aria-hidden="true"
                  className="block h-1.5 overflow-hidden rounded-full bg-(--u-line)"
                >
                  <span className="block h-full rounded-full" style={{ width: `${Math.round(share * 100)}%`, background: color }} />
                </span>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
