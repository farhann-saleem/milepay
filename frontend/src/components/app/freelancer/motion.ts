// cal.com-style reveal for the freelancer pages: fade + 12px rise, 600ms on ease-hp, staggered.
// Uses tw-animate-css (already imported globally). Reduced motion: no animation at all.
import type { CSSProperties } from "react";

/** Class for an element that reveals on mount. Pair it with `stagger(i)`. */
export const REVEAL = "animate-in fade-in-0 slide-in-from-bottom-3 duration-600 ease-hp fill-mode-both motion-reduce:animate-none";

/** Inline delay for the i-th revealed item (`step` ms apart, starting at `base`). */
export function stagger(i: number, base = 0, step = 60): CSSProperties {
  return { ["--tw-animation-delay" as string]: `${base + i * step}ms` } as CSSProperties;
}
