import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { U_CARD } from "../kit/tokens";
import { LABEL } from "../styles";

/** A summary number without a comparison (totals on /freelancers and /payments). Same height as KpiCard. */
export function StatCard({
  label,
  value,
  note,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        U_CARD,
        "flex min-h-[112px] min-w-0 flex-col justify-between gap-3 p-4 max-tablet:min-h-0",
        className,
      )}
    >
      <p className="m-0 text-[13px] leading-[18px] text-(--u-muted)">
        {label}
      </p>
      <div className="grid gap-1">
        <p className="m-0 font-display text-[24px] leading-[30px] font-normal tracking-[-0.02em] text-(--u-ink) tabular-nums">
          {value}
        </p>
        {note ? <p className={cn(LABEL, "m-0")}>{note}</p> : null}
      </div>
    </div>
  );
}
