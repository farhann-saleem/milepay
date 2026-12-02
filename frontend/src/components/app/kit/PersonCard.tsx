"use client";

// LoopAI's "Manage Clients" card in MilePay's tokens: a centred photo with a progress ring, the
// name, one muted line, a hairline, three small figures, and the next step as a small blue
// button when it is the viewer's turn. The whole card opens the person's page through one
// stretched link (the name); the next step is a separate link above it, never nested.
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { User } from "@/lib/milepay/types";
import { RingAvatar } from "./people";
import { U_FOCUS, U_REVEAL } from "./tokens";

/** Small blue button for a card or row's next step (32px, radius 8). */
export const U_BTN_BLUE_SM =
  "relative z-[1] inline-flex h-8 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[8px] bg-(--u-blue) px-3.5 text-[13px] leading-4 font-medium text-white no-underline transition-[background-color,transform] duration-150 ease-hp hover:bg-(--u-blue-hover) active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 " +
  U_FOCUS;

export interface Figure {
  label: string;
  value: ReactNode;
  /** Value colour (default ink). */
  tone?: "ink" | "blue" | "muted";
}

export interface CardAction {
  href: string;
  label: string;
  ariaLabel: string;
}

/** Three figures on a grid: muted label above a value, each column centred. */
export function Figures({ items, className, size = "sm" }: { items: Figure[]; className?: string; size?: "sm" | "lg" }) {
  return (
    <dl className={cn("m-0 grid gap-2", items.length === 4 ? "grid-cols-2 gap-y-4 tablet:grid-cols-4" : "grid-cols-3", className)}>
      {items.map((f) => (
        <div className="grid min-w-0 content-start justify-items-center gap-1 text-center" key={f.label}>
          <dt className={cn("max-w-full truncate text-(--u-muted)", size === "lg" ? "text-[13px] leading-[18px]" : "text-[12px] leading-4")}>{f.label}</dt>
          <dd
            className={cn(
              "m-0 max-w-full truncate font-semibold tabular-nums",
              size === "lg" ? "text-[16px] leading-[22px]" : "text-[14px] leading-5",
              f.tone === "blue" ? "text-(--u-blue-ink)" : f.tone === "muted" ? "text-(--u-muted)" : "text-(--u-ink)",
            )}
          >
            {f.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function PersonCard({
  user,
  href,
  line,
  share,
  ringLabel,
  color,
  figures,
  action,
  quiet,
  index = 0,
}: {
  user: User;
  href: string;
  /** One muted line ("Sara Collins · Video"). */
  line: string;
  /** Paid share 0..1 for the ring. */
  share: number;
  ringLabel: string;
  color: string;
  figures: Figure[];
  /** The viewer's next step, when it is their turn. */
  action?: CardAction | null;
  /** Shown in the button's place when nothing waits on the viewer ("Active 2 days ago"). */
  quiet?: ReactNode;
  index?: number;
}) {
  return (
    <li
      className={cn(
        U_REVEAL,
        "group relative flex min-w-0 flex-col items-center rounded-[16px] border border-(--u-line) bg-(--u-card) px-5 pt-6 pb-5 text-center text-(--u-ink)",
        "transition-[border-color,box-shadow] duration-200 ease-out hover:border-(--u-muted)/40 hover:shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_rgb(0_0_0/0.06)] motion-reduce:transition-none",
        "has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-(--u-blue-ink) has-[a[data-card-link]:focus-visible]:ring-offset-2 has-[a[data-card-link]:focus-visible]:ring-offset-(--u-page)",
      )}
      style={{ animationDelay: `${Math.min(index, 11) * 40}ms` }}
    >
      <RingAvatar color={color} label={ringLabel} share={share} size={88} user={user} />
      <h3 className="m-0 mt-4 w-full truncate text-[16px] leading-[22px] font-semibold text-(--u-ink)">
        <Link className="rounded-[4px] text-inherit no-underline outline-none after:absolute after:inset-0 after:rounded-[16px] after:content-['']" data-card-link="" href={href}>
          {user.name}
        </Link>
      </h3>
      <p className="m-0 mt-0.5 w-full truncate text-[13px] leading-[18px] text-(--u-muted)">{line || " "}</p>
      <Figures className="mt-5 w-full border-t border-(--u-line) pt-4" items={figures} />
      <div className="mt-4 flex h-8 w-full items-center justify-center">
        {action ? (
          <Link aria-label={action.ariaLabel} className={U_BTN_BLUE_SM} href={action.href}>
            {action.label}
          </Link>
        ) : (
          <span className="truncate text-[12px] leading-4 text-(--u-muted)">{quiet}</span>
        )}
      </div>
    </li>
  );
}

/** The card grid: 1 column on phones, 2 on tablets, 3 then 4 as the main column grows. */
export function PeopleGrid({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="@container">
      <ul
        aria-label={label}
        className="m-0 grid list-none grid-cols-1 gap-4 p-0 @min-[440px]:grid-cols-2 @min-[780px]:grid-cols-3 @min-[1020px]:grid-cols-4 max-tablet:gap-3"
      >
        {children}
      </ul>
    </div>
  );
}
