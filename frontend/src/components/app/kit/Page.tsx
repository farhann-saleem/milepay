"use client";

// Page building blocks for the unfair.so look: the page frame (title + optional right rail),
// the KPI strip (one card split into four cells), the compact "next step" card and the
// section heading over a table.
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ChevronLeftIcon } from "../icons";
import { InfoIcon } from "./icons";
import { U_BTN_BLUE, U_CARD, U_FOCUS, U_REVEAL, U_TITLE } from "./tokens";

/**
 * The page: a display title (with optional actions on the right), the content, and an optional
 * right rail (356px from 1200px up, below the content under that).
 */
export function Page({
  title,
  actions,
  rail,
  back,
  children,
  className,
}: {
  title: ReactNode;
  actions?: ReactNode;
  rail?: ReactNode;
  back?: { href: string; label: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid w-full grid-cols-1 gap-x-10 gap-y-10", rail && "desktop:grid-cols-[minmax(0,1fr)_356px]", className)}>
      <div className="grid min-w-0 grid-cols-1 content-start gap-6 [&>*]:min-w-0">
        <header className={cn("grid grid-cols-1 gap-2", U_REVEAL)}>
          {back ? (
            <Link
              className={cn("-ml-1 inline-flex w-fit items-center gap-1 rounded-[6px] px-1 text-[13px] leading-5 text-(--u-muted) no-underline hover:text-(--u-ink)", U_FOCUS)}
              href={back.href}
            >
              <ChevronLeftIcon className="size-3.5" />
              {back.label}
            </Link>
          ) : null}
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <h1 className={cn(U_TITLE, "min-w-0")}>{title}</h1>
            {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
          </div>
        </header>
        {children}
      </div>
      {rail ? <aside className="min-w-0 desktop:sticky desktop:top-6 desktop:self-start">{rail}</aside> : null}
    </div>
  );
}

export interface KpiCell {
  label: string;
  value: ReactNode;
  /** Shown on hover/focus of the info icon. */
  hint?: string;
  /** Colour of the value (default ink). */
  tone?: "ink" | "blue";
}

/** One card split into four cells by 1px lines: label (13px, muted, info icon) over a 24px display value. */
export function KpiStrip({ items, className }: { items: KpiCell[]; className?: string }) {
  return (
    <dl className={cn(U_CARD, U_REVEAL, "@container m-0 grid grid-cols-4 overflow-hidden max-tablet:grid-cols-2", className)}>
      {items.map((k, i) => (
        <div
          className={cn(
            "grid min-w-0 content-start gap-1.5 px-4 pt-4 pb-3.5",
            i > 0 && "border-l border-(--u-line)",
            "max-tablet:[&:nth-child(3)]:border-l-0 max-tablet:[&:nth-child(n+3)]:border-t",
          )}
          key={k.label}
        >
          <dt className="flex min-w-0 items-center gap-1 text-[13px] leading-[18px] text-(--u-muted)">
            <span className="truncate">{k.label}</span>
            {k.hint ? (
              <span aria-label={k.hint} className="grid size-4 shrink-0 place-items-center text-(--u-muted)" role="img" title={k.hint}>
                <InfoIcon className="size-3" />
              </span>
            ) : null}
          </dt>
          <dd className={cn("m-0 truncate font-display text-[24px] leading-[30px] font-normal tracking-[-0.02em] tabular-nums @max-[740px]:text-[21px] @max-[740px]:leading-[28px] @max-[620px]:text-[18px] @max-[620px]:leading-[26px]", k.tone === "blue" ? "text-(--u-blue-ink)" : "text-(--u-ink)")}>
            {k.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The compact first step once there is data: a blue numbered circle, one title, one line, and
 * a blue button on the right. 16px side padding, like the KPI cells and the table, so their
 * content shares one left edge.
 */
export function NextStep({
  title,
  sub,
  action,
  count,
  className,
}: {
  title: ReactNode;
  sub?: ReactNode;
  action?: { label: string; href?: string; onClick?: () => void };
  /** How many more steps are waiting (shown as "1 of n"). */
  count?: number;
  className?: string;
}) {
  return (
    <section aria-label="Next step" className={cn(U_CARD, U_REVEAL, "flex items-center gap-4 px-4 py-4 max-tablet:flex-wrap")}>
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-(--u-blue-soft) text-[13px] leading-none font-semibold text-(--u-blue-ink)">
        1
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-[15px] leading-5 font-semibold text-(--u-ink)">
          {title}
          {count && count > 1 ? <span className="font-normal text-(--u-muted)"> · 1 of {count}</span> : null}
        </p>
        {sub ? <p className="m-0 truncate text-[13px] leading-[18px] text-(--u-muted)">{sub}</p> : null}
      </div>
      {action ? (
        action.href ? (
          <Link className={cn(U_BTN_BLUE, "max-tablet:w-full", className)} href={action.href}>
            {action.label}
          </Link>
        ) : (
          <button className={cn(U_BTN_BLUE, "max-tablet:w-full", className)} onClick={action.onClick} type="button">
            {action.label}
          </button>
        )
      ) : null}
    </section>
  );
}

/** Small heading row over a table or list: title, optional right side. */
export function SectionHead({ title, children, id }: { title: ReactNode; children?: ReactNode; id?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <h2 className="m-0 text-[15px] leading-5 font-semibold text-(--u-ink)" id={id}>
        {title}
      </h2>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}
