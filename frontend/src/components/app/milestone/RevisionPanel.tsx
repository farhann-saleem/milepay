"use client";

// The revision meter and the change requests that came out of the scope check. A revision
// note that asks for new work (or arrives with no revisions left) becomes a paid change
// request: the freelancer quotes it (a new draft milestone), the client accepts by funding it
// or declines it. All through the engine.
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPKR, toDateInput } from "@/lib/milepay/format";
import { useMilestone, useNow } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import type { MilestoneDetail } from "@/lib/milepay/selectors";
import { actions } from "@/lib/milepay/store";
import type { ApiResult, ChangeRequest } from "@/lib/milepay/types";
import { Button } from "../Button";
import { Panel } from "../Card";
import { Field, Input } from "../Field";
import { ArrowUpRightIcon, CircleCheckIcon, DashedCircleIcon, LockIcon, XIcon } from "../icons";
import { ApiNotice } from "./protect";

export function RevisionPanel({ d }: { d: MilestoneDetail }) {
  const { used, included, left } = d.revisions;
  const crs = [...d.changeRequests].reverse();
  const slots = Math.max(included, used, 1);
  return (
    <Panel
      bodyClassName="grid gap-4"
      id="revisions"
      title="Revisions"
    >
      <div className="grid gap-2">
        <p className="m-0 flex items-baseline justify-between gap-3">
          <span className="font-display text-[24px] leading-8 font-semibold text-hp-ink tabular-nums">
            {used} <span className="text-[15px] font-normal text-hp-muted">of {included} used</span>
          </span>
          <span className={cn("text-[13px] leading-5 font-medium tabular-nums", left === 0 ? "text-hp-ink" : "text-hp-muted")}>{left} left</span>
        </p>
        <div
          aria-label="Revisions used"
          aria-valuemax={included}
          aria-valuemin={0}
          aria-valuenow={used}
          aria-valuetext={`${used} of ${included} revisions used`}
          className="grid gap-1"
          role="meter"
          style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: slots }, (_, i) => (
            <span
              className={cn(
                "h-2 rounded-[3px] transition-colors duration-300 ease-hp motion-reduce:transition-none",
                i < used ? "bg-(--u-blue)" : i < included ? "bg-(--u-line)" : "bg-(--u-plate)",
              )}
              key={i}
            />
          ))}
        </div>
        <p className="m-0 text-[13px] leading-5 text-hp-muted">New work is quoted separately.</p>
      </div>

      <div className="grid gap-2">
        <p className="m-0 text-[14px] leading-5 font-medium text-hp-ink">
          Change requests <span className="font-normal text-hp-muted tabular-nums">{crs.length}</span>
        </p>
        {crs.length ? (
          <ul className="m-0 grid list-none gap-3 p-0">
            {crs.map((cr) => (
              <ChangeRequestItem cr={cr} d={d} key={`${cr.id}:${cr.status}`} />
            ))}
          </ul>
        ) : (
          <p className="m-0 text-[13px] leading-5 text-hp-muted">None yet.</p>
        )}
      </div>
    </Panel>
  );
}

