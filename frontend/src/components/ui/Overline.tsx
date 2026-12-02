import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Section eyebrow. Replaces cal.com's pill badge (MilePay uses no pills):
 * small uppercase text only (no rule or dash in front), aligned to the heading's left edge.
 */
export function Overline({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-sans text-[13px] leading-5 font-semibold tracking-[0.08em] text-hp-muted uppercase",
        className,
      )}
      data-overline=""
    >
      {children}
    </span>
  );
}

/** Hero announcement: "NEW | text", no box. */
export function Announcement({ label = "New", children, href }: { label?: string; children: ReactNode; href?: string }) {
  const Tag = href ? "a" : "span";
  return (
    <Tag
      className="inline-flex items-center gap-3 text-[15px] font-medium text-hp-body no-underline transition-colors ease-hp duration-150 hover:text-hp-ink"
      href={href}
    >
      <span className="inline-flex items-center gap-3 text-[12px] font-semibold tracking-[0.12em] text-hp-ink uppercase after:h-3.5 after:w-px after:bg-hp-line-2 after:content-['']">
        {label}
      </span>
      {children}
    </Tag>
  );
}

/**
 * Section label as cal.com draws it ("Cal.com Events"): a small bordered box with square-ish
 * corners (rounded-md, not a pill), 32px tall, 14px medium text.
 */
export function SectionBadge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-8 w-fit max-w-full items-center whitespace-nowrap rounded-md border border-hp-line bg-background px-3 text-sm font-medium text-hp-ink dark:bg-[color-mix(in_srgb,var(--color-hp-line)_32%,var(--background))]",
        className,
      )}
      data-overline=""
      data-slot="badge"
    >
      {children}
    </span>
  );
}
