"use client";

// Top of the milestone page: breadcrumbs, title, parties, amount, the 5-state stepper with
// times, and the dispute freeze banner.
import Link from "next/link";
import { cn } from "@/lib/cn";
import { STATE_LABEL, STATES, WORK_TYPES } from "@/lib/milepay/constants";
import { formatDate, formatDateTime, formatDue, formatPKR } from "@/lib/milepay/format";
import { useNow } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import type { MilestoneDetail } from "@/lib/milepay/selectors";
import type { MilestoneState } from "@/lib/milepay/types";
import { Avatar } from "../Avatar";
import { Card } from "../Card";
import { ChevronRightIcon, SnowflakeIcon } from "../icons";
import { Money } from "../Money";
import { StatusText } from "../StatusText";
import { Stepper } from "../Stepper";

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="m-0 flex min-w-0 list-none flex-wrap items-center gap-x-1 gap-y-0.5 p-0 text-[13px] leading-5">
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li className="flex min-w-0 items-center gap-1" key={i}>
              {it.href && !last ? (
                <Link
                  className={cn("max-w-[24ch] truncate rounded-md px-0.5 text-hp-muted no-underline transition-colors duration-150 hover:text-hp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", i === 0 && "pl-0")}
                  href={it.href}
                >
                  {it.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={cn("max-w-[28ch] truncate px-0.5", i === 0 && "pl-0", last ? "font-medium text-hp-ink" : "text-hp-muted")}>
                  {it.label}
                </span>
              )}
              {!last ? <ChevronRightIcon aria-hidden="true" className="size-3.5 shrink-0 text-hp-muted" /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function moneyLine(d: MilestoneDetail): string {
  const m = d.milestone;
  if (m.disputed) return "Frozen in escrow";
  if (m.state === "draft") return "Not funded yet";
  if (m.state === "released") return d.side === "freelancer" ? `Released · you got ${formatPKR(d.tax.net)}` : "Released";
  return "Locked in escrow";
}

export function MilestoneHeader({ d }: { d: MilestoneDetail }) {
  const now = useNow();
  const m = d.milestone;
  const c = d.contract;
  const other = d.counterparty;
  const current = m.state === "released" ? STATES.length : STATES.indexOf(m.state);
  const detail = (s: MilestoneState) => {
    const at = d.stepTimes[s];
    if (at) return formatDateTime(at);
    if (s === "released" && m.state !== "released") return "On approval";
    return "Not yet";
  };
  const steps = STATES.map((s) => ({ label: STATE_LABEL[s], detail: detail(s) }));
  const people = [
    { u: d.client, role: "Client" },
    { u: d.freelancer, role: "Freelancer" },
  ];

  return (
    <div className="grid gap-6">
      <header className="grid gap-4">
        <Breadcrumbs
          items={[
            { label: "Milestones", href: "/milestones" },
            ...(other ? [{ label: other.name, href: routes.counterparty(d.side, other.id) }] : []),
            { label: `Contract #${c.no} · ${c.title}` },
            { label: `M${m.n}` },
          ]}
        />
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="grid min-w-0 gap-2">
            <h1 className="m-0 font-display text-[32px] leading-[1.2] font-normal tracking-[-0.03em] text-(--u-ink) max-tablet:text-[28px]">
              {m.title}
            </h1>
            <p className="m-0 text-[15px] leading-[22px] font-medium text-(--u-ink)" data-role-line={d.side}>
              {d.side === "client" ? "You’re the client: you fund and approve." : "You’re the freelancer: you do the work and submit it."}
            </p>
            <p className="m-0 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[14px] leading-5 text-hp-body">
              <StatusText
                disputed={m.disputed}
                label={c.status === "pending" ? (d.can.accept ? "Needs your acceptance" : `Waiting for ${other?.name ?? "the other side"} to accept`) : undefined}
                showState
                state={c.status === "active" ? m.state : c.status}
              />
              <span aria-hidden="true" className="text-hp-muted">
                ·
              </span>
              <span>{WORK_TYPES[d.workType].label}</span>
              {m.state === "submitted" || m.state === "approved" ? (
                m.submittedAt ? (
                  <>
                    <span aria-hidden="true" className="text-hp-muted">
                      ·
                    </span>
                    <span className="tabular-nums">Submitted {formatDate(m.submittedAt, now)}</span>
                  </>
                ) : null
              ) : m.due && m.state !== "released" ? (
                <>
                  <span aria-hidden="true" className="text-hp-muted">
                    ·
                  </span>
                  <span className="tabular-nums">Due {formatDue(m.due, now)}</span>
                </>
              ) : null}
            </p>
            <ul className="m-0 mt-1 flex min-w-0 list-none flex-wrap items-center gap-x-5 gap-y-2 p-0">
              {people.map(({ u, role }) =>
                u ? (
                  <li className="flex min-w-0 items-center gap-2" key={role}>
                    <Avatar name={u.name} size={28} src={u.avatar} />
                    <span className="min-w-0 text-[13px] leading-4">
                      <span className="block truncate font-medium text-hp-ink">{u.name}</span>
                      <span className="block text-hp-muted">
                        {role}
                        {u.id === d.milestone.disputedBy ? " · raised the dispute" : ""}
                      </span>
                    </span>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
          <div className="grid justify-items-end gap-1 text-right max-tablet:justify-items-start max-tablet:text-left">
            <Money amount={m.amount} className="font-display text-[32px] leading-10 font-normal tracking-[-0.03em] text-(--u-ink) max-tablet:text-[26px] max-tablet:leading-8" />
            <span className="text-[13px] leading-5 text-hp-muted tabular-nums">{moneyLine(d)}</span>
          </div>
        </div>
      </header>

      {m.disputed ? <DisputeBanner d={d} /> : null}

      <Card className="p-4" variant="flat">
        <h2 className="sr-only">Progress</h2>
        <Stepper className="max-tablet:hidden" current={current} label="Milestone progress" steps={steps} />
        <Stepper className="tablet:hidden" current={current} label="Milestone progress" steps={steps} variant="vertical" />
      </Card>
    </div>
  );
}

function DisputeBanner({ d }: { d: MilestoneDetail }) {
  const m = d.milestone;
  const by = m.disputedBy === d.client?.id ? d.client : m.disputedBy === d.freelancer?.id ? d.freelancer : null;
  const mine = by && (d.side === "client" ? by.id === d.client?.id : by.id === d.freelancer?.id);
  return (
    <section
      aria-labelledby="dispute-title"
      className="grid gap-3 rounded-[16px] border border-destructive bg-(--u-card) p-4 animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none"
      role="region"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-destructive/10 text-destructive-foreground">
          <SnowflakeIcon className="size-4.5" />
        </span>
        <div className="grid min-w-0 gap-1">
          <h2 className="m-0 text-[15px] leading-5 font-semibold text-(--u-ink)" id="dispute-title">
            Escrow frozen by a dispute
          </h2>
          <p className="m-0 text-[14px] leading-5 text-hp-body">
            {mine ? "You" : (by?.name ?? "Someone")} raised it{m.disputedAt ? ` on ${formatDateTime(m.disputedAt)}` : ""}
            {m.disputeNote ? `: “${m.disputeNote}”` : "."}
          </p>
        </div>
      </div>
    </section>
  );
}
