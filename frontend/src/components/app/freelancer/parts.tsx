// Small building blocks shared by the freelancer pages. New components only; the shared kit in
// ../ is used as is.
import Link from "next/link";
import type { ComponentType, CSSProperties, ReactNode, SVGProps } from "react";
import { cn } from "@/lib/cn";
import { INCOME_TYPE_LABEL, PLATFORMS, TAX_RATES } from "@/lib/milepay/constants";
import { formatNumber, formatRate } from "@/lib/milepay/format";
import type { IncomeType, Platform, User } from "@/lib/milepay/types";
import { Avatar } from "../Avatar";
import { ChevronDownIcon, CircleCheckIcon, DashedCircleIcon, SnowflakeIcon } from "../icons";
import { U_CARD } from "../kit/tokens";
import { FOCUS_RING, LABEL, TONE } from "../styles";

/** Tones for bars, swatches and chart legends: greys plus the app's colour language (TONE). */
export type SwatchTone = "ink" | "muted" | "faint" | "accent" | "released" | "escrow" | "tax" | "people";
const SWATCH_BG: Record<SwatchTone, string> = {
  ink: "bg-hp-ink",
  muted: "bg-[color-mix(in_oklab,var(--color-hp-ink)_32%,var(--color-hp-plate))]",
  faint: "bg-[color-mix(in_oklab,var(--color-hp-ink)_14%,var(--color-hp-plate))]",
  accent: "bg-hp-accent",
  released: TONE.released.dot,
  escrow: TONE.escrow.dot,
  tax: TONE.tax.dot,
  people: TONE.people.dot,
};
import type { Health, HealthKey } from "./data";
import { ActivityIcon, ClockIcon } from "./icons";

/* ------------------------------------------------------------------ health */

const HEALTH_LOOK: Record<HealthKey, { Icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string }> = {
  disputed: { Icon: SnowflakeIcon, tone: "text-destructive-foreground" },
  overdue: { Icon: ClockIcon, tone: "text-hp-accent-ink" },
  your_move: { Icon: ActivityIcon, tone: "text-hp-ink" },
  invited: { Icon: DashedCircleIcon, tone: "text-hp-muted" },
  funding: { Icon: DashedCircleIcon, tone: "text-hp-muted" },
  on_track: { Icon: ActivityIcon, tone: "text-hp-ink" },
  paid: { Icon: CircleCheckIcon, tone: "text-success-foreground" },
};

/** Client health as icon + plain text (no pill), like StatusText. */
export function HealthText({ health, className }: { health: Health; className?: string }) {
  const { Icon, tone } = HEALTH_LOOK[health.key];
  return (
    <span className={cn("inline-flex items-center gap-1.5 [baseline-source:last] text-[13px] leading-5 font-medium whitespace-nowrap", tone, className)} title={health.hint}>
      <Icon className="size-3.5 shrink-0" strokeWidth={2.25} />
      {health.label}
    </span>
  );
}

/* ------------------------------------------------------------- income type */

/** "Export · 0.25%" / "Domestic · 16% (example)" in plain text. */
export function IncomeTypeText({ type, className, withRate = true }: { type: IncomeType; className?: string; withRate?: boolean }) {
  const rate = TAX_RATES[type].reduce((s, l) => s + l.rate, 0);
  return (
    <span className={cn("whitespace-nowrap", className)} title={TAX_RATES[type].map((l) => `${l.label} ${formatRate(l.rate)}`).join(" + ")}>
      {INCOME_TYPE_LABEL[type]}
      {withRate ? <span className="text-hp-muted"> · {formatRate(rate)}</span> : null}
    </span>
  );
}

/* ---------------------------------------------------------------- people */

/** Avatar + company name + contact line, for table cells and cards. */
/** A platform's logo in a small raised circle (LoopAI's Upwork/Fiverr badge). */
export function PlatformBadge({ platform, size = 22, className }: { platform: Platform; size?: number; className?: string }) {
  const info = PLATFORMS[platform];
  return (
    <span
      className={cn("grid shrink-0 place-items-center rounded-full bg-hp-raised shadow-hp-raised ring-2 ring-hp-raised", className)}
      style={{ width: size, height: size }}
      title={`Found on ${info.label}`}
    >
      {info.icon ? (
        <img
          alt=""
          className={cn((platform === "github" || platform === "x") && "invert dark:invert-0")}
          height={Math.round(size * 0.55)}
          src={info.icon}
          width={Math.round(size * 0.55)}
        />
      ) : (
        <span className="text-[9px] font-semibold text-hp-ink">{info.label.slice(0, 2)}</span>
      )}
    </span>
  );
}

