import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ChevronLeftIcon } from "./icons";
import { U_TITLE } from "./kit/tokens";

/**
 * The top of a page: optional back link, a small plain-text eyebrow ("Client · Northwind Media":
 * no pill, box, rule or dash in front of it), the title (Cal Sans), one line of help, and
 * actions on the right. Every app page starts with one so headings share a left edge.
 */
export function PageHeader({
  title,
  description,
  overline,
  actions,
  back,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  overline?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
      <div className="grid min-w-0 gap-2">
        {back ? (
          <Link
            className="-ml-1 inline-flex w-fit items-center gap-1 rounded-md px-1 text-[13px] leading-5 text-hp-muted no-underline transition-colors duration-150 hover:text-hp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            href={back.href}
          >
            <ChevronLeftIcon className="size-3.5" />
            {back.label}
          </Link>
        ) : null}
        {overline ? <p className="m-0 text-[13px] leading-5 font-medium text-hp-muted">{overline}</p> : null}
        <h1 className={U_TITLE}>
          {title}
        </h1>
        {description ? <p className="m-0 max-w-[64ch] text-[15px] leading-[22px] text-(--u-muted)">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
