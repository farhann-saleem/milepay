"use client";

// /freelancers/[id] (client): one freelancer from the client's side, the mirror of
// /clients/[id]. A header card in the people card style (photo with the paid ring, name, work,
// place, PSEB, team faces, then Locked, Paid, On time, To fund), the milestones grouped by
// stage, the contracts, the shared activity log, what they deliver and their tax
// (informational: it never changes what you pay).
import Link from "next/link";
import { use, useState } from "react";
import { Avatar, AvatarStack } from "@/components/app/Avatar";
import { Button } from "@/components/app/Button";
import { Panel } from "@/components/app/Card";
import { formatOnTime, useOnTime } from "@/components/app/client/data";
import { PsebStatus, placeOf } from "@/components/app/client/freelancerInfo";
import { MapPinIcon } from "@/components/app/client/icons";
import { ErrorState } from "@/components/app/EmptyState";
import { LockIcon, UnlockIcon, UploadIcon } from "@/components/app/icons";
import { ContractList } from "@/components/app/kit/ContractList";
import { rowVerb } from "@/components/app/kit/data";
import { paidLabel, paidShare, personLine, usePersonColor } from "@/components/app/kit/people";
import { U_BTN_BLUE_SM } from "@/components/app/kit/PersonCard";
import { BackLink, PersonHeader } from "@/components/app/kit/PersonHeader";
import { StageList } from "@/components/app/kit/StageList";
import { Money } from "@/components/app/Money";
import { cn } from "@/lib/cn";
import { INCOME_TYPE_LABEL, TAX_RATES, WORK_TYPES } from "@/lib/milepay/constants";
import { formatDateTime, formatRate, formatRelative } from "@/lib/milepay/format";
import { useCounterparty, useMilestoneRows, useNow, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";

const TIMELINE_STEP = 10;

export function FreelancerView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user: me } = useSession();
  const detail = useCounterparty(id);
  const rows = useMilestoneRows({ counterpartyId: id });
  const onTime = useOnTime();
  const colorOf = usePersonColor();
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
  const color = colorOf(u.id);
  const { paid, total, share } = paidShare(detail);
  const next = rows.find((r) => r.needsYou);
  const verb = next ? rowVerb(next.nextStep) : null;

  return (
    <div className="grid grid-cols-1 gap-6">
      <BackLink href={routes.freelancers} label="Freelancers" />

      <PersonHeader
        actions={
          next && verb ? (
            <Link aria-label={`${verb}: ${next.milestone.title}`} className={cn(U_BTN_BLUE_SM, "h-10 rounded-[10px] px-5 text-[14px]")} href={next.href}>
              {verb}
            </Link>
          ) : null
        }
        color={color}
        extra={
          <>
            <span className="inline-flex items-center gap-1.5 text-[13px] leading-5 text-(--u-muted)">
              <MapPinIcon aria-hidden="true" className="size-3.5" strokeWidth={2.25} />
              {placeOf(u)}
            </span>
            <PsebStatus user={u} />
            {team.length > 1 ? (
              <span className="inline-flex items-center gap-2">
                <AvatarStack>
                  {team.map((p) => (
                    <Avatar key={p.name} label={`${p.name}, ${p.title}`} name={p.name} ring size={24} src={p.avatar} />
                  ))}
                </AvatarStack>
                <span className="text-[13px] leading-5 text-(--u-muted)">Team of {team.length}</span>
              </span>
            ) : null}
          </>
        }
        figures={[
          { label: "Locked", value: <Money amount={detail.inEscrow} />, tone: detail.inEscrow ? "ink" : "muted" },
          { label: "Paid", value: <Money amount={detail.released} />, tone: detail.released ? "ink" : "muted" },
          { label: "On time", value: formatOnTime(ot), tone: ot?.rate == null ? "muted" : "ink" },
          { label: "To fund", value: <Money amount={detail.unfunded} />, tone: detail.unfunded ? "blue" : "muted" },
        ]}
        line={personLine(u, u.workType ?? detail.contracts[0]?.workType)}
        ringLabel={paidLabel(paid, total)}
        share={share}
        user={u}
      />

      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6 max-desktop:grid-cols-1">
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <StageList now={now} paidLimit={5} rows={rows} showPerson={false} />
          <section aria-labelledby="contracts-title" className="grid gap-2.5">
            <h2 className="m-0 text-[15px] leading-5 font-semibold text-(--u-ink)" id="contracts-title">
              Contracts
            </h2>
            <ContractList color={color} details={detail.contractDetails} meId={me.id} now={now} />
          </section>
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