export function PersonCell({
  user,
  size = 36,
  sub,
  href,
  className,
}: {
  user: User | null;
  size?: number;
  /** Second line (defaults to the contact person). */
  sub?: ReactNode;
  /** Make the name a link. */
  href?: string;
  className?: string;
}) {
  const name = user?.name ?? "Unknown";
  const second = sub ?? (user?.contact && user.contact.name !== user.name ? user.contact.name : user?.email);
  return (
    <span className={cn("flex min-w-0 items-center gap-3", className)}>
      <span className="relative shrink-0">
        <Avatar name={user?.contact?.name ?? name} size={size} src={user?.avatar ?? user?.contact?.avatar} />
        {user?.role === "client" && user.platforms?.[0] ? (
          <PlatformBadge className="absolute -right-1 -bottom-1" platform={user.platforms[0]} size={Math.max(16, Math.round(size * 0.44))} />
        ) : null}
      </span>
      <span className="grid min-w-0">
        {href ? (
          <Link className={cn("truncate text-[14px] leading-5 font-medium text-hp-ink no-underline hover:underline", FOCUS_RING, "rounded-sm")} href={href}>
            {name}
          </Link>
        ) : (
          <span className="truncate text-[14px] leading-5 font-medium text-hp-ink">{name}</span>
        )}
        {second ? <span className="truncate text-[13px] leading-5 text-hp-muted">{second}</span> : null}
      </span>
    </span>
  );
}

/* ----------------------------------------------------------------- stats */

/** A plain stat card: label, big value, one muted line. Same height as KpiCard. */
export function StatCard({ label, value, note, aside, className, style }: { label: ReactNode; value: ReactNode; note?: ReactNode; aside?: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={cn(U_CARD, "flex min-h-[112px] min-w-0 flex-col justify-between gap-3 p-4", className)} style={style}>
      <div className="flex items-start justify-between gap-3">
        <p className="m-0 text-[13px] leading-[18px] text-(--u-muted)">{label}</p>
        {aside}
      </div>
      <div className="grid gap-1">
        <p className="m-0 truncate font-display text-[24px] leading-[30px] font-normal tracking-[-0.02em] text-(--u-ink) tabular-nums">{value}</p>
        {note ? <p className={cn(LABEL, "m-0 truncate tabular-nums")}>{note}</p> : null}
      </div>
    </div>
  );
}

/** Label over value, for dense fact rows. */
export function Fact({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid min-w-0 gap-0.5", className)}>
      <span className={LABEL}>{label}</span>
      <span className="min-w-0 truncate text-[14px] leading-5 font-medium text-hp-ink tabular-nums">{children}</span>
    </div>
  );
}

/* ------------------------------------------------------------------- bar */

/** A thin segmented bar (ink / muted / faint), for released vs escrow vs unfunded splits. */
export function SplitBar({ parts, className, label }: { parts: { value: number; tone: SwatchTone }[]; className?: string; label: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <div aria-label={label} className={cn("flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-hp-ink/[0.06]", className)} role="img">
      {total > 0
        ? parts
            .filter((p) => p.value > 0)
            .map((p, i) => (
              <span
                className={cn("h-full min-w-1 rounded-full", SWATCH_BG[p.tone])}
                key={i}
                style={{ flexGrow: p.value, flexBasis: 0 }}
              />
            ))
        : null}
    </div>
  );
}

/** Legend dot matching SplitBar / chart tones. */
export function Swatch({ tone }: { tone: SwatchTone }) {
  return <span aria-hidden="true" className={cn("inline-block size-2.5 shrink-0 rounded-full", SWATCH_BG[tone])} />;
}

/* -------------------------------------------------------------- show more */

/** "Show all 14" / "Show less" text button under a list. */
export function ShowMore({ open, total, shown, onToggle, noun = "" }: { open: boolean; total: number; shown: number; onToggle: () => void; noun?: string }) {
  if (total <= shown && !open) return null;
  return (
    <button
      aria-expanded={open}
      className={cn("mt-2 inline-flex h-9 items-center gap-1 rounded-[10px] px-2 text-[13px] leading-5 font-medium text-hp-muted transition-colors duration-150 hover:text-hp-ink", FOCUS_RING)}
      onClick={onToggle}
      type="button"
    >
      {open ? "Show less" : `Show all ${formatNumber(total)}${noun ? " " + noun : ""}`}
      <ChevronDownIcon className={cn("size-4 transition-transform duration-300 ease-hp motion-reduce:transition-none", open && "rotate-180")} />
    </button>
  );
}

/** A small search field with an icon (LoopAI's table search). */
export { SearchField } from "./SearchField";
