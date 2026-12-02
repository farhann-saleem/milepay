// Small building blocks shared by the feature card demos.

/** Transition used when something leaves (fast, ease-in). */
export const out = "transition-[opacity,transform] duration-150 ease-in";
/** Durations used when something arrives. Combine with `out` so the enter overrides the leave timing. */
export const in320 = "duration-[320ms] ease-hp";
export const in420 = "duration-[420ms] ease-hp";

/** 16x16 stroke icons. */
export const icon = {
  check: "m3.5 8.5 3 3 6-7",
  external: "M9.5 2.5h4v4m0-4-6 6M12 9.5v3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3",
  more: "M3.5 8h.01M8 8h.01M12.5 8h.01",
  lock: "M5 7V5a3 3 0 0 1 6 0v2M4 7h8a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z",
  flag: "M3.5 14.5v-12m0 0h8l-1.5 3 1.5 3h-8",
  pencil: "m10 3 3 3-7.5 7.5h-3v-3L10 3Z",
  cross: "m4.5 4.5 7 7m0-7-7 7",
  link: "M6.5 9.5l3-3M7.5 4.5l.9-.9a2.6 2.6 0 0 1 3.7 3.7l-.9.9m-2.7 2.7-.9.9a2.6 2.6 0 0 1-3.7-3.7l.9-.9",
};

export function Glyph({ d, className }: { d: string; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height="14" viewBox="0 0 16 16" width="14">
      <path d={d} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

const chevronTurn = { right: 0, down: 90, left: 180, up: 270 };

/** Small chevron; `size` is its height in px. */
export function Chevron({ dir = "right", size = 10 }: { dir?: keyof typeof chevronTurn; size?: number }) {
  const width = size * 0.7;
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      style={{ transform: `rotate(${chevronTurn[dir]}deg)`, flexShrink: 0, width: `${width}px`, height: `${size}px` }}
      viewBox="0 0 7 10"
      width={width}
    >
      <path d="M1.5 9 5.5 5 1.5 1" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}
