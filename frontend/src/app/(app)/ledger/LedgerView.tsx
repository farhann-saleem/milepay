"use client";

// /ledger (freelancer): every release with its server-calculated tax. Totals for export (PSEB
// 0.25%), export without PSEB and domestic; the hash chain's health ("Chain intact") with a
// verify and a tamper test; the released milestones (filterable, stacked cards on phones) and a
// CSV download of what's shown.
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/app/Button";
import { Panel } from "@/components/app/Card";
import { EmptyState } from "@/components/app/EmptyState";
import { downloadText, toCsv } from "@/components/app/freelancer/csv";
import { DownloadIcon } from "@/components/app/freelancer/icons";
import { REVEAL, stagger } from "@/components/app/freelancer/motion";
import { Fact, IncomeTypeText, PersonCell, SearchField, ShowMore } from "@/components/app/freelancer/parts";
import { AlertIcon, FileIcon, ShieldIcon } from "@/components/app/icons";
import { Money } from "@/components/app/Money";
import { KpiStrip, Page } from "@/components/app/kit/Page";
import { PageFirstTime } from "@/components/app/kit/PageFirstTime";
import { U_BTN_WHITE } from "@/components/app/kit/tokens";
import { FOCUS_RING } from "@/components/app/styles";
import { Table, TBody, TD, TH, THead, TR } from "@/components/app/Table";
import { Tabs } from "@/components/app/Tabs";
import { cn } from "@/lib/cn";
import { COUNTRIES, INCOME_TYPE_LABEL, TAX_RATES } from "@/lib/milepay/constants";
import { formatDate, formatNumber, formatPKR, formatRate, shortHash, toDateInput } from "@/lib/milepay/format";
import { useChain, useNow, useSession, useTaxLedger } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import type { TaxLedgerRow } from "@/lib/milepay/selectors";
import { actions } from "@/lib/milepay/store";
import type { IncomeType, User } from "@/lib/milepay/types";

type Filter = "all" | IncomeType;
const TYPES: IncomeType[] = ["export", "export_unregistered", "domestic"];
const rateOf = (t: IncomeType) => TAX_RATES[t].reduce((s, l) => s + l.rate, 0);


/* ------------------------------------------------------------------ chain */

function ChainPanel() {
  const chain = useChain();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const now = useNow();
  return (
    <Panel id="chain" title="Record check">
      <div className="grid gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-hp-plate", chain.ok ? "text-success-foreground" : "text-destructive-foreground")}
          >
            {chain.ok ? <ShieldIcon className="size-5" /> : <AlertIcon className="size-5" />}
          </span>
          <div className="min-w-0">
            <p className={cn("m-0 font-display text-[20px] leading-7 font-semibold", chain.ok ? "text-hp-ink" : "text-destructive-foreground")}>
              {chain.ok ? "Nothing was changed" : "Something was changed"}
            </p>
            <p className="m-0 text-[13px] leading-5 text-hp-muted">
              {chain.ok ? "Every entry is sealed to the one before" : `Entry #${chain.brokenAt} doesn't match its hash.`}
            </p>
          </div>
        </div>
        <dl className="m-0 grid grid-cols-2 gap-3 rounded-[12px] bg-hp-plate p-3 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
          <Fact label="Entries">{formatNumber(chain.count)}</Fact>
          <Fact label={chain.ok ? "Latest hash" : "Broken at"}>
            <span className="font-mono text-[13px]">{chain.ok ? shortHash(chain.last) : `#${chain.brokenAt}`}</span>
          </Fact>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              const r = actions.verifyLedger();
              setResult({ ok: r.ok && r.code === "chain_intact", text: `${r.status} · ${r.note} (checked ${new Date(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })})` });
            }}
            size="sm"
            tone="gray"
          >
            Verify again
          </Button>
          <Button
            onClick={() => {
              const r = actions.tamperLedger();
              setResult({ ok: !r.ok, text: `${r.status} ${r.code} · Refused: the log can only be added to, never edited.` });
            }}
            size="sm"
            tone="gray"
          >
            Try to edit a row
          </Button>
        </div>
        <p aria-live="polite" className={cn("m-0 min-h-5 text-[13px] leading-5 tabular-nums", result ? (result.ok ? "text-success-foreground" : "text-destructive-foreground") : "text-hp-muted")}>
          {result?.text ?? ""}
        </p>
      </div>
    </Panel>
  );
}

