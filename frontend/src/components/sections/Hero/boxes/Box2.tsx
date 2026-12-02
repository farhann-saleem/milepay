// Version 2: OrionEdits' soft 3D tile (the tilted cream "Claude" tile with a second tile under
// it) holding a five part progress ring and the state icon, beside a small cal.com style label
// with the amount and the state.
import { cn } from "@/lib/cn";
import { BOX_TEXT, ORDER, SETTLED, SPRING, STATE_META, StateText, level, type BoxProps } from "./shared";

const R = 14;
const ARC = (2 * Math.PI * R) / 5;
const GAP = 2.8;

export function Box2({ step, state }: BoxProps) {
  const now = SETTLED[step];
  const done = level(step) + 1;
  const released = now === "released";
  return (
    <span className={cn(BOX_TEXT, "relative block size-full text-hp-body")}>
      {/* cal.com style label: amount and state. The tile overlaps its left edge. */}
      <span className="absolute inset-y-[0.45em] right-0 left-[3.1em] grid content-center gap-[0.15em] rounded-[0.6em] bg-hp-raised pr-[0.3em] pl-[1.3em] shadow-hp-raised">
        <span className="font-semibold text-hp-ink">150k</span>
        <StateText className="text-[0.92em]" icons={false} step={step} />
      </span>
      {/* The tile: a slightly darker tile under it, a soft drop and a lit top edge. */}
      <span
        className={cn(
          "absolute top-[0.3em] left-[0.05em] size-[3.9em] rotate-[-8deg] transition-[rotate,scale] duration-500 motion-reduce:transition-none",
          SPRING,
          state === "picked" && "scale-[0.93]",
          released && "rotate-[-2deg] scale-[1.04]",
        )}
      >
        <span className="absolute inset-0 translate-x-[0.28em] translate-y-[0.32em] rotate-[5deg] rounded-[1.05em] bg-[#e4dccb] shadow-[0_0.5em_0.9em_-0.4em_rgba(15,35,75,0.35)] dark:bg-[#cfc6b3]" />
        <span className="absolute inset-0 grid place-items-center rounded-[1.05em] bg-[linear-gradient(160deg,#fdfaf3,#f1eadc)] shadow-[inset_0_0.1em_0_#fff,inset_0_-0.15em_0.25em_rgba(120,90,40,0.12),0_0.15em_0.3em_rgba(15,35,75,0.12)]">
          <svg aria-hidden="true" className="absolute inset-[0.4em] overflow-visible" viewBox="-20 -20 40 40">
            {ORDER.map((key, i) => (
              <circle
                key={key}
                className={cn(
                  "fill-none transition-[stroke] duration-300 motion-reduce:transition-none",
                  i < done ? (released ? "stroke-[#d9531c]" : "stroke-[#3848e6]") : "stroke-[rgba(70,55,30,0.14)]",
                )}
                r={R}
                strokeDasharray={`${ARC - GAP} ${2 * Math.PI * R}`}
                strokeDashoffset={-i * ARC - GAP / 2}
                strokeLinecap="round"
                strokeWidth="3.6"
                transform="rotate(-90)"
              />
            ))}
          </svg>
          {ORDER.map((key) => (
            <span
              key={key}
              className={cn(
                "col-start-1 row-start-1 size-[1.3em] scale-50 opacity-0 transition-[opacity,scale] duration-500 motion-reduce:transition-none [&_svg]:size-full",
                SPRING,
                key === "released" ? "text-[#d9531c]" : "text-[#3848e6]",
                now === key && "scale-100 opacity-100",
              )}
            >
              {STATE_META[key].icon}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
