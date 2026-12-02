"use client";

import { Dialog as Base } from "@base-ui/react/dialog";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { buttonClass } from "./Button";
import { XIcon } from "./icons";

/**
 * A modal dialog (Base UI: focus trap, Escape, scroll lock, focus return). Controlled or with a
 * `trigger`. Put the buttons in `footer`.
 *
 * ```tsx
 * <Dialog open={open} onOpenChange={setOpen} title="Raise a dispute?"
 *   description="The money stays frozen in escrow until it's resolved."
 *   footer={<><DialogClose>Cancel</DialogClose><Button tone="danger" onClick={raise}>Raise dispute</Button></>}>
 *   <Field label="What went wrong?">{(p) => <Textarea {...p} />}</Field>
 * </Dialog>
 * ```
 */
export function Dialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** An element that opens it (rendered as the trigger, e.g. a <Button>). */
  trigger?: React.ReactElement;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <Base.Root onOpenChange={(next) => onOpenChange?.(next)} open={open}>
      {trigger ? <Base.Trigger render={trigger} /> : null}
      <Base.Portal>
        <Base.Backdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none dark:bg-black/60" />
        <Base.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <Base.Popup
            className={cn(
              "relative grid w-full gap-4 rounded-[20px] bg-hp-raised p-6 text-hp-ink shadow-hp-raised outline-none transition-[opacity,scale,translate] duration-200 ease-hp data-ending-style:translate-y-1 data-ending-style:scale-98 data-ending-style:opacity-0 data-starting-style:translate-y-1 data-starting-style:scale-98 data-starting-style:opacity-0 motion-reduce:transition-none max-tablet:p-5",
              "shadow-[var(--hp-shadow-raised),0_24px_64px_-12px_rgb(0_0_0/0.25)]",
              size === "sm" && "max-w-[400px]",
              size === "md" && "max-w-[520px]",
              size === "lg" && "max-w-[720px]",
            )}
          >
            <div className="grid gap-1.5 pr-8">
              <Base.Title className="m-0 font-display text-[20px] leading-7 font-semibold text-hp-ink">{title}</Base.Title>
              {description ? <Base.Description className="m-0 text-[14px] leading-5 text-hp-muted">{description}</Base.Description> : null}
            </div>
            {children ? <div className="min-w-0">{children}</div> : null}
            {footer ? <div className="flex flex-wrap justify-end gap-2 pt-1">{footer}</div> : null}
            <Base.Close
              aria-label="Close"
              className="absolute top-4 right-4 grid size-8 place-items-center rounded-[10px] text-hp-muted transition-colors duration-150 hover:bg-foreground/4 hover:text-hp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <XIcon className="size-4" />
            </Base.Close>
          </Base.Popup>
        </Base.Viewport>
      </Base.Portal>
    </Base.Root>
  );
}

/** A button that closes the surrounding dialog (renders a gray button by default). */
export function DialogClose({ children, render }: { children?: ReactNode; render?: React.ReactElement }) {
  return (
    <Base.Close className={render ? undefined : buttonClass("gray")} render={render}>
      {children}
    </Base.Close>
  );
}
