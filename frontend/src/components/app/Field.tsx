"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CheckIcon, ChevronDownIcon } from "./icons";
import { INPUT } from "./styles";

export interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

/**
 * Label + control + hint/inline error. Pass a function child to get the wiring props:
 *
 * ```tsx
 * <Field label="Client email" hint="We send the invite here." error={errors.email}>
 *   {(p) => <Input {...p} type="email" value={email} onChange={…} />}
 * </Field>
 * ```
 */
export function Field({
  label,
  hint,
  error,
  optional,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  /** Inline validation message; marks the control aria-invalid. */
  error?: ReactNode;
  optional?: boolean;
  children: ReactNode | ((props: FieldControlProps) => ReactNode);
  className?: string;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  const control =
    typeof children === "function" ? children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined }) : children;
  return (
    <div className={cn("grid min-w-0 gap-1.5", className)}>
      <label className="text-[14px] leading-5 font-medium text-hp-ink" htmlFor={id}>
        {label}
        {optional ? <span className="font-normal text-hp-muted"> (optional)</span> : null}
      </label>
      {control}
      {error ? (
        <p className="m-0 text-[13px] leading-5 text-destructive-foreground" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p className="m-0 text-[13px] leading-5 text-hp-muted" id={hintId}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Text input (cal.com field: same border, fill and ring as the gray button). */
export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(INPUT, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(INPUT, "min-h-24 resize-y py-2.5 leading-5", className)} {...props} />;
}

/** Native select (keyboard and screen-reader friendly), styled like Input. */
export function Select({
  className,
  options,
  placeholder,
  ...props
}: Omit<ComponentProps<"select">, "children"> & {
  options: { value: string; label: string; disabled?: boolean }[];
  placeholder?: string;
}) {
  return (
    <span className={cn("relative block min-w-0", className)}>
      <select className={cn(INPUT, "h-10 cursor-pointer appearance-none pr-9")} {...props}>
        {placeholder ? (
          <option disabled value="">
            {placeholder}
          </option>
        ) : null}
        {options.map((o) => (
          <option disabled={o.disabled} key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-hp-muted" />
    </span>
  );
}

/** Checkbox with a label. */
export function Checkbox({
  label,
  description,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { label: ReactNode; description?: ReactNode }) {
  return (
    <label className={cn("group flex cursor-pointer items-start gap-3 text-[14px] leading-5 text-hp-ink has-disabled:cursor-default has-disabled:opacity-64", className)}>
      <span className="relative mt-px grid size-[18px] shrink-0 place-items-center">
        <input
          className="peer size-[18px] cursor-pointer appearance-none rounded-[5px] border border-input bg-popover shadow-xs/5 outline-none transition-colors duration-150 checked:border-primary checked:bg-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background dark:bg-input/32 dark:checked:bg-primary"
          type="checkbox"
          {...props}
        />
        <CheckIcon className="pointer-events-none absolute size-3 text-primary-foreground opacity-0 peer-checked:opacity-100" strokeWidth={3} />
      </span>
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {description ? <span className="mt-0.5 block text-[13px] text-hp-muted">{description}</span> : null}
      </span>
    </label>
  );
}

export interface RadioCardOption<V extends string = string> {
  value: V;
  label: ReactNode;
  description?: ReactNode;
  /** Icon or picture on the left. */
  media?: ReactNode;
  disabled?: boolean;
}

/**
 * A group of selectable cards (role choice, work type, payout method…). Native radios, so the
 * arrow keys work. `columns` sets the grid on wide screens (1 column below 810px).
 */
export function RadioCards<V extends string>({
  legend,
  options,
  value,
  onValueChange,
  name,
  columns = 2,
  error,
  className,
  hideLegend,
}: {
  legend: ReactNode;
  options: RadioCardOption<V>[];
  value: V | null | undefined;
  onValueChange: (value: V) => void;
  name?: string;
  columns?: 1 | 2 | 3 | 4;
  error?: ReactNode;
  className?: string;
  hideLegend?: boolean;
}) {
  const auto = useId();
  const group = name ?? auto;
  return (
    <fieldset className={cn("m-0 grid min-w-0 gap-2 border-0 p-0", className)}>
      <legend className={cn("mb-2 p-0 text-[14px] leading-5 font-medium text-hp-ink", hideLegend && "sr-only")}>{legend}</legend>
      <div
        className={cn(
          "grid gap-3 max-tablet:grid-cols-1",
          columns === 2 && "grid-cols-2",
          columns === 3 && "grid-cols-3",
          columns === 4 && "grid-cols-4 max-desktop:grid-cols-2",
        )}
      >
        {options.map((o) => (
          <label
            className={cn(
              "relative flex min-w-0 cursor-pointer items-start gap-3 rounded-[14px] bg-hp-raised p-4 text-left shadow-hp-raised transition-[box-shadow,background-color] duration-150 ease-out",
              "hover:bg-hp-surface-2 has-checked:shadow-[inset_0_0_0_1.5px_var(--color-hp-ink)] has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-1 has-focus-visible:ring-offset-background has-disabled:cursor-default has-disabled:opacity-64",
            )}
            key={o.value}
          >
            <input
              checked={value === o.value}
              className="peer sr-only"
              disabled={o.disabled}
              name={group}
              onChange={() => onValueChange(o.value)}
              type="radio"
              value={o.value}
            />
            {o.media ? <span className="shrink-0">{o.media}</span> : null}
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-5 font-medium text-hp-ink">{o.label}</span>
              {o.description ? <span className="mt-1 block text-[13px] leading-5 text-hp-muted">{o.description}</span> : null}
            </span>
            <span
              aria-hidden="true"
              className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border border-input bg-popover transition-colors peer-checked:border-hp-ink peer-checked:bg-hp-ink dark:bg-input/32 dark:peer-checked:bg-hp-ink"
            >
              <span className="size-1.5 rounded-full bg-hp-on-ink opacity-0 [:checked~*_&]:opacity-100" />
            </span>
          </label>
        ))}
      </div>
      {error ? (
        <p className="m-0 text-[13px] leading-5 text-destructive-foreground" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
