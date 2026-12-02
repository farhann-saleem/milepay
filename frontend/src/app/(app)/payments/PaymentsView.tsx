"use client";

// /payments (client): every movement of the client's money, newest first. "Funded"
// when they fund a milestone, "Released to …" when they approve. Each row opens a receipt with
// the ledger hash and the freelancer's tax line (informational). A CSV of the current view can
// be downloaded. Everything is recorded in the escrow ledger; no real money moves in the demo.
import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/app/Avatar";
import { Button } from "@/components/app/Button";
import { Panel } from "@/components/app/Card";
import {
  paymentsCsv,
  useFundingQueue,
  usePaymentRows,
  useReviewQueue,
  type PaymentRow,
} from "@/components/app/client/data";
import { FundingList } from "@/components/app/client/FundingList";
import { ReviewQueue } from "@/components/app/client/ReviewQueue";
import { ApiMessage } from "@/components/app/client/engineCall";
import { DownloadIcon, ReceiptIcon } from "@/components/app/client/icons";
import { ReceiptDialog } from "@/components/app/client/ReceiptDialog";
import { Select } from "@/components/app/Field";
import { LockIcon, UnlockIcon } from "@/components/app/icons";
import { Money } from "@/components/app/Money";
import { KpiStrip, Page, SectionHead } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { U_INSET, UEmpty, UPerson, UTable, UTd, UTh, UTr, UTwoLine } from "@/components/app/kit/Table";
import { U_BTN_ROW_QUIET, U_BTN_WHITE, U_CARD, U_FOCUS } from "@/components/app/kit/tokens";
import { Tabs } from "@/components/app/Tabs";
import { cn } from "@/lib/cn";
import {
  formatDate,
  formatDateTime,
  toDateInput,
} from "@/lib/milepay/format";
import { useKpis, useNow, useSession } from "@/lib/milepay/hooks";

type Kind = "all" | "locked" | "released";
const PAGE = 12;

function Movement({ row }: { row: PaymentRow }) {
  const released = row.kind === "released";
  const Icon = released ? UnlockIcon : LockIcon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 [baseline-source:last] text-[13px] leading-[18px] font-medium whitespace-nowrap",
        released ? "text-success-foreground" : "text-hp-ink",
      )}
    >
      <Icon
        aria-hidden="true"
        className="size-3.5 shrink-0"
        strokeWidth={2.25}
      />
      {released ? "Released" : "Funded"}
    </span>
  );
}

