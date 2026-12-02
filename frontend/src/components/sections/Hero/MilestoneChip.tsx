import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChipState, Step } from "./data";

/** One label layer; all layers share one grid cell and cross-fade via opacity. */
const LAYER = "inline-flex items-center gap-[0.35em] opacity-0 [grid-area:1/1] [&_svg]:size-[0.9em] [&_svg]:flex-none";
const VISIBLE = "opacity-100 transition-opacity duration-200 ease-out";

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

const PencilIcon = () => (
  <Icon>
    <path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2 2.5 21.5l5.3-1.3Z" />
  </Icon>
);
const LockIcon = () => (
  <Icon>
    <rect height="11" rx="2" width="16" x="4" y="11" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </Icon>
);
const UploadIcon = () => (
  <Icon>
    <path d="M12 15V3M7 8l5-5 5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
  </Icon>
);
const CheckIcon = () => (
  <Icon>
    <path d="M20 6 9 17l-5-5" />
  </Icon>
);
const UnlockIcon = () => (
  <Icon>
    <rect height="11" rx="2" width="16" x="4" y="11" />
    <path d="M8 11V7a4 4 0 0 1 7.8-1.2" />
  </Icon>
);

/** Settled states, then the button press (dark fill) that leads into each of them. */
const STATES: { key: Exclude<ChipState, "picked">; label: string; icon: ReactNode; className?: string }[] = [
  { key: "draft", label: "Draft", icon: <PencilIcon />, className: "text-hp-body" },
  { key: "funded", label: "Funded", icon: <LockIcon />, className: "text-hp-ink" },
  { key: "submitted", label: "Submitted", icon: <UploadIcon />, className: "text-hp-ink" },
  { key: "approved", label: "Approved", icon: <CheckIcon />, className: "text-hp-ink" },
  { key: "released", label: "Released", icon: <UnlockIcon />, className: "font-semibold text-hp-accent" },
];
const PRESSES: { step: Step; label: string; icon: ReactNode }[] = [
  { step: "fund", label: "Fund", icon: <LockIcon /> },
  { step: "submit", label: "Submit", icon: <UploadIcon /> },
  { step: "approve", label: "Approve", icon: <CheckIcon /> },
];

/**
 * The "Website 150k" widget in the headline (cal.com's "Intro call 30m" booking slot: same
 * classes, same footprint). Its width is fixed to cal.com's measured content width (113px at
 * 80px type, 86px at 60px, 68.8px at 42px), so the chip is exactly as big as cal.com's. Its state
 * line walks the five states Draft -> Funded -> Submitted -> Approved -> Released; before the
 * client's and freelancer's moves the line fills dark for a moment with the action being pressed
 * (Fund, Submit, Approve). Release follows approval on its own.
 */
export function MilestoneChip({ step, state }: { step: Step; state: ChipState }) {
  return (
    <span className="grid w-[7.434em] gap-[0.25em] font-sans text-[0.19em] leading-[1.25] font-medium tracking-normal whitespace-nowrap text-hp-body tabular-nums max-desktop:w-[7.544em] max-tablet:w-[7.619em] max-tablet:text-[0.215em]">
      <span className="flex items-center gap-[0.4em]">
        <span className="font-semibold text-hp-ink">Website</span>
        <span className="text-[0.9em]">150k</span>
      </span>
      <span
        className={cn(
          "relative isolate grid h-[1.7em] items-center rounded-[0.45em] bg-hp-raised px-[0.5em] shadow-[inset_0_0_0_1px_var(--color-hp-line)] before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-hp-slot-selected before:opacity-0 before:transition-opacity before:duration-150 before:ease-in before:content-['']",
          state === "picked" && "before:opacity-100 before:duration-100 before:ease-out",
        )}
      >
        {STATES.map(({ key, label, icon, className }) => (
          <span key={key} className={cn(LAYER, className, state === key && VISIBLE)}>
            {icon}
            {label}
          </span>
        ))}
        {PRESSES.map(({ step: press, label, icon }) => (
          <span key={press} className={cn(LAYER, "font-semibold text-hp-on-ink", step === press && VISIBLE)}>
            {icon}
            {label}
          </span>
        ))}
      </span>
    </span>
  );
}
