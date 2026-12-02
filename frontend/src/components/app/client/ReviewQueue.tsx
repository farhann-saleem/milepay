"use client";

// The client's review queue: every submission waiting for them, with its protected preview and
// the three decisions inline. Approve & release asks for one inline confirmation, then the
// engine approves and the system releases (the watermark lifts and the money moves out of
// escrow on screen). Request revision and Dispute open a short inline form. Every engine answer
// is shown, errors with their status code (403/409/423), and the card stays until dismissed even
// when the milestone has left the queue.
import { WORK_COPY } from "../kit/workCopy";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { deliverableLabel, isNewScope } from "@/lib/milepay/engine";
import {
  formatDate,
  formatPKR,
} from "@/lib/milepay/format";
import { useMilePaySelector, useNow } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { actions } from "@/lib/milepay/store";
import { taxFor } from "@/lib/milepay/tax";
import type { ApiResult, TaxBreakdown } from "@/lib/milepay/types";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { EmptyState } from "../EmptyState";
import { Field, Textarea } from "../Field";
import { CircleCheckIcon, LockIcon, SnowflakeIcon, UnlockIcon } from "../icons";
import { Money } from "../Money";
import { receiptNo, useReviewQueue, type ReviewItem } from "./data";
import { DeliverablePreview, PreviewCaption } from "./DeliverablePreview";
import { ApiMessage, useEngineCall } from "./engineCall";
import { RotateIcon } from "./icons";

type Outcome =
  | { kind: "released"; tax: TaxBreakdown }
  | { kind: "revision"; status: number; note: string }
  | { kind: "change_request"; note: string; reason: string }
  | { kind: "disputed"; note: string }
  | { kind: "error"; status: number; note: string; action: string };

type Mode = "confirm" | "revision" | "dispute" | null;

const EASE = [0.19, 1, 0.22, 1] as const;

/** Count from 0 to `to` over ~700ms (instantly with reduced motion). */
function useCountUp(to: number, reduced: boolean) {
  const [value, setValue] = useState(reduced ? to : 0);
  useEffect(() => {
    if (reduced) {
      setValue(to);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 700);
      setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, reduced]);
  return value;
}

/** The release, drawn: escrow lock opens, the bar runs to the freelancer, the amount counts up. */
function ReleaseCard({
  item,
  tax,
  onDismiss,
}: {
  item: ReviewItem;
  tax: TaxBreakdown;
  onDismiss: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const amount = useCountUp(item.milestone.amount, reduced);
  const name = item.freelancer?.name ?? "the freelancer";
  const entry = useMilePaySelector(
    (s) =>
      s.db.taxRecords.find((r) => r.milestone === item.milestone.id)?.entry,
    [item.milestone.id],
  );
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-3 rounded-[14px] border border-(--u-line) bg-(--u-plate) p-4"
      initial={reduced ? false : { opacity: 0, y: 8 }}
      role="status"
      transition={{ duration: 0.45, ease: EASE }}
    >
      <div aria-hidden="true" className="flex items-center gap-3">
        <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-hp-raised text-hp-ink shadow-hp-raised">
          <motion.span
            animate={{ opacity: 0, scale: 0.6 }}
            className="absolute"
            initial={reduced ? false : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, delay: 0.1 }}
          >
            <LockIcon className="size-4" strokeWidth={2.25} />
          </motion.span>
          <motion.span
            animate={{ opacity: 1, scale: 1 }}
            className="absolute text-success-foreground"
            initial={reduced ? false : { opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.3, delay: 0.25, ease: EASE }}
          >
            <UnlockIcon className="size-4" strokeWidth={2.25} />
          </motion.span>
        </span>
        <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-hp-line">
          <motion.span
            animate={{ scaleX: 1 }}
            className="absolute inset-0 origin-left rounded-full bg-success-foreground"
            initial={reduced ? false : { scaleX: 0 }}
            transition={{ duration: 0.9, delay: 0.3, ease: EASE }}
          />
        </span>
        <motion.span
          animate={{ scale: 1 }}
          initial={reduced ? false : { scale: 0.85 }}
          transition={{ duration: 0.4, delay: 1.1, ease: EASE }}
        >
          <Avatar name={name} ring size={36} src={item.freelancer?.avatar} />
        </motion.span>
      </div>
      <div className="grid grid-cols-1 gap-1">
        <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-[15px] leading-6 font-medium text-hp-ink">
          <CircleCheckIcon
            aria-hidden="true"
            className="size-4 shrink-0 self-center text-success-foreground"
            strokeWidth={2.25}
          />
          <span className="font-display text-[20px] font-semibold tabular-nums">
            {formatPKR(amount)}
          </span>
          <span>released to {name}</span>
        </p>
        <p className="m-0 text-[13px] leading-5 text-hp-body">
          {name} gets <Money amount={tax.net} /> after{" "}
          <Money amount={tax.tax} /> tax.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          href={
            entry ? `${routes.payments}#${receiptNo(entry)}` : routes.payments
          }
          onClick={(e: React.MouseEvent) => {
            // Already on /payments: set the hash natively so the page opens the receipt.
            if (entry && window.location.pathname === routes.payments) {
              e.preventDefault();
              window.location.hash = receiptNo(entry);
            }
          }}
          size="sm"
          tone="gray"
        >
          View receipt
        </Button>
        <Button
          href={routes.milestone(item.milestone.id)}
          size="sm"
          tone="ghost"
        >
          Open unlocked original
        </Button>
        <Button className="ml-auto" onClick={onDismiss} size="sm" tone="ghost">
          Done
        </Button>
      </div>
    </motion.div>
  );
}