export function PaymentsView() {
  const { user } = useSession();
  const rows = usePaymentRows();
  const kpis = useKpis();
  const now = useNow();
  const [kind, setKind] = useState<Kind>("all");
  const [who, setWho] = useState("all");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<PaymentRow | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const review = useReviewQueue();
  const funding = useFundingQueue();
  const waiting = review.filter((r) => !r.frozen).length;
  const fundable = funding.filter((f) => f.kind !== "awaiting_acceptance").length;

  // /payments#MP000123 opens that receipt (the dashboard's "View receipt" links here), on
  // arrival and whenever the hash changes on this page.
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  useEffect(() => {
    const fromHash = () => {
      const no = decodeURIComponent(window.location.hash.slice(1));
      if (!no) return;
      if (no === "review" || no === "funding") {
        document.getElementById(no)?.scrollIntoView({ block: "start" });
        return;
      }
      const hit = rowsRef.current.find((r) => r.receiptNo === no);
      if (hit) setOpen(hit);
    };
    if (rowsRef.current.length) fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [rows.length > 0]);

  const people = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of rows)
      if (r.counterparty) m.set(r.counterparty.id, r.counterparty.name);
    return [...m.entries()].map(([value, label]) => ({ value, label }));
  }, [rows]);

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (kind === "all" || r.kind === kind) &&
          (who === "all" || r.counterparty?.id === who),
      ),
    [rows, kind, who],
  );

  const totals = useMemo(() => {
    let paid = 0;
    let tax = 0;
    let releases = 0;
    for (const r of rows)
      if (r.kind === "released") {
        paid += r.amount;
        tax += r.tax?.tax ?? 0;
        releases += 1;
      }
    return { paid, tax, releases };
  }, [rows]);

  if (!user) return null;
  const escrow = kpis.items.find((k) => k.key === "escrow");
  const paid30 = kpis.items.find((k) => k.key === "paid");

  const download = () => {
    try {
      const blob = new Blob([paymentsCsv(filtered)], {
        type: "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const slug = user.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      a.href = url;
      a.download = `milepay-payments-${slug}-${toDateInput(now)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setCsvError(null);
    } catch {
      setCsvError(
        "Your browser blocked the download. Try again, or allow downloads for this site.",
      );
    }
  };

  const visible = filtered.slice(0, shown);

  if (!rows.length && !review.length && !funding.length)
    return (
      <Page title="Payments">
        <div className="max-w-[760px]">
          <PageFirstTime page="payments" />
        </div>
      </Page>
    );

  return (
    <Page
      actions={
        <button className={U_BTN_WHITE} disabled={!filtered.length} onClick={download} type="button">
          <DownloadIcon />
          Download CSV
        </button>
      }
      title="Payments"
    >
      <KpiStrip
        items={[
          { label: "Locked", value: <Money amount={escrow?.value ?? 0} /> },
          { label: "Paid (30 days)", value: <Money amount={paid30?.value ?? 0} /> },
          { label: "Paid (all time)", value: <Money amount={totals.paid} /> },
          { label: "Waiting for you", value: String(waiting + fundable), tone: waiting + fundable ? "blue" : "ink" },
        ]}
      />

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4 max-desktop:grid-cols-1">
        <Panel
          className="scroll-mt-28"
          id="review"
          title={
            <>
              Waiting for your review{" "}
              <span className="font-normal text-(--u-muted) tabular-nums">{waiting}</span>
            </>
          }
        >
          <ReviewQueue limit={3} />
        </Panel>
        <Panel className="scroll-mt-28" id="funding" title="Lock money">
          <FundingList />
        </Panel>
      </div>

      {csvError ? (
        <ApiMessage
          action={
            <Button onClick={() => setCsvError(null)} size="sm" tone="ghost">
              Dismiss
            </Button>
          }
          title="Couldn't download the CSV"
          tone="error"
        >
          {csvError}
        </ApiMessage>
      ) : null}

      <section aria-labelledby="movements-title" className="grid min-w-0 grid-cols-1 gap-3" id="movements">
        <SectionHead id="movements-title" title="History">
          {people.length > 1 ? (
            <div className="w-[220px] max-tablet:w-full">
              <label className="sr-only" htmlFor="payments-who">
                Freelancer
              </label>
              <Select
                id="payments-who"
                onChange={(e) => {
                  setWho(e.target.value);
                  setShown(PAGE);
                }}
                options={[{ value: "all", label: "All freelancers" }, ...people]}
                value={who}
              />
            </div>
          ) : null}
        </SectionHead>
        <div className="grid grid-cols-1 gap-2">
          <Tabs
            idPrefix="pay"
            items={[
              {
                value: "all",
                label: "All",
                count: rows.filter(
                  (r) => who === "all" || r.counterparty?.id === who,
                ).length,
              },
              {
                value: "locked",
                label: "Funded",
                count: rows.filter(
                  (r) =>
                    r.kind === "locked" &&
                    (who === "all" || r.counterparty?.id === who),
                ).length,
              },
              {
                value: "released",
                label: "Released",
                count: rows.filter(
                  (r) =>
                    r.kind === "released" &&
                    (who === "all" || r.counterparty?.id === who),
                ).length,
              },
            ]}
            label="Filter movements"
            onValueChange={(v) => {
              setKind(v);
              setShown(PAGE);
            }}
            value={kind}
          />
          <div aria-labelledby={`pay-${kind}`} role="tabpanel">
            {!rows.length ? (
              <div className={U_CARD}>
                <UEmpty sub="Funding and releases show up here with a receipt." title="No payments yet" />
              </div>
            ) : !filtered.length ? (
              <div className={U_CARD}>
                <UEmpty sub="Nothing matches this filter." title="No movements" />
              </div>
            ) : (
              <>
                <UTable className="max-tablet:hidden" label="History">
                  <thead>
                    <tr>
                      <UTh className="w-[88px]">Date</UTh>
                      <UTh className="w-[120px]" inset={U_INSET.status}>
                        Movement
                      </UTh>
                      <UTh hide="narrow" inset={U_INSET.person}>
                        Freelancer
                      </UTh>
                      <UTh>Milestone</UTh>
                      <UTh align="right" className="w-[128px]">
                        Amount
                      </UTh>
                      <UTh className="w-[112px]">
                        <span className="sr-only">Receipt</span>
                      </UTh>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((r) => (
                      <UTr key={r.entry.id}>
                        <UTd className="whitespace-nowrap text-(--u-muted) tabular-nums">
                          <time dateTime={r.entry.at} title={formatDateTime(r.entry.at)}>
                            {formatDate(r.entry.at, now)}
                          </time>
                        </UTd>
                        <UTd>
                          <Movement row={r} />
                        </UTd>
                        <UTd hide="narrow">
                          <UPerson sub={r.counterparty?.contact?.name} user={r.counterparty} />
                        </UTd>
                        <UTd>
                          <UTwoLine main={r.milestone.title} sub={`#${r.contract.no} · ${r.receiptNo}`} />
                        </UTd>
                        <UTd align="right">
                          <Money amount={r.amount} className="font-medium" />
                        </UTd>
                        <UTd>
                          <span className="flex justify-end">
                            <button aria-label={`Receipt ${r.receiptNo}`} className={U_BTN_ROW_QUIET} onClick={() => setOpen(r)} type="button">
                              <ReceiptIcon />
                              Receipt
                            </button>
                          </span>
                        </UTd>
                      </UTr>
                    ))}
                  </tbody>
                </UTable>

                <ul className="m-0 grid list-none gap-2 p-0 tablet:hidden">
                  {visible.map((r) => (
                    <li key={r.entry.id}>
                      <button
                        className={cn(U_CARD, U_FOCUS, "grid w-full gap-2 p-4 text-left transition-colors duration-150 hover:bg-(--u-hover)")}
                        onClick={() => setOpen(r)}
                        type="button"
                      >
                        <span className="flex items-center justify-between gap-3">
                          <Movement row={r} />
                          <span className="text-[13px] leading-5 text-(--u-muted) tabular-nums">
                            {formatDate(r.entry.at, now)}
                          </span>
                        </span>
                        <span className="text-[15px] leading-5 font-medium text-hp-ink">
                          {r.milestone.title}
                        </span>
                        <span className="flex items-center justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-2">
                            <Avatar
                              name={r.counterparty?.name ?? "?"}
                              size={24}
                              src={r.counterparty?.avatar}
                            />
                            <span className="truncate text-[13px] leading-5 text-hp-body">
                              {r.counterparty?.name}
                            </span>
                          </span>
                          <Money
                            amount={r.amount}
                            className="text-[15px] font-semibold text-hp-ink"
                          />
                        </span>
                        <span className="flex items-center gap-1.5 text-[12px] leading-4 text-hp-muted">
                          <ReceiptIcon
                            aria-hidden="true"
                            className="size-3.5"
                          />
                          Receipt {r.receiptNo} · #{r.contract.no}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                  <p className="m-0 text-[13px] leading-5 text-(--u-muted) tabular-nums">
                    Showing {visible.length} of {filtered.length}
                  </p>
                  {filtered.length > shown ? (
                    <Button
                      onClick={() => setShown((n) => n + PAGE)}
                      size="sm"
                      tone="ghost"
                    >
                      Show more
                    </Button>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <ReceiptDialog
        onClose={() => {
          setOpen(null);
          if (window.location.hash) history.replaceState(null, "", window.location.pathname);
        }}
        row={open}
      />
    </Page>
  );
}
