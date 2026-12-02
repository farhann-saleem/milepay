// Version 1: cal.com's booking chip, tighter and crisper, with a tiny knitted coin perched on
// its corner (Orion style) that wakes up when the milestone is funded and jumps on release.
import { cn } from "@/lib/cn";
import { BOX_TEXT, PRESSES, SETTLED, SPRING, StateText, type BoxProps } from "./shared";

const COIN: Record<string, string> = {
  draft: "scale-[0.62] rotate-[-18deg] opacity-80 grayscale",
  funded: "scale-100 rotate-[10deg]",
  submitted: "scale-100 rotate-[-6deg]",
  approved: "scale-[1.12] rotate-[8deg]",
  released: "scale-[1.12] rotate-[8deg] animate-[mp-coin-jump_0.9s_cubic-bezier(0.2,1.3,0.4,1)_both]",
};

export function Box1({ step, state }: BoxProps) {
  const press = PRESSES[step];
  const now = SETTLED[step];
  return (
    <span className={cn(BOX_TEXT, "relative block size-full text-hp-body")}>
      <span className="absolute inset-0 grid content-center gap-[0.3em] rounded-[0.75em] bg-hp-raised px-[0.55em] shadow-hp-raised">
        <span className="flex items-center gap-[0.4em]">
          <span className="font-semibold text-hp-ink">Website</span>
          <span className="text-[0.9em]">150k</span>
        </span>
        <span
          className={cn(
            "relative isolate grid h-[1.7em] items-center rounded-[0.45em] bg-hp-raised px-[0.5em] shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]",
            "before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-hp-slot-selected before:opacity-0 before:transition-opacity before:duration-150 before:content-['']",
            state === "picked" && "before:opacity-100",
          )}
        >
          <StateText className={cn("transition-opacity duration-150 [grid-area:1/1]", press && "opacity-0")} step={step} />
          <span
            className={cn(
              "inline-flex items-center gap-[0.35em] font-semibold text-hp-on-ink opacity-0 [grid-area:1/1] [&_svg]:size-[0.9em]",
              press && "opacity-100",
            )}
          >
            {press?.icon}
            {press?.label}
          </span>
        </span>
      </span>
      {/* The knitted coin on the top right corner: asleep and grey in Draft, awake once funded. */}
      <img
        alt=""
        className={cn(
          "pointer-events-none absolute -top-[1.05em] -right-[0.85em] w-[2.4em] max-w-none drop-shadow-[0_0.25em_0.35em_rgba(56,72,230,0.22)] transition-[scale,rotate,opacity,filter] duration-500 motion-reduce:animate-none motion-reduce:transition-none",
          SPRING,
          COIN[now],
          step === "fund" && "scale-[0.5]",
        )}
        decoding="async"
        draggable={false}
        height={320}
        key={now === "released" ? "jump" : "rest"}
        src="/milepay/hero-box/coin.webp"
        width={275}
      />
    </span>
  );
}
