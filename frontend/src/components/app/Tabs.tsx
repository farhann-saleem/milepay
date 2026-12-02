"use client";

import Link from "next/link";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/milepay/format";
import { SEGMENTED, SEGMENTED_OFF, SEGMENTED_ON, SEGMENTED_TAB } from "./styles";

export interface TabItem<V extends string = string> {
  value: V;
  label: ReactNode;
  /** Shown after the label as plain text ("Needs you 3"), never as a pill. */
  count?: number;
  disabled?: boolean;
}

/** One underlined tab's classes (shared by buttons and links). The underline grows in on select. */
export const UNDERLINE_TAB =
  "relative inline-flex h-10 shrink-0 items-center gap-1.5 px-0.5 text-[14px] leading-5 font-medium text-hp-muted no-underline outline-none transition-colors duration-150 ease-out hover:text-hp-ink focus-visible:text-hp-ink focus-visible:after:bg-ring disabled:pointer-events-none disabled:opacity-50 after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:origin-center after:scale-x-0 after:rounded-full after:bg-hp-ink after:transition-transform after:duration-300 after:ease-hp aria-selected:text-hp-ink aria-selected:after:scale-x-100 aria-[current=page]:text-hp-ink aria-[current=page]:after:scale-x-100 motion-reduce:after:transition-none";

const UNDERLINE_LIST = "flex min-w-0 gap-6 overflow-x-auto border-b border-hp-line [scrollbar-width:none] max-tablet:gap-5";

/** Roving focus with ← → Home End, like a real tablist. */
function useTabKeys<V extends string>(items: TabItem<V>[], value: V, onChange: (v: V) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const enabled = items.filter((i) => !i.disabled);
    const at = enabled.findIndex((i) => i.value === value);
    const to =
      e.key === "ArrowRight" ? (at + 1) % enabled.length : e.key === "ArrowLeft" ? (at - 1 + enabled.length) % enabled.length : e.key === "Home" ? 0 : e.key === "End" ? enabled.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    const next = enabled[to]!;
    onChange(next.value);
    ref.current?.querySelector<HTMLElement>(`[data-tab="${next.value}"]`)?.focus();
  };
  return { ref, onKeyDown };
}

const Count = ({ n }: { n?: number }) =>
  n === undefined ? null : <span className="tabular-nums text-hp-muted [[aria-selected=true]_&]:text-hp-ink">{formatNumber(n)}</span>;

/**
 * Underlined tabs (no pills). Controlled: render the panel yourself from `value`.
 *
 * ```tsx
 * <Tabs label="Milestones" items={[{ value: "needs_you", label: "Needs you", count: 3 }, …]}
 *       value={tab} onValueChange={setTab} />
 * ```
 */
export function Tabs<V extends string>({
  items,
  value,
  onValueChange,
  label,
  className,
  idPrefix = "tab",
}: {
  items: TabItem<V>[];
  value: V;
  onValueChange: (value: V) => void;
  /** Accessible name of the tab list. */
  label: string;
  className?: string;
  /** Tab ids are `${idPrefix}-${value}`; point your panel's aria-labelledby at it. */
  idPrefix?: string;
}) {
  const { ref, onKeyDown } = useTabKeys(items, value, onValueChange);
  return (
    <div aria-label={label} className={cn(UNDERLINE_LIST, className)} onKeyDown={onKeyDown} ref={ref} role="tablist">
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            aria-selected={selected}
            className={UNDERLINE_TAB}
            data-tab={item.value}
            disabled={item.disabled}
            id={`${idPrefix}-${item.value}`}
            key={item.value}
            onClick={() => onValueChange(item.value)}
            role="tab"
            tabIndex={selected ? 0 : -1}
            type="button"
          >
            {item.label}
            <Count n={item.count} />
          </button>
        );
      })}
    </div>
  );
}

/** Underlined navigation links (the top bar's views). Mark the current one with `current`. */
export function TabLinks({
  items,
  label,
  className,
}: {
  items: { href: string; label: ReactNode; current?: boolean; count?: number }[];
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("flex min-w-0 gap-6 overflow-x-auto [scrollbar-width:none] max-tablet:gap-5", className)}>
      {items.map((item) => (
        <Link aria-current={item.current ? "page" : undefined} className={UNDERLINE_TAB} href={item.href} key={item.href + String(item.label)}>
          {item.label}
          <Count n={item.count} />
        </Link>
      ))}
    </nav>
  );
}

/**
 * cal.com's segmented control (the homepage's view switcher). Use for small mode pickers
 * ("Day · Month", "Released · Escrow"), not for page navigation.
 */
export function SegmentedTabs<V extends string>({
  items,
  value,
  onValueChange,
  label,
  className,
  size = "md",
}: {
  items: TabItem<V>[];
  value: V;
  onValueChange: (value: V) => void;
  label: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const { ref, onKeyDown } = useTabKeys(items, value, onValueChange);
  return (
    <div
      aria-label={label}
      className={cn(SEGMENTED, size === "sm" && "rounded-[12px] p-0.5", className)}
      onKeyDown={onKeyDown}
      ref={ref}
      role="tablist"
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            aria-selected={selected}
            className={cn(SEGMENTED_TAB, size === "sm" && "h-7 rounded-[9px] px-3 text-[13px]", selected ? SEGMENTED_ON : SEGMENTED_OFF)}
            data-tab={item.value}
            disabled={item.disabled}
            key={item.value}
            onClick={() => onValueChange(item.value)}
            role="tab"
            tabIndex={selected ? 0 : -1}
            type="button"
          >
            {item.label}
            {item.count !== undefined ? <span className="ml-1.5 tabular-nums opacity-80">{formatNumber(item.count)}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
