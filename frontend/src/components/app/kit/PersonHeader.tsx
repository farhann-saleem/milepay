"use client";

// The person page's header card, in the same style as the people cards: a big photo with the
// paid ring, the name, one muted line, optional extras, actions, then a hairline and the figures.
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ChevronLeftIcon } from "../icons";
import type { User } from "@/lib/milepay/types";
import { RingAvatar } from "./people";
import { Figures, type Figure } from "./PersonCard";
import { U_CARD, U_FOCUS, U_REVEAL } from "./tokens";

/** "‹ Clients": back to the list, above the header card. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      className={cn("-mb-2 -ml-1 inline-flex w-fit items-center gap-1 rounded-[6px] px-1 text-[13px] leading-5 text-(--u-muted) no-underline hover:text-(--u-ink)", U_FOCUS)}
      href={href}
    >
      <ChevronLeftIcon className="size-3.5" />
      {label}
    </Link>
  );
}

export function PersonHeader({
  user,
  line,
  share,
  ringLabel,
  color,
  figures,
  extra,
  actions,
}: {
  user: User;
  line: string;
  share: number;
  ringLabel: string;
  color: string;
  figures: Figure[];
  /** A small row under the line (place, PSEB, team faces). */
  extra?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section aria-labelledby="person-name" className={cn(U_CARD, U_REVEAL, "grid gap-6 p-6 max-tablet:p-5")}>
      <div className="grid items-center gap-5 tablet:grid-cols-[auto_minmax(0,1fr)_auto] max-tablet:justify-items-center max-tablet:text-center">
        <RingAvatar color={color} label={ringLabel} share={share} size={104} stroke={4} user={user} />
        <div className="grid min-w-0 gap-1 max-tablet:justify-items-center">
          <h1 className="m-0 max-w-full truncate font-display text-[32px] leading-[1.2] font-normal tracking-[-0.03em] text-(--u-ink) max-tablet:text-[26px]" id="person-name">
            {user.name}
          </h1>
          {line ? <p className="m-0 max-w-full truncate text-[14px] leading-5 text-(--u-muted)">{line}</p> : null}
          {extra ? <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 max-tablet:justify-center">{extra}</div> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2 max-tablet:justify-center">{actions}</div> : null}
      </div>
      <Figures className="border-t border-(--u-line) pt-5" items={figures} size="lg" />
    </section>
  );
}
