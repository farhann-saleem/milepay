"use client";

// "Needs funding": milestones in Draft that wait for the client to lock the money, plus
// invitations to accept first. Locking asks for one inline confirmation, then calls the engine
// (POST /milestones/:id/fund); the answer is shown above the list, errors with their status.
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatDue, formatPKR } from "@/lib/milepay/format";
import { useNow } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { actions } from "@/lib/milepay/store";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { EmptyState } from "../EmptyState";
import { DashedCircleIcon, LockIcon } from "../icons";
import { Money } from "../Money";
import { useFundingQueue, type FundingItem } from "./data";
import { ApiMessage, useEngineCall, type MessageTone } from "./engineCall";

type Message = {
  tone: MessageTone;
  title: string;
  body?: string;
  status?: number;
};

function Row({
  item,
  confirming,
  onConfirm,
  onCancel,
  onAsk,
  pending,
  onAccept,
}: {
  item: FundingItem;
  confirming: boolean;
  pending: string | null;
  onAsk: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  onAccept: () => void;
}) {
  const now = useNow();
  const m = item.milestones[0];
  const name = item.freelancer?.name ?? "Freelancer";
  const invitation =
    item.kind === "accept" || item.kind === "awaiting_acceptance";
  const title = invitation
    ? `Contract #${item.contract.no}: ${item.contract.title}`
    : (m?.title ?? "");
  const meta = invitation
    ? `${item.milestones.length} milestone${item.milestones.length === 1 ? "" : "s"} · ${item.kind === "accept" ? "needs your acceptance" : `waiting for ${name} to accept`}`
    : item.kind === "fund_change"
      ? `Paid change request${item.changeRequest ? `: “${item.changeRequest.note}”` : ""}`
      : `#${item.contract.no}${m?.due ? ` · due ${formatDue(m.due, now)}` : ""}`;
  const busy = pending === item.key;

  return (
    <li className="grid gap-3 py-3.5 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3">
        <Avatar name={name} size={36} src={item.freelancer?.avatar} />
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-[13px] leading-5 text-hp-muted">
            {name}
          </p>
          <Link
            className="block truncate text-[14px] leading-5 font-medium text-hp-ink no-underline outline-none hover:underline focus-visible:underline"
            href={m ? routes.milestone(m.id) : routes.freelancers}
          >
            {title}
          </Link>
          <p className="m-0 line-clamp-2 text-[13px] leading-5 text-hp-muted">
            {meta}
          </p>
        </div>
        <Money
          amount={item.amount}
          className="shrink-0 text-[14px] leading-5 font-semibold text-hp-ink"
        />
      </div>

      {item.kind === "awaiting_acceptance" ? (
        <p className="m-0 flex items-center gap-1.5 pl-12 text-[13px] leading-5 text-hp-muted">
          <DashedCircleIcon
            aria-hidden="true"
            className="size-3.5"
            strokeWidth={2.25}
          />
          Nothing to fund until {name} accepts.
        </p>
      ) : confirming ? (
        <div className="ml-12 grid gap-2.5 rounded-[12px] border border-(--u-line) bg-(--u-plate) p-3 animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none max-tablet:ml-0">
          <p className="m-0 text-[13px] leading-5 text-hp-ink">
            Lock <Money amount={item.amount} className="font-semibold" /> for{" "}
            {name}? It&apos;s released only when you approve.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button loading={busy} onClick={onConfirm} size="sm" tone="blue">
              Lock {formatPKR(item.amount)}
            </Button>
            <Button disabled={busy} onClick={onCancel} size="sm" tone="ghost">
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 pl-12 max-tablet:pl-0">
          {item.kind === "accept" ? (
            <>
              <Button loading={busy} onClick={onAccept} size="sm" tone="blue">
                Accept contract
              </Button>
              {m ? (
                <Button href={routes.milestone(m.id)} size="sm" tone="ghost">
                  Review terms
                </Button>
              ) : null}
            </>
          ) : (
            <Button disabled={!!pending} onClick={onAsk} size="sm" tone="gray">
              <LockIcon />
              Fund
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

export function FundingList({
  className,
  limit = 4,
}: {
  className?: string;
  limit?: number;
}) {
  const items = useFundingQueue();
  const { pending, run } = useEngineCall();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? items : items.slice(0, limit);

  const fund = async (item: FundingItem) => {
    const m = item.milestones[0];
    if (!m) return;
    const r = await run(item.key, () => actions.fund(m.id));
    if (!r) return;
    setConfirming(null);
    setMessage(
      r.ok
        ? {
            tone: "success",
            title: `${formatPKR(m.amount)} locked in escrow`,
            body: `Money is released only when you approve.`,
          }
        : {
            tone: "error",
            title: r.note,
            status: r.status,
            body: "Nothing was locked.",
          },
    );
  };

  const accept = async (item: FundingItem) => {
    const r = await run(item.key, () =>
      actions.acceptContract(item.contract.id),
    );
    if (!r) return;
    setMessage(
      r.ok
        ? {
            tone: "success",
            title: `Contract #${item.contract.no} accepted`,
            body: "Fund the first milestone so the work can start.",
          }
        : {
            tone: "error",
            title: r.note,
            status: r.status,
            body: "The contract is unchanged.",
          },
    );
  };

  return (
    <div className={cn("grid gap-4", className)}>
      {message ? (
        <ApiMessage
          action={
            <Button onClick={() => setMessage(null)} size="sm" tone="ghost">
              Dismiss
            </Button>
          }
          status={message.status}
          title={message.title}
          tone={message.tone}
        >
          {message.body}
        </ApiMessage>
      ) : null}
      {items.length ? (
        <ul className="m-0 grid list-none divide-y divide-(--u-line) p-0 [&>li]:py-3.5 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
          {visible.map((item) => (
            <Row
              confirming={confirming === item.key}
              item={item}
              key={item.key}
              onAccept={() => accept(item)}
              onAsk={() => {
                setConfirming(item.key);
                setMessage(null);
              }}
              onCancel={() => setConfirming(null)}
              onConfirm={() => fund(item)}
              pending={pending}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          body="New milestones show up here."
          className="py-6"
          icon={<LockIcon />}
          title="Nothing to fund"
        />
      )}
      {items.length > limit ? (
        <div>
          <Button onClick={() => setShowAll((v) => !v)} size="sm" tone="ghost">
            {showAll ? "Show fewer" : `Show all ${items.length}`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
