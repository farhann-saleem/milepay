"use client";

// A receipt for one escrow movement (lock or release): who, what, how much, the freelancer's
// tax on a release (informational for the client: it never changes what they pay), and the
// ledger entry with its SHA256 hash and the chain check. No real money moves in the demo.
import { useState } from "react";
import { INCOME_TYPE_LABEL } from "@/lib/milepay/constants";
import { formatDateTime, formatPKR, formatRate } from "@/lib/milepay/format";
import { useChain, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { Button } from "../Button";
import { Dialog, DialogClose } from "../Dialog";
import { CheckIcon, CircleCheckIcon, CopyIcon, AlertIcon } from "../icons";
import { Money } from "../Money";
import type { PaymentRow } from "./data";

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 py-2 max-tablet:grid-cols-1 max-tablet:gap-0.5">
      <dt className="text-[13px] leading-5 text-hp-muted">{k}</dt>
      <dd className="m-0 min-w-0 text-[14px] leading-5 text-hp-ink">
        {children}
      </dd>
    </div>
  );
}

export function ReceiptDialog({
  row,
  onClose,
}: {
  row: PaymentRow | null;
  onClose: () => void;
}) {
  const { user } = useSession();
  const chain = useChain();
  const [copied, setCopied] = useState(false);
  const r = row;
  const released = r?.kind === "released";

  const copy = async () => {
    if (!r) return;
    try {
      await navigator.clipboard.writeText(r.entry.hash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog
      description={
        r
          ? `${released ? "Release" : "Funded"} · ${formatDateTime(r.entry.at)}`
          : undefined
      }
      footer={
        <>
          <Button onClick={copy} tone="gray">
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Hash copied" : "Copy hash"}
          </Button>
          <DialogClose>Close</DialogClose>
        </>
      }
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      open={!!r}
      size="md"
      title={r ? `Receipt ${r.receiptNo}` : "Receipt"}
    >
      {r ? (
        <div className="grid gap-4">
          <div className="rounded-[12px] border border-(--u-line) bg-(--u-plate) px-4 py-3">
            <p className="m-0 text-[13px] leading-5 text-hp-muted">{r.label}</p>
            <p className="m-0 font-display text-[28px] leading-9 font-semibold text-hp-ink tabular-nums">
              {formatPKR(r.amount)}
            </p>
          </div>

          <dl className="m-0 grid divide-y divide-(--u-line)">
            <Row k="From">
              {released
                ? "MilePay escrow"
                : `${user?.name ?? "You"}${user?.contact ? ` (${user.contact.name})` : ""}`}
            </Row>
            <Row k="To">
              {released
                ? (r.counterparty?.name ?? "Freelancer")
                : "MilePay escrow ledger"}
            </Row>
            <Row k="Contract">
              #{r.contract.no} · {r.contract.title}
            </Row>
            <Row k="Milestone">
              <a
                className="text-hp-ink underline-offset-2 hover:underline"
                href={routes.milestone(r.milestone.id)}
              >
                M{r.milestone.n} · {r.milestone.title}
              </a>
            </Row>
            <Row k="You paid">
              <Money amount={r.amount} className="font-medium" />{" "}
              {released ? "(released on your approval)" : "(in escrow)"}
            </Row>
          </dl>

          {released && r.tax ? (
            <section aria-labelledby="receipt-tax" className="grid gap-2">
              <h3
                className="m-0 text-[14px] leading-5 font-semibold text-hp-ink"
                id="receipt-tax"
              >
                {r.counterparty?.name ?? "The freelancer"}&apos;s tax{" "}
                <span className="font-normal text-hp-muted">· paid by them</span>
              </h3>
              <dl className="m-0 grid gap-1 rounded-[12px] border border-(--u-line) bg-(--u-plate) px-4 py-3 text-[13px] leading-5">
                <div className="flex justify-between gap-3">
                  <dt className="text-hp-body">Income type</dt>
                  <dd className="m-0 text-hp-ink">
                    {INCOME_TYPE_LABEL[r.tax.type]}
                  </dd>
                </div>
                {r.tax.lines.map((l) => (
                  <div className="flex justify-between gap-3" key={l.key}>
                    <dt className="text-hp-body">
                      {l.label} ({formatRate(l.rate)})
                    </dt>
                    <dd className="m-0 text-hp-ink tabular-nums">
                      {formatPKR(l.amount)}
                    </dd>
                  </div>
                ))}
                <div className="mt-1 flex justify-between gap-3 border-t border-(--u-line) pt-2 font-medium">
                  <dt className="text-hp-ink">They receive</dt>
                  <dd className="m-0 text-hp-ink tabular-nums">
                    {formatPKR(r.tax.net)}
                  </dd>
                </div>
              </dl>
            </section>
          ) : null}

          <section aria-labelledby="receipt-ledger" className="grid gap-2">
            <h3
              className="m-0 text-[14px] leading-5 font-semibold text-hp-ink"
              id="receipt-ledger"
            >
              Ledger entry #{r.entry.id}
            </h3>
            <p className="m-0 font-mono text-[12px] leading-5 break-all text-hp-body">
              <span className="text-hp-muted">hash </span>
              {r.entry.hash}
            </p>
            <p className="m-0 font-mono text-[12px] leading-5 break-all text-hp-muted">
              prev {r.entry.prev}
            </p>
            <p
              className={`m-0 flex items-center gap-1.5 text-[13px] leading-5 font-medium ${chain.ok ? "text-success-foreground" : "text-destructive-foreground"}`}
            >
              {chain.ok ? (
                <CircleCheckIcon
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={2.25}
                />
              ) : (
                <AlertIcon
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={2.25}
                />
              )}
              {chain.ok
                ? `Nothing was changed · ${chain.count} entries checked`
                : `Chain broken at entry #${chain.brokenAt}`}
            </p>
          </section>

        </div>
      ) : null}
    </Dialog>
  );
}
