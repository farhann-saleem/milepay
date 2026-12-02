import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/**
 * A plain data table in LoopAI's density (grey 13px head, 56px rows, hairline separators).
 * Scrolls sideways inside its card on narrow screens instead of overflowing the page.
 *
 * ```tsx
 * <Table>
 *   <THead><TR><TH>Client</TH><TH align="right">Amount</TH></TR></THead>
 *   <TBody><TR href="/milestones/m2"><TD>Northwind</TD><TD align="right"><Money amount={150000} /></TD></TR></TBody>
 * </Table>
 * ```
 */
export function Table({ className, wrapperClassName, ...props }: ComponentProps<"table"> & { wrapperClassName?: string }) {
  return (
    <div className={cn("-mx-5 overflow-x-auto px-5 max-tablet:-mx-4 max-tablet:px-4", wrapperClassName)}>
      <table className={cn("w-full min-w-[640px] border-collapse text-left text-[14px] text-hp-ink", className)} {...props} />
    </div>
  );
}

export function THead(props: ComponentProps<"thead">) {
  return <thead {...props} />;
}

export function TBody(props: ComponentProps<"tbody">) {
  return <tbody {...props} />;
}

/** A row. Give it `interactive` for a hover tint (wrap the main cell's text in a Link). */
export function TR({ className, interactive, ...props }: ComponentProps<"tr"> & { interactive?: boolean }) {
  return (
    <tr
      className={cn(
        "border-b border-(--u-line) last:border-b-0 [thead_&]:border-(--u-line)",
        interactive && "transition-colors duration-150 ease-out hover:bg-foreground/[0.025] has-[a:focus-visible]:bg-foreground/[0.04]",
        className,
      )}
      {...props}
    />
  );
}

type Align = { align?: "left" | "right" | "center" };

export function TH({ className, align = "left", children, ...props }: Omit<ComponentProps<"th">, "align"> & Align) {
  return (
    <th
      className={cn(
        "h-9 px-3 text-[11px] leading-4 font-medium tracking-[0.06em] whitespace-nowrap text-(--u-muted) uppercase first:pl-0 last:pr-0",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className,
      )}
      scope="col"
      {...props}
    >
      {/* right-aligned labels: cancel the trailing letter spacing so they end where the numbers end */}
      {align === "right" ? <span className="-mr-[0.06em]">{children}</span> : children}
    </th>
  );
}

export function TD({ className, align = "left", ...props }: Omit<ComponentProps<"td">, "align"> & Align) {
  return (
    <td
      className={cn(
        "h-12 px-3 align-middle text-[13px] first:pl-0 last:pr-0",
        align === "right" && "text-right tabular-nums",
        align === "center" && "text-center",
        className,
      )}
      {...props}
    />
  );
}
