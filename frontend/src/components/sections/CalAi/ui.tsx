// Small motion pieces shared by the MilePay windows: the fade-and-rise reveal, the pop-in used
// for new log entries (cal.com's iMessage bubble animation), the typing dots (shown while the
// server writes an entry) and the tool-step line with its shimmer.
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Lucide } from "./icons";

/** Fade-and-rise used as each part of a scripted run appears (200ms). */
export const reveal = (shown: boolean) =>
  cn(
    "transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
    shown ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
  );

/** The bubble pop-in (`as-bubble`: scale .85 + 8px rise, springy ease) for freshly written entries. */
export const POP = "as-bubble origin-top motion-reduce:animate-none";

/** Markdown-like typography for the short summaries (paragraph plus bullet list). */
export const PROSE =
  "max-w-none whitespace-normal text-foreground text-[13px] leading-6 [&>:first-child]:mt-0 [&>:last-child]:mb-0 [&_p]:my-2 [&_p]:leading-6 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:my-2 [&_ul]:list-none [&_ul]:ps-0 [&_li]:relative [&_li]:mt-0 [&_li]:mb-1 [&_li]:ps-5 [&_li]:leading-6 [&_li]:last:mb-0 [&_ul>li]:before:absolute [&_ul>li]:before:start-0 [&_ul>li]:before:min-w-4 [&_ul>li]:before:text-center [&_ul>li]:before:text-muted-foreground [&_ul>li]:before:content-['•']";

/** Three bouncing dots (cal.com's iMessage typing indicator), here "the server is writing". */
export function Typing({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex h-4 items-center gap-[3px] [&>span]:size-[5px]", className)}>
      <span className="as-typing-dot" />
      <span className="as-typing-dot" />
      <span className="as-typing-dot" />
    </span>
  );
}

/** A server step line ("Checking the state machine"). While working: pulsing dot and shimmering text. */
export function ToolStep({
  label,
  state = "complete",
  className,
}: {
  label: ReactNode;
  state?: "working" | "complete";
  className?: string;
}) {
  const working = state === "working";
  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-start gap-1.5 text-muted-foreground text-xs", className)}>
      <span className="flex h-lh w-3.5 shrink-0 items-center justify-center">
        {working ? (
          <span className="size-2.5 animate-pulse rounded-full bg-muted-foreground/60 motion-reduce:animate-none" />
        ) : (
          <Lucide className="size-3.5 shrink-0" name="circleCheck" />
        )}
      </span>
      <span
        className={cn(
          "min-w-0 font-normal",
          working &&
            "animate-hp-shimmer bg-[linear-gradient(90deg,var(--color-muted-foreground)_35%,var(--color-foreground)_50%,var(--color-muted-foreground)_65%)] bg-[length:250%_100%] bg-clip-text text-transparent motion-reduce:animate-none motion-reduce:text-muted-foreground",
        )}
      >
        {label}
      </span>
    </span>
  );
}
