"use client";

// The tax breakdown, calculated by the engine's tax function (never by the browser form):
// the final record after release, otherwise the engine's preview for this amount.
import { COUNTRIES, INCOME_TYPE_LABEL } from "@/lib/milepay/constants";
import { formatDateTime, formatPKR, formatRate } from "@/lib/milepay/format";
import type { MilestoneDetail } from "@/lib/milepay/selectors";
import { Panel } from "../Card";
import { CircleCheckIcon, DashedCircleIcon } from "../icons";

export function TaxPanel({ d }: { d: MilestoneDetail }) {
  const t = d.tax;
  const country = COUNTRIES[d.contract.country]?.name ?? d.contract.country;
  const freelancer = d.freelancer?.name ?? "The freelancer";
  const mine = d.side === "freelancer";
  const why =
    t.type === "export"
      ? mine
        ? "Client abroad, you’re PSEB registered: 0.25% final tax."
        : `${freelancer} is PSEB registered: 0.25% final tax.`
      : t.type === "export_unregistered"
        ? mine
          ? `Client in ${country}, you’re not PSEB registered: example rate.`
          : `${freelancer} is not PSEB registered: example rate.`
        : "Client in Pakistan: example domestic rates.";

  return (
    <Panel
      action={
        <span className={`inline-flex items-center gap-1.5 text-[13px] leading-5 font-medium ${d.taxIsFinal ? "text-success-foreground" : "text-hp-muted"}`}>
          {d.taxIsFinal ? <CircleCheckIcon className="size-3.5" strokeWidth={2.25} /> : <DashedCircleIcon className="size-3.5" strokeWidth={2.25} />}
          {d.taxIsFinal ? "Final" : "Preview"}
        </span>
      }
      bodyClassName="grid gap-3"
      description={INCOME_TYPE_LABEL[t.type]}
      id="tax"
      title="Tax"
    >
      <p className="m-0 text-[13px] leading-5 text-hp-muted">{why}</p>
      <dl className="m-0 grid gap-0 text-[14px] leading-5">
        <Row label="Milestone amount" value={formatPKR(t.gross)} />
        {t.lines.map((l) => (
          <Row key={l.key} label={`${l.label} · ${formatRate(l.rate)}`} muted value={`−${formatPKR(l.amount)}`} />
        ))}
        <Row label="Total tax" value={formatPKR(t.tax)} />
        <Row emphasis label={d.side === "freelancer" ? "You receive" : `${freelancer} receives`} value={formatPKR(t.net)} />
      </dl>
      {d.taxIsFinal && d.milestone.releasedAt ? (
        <p className="m-0 text-[12px] leading-4 text-hp-muted tabular-nums">Recorded at release, {formatDateTime(d.milestone.releasedAt)}.</p>
      ) : null}
    </Panel>
  );
}

function Row({ label, value, muted, emphasis }: { label: string; value: string; muted?: boolean; emphasis?: boolean }) {
  return (
    <div className={`flex min-w-0 items-baseline justify-between gap-4 border-b border-(--u-line) py-2 last:border-b-0 ${emphasis ? "pt-3" : ""}`}>
      <dt className={`min-w-0 ${muted ? "text-hp-muted" : emphasis ? "font-medium text-hp-ink" : "text-hp-ink"}`}>{label}</dt>
      <dd className={`m-0 shrink-0 tabular-nums ${emphasis ? "font-display text-[18px] leading-6 font-semibold text-hp-ink" : muted ? "text-hp-muted" : "text-hp-ink"}`}>
        {value}
      </dd>
    </div>
  );
}
