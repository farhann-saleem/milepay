"use client";

// Calling the engine from a button: a short, visible "working" state (the engine is synchronous,
// but a real server isn't, and the spinner tells the user the click registered), then the
// result. Results are shown with <ApiMessage>, errors with their HTTP status (403/404/409/423)
// and the engine's own note, never swallowed.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import type { ApiResult } from "@/lib/milepay/types";
import { AlertIcon, CircleCheckIcon, SnowflakeIcon } from "../icons";

const LATENCY_MS = 420;

/** `run(fn)` calls `fn` after a short delay and resolves with its result; `pending` is the key in flight. */
export function useEngineCall() {
  const [pending, setPending] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const run = useCallback(
    <T,>(key: string, fn: () => ApiResult<T>): Promise<ApiResult<T> | null> => {
      setPending(key);
      return new Promise((resolve) => {
        window.setTimeout(() => {
          const result = fn();
          if (alive.current) setPending(null);
          resolve(alive.current ? result : null);
        }, LATENCY_MS);
      });
    },
    [],
  );
  return { pending, run };
}

export type MessageTone = "success" | "info" | "frozen" | "error";

/** One line of feedback after an action. Errors carry the engine's status code. */
export function ApiMessage({
  tone,
  title,
  children,
  status,
  className,
  action,
}: {
  tone: MessageTone;
  title: ReactNode;
  children?: ReactNode;
  /** HTTP-style status from the engine (shown for errors). */
  status?: number;
  className?: string;
  action?: ReactNode;
}) {
  const Icon =
    tone === "error"
      ? AlertIcon
      : tone === "frozen"
        ? SnowflakeIcon
        : CircleCheckIcon;
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[12px] px-3.5 py-3 text-[14px] leading-5 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none",
        tone === "error" ? "bg-destructive/[0.06]" : "bg-hp-plate",
        className,
      )}
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "error" && "text-destructive-foreground",
          tone === "success" && "text-success-foreground",
          tone === "frozen" && "text-destructive-foreground",
          tone === "info" && "text-hp-ink",
        )}
        strokeWidth={2.25}
      />
      <div className="min-w-0 flex-1">
        <p className="m-0 font-medium text-hp-ink">
          {status && tone === "error" ? (
            <span className="text-destructive-foreground tabular-nums">
              {status} ·{" "}
            </span>
          ) : null}
          {title}
        </p>
        {children ? (
          <div className="mt-0.5 text-[13px] leading-5 text-hp-body">
            {children}
          </div>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
