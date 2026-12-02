// Version 5: cal.com's list of time slots turned into a slot reel, on a soft tilted OrionEdits
// tile with a second tile under it and a blue glow. Each move rolls the reel up one slot with a
// springy overshoot; the current slot is filled like cal.com's selected slot, orange on release.
import { cn } from "@/lib/cn";
import { BOX_TEXT, ORDER, SETTLED, SPRING, STATE_META, level, type BoxProps } from "./shared";

const ROW = 1.75; // em, one slot of the reel

export function Box5({ step, state }: BoxProps) {
  const now = SETTLED[step];
  const at = level(step);
  return (
    <span className={cn(BOX_TEXT, "relative block size-full text-hp-body")}>
      <span
        className={cn(
          "absolute inset-0 rotate-[-4deg] transition-[rotate] duration-700 motion-reduce:transition-none",
          SPRING,
          now === "released" && "rotate-[3deg]",
        )}
      >
        {/* Under tile and glow (OrionEdits' stacked tile). */}
        <span className="absolute inset-0 translate-x-[0.25em] translate-y-[0.3em] rotate-[3deg] rounded-[0.85em] bg-hp-field shadow-[0_0.6em_1.4em_-0.4em_rgba(56,72,230,0.45),inset_0_0_0_1px_var(--color-hp-line)]" />
        <span className="absolute inset-0 grid content-center gap-[0.3em] rounded-[0.85em] bg-hp-raised px-[0.55em] shadow-[var(--hp-shadow-raised),0_0.2em_0.4em_rgba(15,35,75,0.12)]">
          <span className="flex items-center gap-[0.4em]">
            <span className="font-semibold text-hp-ink">Website</span>
            <span className="text-[0.9em]">150k</span>
          </span>
          {/* The reel: one slot tall, the list rolls up behind a soft top and bottom fade. */}
          <span
            className="relative block overflow-hidden rounded-[0.45em] shadow-[inset_0_0_0_1px_var(--color-hp-line)]"
            style={{ height: `${ROW}em` }}
          >
            <span
              className={cn(
                "absolute inset-x-0 top-0 block transition-transform duration-700 motion-reduce:transition-none",
                SPRING,
              )}
              style={{ transform: `translateY(${-at * ROW}em)` }}
            >
              {ORDER.map((key, i) => (
                <span
                  key={key}
                  className={cn(
                    "flex items-center gap-[0.35em] px-[0.5em] transition-[background-color,color,scale] duration-200 [&_svg]:size-[0.9em] [&_svg]:flex-none",
                    i === at
                      ? key === "released"
                        ? "bg-hp-accent font-semibold text-hp-on-ink"
                        : "bg-hp-slot-selected font-semibold text-hp-on-ink"
                      : "text-hp-body",
                    i === at && state === "picked" && "scale-[0.96]",
                  )}
                  style={{ height: `${ROW}em` }}
                >
                  {STATE_META[key].icon}
                  {STATE_META[key].label}
                </span>
              ))}
            </span>
          </span>
        </span>
      </span>
    </span>
  );
}
