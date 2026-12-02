"use client";

// unfair.so's Creators table: a card, uppercase 11px heads, ~44px rows with an avatar, a name
// and a handle line, tabular numbers, and a dark action button plus a chevron on the right.
// Columns marked `hide` drop out when the card is narrow, so it fits a phone without sideways scrolling.
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { User } from "@/lib/milepay/types";
import { Avatar } from "../Avatar";
import { ChevronRight } from "./icons";
import { U_BTN_ROW, U_BTN_ROW_QUIET, U_CARD, U_FOCUS } from "./tokens";

export function UTable({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div className={cn(U_CARD, "@container overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <table aria-label={label} className="w-full table-fixed border-collapse text-left text-[13px] leading-[18px] text-(--u-ink)">
          {children}
        </table>
      </div>
    </div>
  );
}

type Align = { align?: "left" | "right" };
/** Hide a column when the table's card is narrow (container widths, so the rail is accounted for). */
type Hide = { hide?: "narrow" | "medium" | "phone" };

const hideClass = (h?: Hide["hide"]) => (h === "narrow" ? "@max-[880px]:hidden" : h === "medium" ? "@max-[700px]:hidden" : h === "phone" ? "@max-[540px]:hidden" : "");

/** Header insets that line a heading up with its cell's text, not the icon in front of it. */
export const U_INSET = {
  /** UPerson at 28px: avatar 28 + gap 10. */
  person: 38,
  /** StatusText / DotText: icon 14 + gap 6. */
  status: 20,
} as const;

export function UTh({
  className,
  align = "left",
  hide,
  inset,
  children,
  ...props
}: Omit<ComponentProps<"th">, "align"> & Align & Hide & { /** Indent the label to the cell text (see U_INSET). */ inset?: number }) {
  return (
    <th
      className={cn(
        "h-9 border-b border-(--u-line) px-3 text-[11px] leading-4 font-medium tracking-[0.06em] whitespace-nowrap text-(--u-muted) uppercase first:pl-4 last:pr-4",
        align === "right" && "text-right",
        hideClass(hide),
        className,
      )}
      scope="col"
      {...props}
    >
      {inset ? (
        <span className="block" style={{ paddingLeft: inset }}>
          {children}
        </span>
      ) : align === "right" ? (
        // cancel the trailing letter spacing so the label ends exactly where the numbers end
        <span className="-mr-[0.06em]">{children}</span>
      ) : (
        children
      )}
    </th>
  );
}

export function UTd({ className, align = "left", hide, ...props }: Omit<ComponentProps<"td">, "align"> & Align & Hide) {
  return (
    <td
      className={cn("h-11 px-3 py-1.5 align-middle first:pl-4 last:pr-4", align === "right" && "text-right tabular-nums", hideClass(hide), className)}
      {...props}
    />
  );
}

/** A row that opens `href` when clicked anywhere (the real link is the action or the name). */
export function UTr({ href, className, children, style }: { href?: string; className?: string; children: ReactNode; style?: React.CSSProperties }) {
  const router = useRouter();
  return (
    <tr
      className={cn(
        "border-b border-(--u-line) last:border-b-0 transition-colors duration-150 ease-out",
        href && "cursor-pointer hover:bg-(--u-hover) has-[a:focus-visible]:bg-(--u-hover)",
        className,
      )}
      onClick={
        href
          ? (e) => {
              if ((e.target as HTMLElement).closest("a,button")) return;
              router.push(href);
            }
          : undefined
      }
      style={style}
    >
      {children}
    </tr>
  );
}

/** Avatar + name (13px / 600) + handle line (12px, muted). */
export function UPerson({ user, sub, href, size = 28 }: { user: User | null; sub?: ReactNode; href?: string; size?: number }) {
  const name = user?.name ?? "Unknown";
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Avatar name={user?.contact?.name ?? name} size={size} src={user?.avatar ?? user?.contact?.avatar} />
      <span className="grid min-w-0">
        {href ? (
          <Link className={cn("truncate rounded-[4px] text-[13px] leading-[18px] font-semibold text-(--u-ink) no-underline hover:underline", U_FOCUS)} href={href}>
            {name}
          </Link>
        ) : (
          <span className="truncate text-[13px] leading-[18px] font-semibold text-(--u-ink)">{name}</span>
        )}
        {sub ? <span className="truncate text-[12px] leading-4 text-(--u-muted)">{sub}</span> : null}
      </span>
    </span>
  );
}

/** Two-line text cell: main line + muted sub line. */
export function UTwoLine({ main, sub, strong }: { main: ReactNode; sub?: ReactNode; strong?: boolean }) {
  return (
    <span className="grid min-w-0">
      <span className={cn("truncate text-[13px] leading-[18px] text-(--u-ink)", strong && "font-semibold")}>{main}</span>
      {sub ? <span className="truncate text-[12px] leading-4 text-(--u-muted)">{sub}</span> : null}
    </span>
  );
}

/** The action button (76px, the same for every verb) and the chevron, at the end of a row. `quiet` = nothing waits on you.
 *  On a phone-width table the chevron drops so the milestone keeps more room. */
export function URowAction({ href, label, quiet, ariaLabel }: { href: string; label: string; quiet?: boolean; ariaLabel?: string }) {
  return (
    <span className="flex items-center justify-end gap-1.5">
      <Link aria-label={ariaLabel} className={cn(quiet ? U_BTN_ROW_QUIET : U_BTN_ROW, "w-[76px] px-2")} href={href}>
        {label}
      </Link>
      <ChevronRight aria-hidden="true" className="size-4 text-(--u-muted) @max-[540px]:hidden" />
    </span>
  );
}

/** Status as a coloured dot + plain text (unfair's chips, without the pill). */
export const DOT = {
  released: "bg-emerald-600 dark:bg-emerald-400",
  escrow: "bg-(--u-blue)",
  tax: "bg-amber-500",
  disputed: "bg-red-500",
  review: "bg-(--u-blue)",
  muted: "bg-(--u-muted)",
} as const;
export type DotTone = keyof typeof DOT;

export function DotText({ tone, children, className }: { tone: DotTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex max-w-full min-w-0 items-center gap-1.5 [baseline-source:last] text-[13px] leading-[18px] whitespace-nowrap text-(--u-ink)", className)}>
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", DOT[tone])} />
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}

/** A small search field (unfair's "Search creators"). */
export function USearch({ value, onChange, label, placeholder, className }: { value: string; onChange: (v: string) => void; label: string; placeholder: string; className?: string }) {
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">{label}</span>
      <svg aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-(--u-muted)" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        className="h-8 w-full rounded-[8px] border border-(--u-line) bg-(--u-card) pr-2.5 pl-8 text-[13px] text-(--u-ink) outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-(--u-muted) focus-visible:border-(--u-blue-ink) focus-visible:ring-2 focus-visible:ring-(--u-blue-ink)/30"
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type="search"
        value={value}
      />
    </label>
  );
}

/** A plain empty row inside a table card. */
export function UEmpty({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-1 px-6 py-10 text-center">
      <p className="m-0 text-[14px] leading-5 font-semibold text-(--u-ink)">{title}</p>
      {sub ? <p className="m-0 max-w-[44ch] text-[13px] leading-[18px] text-(--u-muted)">{sub}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ view switch + cards */

export type UView = "table" | "cards";

const VIEW_BTN =
  "inline-flex h-[26px] cursor-pointer items-center gap-1.5 rounded-[6px] border px-2.5 text-[13px] leading-4 font-medium transition-[background-color,border-color,color] duration-150 ease-hp motion-reduce:transition-none [&_svg]:size-3.5 [&_svg]:shrink-0 " +
  U_FOCUS;

/** unfair's "Table / Cards" switch: one segmented control, no pills. */
export function UViewSwitch({ value, onChange, className }: { value: UView; onChange: (v: UView) => void; className?: string }) {
  const items: { v: UView; label: string; icon: ReactNode }[] = [
    {
      v: "table",
      label: "Table",
      icon: (
        <svg aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.75" viewBox="0 0 16 16">
          <rect height="11" rx="2" width="12" x="2" y="2.5" />
          <path d="M2 6.5h12M6.5 6.5v7" />
        </svg>
      ),
    },
    {
      v: "cards",
      label: "Cards",
      icon: (
        <svg aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.75" viewBox="0 0 16 16">
          <rect height="5" rx="1.5" width="5" x="2" y="2" />
          <rect height="5" rx="1.5" width="5" x="9" y="2" />
          <rect height="5" rx="1.5" width="5" x="2" y="9" />
          <rect height="5" rx="1.5" width="5" x="9" y="9" />
        </svg>
      ),
    },
  ];
  return (
    <div aria-label="View" className={cn("flex h-8 w-fit shrink-0 items-center gap-0.5 rounded-[8px] bg-(--u-plate) p-[3px] shadow-[inset_0_0_0_1px_var(--u-line)]", className)} role="group">
      {items.map((it) => {
        const on = value === it.v;
        return (
          <button
            aria-pressed={on}
            className={cn(VIEW_BTN, on ? "border-(--u-line) bg-(--u-card) text-(--u-ink)" : "border-transparent text-(--u-muted) hover:text-(--u-ink)")}
            key={it.v}
            onClick={() => onChange(it.v)}
            type="button"
          >
            {it.icon}
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/** One person as a card (the "Cards" view): avatar + name + handle, two figures, status and the next step. */
export function UPersonCard({
  user,
  sub,
  href,
  figures,
  status,
  action,
}: {
  user: User;
  sub?: ReactNode;
  href: string;
  figures: [{ label: string; value: ReactNode }, { label: string; value: ReactNode }];
  status?: ReactNode;
  action: { href: string; label: string; quiet?: boolean; ariaLabel?: string };
}) {
  return (
    <li className={cn(U_CARD, "grid min-w-0 content-start gap-4 p-4")}>
      <UPerson href={href} size={36} sub={sub} user={user} />
      <dl className="m-0 grid grid-cols-2 gap-3">
        {figures.map((f) => (
          <div className="grid min-w-0 gap-0.5" key={f.label}>
            <dt className="truncate text-[12px] leading-4 text-(--u-muted)">{f.label}</dt>
            <dd className="m-0 truncate text-[15px] leading-5 font-medium text-(--u-ink) tabular-nums">{f.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex min-h-[30px] items-center justify-between gap-3 border-t border-(--u-line) pt-3">
        <span className="min-w-0 truncate">{status}</span>
        <Link aria-label={action.ariaLabel} className={cn(action.quiet ? U_BTN_ROW_QUIET : U_BTN_ROW, "min-w-[72px]")} href={action.href}>
          {action.label}
        </Link>
      </div>
    </li>
  );
}

/** The grid that holds person cards. */
export function UCardGrid({ children, label }: { children: ReactNode; label: string }) {
  return (
    <ul aria-label={label} className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3 p-0">
      {children}
    </ul>
  );
}
