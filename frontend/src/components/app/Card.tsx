import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Kpi } from "@/lib/milepay/selectors";
import { formatNumber } from "@/lib/milepay/format";
import { Delta, Money } from "./Money";
import { U_CARD } from "./kit/tokens";
import { CARD, INSET, LABEL, PLATE, TONE, type ToneKey } from "./styles";

/**
 * Surfaces. `raised` (default) is the homepage's white card with hairline + shadow; `flat` is
 * the signed-in app's card (radius 16, 1px border, no shadow); `plate` is the big grey plate;
 * `inset` is a flat grey card with a hairline (good inside a card).
 */
export function Card({
  variant = "raised",
  className,
  ...props
}: ComponentProps<"div"> & { variant?: "raised" | "flat" | "plate" | "inset" }) {
  return <div className={cn(variant === "raised" ? CARD : variant === "flat" ? U_CARD : variant === "plate" ? PLATE : INSET, className)} {...props} />;
}

/**
 * A titled card section (LoopAI's "Revenue Analytics", "Priority tasks"…):
 * title + optional description on the left, `action` (buttons, pickers) on the right. 16px
 * sides, the same inset as the KPI strip and table cells, so stacked cards share one text edge.
 */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
  id,
  as: Tag = "section",
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
  as?: "section" | "div";
}) {
  return (
    <Tag aria-labelledby={id ? `${id}-title` : undefined} className={cn(U_CARD, "flex min-w-0 flex-col", className)} id={id}>
      <header className="flex min-h-[56px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-4 pb-3">
        <div className="min-w-0">
          <h2 className="m-0 text-[15px] leading-5 font-semibold text-(--u-ink)" id={id ? `${id}-title` : undefined}>
            {title}
          </h2>
          {description ? <p className="m-0 mt-0.5 text-[13px] leading-[18px] text-(--u-muted)">{description}</p> : null}
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </header>
      <div className={cn("min-w-0 flex-1 px-4 pb-4", bodyClassName)}>{children}</div>
    </Tag>
  );
}

/**
 * A KPI card like LoopAI's (title, plain-text delta top right, big value, comparison note).
 * Pass a `kpi` from the `kpis()` selector, or the parts by hand.
 */
export function KpiCard({
  kpi,
  label,
  value,
  previous,
  format = "count",
  compare = "vs last month",
  good = "up",
  icon,
  tone,
  className,
}: {
  kpi?: Kpi;
  label?: string;
  value?: number;
  previous?: number;
  format?: Kpi["format"];
  compare?: string;
  /** Which direction is good news (tax going up isn't). */
  good?: "up" | "down" | "none";
  /** LoopAI's coloured tile next to the title. */
  icon?: ReactNode;
  tone?: ToneKey;
  className?: string;
}) {
  const k = kpi ?? { label: label ?? "", value: value ?? 0, previous: previous ?? 0, delta: (value ?? 0) - (previous ?? 0), format, compare };
  const money = k.format === "money";
  return (
    <div className={cn(U_CARD, "flex min-h-[112px] min-w-0 flex-col justify-between gap-4 p-4", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-3">
          {icon ? (
            <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-items-center rounded-[10px] [&_svg]:size-4", TONE[tone ?? "people"].tile)}>
              {icon}
            </span>
          ) : null}
          <p className="m-0 text-[15px] leading-5 font-medium text-hp-ink">{k.label}</p>
        </span>
        <Delta delta={k.delta} good={good} money={money} />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="m-0 font-display text-[24px] leading-[30px] font-normal tracking-[-0.02em] text-(--u-ink) tabular-nums">
          {money ? <Money amount={k.value} /> : formatNumber(k.value)}
        </p>
        <p className={cn(LABEL, "m-0 tabular-nums")}>
          Compare {money ? <Money amount={k.previous} compact /> : formatNumber(k.previous)} ({k.compare.replace(/^vs /, "")})
        </p>
      </div>
    </div>
  );
}
