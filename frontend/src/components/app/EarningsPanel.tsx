"use client";

// LoopAI's "Revenue Analytics" card for both sides: a period picker, a legend column with the
// totals (green released, blue locked in escrow, amber tax) and one insight line, and the
// dot-matrix chart. The freelancer reads it as earnings, the client as spend.
import { useMemo, useState } from "react";
import { formatPKR } from "@/lib/milepay/format";
import { useEarningsSeries } from "@/lib/milepay/hooks";
import { Panel } from "./Card";
import { EmptyState } from "./EmptyState";
import { EarningsDots, type EarningsColumn } from "./freelancer/EarningsDots";
import { Swatch, type SwatchTone } from "./freelancer/parts";
import { Money } from "./Money";
import { SegmentedTabs } from "./Tabs";

type Period = "7d" | "30d" | "6m";
const PERIODS: Record<Period, { granularity: "day" | "month"; count: number; noun: string }> = {
  "7d": { granularity: "day", count: 7, noun: "day" },
  "30d": { granularity: "day", count: 30, noun: "day" },
  "6m": { granularity: "month", count: 6, noun: "month" },
};

export function EarningsPanel({
  title,
  description,
  releasedLabel,
  lockedLabel,
  taxLabel,
  empty,
  insight,
}: {
  title: string;
  description: string;
  releasedLabel: string;
  lockedLabel: string;
  /** Show the tax total (freelancer side). */
  taxLabel?: string;
  /** Body of the empty state when nothing moved in the period. */
  empty: string;
  /** The insight line for the best period: (label, amount) → text. */
  insight: (best: string, amount: string, noun: string) => string;
}) {
  const [period, setPeriod] = useState<Period>("30d");
  const p = PERIODS[period];
  const series = useEarningsSeries(p.granularity, p.count);
  const columns: EarningsColumn[] = useMemo(
    () =>
      series.map((b) => ({
        key: b.key,
        label: b.label,
        title: new Date(b.start).toLocaleDateString("en-US", p.granularity === "day" ? { weekday: "short", month: "short", day: "numeric" } : { month: "long", year: "numeric" }),
        released: b.released,
        locked: b.funded,
        tax: taxLabel ? b.tax : undefined,
      })),
    [series, p.granularity, taxLabel],
  );
  const released = series.reduce((s, b) => s + b.released, 0);
  const locked = series.reduce((s, b) => s + b.funded, 0);
  const tax = series.reduce((s, b) => s + b.tax, 0);
  const best = series.reduce<(typeof series)[number] | null>((a, b) => (b.released > (a?.released ?? 0) ? b : a), null);

  const totals: { label: string; tone: SwatchTone; amount: number }[] = [
    { label: releasedLabel, tone: "released", amount: released },
    { label: lockedLabel, tone: "escrow", amount: locked },
    ...(taxLabel ? [{ label: taxLabel, tone: "tax" as const, amount: tax }] : []),
  ];

  return (
    <Panel
      action={
        <SegmentedTabs
          items={[
            { value: "7d", label: "7 days" },
            { value: "30d", label: "30 days" },
            { value: "6m", label: "6 months" },
          ]}
          label="Chart period"
          onValueChange={setPeriod}
          size="sm"
          value={period}
        />
      }
      description={description}
      id="earnings"
      title={title}
    >
      <div className="grid grid-cols-[176px_minmax(0,1fr)] gap-6 max-tablet:grid-cols-1 max-tablet:gap-5">
        <dl className="m-0 grid content-start gap-4 max-tablet:grid-cols-3 max-tablet:gap-3">
          {totals.map((t) => (
            <div className="grid min-w-0 gap-0.5" key={t.label}>
              <dt className="flex items-center gap-2 text-[13px] leading-5 text-hp-muted">
                <Swatch tone={t.tone} />
                <span className="truncate">{t.label}</span>
              </dt>
              <dd className="m-0 font-display text-[20px] leading-7 font-semibold text-hp-ink tabular-nums max-tablet:text-[16px] max-tablet:leading-6">
                <Money amount={t.amount} compact={t.amount >= 10_000_000} />
              </dd>
            </div>
          ))}
          <p className="m-0 rounded-[12px] bg-hp-plate p-3 text-[13px] leading-5 text-hp-body shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] max-tablet:col-span-3">
            {best && best.released > 0 ? insight(best.label, formatPKR(best.released), p.noun) : empty}
          </p>
        </dl>
        {released + locked > 0 ? (
          <EarningsDots columns={columns} key={period} label={`${releasedLabel} and ${lockedLabel.toLowerCase()} per ${p.noun}`} lockedLabel={lockedLabel} releasedLabel={releasedLabel} />
        ) : (
          <EmptyState body={empty} title="No money moved in this period" />
        )}
      </div>
    </Panel>
  );
}