function RatesPanel({ user }: { user: User }) {
  return (
    <Panel id="rates" title="How your tax is worked out">
      <ul className="m-0 grid list-none p-0">
        {TYPES.map((t) => (
          <li className="grid gap-0.5 border-b border-hp-line py-3 first:pt-0 last:border-b-0 last:pb-0" key={t}>
            <span className="flex items-baseline justify-between gap-3 text-[14px] leading-5">
              <span className="font-medium text-hp-ink">{INCOME_TYPE_LABEL[t]}</span>
              <span className="text-hp-ink tabular-nums">{formatRate(rateOf(t))}</span>
            </span>
            <span className="text-[13px] leading-5 text-hp-muted">
              {t === "export" ? "Client abroad, you’re PSEB registered. Final tax." : t === "export_unregistered" ? "Client abroad, no PSEB number. Example rate." : "Client in Pakistan. Example rates."}
            </span>
          </li>
        ))}
      </ul>
      <p className="m-0 mt-3 text-[13px] leading-5 text-hp-body">
        {user.pseb ? (
          <>
            PSEB number <span className="font-medium text-hp-ink tabular-nums">{user.pseb}</span> on file.
          </>
        ) : (
          "No PSEB number on file."
        )}{" "}
        Not tax advice.
      </p>
    </Panel>
  );
}

/* ----------------------------------------------------------------- table */

