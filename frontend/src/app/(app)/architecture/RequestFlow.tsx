"use client";

// One request traced through the checks (NODES): each node lights up in order, and a refused
// request stops, in red, at the node that caught it. Replays whenever a new request arrives.
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { NODES } from "@/lib/milepay/constants";
import type { RequestLogEntry } from "@/lib/milepay/types";
import { CheckIcon, XIcon } from "@/components/app/icons";

const NODE_NOTE: Record<string, string> = {
  Browser: "Form or button",
  "Auth session": "Signed in? 401",
  "Role guard": "Client / freelancer · 403",
  "Access check": "Own contracts only · 404",
  "State machine": "No skipped steps · 409",
  "Tax function": "Done on the server",
  Ledger: "Add only, chained by hash",
};

const STEP_MS = 170;

/** What each refusal means, in plain words. */
const CODES: [string, string][] = [
  ["401", "Not signed in"],
  ["403", "Wrong role, or the log refused an edit"],
  ["404", "Not your contract"],
  ["409", "Wrong state: a step was skipped"],
  ["422", "Invalid input"],
  ["423", "Frozen by a dispute"],
];

function useTrace(req: RequestLogEntry | null): number {
  const target = req ? req.stop + 1 : 0;
  const [lit, setLit] = useState(target);
  useEffect(() => {
    if (!req) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setLit(target);
      return;
    }
    setLit(0);
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setLit(n);
      if (n >= target) window.clearInterval(id);
    }, STEP_MS);
    return () => window.clearInterval(id);
    // replay per request id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req?.id]);
  return lit;
}

export function RequestFlow({ req }: { req: RequestLogEntry | null }) {
  const lit = useTrace(req);
  const failed = !!req && req.status >= 400;
  const stop = req?.stop ?? -1;
  const done = req ? lit > stop : false;

  const stateOf = (i: number): "idle" | "pass" | "stop" | "end" => {
    if (!req || i >= lit) return "idle";
    if (i === stop) return failed ? "stop" : "end";
    return "pass";
  };

  return (
    <div className="grid gap-5">
      <ol
        aria-label="Request path"
        className="m-0 grid list-none grid-cols-1 gap-0 p-0 tablet:grid-cols-7"
      >
        {NODES.map((n, i) => {
          const s = stateOf(i);
          const nextLit = !!req && i + 1 < lit && i < stop;
          return (
            <li className="relative flex gap-3 pb-4 last:pb-0 tablet:grid tablet:justify-items-center tablet:gap-2 tablet:pr-0 tablet:pb-0 tablet:text-center" data-state={s} key={n}>
              {i < NODES.length - 1 ? (
                <>
                  {/* connector: vertical on phones, horizontal from 810px */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-8 bottom-0 left-4 w-px -translate-x-1/2 transition-colors duration-150 tablet:hidden",
                      nextLit ? "bg-hp-ink" : "bg-hp-line-2",
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-4 left-[calc(50%+20px)] right-[calc(-50%+20px)] hidden h-px transition-colors duration-150 max-tablet:hidden tablet:block",
                      nextLit ? "bg-hp-ink" : "bg-hp-line-2",
                    )}
                  />
                </>
              ) : null}
              <span
                aria-hidden="true"
                className={cn(
                  "relative z-1 grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold tabular-nums transition-[background-color,color,box-shadow,scale] duration-200 ease-hp motion-reduce:transition-none",
                  s === "idle" && "bg-hp-raised text-hp-muted shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]",
                  s === "pass" && "bg-hp-ink text-hp-on-ink",
                  s === "end" && "scale-110 bg-success-foreground text-white dark:text-black",
                  s === "stop" && "scale-110 bg-destructive-foreground text-white dark:text-black",
                )}
              >
                {s === "stop" ? <XIcon className="size-4" strokeWidth={3} /> : s === "pass" || s === "end" ? <CheckIcon className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className="min-w-0 pt-1 tablet:pt-0">
                <span className={cn("block text-[13px] leading-5 font-medium", s === "idle" ? "text-hp-muted" : s === "stop" ? "text-destructive-foreground" : "text-hp-ink")}>
                  {n}
                </span>
                <span className="block text-[12px] leading-4 text-hp-muted">{NODE_NOTE[n]}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div aria-live="polite" className="min-h-[64px] rounded-[12px] bg-hp-plate px-4 py-3 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
        {req ? (
          <div className="grid gap-1">
            <p className="m-0 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13px] leading-5">
              <span className={cn("font-mono font-semibold tabular-nums", failed ? "text-destructive-foreground" : "text-success-foreground")}>
                {req.status} {req.code}
              </span>
              <span className="min-w-0 font-mono break-all text-hp-ink">
                {req.method} {req.path}
              </span>
              <span className="text-hp-muted">by {req.actor}</span>
            </p>
            <p className="m-0 text-[13px] leading-5 text-hp-body">
              {req.note}
              {done ? (
                <span className="text-hp-muted">
                  {" "}
                  · {failed ? `refused at ${NODES[stop]}` : `passed ${stop + 1} of ${NODES.length} checks`} · {req.ms} ms
                </span>
              ) : null}
            </p>
          </div>
        ) : (
          <p className="m-0 text-[13px] leading-5 text-hp-muted">Waiting for the first request…</p>
        )}
      </div>

      <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-2 text-[13px] leading-5 min-[480px]:grid-cols-2 tablet:grid-cols-3">
        {CODES.map(([code, meaning]) => (
          <div className="flex min-w-0 items-baseline gap-2" key={code}>
            <dt className="shrink-0 font-mono text-[12px] font-semibold text-hp-ink tabular-nums">{code}</dt>
            <dd className="m-0 min-w-0 text-hp-muted">{meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
