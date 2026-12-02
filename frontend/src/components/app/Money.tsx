import { cn } from "@/lib/cn";
import { formatDelta, formatPKR } from "@/lib/milepay/format";

/**
 * A PKR amount in tabular figures: `<Money amount={150000} />` → "PKR 150,000".
 * `currency={false}` drops the "PKR" prefix (for table columns with a PKR header).
 */
export function Money({
  amount,
  compact,
  sign,
  currency = true,
  className,
}: {
  amount: number;
  compact?: boolean;
  sign?: boolean;
  currency?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)} data-money="">
      {formatPKR(amount, { compact, sign, bare: !currency })}
    </span>
  );
}

/**
 * A plain-text change, no pill: "+4 vs last month", "−PKR 12,000 vs previous 30 days".
 * `good` decides which direction reads as positive (default: up is good).
 */
export function Delta({
  delta,
  money,
  label,
  good = "up",
  className,
}: {
  delta: number;
  money?: boolean;
  label?: string;
  good?: "up" | "down" | "none";
  className?: string;
}) {
  const positive = good === "none" || delta === 0 ? null : (delta > 0) === (good === "up");
  return (
    <span className={cn("text-[13px] leading-5 text-hp-muted tabular-nums", className)}>
      <span
        className={cn(
          "font-medium",
          positive === true && "text-success-foreground",
          positive === false && "text-destructive-foreground",
          positive === null && "text-hp-ink",
        )}
      >
        {formatDelta(delta, money)}
      </span>
      {label ? ` ${label}` : null}
    </span>
  );
}
