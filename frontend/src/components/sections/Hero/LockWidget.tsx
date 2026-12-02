import { cn } from "@/lib/cn";
import type { Step } from "./data";

/**
 * The third headline widget (cal.com's analog clock: same raised round face, same stroke
 * style, same 3-letter label beside it). A padlock instead of clock hands: the shackle stays
 * shut while the money is held and swings open with a springy overshoot when the milestone
 * chip reaches Released, then snaps shut again when the loop restarts at Draft.
 *
 * Pure function of `step` (no effects, no time), so the server and the first client render
 * match. Reduced motion: the step is frozen on "released" upstream and the transition is off,
 * so the lock simply shows open.
 */
export function LockWidget({ step }: { step: Step }) {
  const open = step === "released";
  return (
    <span className="flex h-full items-center gap-[0.08em]" data-lock={open ? "open" : "closed"}>
      <span className="aspect-square h-[calc(100%-0.12em)] w-auto flex-none rounded-full bg-hp-raised shadow-hp-raised">
        <svg aria-hidden="true" className="block size-full overflow-visible" viewBox="-50 -50 100 100">
          {/* Shackle: pivots on the left leg's foot; the right leg lifts out of the body. */}
          <path
            className={cn(
              "fill-none stroke-hp-text stroke-[5.5] [stroke-linecap:round] [transform-box:view-box] [transform-origin:-13px_4px] motion-reduce:transition-none",
              open
                ? "[transform:translateY(-3px)_rotate(-28deg)] transition-transform duration-[560ms] ease-[cubic-bezier(0.34,1.7,0.5,1)]"
                : "transition-transform duration-[220ms] ease-[cubic-bezier(0.55,0,0.75,0.2)]",
            )}
            d="M-13 4V-15A13 13 0 0 1 13 -15V4"
          />
          {/* Body: filled with the face colour so it hides the shackle's feet. */}
          <rect
            className="fill-hp-raised stroke-hp-text stroke-[5.5] [stroke-linejoin:round]"
            height="33"
            rx="6"
            width="46"
            x="-23"
            y="-4"
          />
          {/* Keyhole, in the clock's second-hand accent. */}
          <circle className="fill-hp-accent" cy="10" r="4" />
          <line className="stroke-hp-accent stroke-[3.6] [stroke-linecap:round]" x1="0" x2="0" y1="11" y2="19" />
        </svg>
      </span>
      <span className="flex-none text-[max(10px,0.19em)] leading-none font-semibold tracking-normal text-hp-ink">
        PKR
      </span>
    </span>
  );
}
