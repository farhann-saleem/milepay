// Scene 4: the tax-compliance ledger, opened as a Safari web app (its own window, "MilePay" in the
// menu bar). Export vs domestic totals, ledger health and November's released milestones, the
// newest one tinted like cal.com's selected event. Same window and rail as cal.com's desktop scene.
import { cn } from "@/lib/cn";
import { CaptionButtons, CircleCheckIcon, DownloadIcon, LockIcon, TrafficLights } from "./icons";
import { LEDGER_ACTIVE, LEDGER_NAV, LEDGER_ROWS, LEDGER_TOTAL, LEDGER_TOTALS, WINDOW_SIZE } from "./data";
import { MilePayKey } from "./LifecycleScene";

const NAV_ICON = { className: "size-[18px]", strokeWidth: 1.75 };

/** The app's left icon rail. */
function AppNav() {
  return (
    <ul aria-hidden="true" className="m-0 flex w-16 shrink-0 list-none flex-col items-center gap-1 p-0 pb-3 max-sm:hidden">
      {LEDGER_NAV.map(({ label, icon: Icon }) => (
        <li
          key={label}
          className={cn("relative grid size-9 place-items-center text-hp-subtle", label === LEDGER_ACTIVE && "text-hp-ink")}
        >
          <Icon {...NAV_ICON} />
          {label === LEDGER_ACTIVE && <span className="absolute inset-y-2 -start-3.5 w-0.5 rounded-e-full bg-hp-ink" />}
        </li>
      ))}
      <li className="mt-auto grid size-9 place-items-center text-hp-subtle">
        <LockIcon {...NAV_ICON} />
      </li>
    </ul>
  );
}

/** Ledger page: totals, then the released milestones table. */
function Ledger() {
  return (
    <div aria-hidden="true" className="flex h-full flex-col overflow-hidden p-4 text-hp-ink max-sm:p-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0">
          <p className="m-0 font-display text-[18px] leading-6">Tax ledger</p>
          <p className="mt-0.5 mb-0 text-[12px] leading-4 text-hp-subtle">
            Every released milestone, with its tax worked out on the server.
          </p>
        </div>
        <span className="ms-auto inline-flex shrink-0 items-center gap-1.5 rounded-[8px] px-2 py-1 text-[12px] shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] max-sm:hidden">
          <DownloadIcon className="size-3.5 text-hp-subtle" strokeWidth={1.75} />
          CSV for filing
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 max-sm:grid-cols-1">
        {LEDGER_TOTALS.map(({ title, note, value, rows, good }, i) => (
          <div
            key={title}
            className={cn(
              "min-w-0 rounded-[10px] bg-[color-mix(in_srgb,var(--color-hp-tint)_4%,var(--color-hp-surface))] px-3 py-2 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]",
              i > 0 && "max-sm:hidden",
            )}
          >
            <p className="m-0 flex items-center gap-2 text-[12px] leading-4">
              <span className="font-medium">{title}</span>
              <span className={cn("ms-auto flex items-center gap-1 truncate text-hp-subtle", good && "text-hp-ink")}>
                {good && <CircleCheckIcon className="size-3 shrink-0" />}
                {note}
              </span>
            </p>
            <p className="mt-1 mb-0.5 font-display text-[20px] leading-6 tabular-nums">{value}</p>
            <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-2 text-[11px] leading-4 tabular-nums [&_dd]:m-0 [&_dd]:text-right [&_dt]:text-hp-subtle">
              {rows.map(([k, v]) => (
                <span key={k} className="contents">
                  <dt className="truncate">{k}</dt>
                  <dd className={cn(v.startsWith("#") && "font-mono")}>{v}</dd>
                </span>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <div className="mt-3 min-h-0 flex-1 overflow-hidden rounded-[10px] shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
        <div className="flex items-center gap-2 px-3 pt-2 pb-1 text-[12px] text-hp-subtle">
          <span className="font-medium text-hp-ink">Released milestones</span>
          <span className="ms-auto flex items-center gap-1 max-sm:hidden">
            <LockIcon className="size-3" />
            View only. Written by the server at release.
          </span>
        </div>
        <table className="w-full table-fixed border-collapse text-[12px] leading-4 tabular-nums">
          <thead className="text-hp-subtle [&_th]:px-3 [&_th]:py-1 [&_th]:text-left [&_th]:font-normal">
            <tr className="border-hp-line-2 border-b">
              <th className="w-[64px]">Released</th>
              <th>Milestone</th>
              <th className="max-md:hidden">Client</th>
              <th className="w-[76px] text-right! max-sm:hidden">Gross</th>
              <th className="w-[52px] text-right!">Tax</th>
              <th className="w-[76px] text-right! max-sm:hidden">Net</th>
              <th className="w-[60px] text-right! max-md:hidden">Entry</th>
            </tr>
          </thead>
          <tbody className="[&_td]:px-3 [&_td]:py-[5px] [&_td]:whitespace-nowrap">
            {LEDGER_ROWS.map((row, i) => (
              <tr
                key={row.entry}
                className={cn(
                  "relative border-hp-line-2/70 border-b",
                  i === 0 && "bg-[color-mix(in_srgb,var(--color-hp-accent)_10%,var(--color-hp-surface))]",
                )}
              >
                <td className={cn("relative", i === 0 && "font-medium")}>
                  {i === 0 && <span className="absolute inset-y-1.5 start-1 w-[3px] rounded-full bg-hp-accent" />}
                  {row.date}
                </td>
                <td className="truncate">{row.title}</td>
                <td className="truncate text-hp-subtle max-md:hidden">{row.client}</td>
                <td className="text-right max-sm:hidden">{row.gross}</td>
                <td className="text-right">{row.tax}</td>
                <td className="text-right max-sm:hidden">{row.net}</td>
                <td className="text-right font-mono text-hp-subtle max-md:hidden">{row.entry}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td>Total</td>
              <td />
              <td className="max-md:hidden" />
              <td className="text-right max-sm:hidden">{LEDGER_TOTAL.gross}</td>
              <td className="text-right">{LEDGER_TOTAL.tax}</td>
              <td className="text-right max-sm:hidden">{LEDGER_TOTAL.net}</td>
              <td className="max-md:hidden" />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** MilePay's tax ledger in its own (web app) window. */
export function LedgerScene() {
  return (
    <div
      className={cn(
        "hp-material hp-window flex flex-col overflow-hidden rounded-[17px] bg-hp-plate win:rounded-[8px] text-left font-sans text-hp-ink shadow-[inset_0_0_0_1px_var(--color-hp-line-2),0_40px_80px_-40px_rgba(0,0,0,0.35)]",
        WINDOW_SIZE,
      )}
    >
      <div className="relative flex h-12 shrink-0 items-center gap-2 ps-[92px] pe-3 win:ps-4">
        <TrafficLights className="absolute start-[18px]" />
        <MilePayKey size={20} />
        <span className="font-display text-[18px] leading-none">MilePay</span>
        <CaptionButtons className="-me-3 self-stretch ms-auto" />
      </div>
      <div className="flex min-h-0 flex-1">
        <AppNav />
        <div className="min-w-0 flex-1 overflow-hidden rounded-[9px] bg-hp-surface win:rounded-[4px] shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] me-2 mb-2 max-sm:ms-2">
          <Ledger />
        </div>
      </div>
    </div>
  );
}