function ReleasesTable({ rows, now }: { rows: TaxLedgerRow[]; now: number }) {
  const totals = rows.reduce((t, r) => ({ gross: t.gross + r.record.gross, tax: t.tax + r.record.tax, net: t.net + r.record.net }), { gross: 0, tax: 0, net: 0 });
  return (
    <>
      <Table className="table-fixed" wrapperClassName="max-lg:hidden">
        <THead>
          <TR>
            <TH className="w-[10%]">Released</TH>
            <TH className="w-[22%]">
              {/* lines up with the client's name, not the 28px avatar (+ 12px gap) */}
              <span className="block pl-10">Client</span>
            </TH>
            <TH className="w-[23%]">Milestone</TH>
            <TH className="w-[17%]">Tax type</TH>
            <TH align="right" className="w-[11%]">
              Gross
            </TH>
            <TH align="right" className="w-[8%]">
              Tax
            </TH>
            <TH align="right" className="w-[11%]">
              Net
            </TH>
          </TR>
        </THead>
        <TBody>
          {rows.map((r, i) => (
            <TR className={REVEAL} interactive key={r.record.milestone} style={stagger(Math.min(i, 12), 0, 30)}>
              <TD className="text-hp-body tabular-nums">{formatDate(r.record.at, now)}</TD>
              <TD>
                <PersonCell size={28} sub={COUNTRIES[r.contract.country].name} user={r.counterparty} />
              </TD>
              <TD>
                <Link className={cn("block truncate rounded-sm font-medium text-hp-ink no-underline hover:underline", FOCUS_RING)} href={routes.milestone(r.milestone.id)}>
                  {r.milestone.title}
                </Link>
                <span className="block text-[12px] leading-4 text-hp-muted tabular-nums">
                  #{r.contract.no} · entry {r.record.entry}
                </span>
              </TD>
              <TD className="truncate text-[13px] text-hp-body">
                <IncomeTypeText type={r.record.type} withRate={false} />
              </TD>
              <TD align="right">
                <Money amount={r.record.gross} currency={false} />
              </TD>
              <TD align="right" className="text-hp-body">
                <Money amount={r.record.tax} currency={false} />
              </TD>
              <TD align="right" className="font-medium">
                <Money amount={r.record.net} currency={false} />
              </TD>
            </TR>
          ))}
        </TBody>
        <tfoot>
          <tr className="border-t border-hp-ink/20">
            <td className="h-12 text-[13px] font-medium text-hp-ink" colSpan={4}>
              Total shown, PKR
            </td>
            <td className="px-3 text-right font-medium text-hp-ink tabular-nums">
              <Money amount={totals.gross} currency={false} />
            </td>
            <td className="px-3 text-right text-hp-body tabular-nums">
              <Money amount={totals.tax} currency={false} />
            </td>
            <td className="pl-3 text-right font-semibold text-hp-ink tabular-nums">
              <Money amount={totals.net} currency={false} />
            </td>
          </tr>
        </tfoot>
      </Table>

      <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2 p-0 tablet:grid-cols-[repeat(2,minmax(0,1fr))] lg:hidden">
        {rows.map((r, i) => (
          <li className={REVEAL} key={r.record.milestone} style={stagger(Math.min(i, 8), 0, 40)}>
            <Link
              className={cn("grid h-full grid-cols-[minmax(0,1fr)] content-between gap-3 rounded-[14px] bg-hp-plate p-4 no-underline shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]", FOCUS_RING)}
              href={routes.milestone(r.milestone.id)}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate text-[15px] leading-5 font-medium text-hp-ink">{r.milestone.title}</span>
                  <span className="block truncate text-[13px] leading-5 text-hp-muted">
                    {r.counterparty?.name} · {formatDate(r.record.at, now)}
                  </span>
                </span>
                <Money amount={r.record.net} className="shrink-0 text-[14px] leading-5 font-semibold text-hp-ink" />
              </span>
              <span className="grid grid-cols-3 gap-2">
                <Fact label="Gross">{formatPKR(r.record.gross, { compact: true })}</Fact>
                <Fact label="Tax">{formatPKR(r.record.tax)}</Fact>
                <Fact label="Type">{INCOME_TYPE_LABEL[r.record.type]}</Fact>
              </span>
            </Link>
          </li>
        ))}
        <li className="flex items-center justify-between gap-3 px-1 pt-2 text-[13px] leading-5 tabular-nums tablet:col-span-2">
          <span className="text-hp-muted">Net shown</span>
          <Money amount={totals.net} className="font-semibold text-hp-ink" />
        </li>
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------- page */

export function LedgerView() {
  const { user } = useSession();
  const ledger = useTaxLedger();
  const chain = useChain();
  const now = useNow();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const LIMIT = 10;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ledger.rows.filter(
      (r) =>
        (filter === "all" || r.record.type === filter) &&
        (!q || `${r.milestone.title} ${r.counterparty?.name ?? ""} #${r.contract.no} ${r.contract.title}`.toLowerCase().includes(q)),
    );
  }, [ledger.rows, filter, search]);

  if (!user) return null;

  const download = () => {
    const csv = toCsv(
      ["released_at", "contract", "client", "client_country", "milestone", "income_type", "gross_pkr", "tax_pkr", "net_pkr", "ledger_entry"],
      rows.map((r) => [r.record.at, `#${r.contract.no}`, r.counterparty?.name ?? "", r.contract.country, r.milestone.title, r.record.type, r.record.gross, r.record.tax, r.record.net, r.record.entry]),
    );
    const slug = user.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    downloadText(`milepay-ledger-${slug}-${filter}-${toDateInput(now)}.csv`, csv);
  };

  if (!ledger.rows.length)
    return (
      <Page title="Ledger">
        <div className="max-w-[760px]">
          <PageFirstTime page="ledger" />
        </div>
      </Page>
    );

  return (
    <Page
      actions={
        <button className={U_BTN_WHITE} disabled={!rows.length} onClick={download} type="button">
          <DownloadIcon />
          Download CSV
        </button>
      }
      title="Ledger"
    >
      <KpiStrip
        items={[
          { label: "Released", value: <Money amount={ledger.totals.gross} /> },
          { label: "Tax", value: <Money amount={ledger.totals.tax} /> },
          { label: "Net to you", value: <Money amount={ledger.totals.net} /> },
          { label: "Records", value: chain.ok ? "Safe" : "Changed", tone: chain.ok ? "ink" : "blue" },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-4">
        <Panel
          action={<SearchField className="w-56 max-tablet:w-full" label="Search releases" onChange={setSearch} placeholder="Search releases" value={search} />}
          className={cn(REVEAL, "max-tablet:[&>header>div:last-child]:w-full")}
          id="releases"
          title="Released milestones"
        >
          <Tabs
            className="mb-2"
            idPrefix="lg"
            items={[
              { value: "all", label: "All", count: ledger.totals.count },
              ...TYPES.filter((t) => ledger.byType[t].count > 0 || t === filter).map((t) => ({ value: t, label: INCOME_TYPE_LABEL[t], count: ledger.byType[t].count })),
            ]}
            label="Tax type"
            onValueChange={(v) => {
              setFilter(v as Filter);
              setOpen(false);
            }}
            value={filter}
          />
          <div aria-labelledby={`lg-${filter}`} className="max-tablet:pt-2" key={filter} role="tabpanel">
            {rows.length ? (
              <>
                <ReleasesTable now={now} rows={open ? rows : rows.slice(0, LIMIT)} />
                <ShowMore noun="releases" onToggle={() => setOpen((o) => !o)} open={open} shown={LIMIT} total={rows.length} />
              </>
            ) : (
              <EmptyState
                body={search ? "Try a client, a milestone or a contract number." : "Releases appear here when a client approves a milestone."}
                icon={<FileIcon />}
                title={search ? `Nothing matches “${search}”` : "No releases here yet"}
              />
            )}
          </div>
        </Panel>

        <div className="grid min-w-0 grid-cols-2 gap-4 max-tablet:grid-cols-1">
          <div className={cn(REVEAL, "min-w-0 [&>section]:h-full")} style={stagger(1, 160)}>
            <ChainPanel />
          </div>
          <div className={cn(REVEAL, "min-w-0 [&>section]:h-full")} style={stagger(2, 160)}>
            <RatesPanel user={user} />
          </div>
        </div>
      </div>
    </Page>
  );
}