function ChangeRequestItem({ cr, d }: { cr: ChangeRequest; d: MilestoneDetail }) {
  const [result, setResult] = useState<ApiResult | null>(null);
  const drafted = useMilestone(cr.newMilestone ?? "");
  const client = d.client?.name ?? "the client";
  const freelancer = d.freelancer?.name ?? "the freelancer";

  let status: { icon: typeof LockIcon; text: string; tone: string };
  if (cr.status === "awaiting_quote")
    status = { icon: DashedCircleIcon, text: d.side === "freelancer" ? "Needs your quote" : `Waiting for ${freelancer} to quote`, tone: d.side === "freelancer" ? "text-hp-ink" : "text-hp-muted" };
  else if (cr.status === "declined") status = { icon: XIcon, text: "Quote declined", tone: "text-hp-muted" };
  else if (drafted && drafted.milestone.state !== "draft") status = { icon: CircleCheckIcon, text: "Accepted and funded", tone: "text-success-foreground" };
  else status = { icon: LockIcon, text: `Quoted ${formatPKR(cr.amount ?? 0)}`, tone: "text-hp-ink" };
  const Icon = status.icon;

  return (
    <li className="grid gap-3 rounded-[12px] border border-(--u-line) bg-(--u-plate) p-3">
      <div className="grid gap-1">
        <p className="m-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className={cn("inline-flex items-center gap-1.5 text-[13px] leading-5 font-medium", status.tone)}>
            <Icon className="size-3.5 shrink-0" strokeWidth={2.25} />
            {status.text}
          </span>
          <span className="text-[12px] leading-4 text-hp-muted tabular-nums">{formatDateTime(cr.at)}</span>
        </p>
        <p className="m-0 text-[14px] leading-5 text-hp-ink">“{cr.note}”</p>
      </div>

      {cr.status === "awaiting_quote" && d.side === "freelancer" ? <QuoteForm cr={cr} onResult={setResult} /> : null}

      {cr.status === "quoted" && drafted ? (
        <div className="grid gap-2">
          <Link
            className="inline-flex w-fit items-center gap-1 rounded-md text-[13px] leading-5 font-medium text-hp-ink underline decoration-hp-line-2 underline-offset-4 transition-colors hover:decoration-hp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            href={routes.milestone(drafted.milestone.id)}
          >
            M{drafted.milestone.n} · {drafted.milestone.title}
            <ArrowUpRightIcon className="size-3.5" />
          </Link>
          {drafted.milestone.state === "draft" ? (
            d.side === "client" ? (
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setResult(actions.fund(drafted.milestone.id))} size="sm" tone="blue">
                  <LockIcon />
                  Accept and fund {formatPKR(drafted.milestone.amount)}
                </Button>
                <Button onClick={() => setResult(actions.declineChange(cr.id))} size="sm" tone="gray">
                  Decline
                </Button>
              </div>
            ) : (
              <p className="m-0 text-[13px] leading-5 text-hp-muted">Waiting for {client} to fund or decline it.</p>
            )
          ) : null}
        </div>
      ) : null}

      {cr.status === "declined" ? (
        <p className="m-0 text-[13px] leading-5 text-hp-muted tabular-nums">
          {client} declined the {formatPKR(cr.amount ?? 0)} quote{cr.declinedAt ? ` on ${formatDateTime(cr.declinedAt)}` : ""}.
        </p>
      ) : null}
      <ApiNotice result={result} />
    </li>
  );
}

function QuoteForm({ cr, onResult }: { cr: ChangeRequest; onResult: (r: ApiResult) => void }) {
  const now = useNow();
  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState(() => (cr.note.length > 48 ? cr.note.slice(0, 47) + "…" : cr.note));
  const [due, setDue] = useState(() => toDateInput(now + 10 * 86_400_000));
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Math.round(Number(amount.replace(/[,\s]/g, "")));
    if (!(n > 0)) {
      setError("Enter a price above 0");
      return;
    }
    onResult(actions.quoteChange(cr.id, n, { title: title.trim() || undefined, due: due || undefined }));
  };

  return (
    <form className="grid gap-3" noValidate onSubmit={submit}>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 max-tablet:grid-cols-1">
        <Field error={error} label="Price (PKR)">
          {(p) => (
            <Input
              {...p}
              className="tabular-nums"
              inputMode="numeric"
              onChange={(e) => {
                setAmount(e.target.value);
                if (error) setError("");
              }}
              placeholder="40,000"
              value={amount}
            />
          )}
        </Field>
        <Field label="Due">{(p) => <Input {...p} onChange={(e) => setDue(e.target.value)} type="date" value={due} />}</Field>
      </div>
      <Field label="New milestone title">{(p) => <Input {...p} onChange={(e) => setTitle(e.target.value)} value={title} />}</Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" tone="blue" type="submit">
          Send quote
        </Button>
      </div>
    </form>
  );
}