/** Revisions used out of included, as segments + text. */
function RevisionMeter({ used, included }: { used: number; included: number }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] leading-5 text-hp-body">
      <span aria-hidden="true" className="flex gap-0.5">
        {Array.from({ length: Math.max(included, 1) }, (_, i) => (
          <span
            className={cn(
              "h-1.5 w-3.5 rounded-full",
              i < used ? "bg-hp-ink" : "bg-hp-line",
            )}
            key={i}
          />
        ))}
      </span>
      <span className="tabular-nums">
        {included === 0
          ? "No revisions included"
          : `${used} of ${included} revisions used`}
      </span>
    </span>
  );
}

/** An inline region that opens with a height transition (grid 0fr → 1fr). */
function Reveal({
  open,
  children,
}: {
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden={!open}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-hp motion-reduce:transition-none",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
      )}
      inert={!open}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

function ReviewCard({
  item,
  outcome,
  setOutcome,
}: {
  item: ReviewItem;
  outcome: Outcome | undefined;
  setOutcome: (o: Outcome | undefined) => void;
}) {
  const now = useNow();
  const formId = useId();
  const { pending, run } = useEngineCall();
  const [mode, setMode] = useState<Mode>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { milestone: m, contract: c, freelancer } = item;
  const name = freelancer?.name ?? "the freelancer";
  const released = outcome?.kind === "released";
  const settled = released || outcome?.kind === "revision";
  const tax = taxFor(c.type, m.amount);

  const open = (next: Mode) => {
    setMode((cur) => (cur === next ? null : next));
    setNote("");
    setError(null);
  };

  const handle = (
    action: string,
    r: ApiResult | null,
    ok: (r: ApiResult) => Outcome,
  ) => {
    if (!r) return;
    setMode(null);
    setOutcome(
      r.ok ? ok(r) : { kind: "error", status: r.status, note: r.note, action },
    );
  };

  const approve = async () =>
    handle(
      "approve",
      await run("approve", () => actions.approve(m.id)),
      (r) => ({ kind: "released", tax: (r.data as TaxBreakdown) ?? tax }),
    );

  const revise = async () => {
    if (!note.trim())
      return setError(
        "Say what should change, so the freelancer knows what to fix.",
      );
    const text = note.trim();
    handle(
      "revision",
      await run("revision", () => actions.requestRevision(m.id, text)),
      (r) =>
        r.status === 202
          ? { kind: "change_request", note: r.note, reason: r.code }
          : { kind: "revision", status: r.status, note: r.note },
    );
  };

  const dispute = async () => {
    if (note.trim().length < 8)
      return setError(
        "Describe the problem in a sentence (8 characters or more).",
      );
    const text = note.trim();
    handle(
      "dispute",
      await run("dispute", () => actions.dispute(m.id, text)),
      () => ({ kind: "disputed", note: text }),
    );
  };

  const willBePaid = item.revisions.left === 0 || isNewScope(note);
  const submitted = m.submittedAt ? formatDate(m.submittedAt, now) : "";
  const file = deliverableLabel(m.deliverable);

  return (
    <article
      aria-labelledby={`${formId}-title`}
      className="grid grid-cols-[minmax(0,208px)_minmax(0,1fr)] gap-5 border-b border-(--u-line) py-5 first:pt-1 last:border-b-0 last:pb-0 max-tablet:grid-cols-1 max-tablet:gap-4"
    >
      <div className="grid content-start gap-2">
        <DeliverablePreview
          deliverable={m.deliverable}
          locked={!released}
          workType={c.workType}
        />
        <PreviewCaption locked={!released} workType={c.workType} />
      </div>

      <div className="grid min-w-0 content-start gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="m-0 flex min-w-0 items-center gap-2 text-[13px] leading-5 text-hp-muted">
              <Avatar name={name} size={20} src={freelancer?.avatar} />
              <Link
                className="truncate font-medium text-hp-body no-underline outline-none hover:underline focus-visible:underline"
                href={
                  freelancer
                    ? routes.freelancer(freelancer.id)
                    : routes.freelancers
                }
              >
                {name}
              </Link>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 tabular-nums">#{c.no}</span>
            </p>
            <h3
              className="m-0 mt-1 text-[16px] leading-6 font-semibold text-hp-ink"
              id={`${formId}-title`}
            >
              <Link
                className="text-hp-ink no-underline outline-none hover:underline focus-visible:underline"
                href={routes.milestone(m.id)}
              >
                {m.title}
              </Link>
            </h3>
          </div>
          <p className="m-0 shrink-0 text-right">
            <Money
              amount={m.amount}
              className="block font-display text-[18px] leading-6 font-semibold text-hp-ink"
            />
            <span className="text-[12px] leading-4 text-hp-muted">
              {released ? "released" : "locked in escrow"}
            </span>
          </p>
        </div>

        <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px] leading-5">
          <dt className="text-hp-muted">Submitted</dt>
          <dd className="m-0 min-w-0 truncate text-hp-body">
            {[
              submitted && `${submitted}`,
              m.version ? `version ${m.version}` : "",
              file,
            ]
              .filter(Boolean)
              .join(" · ")}
          </dd>
          <dt className="text-hp-muted">Revisions</dt>
          <dd className="m-0">
            <RevisionMeter
              included={item.revisions.included}
              used={item.revisions.used}
            />
          </dd>
        </dl>

        {item.frozen && outcome?.kind !== "disputed" ? (
          <ApiMessage title="Dispute open · waiting for admin" tone="frozen">
            {m.disputeNote ? `“${m.disputeNote}” ` : ""}
            <Link
              className="font-medium text-hp-ink underline-offset-2 hover:underline"
              href={routes.milestone(m.id)}
            >
              View
            </Link>
          </ApiMessage>
        ) : null}

        {item.changeRequest && !item.frozen ? (
          <p className="m-0 text-[13px] leading-5 text-hp-body">
            Change request waiting for {name}&apos;s quote.
          </p>
        ) : null}

        {/* outcome */}
        {outcome?.kind === "released" ? (
          <ReleaseCard
            item={item}
            onDismiss={() => setOutcome(undefined)}
            tax={outcome.tax}
          />
        ) : null}
        {outcome?.kind === "revision" ? (
          <ApiMessage
            action={
              <Button
                onClick={() => setOutcome(undefined)}
                size="sm"
                tone="ghost"
              >
                Done
              </Button>
            }
            title={`${outcome.note} sent to ${name}`}
            tone="success"
          >
            The money stays locked until you approve a new version.
          </ApiMessage>
        ) : null}
        {outcome?.kind === "change_request" ? (
          <ApiMessage
            action={
              <Button
                onClick={() => setOutcome(undefined)}
                size="sm"
                tone="ghost"
              >
                Done
              </Button>
            }
            title={outcome.note}
            tone="info"
          >
            {name} quotes it as a new milestone first.
          </ApiMessage>
        ) : null}
        {outcome?.kind === "disputed" ? (
          <ApiMessage
            action={
              <Button
                onClick={() => setOutcome(undefined)}
                size="sm"
                tone="ghost"
              >
                Done
              </Button>
            }
            title="Dispute raised: escrow frozen"
            tone="frozen"
          >
            Waiting for an admin to resolve it.
          </ApiMessage>
        ) : null}
        {outcome?.kind === "error" ? (
          <ApiMessage
            action={
              <Button
                onClick={() => setOutcome(undefined)}
                size="sm"
                tone="ghost"
              >
                Dismiss
              </Button>
            }
            status={outcome.status}
            title={outcome.note}
            tone="error"
          >
            Nothing changed.
          </ApiMessage>
        ) : null}

        {/* decisions */}
        {!settled && !item.frozen ? (
          <div className="grid">
            <div
              aria-label={`Decide on ${m.title}`}
              className="flex flex-wrap items-center gap-2"
              role="group"
            >
              <Button
                aria-expanded={mode === "confirm"}
                disabled={!!pending}
                onClick={() => open("confirm")}
                tone="blue"
              >
                <CircleCheckIcon />
                Approve &amp; release
              </Button>
              <Button
                aria-expanded={mode === "revision"}
                disabled={!!pending}
                onClick={() => open("revision")}
                tone="gray"
              >
                <RotateIcon />
                Request revision
              </Button>
              <Button
                aria-expanded={mode === "dispute"}
                disabled={!!pending}
                onClick={() => open("dispute")}
                tone="danger"
              >
                <SnowflakeIcon />
                Dispute
              </Button>
            </div>

            <Reveal open={mode === "confirm"}>
              <div className="mt-3 grid gap-3 rounded-[14px] border border-(--u-line) bg-(--u-plate) p-4">
                <p className="m-0 text-[14px] leading-5 text-hp-ink">
                  Release <Money amount={m.amount} className="font-semibold" />{" "}
                  to {name} now? This can&apos;t be undone.
                </p>
                <p className="m-0 text-[13px] leading-5 text-hp-muted">
                  Nothing more is charged. {name} gets {formatPKR(tax.net)} after{" "}
                  {formatPKR(tax.tax)} tax.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    loading={pending === "approve"}
                    onClick={approve}
                    tone="blue"
                  >
                    Release {formatPKR(m.amount)}
                  </Button>
                  <Button
                    disabled={pending === "approve"}
                    onClick={() => setMode(null)}
                    tone="ghost"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </Reveal>

            <Reveal open={mode === "revision"}>
              <div className="mt-3 grid gap-3 rounded-[14px] border border-(--u-line) bg-(--u-plate) p-4">
                <Field
                  error={mode === "revision" ? error : null}
                  hint={
                    willBePaid
                      ? item.revisions.left === 0
                        ? "No revisions left: the freelancer quotes it as a change request."
                        : "Sounds like new work: the freelancer quotes it as a change request."
                      : `Revision ${item.revisions.used + 1} of ${item.revisions.included}.`
                  }
                  label="What should change?"
                >
                  {(p) => (
                    <Textarea
                      {...p}
                      maxLength={300}
                      onChange={(e) => {
                        setNote(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder={`e.g. ${WORK_COPY[c.workType].fix}`}
                      rows={3}
                      value={mode === "revision" ? note : ""}
                    />
                  )}
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button
                    loading={pending === "revision"}
                    onClick={revise}
                    tone="blue"
                  >
                    {willBePaid ? "Send as change request" : "Send revision"}
                  </Button>
                  <Button
                    disabled={pending === "revision"}
                    onClick={() => setMode(null)}
                    tone="ghost"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </Reveal>

            <Reveal open={mode === "dispute"}>
              <div className="mt-3 grid gap-3 rounded-[14px] border border-(--u-line) bg-(--u-plate) p-4">
                <Field
                  error={mode === "dispute" ? error : null}
                  hint={`Freezes the ${formatPKR(m.amount)} until an admin resolves it.`}
                  label="What went wrong?"
                >
                  {(p) => (
                    <Textarea
                      {...p}
                      maxLength={200}
                      onChange={(e) => {
                        setNote(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="e.g. The delivery doesn't match the agreed scope"
                      rows={3}
                      value={mode === "dispute" ? note : ""}
                    />
                  )}
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button
                    loading={pending === "dispute"}
                    onClick={dispute}
                    tone="danger"
                  >
                    Freeze escrow and dispute
                  </Button>
                  <Button
                    disabled={pending === "dispute"}
                    onClick={() => setMode(null)}
                    tone="ghost"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>
        ) : null}
      </div>
    </article>
  );
}

/**
 * The queue. `limit` caps how many cards show (the rest are one link away). Items that left
 * the queue because of an action here stay visible with their outcome until dismissed.
 */
export function ReviewQueue({ limit }: { limit?: number }) {
  const live = useReviewQueue();
  const [outcomes, setOutcomes] = useState<
    Record<string, { outcome: Outcome; item: ReviewItem }>
  >({});
  const [showAll, setShowAll] = useState(false);

  const items = useMemo(() => {
    const ids = new Set(live.map((i) => i.milestone.id));
    const kept = Object.values(outcomes)
      .filter((o) => !ids.has(o.item.milestone.id))
      .map((o) => o.item);
    // Live items carry the newest data; kept ones (released / sent back) keep their last snapshot.
    return [
      ...kept,
      ...live.map((i) =>
        outcomes[i.milestone.id]?.outcome.kind === "released"
          ? outcomes[i.milestone.id]!.item
          : i,
      ),
    ];
  }, [live, outcomes]);

  const visible = showAll || !limit ? items : items.slice(0, limit);

  if (!items.length)
    return (
      <EmptyState
        body="Submitted work shows up here with a protected preview."
        icon={<CircleCheckIcon />}
        title="Nothing waiting for your review"
      />
    );

  return (
    <div className="grid">
      {visible.map((item) => (
        <ReviewCard
          item={item}
          key={item.milestone.id}
          outcome={outcomes[item.milestone.id]?.outcome}
          setOutcome={(o) =>
            setOutcomes((prev) => {
              const next = { ...prev };
              if (o) next[item.milestone.id] = { outcome: o, item };
              else delete next[item.milestone.id];
              return next;
            })
          }
        />
      ))}
      {limit && items.length > limit ? (
        <div className="pt-4">
          <Button onClick={() => setShowAll((v) => !v)} size="sm" tone="ghost">
            {showAll ? "Show fewer" : `Show all ${items.length}`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
