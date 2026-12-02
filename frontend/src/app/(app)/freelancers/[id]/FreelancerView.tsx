"use client";

// /freelancers/[id] (client): one freelancer from the client's side, the mirror of
// /clients/[id]. Who they are (work type, place, solo or agency with the team's faces, PSEB
// status), what you've paid them and what's locked for them, every contract with its
// milestones, what they deliver and how it's protected, their tax treatment (informational:
// it never changes what you pay) and the shared activity log.
import Link from "next/link";
import { use, useState } from "react";
import { Avatar, AvatarStack } from "@/components/app/Avatar";
import { Button } from "@/components/app/Button";
import { Card, Panel } from "@/components/app/Card";
import { formatOnTime, useOnTime } from "@/components/app/client/data";
import {
  PsebStatus,
  placeOf,
  teamOf,
  workOf,
} from "@/components/app/client/freelancerInfo";
import { MapPinIcon } from "@/components/app/client/icons";
import { StatCard } from "@/components/app/client/StatCard";
import { ErrorState } from "@/components/app/EmptyState";
import {
  ChevronLeftIcon,
  LockIcon,
  UnlockIcon,
  UploadIcon,
} from "@/components/app/icons";
import { Money } from "@/components/app/Money";
import { StatusText } from "@/components/app/StatusText";
import {
  INCOME_TYPE_LABEL,
  TAX_RATES,
  WORK_TYPES,
} from "@/lib/milepay/constants";
import {
  formatDate,
  formatDateTime,
  formatDue,
  formatNumber,
  formatPKR,
  formatRate,
  formatRelative,
} from "@/lib/milepay/format";
import { useCounterparty, useNow, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import type { Contract, Milestone } from "@/lib/milepay/types";

const TIMELINE_STEP = 10;

function ContractBlock({
  contract,
  milestones,
  now,
}: {
  contract: Contract;
  milestones: Milestone[];
  now: number;
}) {
  const total = milestones.reduce((s, m) => s + m.amount, 0);
  const paid = milestones
    .filter((m) => m.state === "released")
    .reduce((s, m) => s + m.amount, 0);
  return (
    <section
      aria-labelledby={`contract-${contract.id}`}
      className="grid gap-3 border-b border-hp-line pb-5 last:border-b-0 last:pb-0"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h3
            className="m-0 text-[15px] leading-6 font-semibold text-hp-ink"
            id={`contract-${contract.id}`}
          >
            <span className="text-hp-muted tabular-nums">#{contract.no}</span>{" "}
            {contract.title}
          </h3>
          <p className="m-0 text-[13px] leading-5 text-hp-muted">
            {WORK_TYPES[contract.workType].label} · {contract.revisions}{" "}
            revision{contract.revisions === 1 ? "" : "s"} included per milestone
            · {INCOME_TYPE_LABEL[contract.type]} · started{" "}
            {formatDate(contract.createdAt, now)}
          </p>
        </div>
        <p className="m-0 text-right text-[13px] leading-5 text-hp-muted">
          {contract.status === "pending" ? (
            <StatusText label={contract.createdBy === contract.client ? "Waiting for the freelancer to accept" : "Needs your acceptance"} state="pending" />
          ) : (
            <>
              <Money amount={paid} className="font-medium text-hp-ink" /> of{" "}
              <Money amount={total} /> paid
            </>
          )}
        </p>
      </div>
      <ul className="m-0 grid list-none gap-1 p-0">
        {milestones.map((m) => (
          <li key={m.id}>
            <Link
              className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-[10px] px-2 py-2 no-underline transition-colors duration-150 hover:bg-foreground/4 focus-visible:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-tablet:grid-cols-[2rem_minmax(0,1fr)_auto]"
              href={routes.milestone(m.id)}
            >
              <span className="text-[13px] leading-5 text-hp-muted tabular-nums">
                M{m.n}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[14px] leading-5 font-medium text-hp-ink">
                  {m.title}
                </span>
                <span className="block truncate text-[12px] leading-4 text-hp-muted tabular-nums">
                  {m.state === "released"
                    ? `Paid ${formatDate(m.releasedAt, now)}`
                    : (m.state === "submitted" || m.state === "approved") && m.submittedAt
                      ? `Submitted ${formatDate(m.submittedAt, now)}`
                      : m.due
                      ? `Due ${formatDue(m.due, now)}`
                      : "No due date"}
                  {m.rev
                    ? ` · ${m.rev} revision${m.rev === 1 ? "" : "s"} used`
                    : ""}
                </span>
              </span>
              <span className="max-tablet:col-start-2 max-tablet:row-start-2">
                <StatusText
                  disputed={m.disputed}
                  state={contract.status === "pending" ? "pending" : m.state}
                />
              </span>
              <Money
                amount={m.amount}
                className="text-right text-[14px] leading-5 font-medium text-hp-ink"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FreelancerView({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user: me } = useSession();
  const detail = useCounterparty(id);
  const onTime = useOnTime();
  const now = useNow();
  const [shown, setShown] = useState(TIMELINE_STEP);

  if (!me) return null;
  if (!detail)
    return (
      <ErrorState
        action={<Button href={routes.freelancers}>All freelancers</Button>}
        body="It doesn't exist, or you don't work with this freelancer (404: not visible to you)."
        title="Freelancer not found"
      />
    );

  const u = detail.user;
  const work = u.workType ? WORK_TYPES[u.workType] : null;
  const ot = onTime[u.id];
  const team = u.team ?? [];
  const types = detail.incomeTypes;
  const openReview = detail.contractDetails.flatMap((d) =>
    d.milestones.filter(
      (m) =>
        m.state === "submitted" &&
        !m.disputed &&
        d.contract.status === "active",
    ),
  );

  return (
    <div className="grid grid-cols-1 gap-6">
      <Link
        className="-ml-1 inline-flex w-fit items-center gap-1 rounded-md px-1 text-[13px] leading-5 text-hp-muted no-underline transition-colors duration-150 hover:text-hp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        href={routes.freelancers}
      >
        <ChevronLeftIcon className="size-3.5" />
        Freelancers
      </Link>

      {/* identity */}
      <Card variant="flat" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-5 p-6 max-desktop:grid-cols-[auto_minmax(0,1fr)] max-tablet:grid-cols-1 max-tablet:p-5">
        <Avatar
          className="max-tablet:size-16!"
          name={u.name}
          size={88}
          src={u.avatar}
        />
        <div className="grid min-w-0 gap-1.5">
          <h1 className="m-0 font-display text-[32px] leading-[1.2] font-normal tracking-[-0.03em] text-(--u-ink) max-tablet:text-[28px]">
            {u.name}
          </h1>
          <p className="m-0 text-[15px] leading-6 text-hp-body">
            {workOf(u)} · {teamOf(u)}
            {u.contact && team.length <= 1
              ? ` · ${u.contact.name}, ${u.contact.title}`
              : ""}
          </p>
          <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-[13px] leading-5 text-hp-body">
              <MapPinIcon
                aria-hidden="true"
                className="size-3.5 text-hp-muted"
                strokeWidth={2.25}
              />
              {placeOf(u)}
            </span>
            <PsebStatus detail user={u} />
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 max-desktop:col-span-2 max-tablet:col-span-1">
          {team.length > 1 ? (
            <div className="flex items-center gap-3">
              <AvatarStack>
                {team.map((p) => (
                  <Avatar
                    key={p.name}
                    label={`${p.name}, ${p.title}`}
                    name={p.name}
                    ring
                    size={36}
                    src={p.avatar}
                  />
                ))}
              </AvatarStack>
              <span className="text-[13px] leading-5 text-hp-muted">
                Team: {team.map((p) => p.name.split(" ")[0]).join(", ")}
              </span>
            </div>
          ) : null}
          {openReview[0] ? (
            <Button href={routes.milestone(openReview[0].id)} tone="dark">
              Review{" "}
              {openReview.length === 1
                ? "delivery"
                : `${openReview.length} deliveries`}
            </Button>
          ) : null}
        </div>
      </Card>

      <div className="grid grid-cols-4 gap-4 max-desktop:grid-cols-2 max-tablet:grid-cols-1">
        <StatCard
          label="Paid to them"
          note={`${detail.milestones - detail.openMilestones} milestones released`}
          value={<Money amount={detail.released} />}
        />
        <StatCard
          label="In escrow"
          note={
            detail.unfunded
              ? `Plus ${formatPKR(detail.unfunded)} waiting for your lock`
              : "Released only when you approve"
          }
          value={<Money amount={detail.inEscrow} />}
        />
        <StatCard
          label="Contracts"
          note={`${detail.activeContracts} active${detail.pendingContracts ? ` · ${detail.pendingContracts} pending` : ""} · ${detail.milestones} milestones`}
          value={formatNumber(detail.contracts.length)}
        />
        <StatCard
          label="Delivered on time"
          note={
            ot?.total
              ? `${ot.onTime} of ${ot.total} by the due date`
              : "No deliveries with a due date yet"
          }
          value={formatOnTime(ot)}
        />
      </div>

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start gap-4 max-desktop:grid-cols-1">
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <Panel
            id="contracts"
            title="Contracts"
          >
            <div className="grid grid-cols-1 gap-5">
              {[...detail.contractDetails]
                .sort((a, b) =>
                  b.contract.createdAt.localeCompare(a.contract.createdAt),
                )
                .map((d) => (
                  <ContractBlock
                    contract={d.contract}
                    key={d.contract.id}
                    milestones={d.milestones}
                    now={now}
                  />
                ))}
            </div>
          </Panel>

          <Panel
            id="activity"
            title="Activity"
          >
            <ol className="m-0 grid list-none p-0">
              {detail.timeline.slice(0, shown).map((t) => (
                <li
                  className="relative grid grid-cols-[20px_minmax(0,1fr)_auto] gap-3 pb-4 last:pb-0"
                  key={t.entry.id}
                >
                  <span
                    aria-hidden="true"
                    className="relative flex justify-center"
                  >
                    <span className="mt-1.5 size-2 rounded-full bg-hp-ink/30 [li:first-child_&]:bg-hp-accent" />
                    <span className="absolute top-4 bottom-[-12px] w-px bg-hp-line [li:last-child_&]:hidden" />
                  </span>
                  <span className="min-w-0">
                    <Link
                      className="block text-[14px] leading-5 font-medium text-hp-ink no-underline outline-none hover:underline focus-visible:underline"
                      href={t.href}
                    >
                      {t.title}
                    </Link>
                    {t.detail ? (
                      <span className="block text-[13px] leading-5 text-hp-muted">
                        {t.detail}
                      </span>
                    ) : null}
                  </span>
                  <time
                    className="text-[12px] leading-5 whitespace-nowrap text-hp-muted tabular-nums"
                    dateTime={t.entry.at}
                    title={formatDateTime(t.entry.at)}
                  >
                    {formatRelative(t.entry.at, now)}
                  </time>
                </li>
              ))}
            </ol>
            {detail.timeline.length > shown ? (
              <div className="pt-4">
                <Button
                  onClick={() => setShown((n) => n + TIMELINE_STEP)}
                  size="sm"
                  tone="ghost"
                >
                  Show older ({detail.timeline.length - shown})
                </Button>
              </div>
            ) : null}
          </Panel>
        </div>

        <div className="grid min-w-0 gap-4 max-desktop:grid-cols-2 max-tablet:grid-cols-1">
          {work ? (
            <Panel
              id="deliver"
              title="What they deliver"
            >
              <dl className="m-0 grid gap-3">
                {[
                  { Icon: UploadIcon, k: "They submit", v: work.submitted },
                  { Icon: LockIcon, k: "Before you approve", v: work.preview.replace("unpaid", "not approved yet") },
                  {
                    Icon: UnlockIcon,
                    k: "Unlocks on release",
                    v: work.unlocks,
                  },
                ].map(({ Icon, k, v }) => (
                  <div
                    className="grid grid-cols-[16px_minmax(0,1fr)] gap-x-3"
                    key={k}
                  >
                    <Icon
                      aria-hidden="true"
                      className="mt-0.5 size-4 text-hp-muted"
                      strokeWidth={2.25}
                    />
                    <dt className="text-[13px] leading-5 text-hp-muted">{k}</dt>
                    <dd className="col-start-2 m-0 text-[14px] leading-5 text-hp-ink">
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
          ) : null}

          <Panel
            id="tax"
            title="Their tax"
          >
            <ul className="m-0 grid list-none gap-3 p-0">
              {types.map((t) => (
                <li className="grid gap-0.5" key={t}>
                  <span className="text-[14px] leading-5 font-medium text-hp-ink">
                    {INCOME_TYPE_LABEL[t]}
                  </span>
                  <span className="text-[13px] leading-5 text-hp-body">
                    {TAX_RATES[t]
                      .map((r) => `${r.label} ${formatRate(r.rate)}`)
                      .join(" + ")}
                  </span>
                </li>
              ))}
            </ul>
            <p className="m-0 mt-3 text-[12px] leading-4 text-hp-muted">
              Informational for you. Example rates are set by the admin until
              verified.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
