"use client";

// Selectable options for onboarding choices (work type, solo or team, PSEB yes/no…): plain cards
// with a check, radius 12px, no pills. Native radios / checkboxes underneath: arrow keys move
// within a radio group, Space toggles a checkbox, and Enter submits the step's form (= Continue).
//   tile: icon over one word (a 4 or 3 column grid; icon left, 2 columns on phones)
//   row:  icon and label on one line
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CheckIcon } from "../icons";

export interface Choice<V extends string> {
  value: V;
  label: ReactNode;
  /** Icon shown first. */
  media?: ReactNode;
  disabled?: boolean;
}

type Common<V extends string> = {
  legend: ReactNode;
  options: Choice<V>[];
  error?: ReactNode;
  layout?: "tile" | "row";
  /** Columns on wide screens (phones: 2). */
  columns?: 2 | 3 | 4;
  className?: string;
  hideLegend?: boolean;
  /** Muted "(optional)" after the legend. */
  optional?: boolean;
};

type Single<V extends string> = Common<V> & { multiple?: false; value: V | null | undefined; onValueChange: (v: V) => void };
type Multi<V extends string> = Common<V> & { multiple: true; value: V[]; onValueChange: (v: V[]) => void };

const COLS = { 2: "grid-cols-2", 3: "grid-cols-3 max-tablet:grid-cols-2", 4: "grid-cols-4 max-tablet:grid-cols-2" } as const;

export function ChoiceCards<V extends string>(props: Single<V> | Multi<V>) {
  const { legend, options, error, layout = "tile", columns = 2, className, hideLegend, optional } = props;
  const group = useId();
  const errorId = error ? `${group}-error` : undefined;
  const isOn = (v: V) => (props.multiple ? props.value.includes(v) : props.value === v);
  const toggle = (v: V) => {
    if (props.multiple) props.onValueChange(props.value.includes(v) ? props.value.filter((x) => x !== v) : [...props.value, v]);
    else props.onValueChange(v);
  };

  return (
    <fieldset aria-describedby={errorId} aria-invalid={error ? true : undefined} className={cn("m-0 grid min-w-0 gap-2 border-0 p-0", className)}>
      <legend className={cn("float-left mb-0 w-full p-0 text-[14px] leading-5 font-medium text-hp-ink", hideLegend && "sr-only")}>
        {legend}
        {optional ? <span className="font-normal text-hp-muted"> (optional)</span> : null}
      </legend>
      <div className={cn("clear-both grid gap-2", COLS[columns])}>
        {options.map((o) => {
          const on = isOn(o.value);
          return (
            <label
              className={cn(
                "relative flex min-w-0 cursor-pointer rounded-[12px] bg-hp-raised text-left text-hp-ink shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] transition-[box-shadow,background-color] duration-150 ease-out",
                "hover:bg-hp-surface-2 has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-1 has-focus-visible:ring-offset-background",
                "has-disabled:cursor-default has-disabled:opacity-64",
                on && "bg-hp-raised shadow-[inset_0_0_0_1.5px_var(--color-hp-ink)] hover:bg-hp-raised",
                layout === "tile" && "flex-col items-start gap-2 p-3 max-tablet:flex-row max-tablet:items-center max-tablet:gap-2 max-tablet:px-2.5",
                layout === "row" && "h-12 items-center gap-2.5 px-3.5",
              )}
              key={o.value}
            >
              <input
                checked={on}
                className="sr-only"
                disabled={o.disabled}
                name={group}
                onChange={() => toggle(o.value)}
                type={props.multiple ? "checkbox" : "radio"}
                value={o.value}
              />
              {o.media ? <span className={cn("grid shrink-0 place-items-center [&_svg]:size-5 max-tablet:[&_svg]:size-[18px]", on ? "text-hp-ink" : "text-hp-muted")}>{o.media}</span> : null}
              <span className={cn("min-w-0 flex-1 truncate text-[14px] leading-5 font-medium", layout === "tile" && "pr-5")}>{o.label}</span>
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-[18px] shrink-0 place-items-center rounded-[6px] transition-colors duration-150",
                  on ? "bg-hp-ink text-hp-on-ink" : "text-transparent",
                  layout === "tile" && "absolute top-3 right-3 max-tablet:top-1/2 max-tablet:right-2 max-tablet:size-4 max-tablet:-translate-y-1/2",
                )}
              >
                <CheckIcon className="size-3" strokeWidth={3} />
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p className="m-0 text-[13px] leading-5 text-destructive-foreground" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
