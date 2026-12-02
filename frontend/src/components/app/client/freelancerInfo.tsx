// Small shared pieces for showing a freelancer from the client's side: what they do, where,
// solo or agency, and PSEB status (plain text with an icon, never a pill).
import { cn } from "@/lib/cn";
import { COUNTRIES, WORK_TYPES } from "@/lib/milepay/constants";
import type { User } from "@/lib/milepay/types";
import { BadgeCheckIcon, DashedCircleIcon } from "../icons";

/** "Video editor" (or "Freelancer" when unknown). */
export const workOf = (u: User) =>
  u.workType ? WORK_TYPES[u.workType].person : "Freelancer";

/** "Agency · team of 4" / "Solo". */
export const teamOf = (u: User) =>
  (u.teamSize ?? 1) > 1 ? `Agency · team of ${u.teamSize}` : "Solo";

/** "Lahore, Pakistan". */
export const placeOf = (u: User) =>
  [u.city, COUNTRIES[u.country]?.name].filter(Boolean).join(", ");

export const isPseb = (u: User) => !!u.pseb?.trim();

/**
 * "PSEB registered" (export work taxed at 0.25% final tax) or "Not PSEB registered".
 * `detail` adds what it means for their tax.
 */
export function PsebStatus({
  user,
  detail,
  className,
}: {
  user: User;
  detail?: boolean;
  className?: string;
}) {
  const on = isPseb(user);
  const Icon = on ? BadgeCheckIcon : DashedCircleIcon;
  return (
    <span
      className={cn(
        "inline-flex items-start gap-1.5 text-[13px] leading-5",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "mt-[3px] size-3.5 shrink-0",
          on ? "text-success-foreground" : "text-hp-muted",
        )}
        strokeWidth={2.25}
      />
      <span className={cn("font-medium", on ? "text-hp-ink" : "text-hp-body")}>
        {on ? "PSEB registered" : "Not PSEB registered"}
        {detail ? (
          <span className="font-normal text-hp-muted">
            {on
              ? " · export work taxed at 0.25% final tax"
              : " · export work taxed at the admin's example rate (1%)"}
          </span>
        ) : null}
      </span>
    </span>
  );
}
