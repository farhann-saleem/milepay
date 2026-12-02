import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AlertIcon } from "./icons";

/**
 * Nothing to show yet: icon, one line of title, one line of help, optional action.
 *
 * ```tsx
 * <EmptyState icon={<InboxIcon />} title="No disputes" body="Money is never frozen unless someone raises one." />
 * ```
 */
export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid justify-items-center gap-2 px-6 py-10 text-center", className)}>
      {icon ? (
        <span aria-hidden="true" className="mb-1 grid size-10 place-items-center rounded-[12px] bg-hp-plate text-hp-muted shadow-hp-plate [&_svg]:size-5">
          {icon}
        </span>
      ) : null}
      <p className="m-0 text-[15px] leading-5 font-medium text-hp-ink">{title}</p>
      {body ? <p className="m-0 max-w-[42ch] text-[14px] leading-5 text-hp-muted">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Something went wrong (bad id, engine error…). */
export function ErrorState({ title = "Something went wrong", body, action, className }: { title?: ReactNode; body?: ReactNode; action?: ReactNode; className?: string }) {
  return <EmptyState action={action} body={body} className={className} icon={<AlertIcon />} title={title} />;
}

/** A grey placeholder block for loading states. Pulses unless reduced motion is on. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block animate-pulse rounded-[8px] bg-hp-line motion-reduce:animate-none", className)} />;
}
