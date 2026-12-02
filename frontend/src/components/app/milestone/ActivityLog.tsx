"use client";

// This milestone's rows of the insert-only, hash-chained activity log, oldest first, with the
// whole chain's status ("Chain intact" / "Chain broken at #N"). Verify re-hashes it through
// the engine (GET /ledger/verify).
import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatDateTime, shortHash } from "@/lib/milepay/format";
import type { MilestoneDetail } from "@/lib/milepay/selectors";
import { actions } from "@/lib/milepay/store";
import type { ApiResult } from "@/lib/milepay/types";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { Panel } from "../Card";
import { ChainBrokenIcon, ChainIcon } from "./icons";
import { ApiNotice } from "./protect";

export function ChainStatus({ ok, count, brokenAt, className }: { ok: boolean; count: number; brokenAt?: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 [baseline-source:last] text-[13px] leading-5 font-medium whitespace-nowrap tabular-nums transition-colors duration-300",
        ok ? "text-success-foreground" : "text-destructive-foreground",
        className,
      )}
    >
      {ok ? <ChainIcon className="size-4" /> : <ChainBrokenIcon className="size-4" />}
      {ok ? `Nothing was changed · ${count} entries` : `Entry #${brokenAt} was changed`}
    </span>
  );
}

export function ActivityLog({ d }: { d: MilestoneDetail }) {
  const [result, setResult] = useState<ApiResult | null>(null);
  const chain = d.chain;
  const items = [...d.timeline].reverse();
  return (
    <Panel
      action={
        <Button onClick={() => setResult(actions.verifyLedger())} size="sm" tone="gray">
          Verify
        </Button>
      }
      bodyClassName="grid gap-4"
      description={<ChainStatus brokenAt={chain.ok ? undefined : chain.brokenAt} count={chain.count} ok={chain.ok} />}
      id="activity"
      title="Activity log"
    >
      <ApiNotice result={result} />
      <ol className="m-0 grid list-none gap-0 p-0" aria-label="Activity, newest first">
        {items.map((it, i) => {
          const e = it.entry;
          const broken = !chain.ok && e.id >= chain.brokenAt;
          return (
            <li className="relative flex gap-3 pb-4 last:pb-0" key={e.id}>
              {i < items.length - 1 ? <span aria-hidden="true" className="absolute top-8 bottom-0 left-3.5 w-px -translate-x-1/2 bg-(--u-line)" /> : null}
              {it.actor ? (
                <Avatar name={it.actor.name} size={28} src={it.actor.avatar} />
              ) : (
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-hp-ink text-[10px] font-bold text-hp-on-ink">
                  MP
                </span>
              )}
              <div className="grid min-w-0 flex-1 gap-0.5 pt-0.5">
                <p className="m-0 text-[14px] leading-5 font-medium text-hp-ink">{it.title}</p>
                {it.detail ? <p className="m-0 text-[13px] leading-5 break-words text-hp-body">{it.detail}</p> : null}
                <p className="m-0 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] leading-4 text-hp-muted">
                  <span className="tabular-nums">{formatDateTime(e.at)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">#{e.id}</span>
                  <span aria-hidden="true">·</span>
                  <span className={cn("font-mono", broken && "text-destructive-foreground")} title={`hash ${e.hash}\nprev ${e.prev}`}>
                    {shortHash(e.prev)} → {shortHash(e.hash)}
                  </span>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
