import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CheckIcon } from "./icons";

export interface Step {
  label: ReactNode;
  /** Small line under the label (a time like "Nov 28, 14:05", or a hint). */
  detail?: ReactNode;
}

/**
 * Progress through ordered steps: the milestone's 5 states, onboarding steps…
 * - `horizontal`: dots on a line with labels (milestone page).
 * - `vertical`: a list with a rail (timelines, "what happens next").
 * - `bar`: a thin progress bar with "Step 2 of 6 · Title" (onboarding header).
 * Steps before `current` are done; `current` is highlighted. Pass `current={steps.length}` for all done.
 */
export function Stepper({
  steps,
  current,
  variant = "horizontal",
  label = "Progress",
  className,
}: {
  steps: Step[];
  current: number;
  variant?: "horizontal" | "vertical" | "bar";
  label?: string;
  className?: string;
}) {
  if (variant === "bar") {
    const at = Math.min(current, steps.length - 1);
    const pct = ((Math.min(current, steps.length) + (current < steps.length ? 0.5 : 0)) / steps.length) * 100;
    return (
      <div className={cn("grid min-w-0 gap-2", className)}>
        <p className="m-0 flex min-w-0 items-baseline gap-2 text-[13px] leading-5 text-hp-muted">
          <span className="shrink-0 tabular-nums">
            Step {at + 1} of {steps.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate font-medium text-hp-ink">{steps[at]?.label}</span>
        </p>
        <div
          aria-label={label}
          aria-valuemax={steps.length}
          aria-valuemin={0}
          aria-valuenow={Math.min(current + 1, steps.length)}
          className="h-1 overflow-hidden rounded-full bg-hp-line"
          role="progressbar"
        >
          <div
            className="h-full rounded-full bg-hp-ink transition-[width] duration-600 ease-hp motion-reduce:transition-none"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  const dot = (i: number) => {
    const done = i < current;
    const now = i === current;
    return (
      <span
        aria-hidden="true"
        className={cn(
          "relative z-1 grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold tabular-nums transition-colors duration-300 ease-hp",
          done && "bg-hp-ink text-hp-on-ink",
          now && "bg-hp-raised text-hp-ink shadow-[inset_0_0_0_1.5px_var(--color-hp-ink)]",
          !done && !now && "bg-hp-raised text-hp-muted shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]",
        )}
      >
        {done ? <CheckIcon className="size-3.5" strokeWidth={3} /> : i + 1}
      </span>
    );
  };
  const status = (i: number) => (i < current ? "done" : i === current ? "current" : "upcoming");

  if (variant === "vertical") {
    return (
      <ol aria-label={label} className={cn("m-0 grid list-none gap-0 p-0", className)}>
        {steps.map((s, i) => (
          <li aria-current={i === current ? "step" : undefined} className="relative flex gap-3 pb-5 last:pb-0" data-status={status(i)} key={i}>
            {i < steps.length - 1 ? (
              <span aria-hidden="true" className={cn("absolute top-6 bottom-0 left-3 w-px -translate-x-1/2", i < current ? "bg-hp-ink" : "bg-hp-line-2")} />
            ) : null}
            {dot(i)}
            <span className="min-w-0 pt-0.5">
              <span className={cn("block text-[14px] leading-5 font-medium", i <= current ? "text-hp-ink" : "text-hp-muted")}>{s.label}</span>
              {s.detail ? <span className="mt-0.5 block text-[13px] leading-5 text-hp-muted tabular-nums">{s.detail}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ol aria-label={label} className={cn("m-0 grid list-none p-0", className)} style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((s, i) => (
        <li aria-current={i === current ? "step" : undefined} className="relative grid justify-items-start gap-2 pr-2" data-status={status(i)} key={i}>
          {i < steps.length - 1 ? (
            <span aria-hidden="true" className={cn("absolute top-3 right-0 left-6 h-px", i < current ? "bg-hp-ink" : "bg-hp-line-2")} />
          ) : null}
          {dot(i)}
          <span className="min-w-0">
            <span className={cn("block truncate text-[13px] leading-5 font-medium", i <= current ? "text-hp-ink" : "text-hp-muted")}>{s.label}</span>
            {s.detail ? <span className="block truncate text-[12px] leading-4 text-hp-muted tabular-nums">{s.detail}</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}
