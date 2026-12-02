"use client";

// Small inputs the onboarding steps need on top of ../Field: a − / + number stepper, a money
// input with a "PKR" prefix, and a read-only link with a Copy button.
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Button } from "../Button";
import { CheckIcon, CopyIcon, PlusIcon } from "../icons";
import { INPUT } from "../styles";

const MinusIcon = () => (
  <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24" width="24">
    <path d="M5 12h14" />
  </svg>
);

/** A whole number with − / + buttons (team size, revisions). Arrow keys work in the field. */
export function NumberStepper({
  value,
  onChange,
  min,
  max,
  unit,
  className,
  ...wiring
}: {
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  /** Word after the number for screen readers ("people", "revisions"). */
  unit: string;
  className?: string;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}) {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  return (
    <div className={cn("flex w-fit items-center gap-1.5", className)}>
      <Button aria-label={`Fewer ${unit}`} disabled={value <= min} onClick={() => onChange(clamp(value - 1))} size="icon" tone="gray">
        <MinusIcon />
      </Button>
      <input
        {...wiring}
        className={cn(INPUT, "h-9 w-16 text-center tabular-nums")}
        inputMode="numeric"
        max={max}
        min={min}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
          onChange(Number.isFinite(n) ? clamp(n) : min);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            onChange(clamp(value + 1));
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            onChange(clamp(value - 1));
          }
        }}
        type="text"
        value={String(value)}
      />
      <Button aria-label={`More ${unit}`} disabled={value >= max} onClick={() => onChange(clamp(value + 1))} size="icon" tone="gray">
        <PlusIcon />
      </Button>
    </div>
  );
}

/** Whole-PKR amount input: digits only, "PKR" prefix, thousands shown in the hint by the caller. */
export function MoneyInput({
  value,
  onValueChange,
  className,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & { value: number; onValueChange: (n: number) => void }) {
  return (
    <span className={cn("relative block min-w-0", className)}>
      <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] font-medium text-hp-muted">
        PKR
      </span>
      <input
        {...props}
        className={cn(INPUT, "h-10 pl-11 tabular-nums")}
        inputMode="numeric"
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
          onValueChange(digits ? parseInt(digits, 10) : 0);
        }}
        type="text"
        value={value ? value.toLocaleString("en-US") : ""}
      />
    </span>
  );
}

/** A read-only link with a Copy button (falls back to selecting the text). */
export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      input.current?.select();
      setCopied(false);
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2400);
  };

  return (
    <div className="flex min-w-0 items-center gap-2">
      <input
        aria-label={label}
        className={cn(INPUT, "h-10 min-w-0 flex-1 font-mono text-[13px] text-hp-body")}
        onFocus={(e) => e.currentTarget.select()}
        readOnly
        ref={input}
        type="text"
        value={value}
      />
      <Button className="w-[104px]" onClick={copy} size="lg" tone="gray">
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? "Copied" : "Copy link"}
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Invite link copied" : ""}
      </span>
    </div>
  );
}
