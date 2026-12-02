// Shared parts of the five milestone box versions: props, the settled state of each step,
// the state icons and a cross-fading state label.
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChipState, Step } from "../data";

export type BoxProps = { step: Step; state: ChipState };

export type Settled = Exclude<ChipState, "picked">;

/** The state on screen at each step: a press (fund, submit, approve) still shows the state before it. */
export const SETTLED: Record<Step, Settled> = {
  draft: "draft",
  fund: "draft",
  funded: "funded",
  submit: "funded",
  submitted: "submitted",
  approve: "submitted",
  approved: "approved",
  released: "released",
};

export const ORDER: Settled[] = ["draft", "funded", "submitted", "approved", "released"];
export const level = (step: Step) => ORDER.indexOf(SETTLED[step]);

/**
 * Text inside every box, at the size of the original chip's text (cal.com's slot label):
 * 0.19 of the headline size, 0.215 on phones. Boxes lay out in these units: about 8.8 x 4.5.
 */
export const BOX_TEXT =
  "font-sans text-[0.19em] leading-[1.25] font-medium tracking-normal whitespace-nowrap tabular-nums max-tablet:text-[0.215em]";

/** Springy ease used for the Orion style pops and moves. */
export const SPRING = "ease-[cubic-bezier(0.2,1.3,0.4,1)]";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.2"
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  );
}

export const PencilIcon = () => (
  <Icon>
    <path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2 2.5 21.5l5.3-1.3Z" />
  </Icon>
);
export const LockIcon = () => (
  <Icon>
    <rect height="11" rx="2" width="16" x="4" y="11" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </Icon>
);
export const UploadIcon = () => (
  <Icon>
    <path d="M12 15V3M7 8l5-5 5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
  </Icon>
);
export const CheckIcon = () => (
  <Icon>
    <path d="M20 6 9 17l-5-5" />
  </Icon>
);
export const UnlockIcon = () => (
  <Icon>
    <rect height="11" rx="2" width="16" x="4" y="11" />
    <path d="M8 11V7a4 4 0 0 1 7.8-1.2" />
  </Icon>
);

export const STATE_META: Record<Settled, { label: string; icon: ReactNode; tone: string }> = {
  draft: { label: "Draft", icon: <PencilIcon />, tone: "text-hp-body" },
  funded: { label: "Funded", icon: <LockIcon />, tone: "text-hp-ink" },
  submitted: { label: "Submitted", icon: <UploadIcon />, tone: "text-hp-ink" },
  approved: { label: "Approved", icon: <CheckIcon />, tone: "text-hp-ink" },
  released: { label: "Released", icon: <UnlockIcon />, tone: "font-semibold text-hp-accent" },
};

/** The press shown for a moment before each move (cal.com's selected slot). */
export const PRESSES: Partial<Record<Step, { label: string; icon: ReactNode }>> = {
  fund: { label: "Fund", icon: <LockIcon /> },
  submit: { label: "Submit", icon: <UploadIcon /> },
  approve: { label: "Approve", icon: <CheckIcon /> },
};

const LAYER =
  "inline-flex items-center gap-[0.35em] opacity-0 transition-opacity duration-200 ease-out [grid-area:1/1] motion-reduce:transition-none [&_svg]:size-[0.9em] [&_svg]:flex-none";

/**
 * The five state labels stacked in one grid cell, cross-fading. Width is the widest label, so
 * nothing around it moves. `icons` shows the state icon before the label.
 */
export function StateText({ step, icons = true, className }: { step: Step; icons?: boolean; className?: string }) {
  const now = SETTLED[step];
  return (
    <span className={cn("grid items-center", className)}>
      {ORDER.map((key) => (
        <span key={key} className={cn(LAYER, STATE_META[key].tone, now === key && "opacity-100")}>
          {icons && STATE_META[key].icon}
          {STATE_META[key].label}
        </span>
      ))}
    </span>
  );
}
