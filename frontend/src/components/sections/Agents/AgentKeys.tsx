// Attack tiles ("keys") and the picker row with the MilePay tile in the middle.
import { cn } from "@/lib/cn";
import { type AttackId, allAttacks, attacks } from "./data";

type Vars = React.CSSProperties & Record<`--${string}`, string | number>;

const keyBase =
  "relative inline-grid size-(--size) flex-none place-items-center rounded-[calc(var(--size)*12/56)] bg-hp-raised text-hp-ink shadow-hp-raised transition-[box-shadow,background-color] duration-150 ease-out";

/** Tooltip with the attack's name under the tile, shown on hover. */
const keyTooltip =
  "after:pointer-events-none after:absolute after:top-[calc(100%+8px)] after:left-1/2 after:z-2 after:-translate-x-1/2 after:-translate-y-1 after:rounded-md after:bg-hp-ink after:px-[7px] after:py-1 after:text-[11px] after:leading-none after:font-medium after:whitespace-nowrap after:text-hp-on-ink after:opacity-0 after:transition-[opacity,transform] after:duration-100 after:ease-in after:content-[attr(data-name)] hover:after:translate-y-0 hover:after:opacity-100 hover:after:duration-[160ms] hover:after:ease-out";

/** A 16x16 stroke icon scaled to `size`. */
export function AttackIcon({ d, size = 18, className }: { d: string; size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 16 16" width={size}>
      <path d={d} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

/** One attack's tile. `pressed` sinks it into the well (the selected attack). */
export function AttackKey({
  attack,
  size = 44,
  pressed,
  className,
}: {
  attack: AttackId;
  size?: number;
  pressed?: boolean;
  className?: string;
}) {
  const { name, icon } = attacks[attack];
  return (
    <span
      aria-label={name}
      className={cn(keyBase, keyTooltip, pressed && "bg-hp-well shadow-hp-well", className)}
      data-name={name}
      role="img"
      style={{ "--size": `${size}px` } as Vars}
    >
      <AttackIcon d={icon} size={Math.round(size * 0.45)} />
    </span>
  );
}

/** The MilePay tile, same shape as an attack key. */
export function MilePayKey({ size = 44, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-label="MilePay"
      className={cn(keyBase, "overflow-hidden bg-transparent [&>img]:block", className)}
      role="img"
      style={{ "--size": `${size}px` } as Vars}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" className="size-full" decoding="async" height={size} src="/milepay/tile.svg" width={size} />
    </span>
  );
}

/**
 * Attacks either side of a larger MilePay tile. With `onPick` each key is a toggle button
 * (`aria-pressed` on the `pressed` attack) that lightly tints on hover when not pressed.
 */
export function AttackKeys({
  around = allAttacks,
  pressed,
  onPick,
  pickLabel,
  size = 44,
  className,
}: {
  around?: AttackId[];
  pressed?: AttackId;
  onPick?: (attack: AttackId) => void;
  pickLabel?: (name: string) => string;
  size?: number;
  className?: string;
}) {
  const half = Math.ceil(around.length / 2);
  const renderKey = (attack: AttackId) => {
    const key = <AttackKey attack={attack} key={attack} pressed={attack === pressed} size={size} />;
    if (!onPick) return key;
    const { name } = attacks[attack];
    return (
      <button
        aria-label={pickLabel?.(name) ?? name}
        aria-pressed={attack === pressed}
        className="inline-flex cursor-pointer rounded-[calc(var(--size)*12/56)] border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-hp-ink focus-visible:outline-offset-2 hover:not-aria-pressed:[&>span]:bg-[color-mix(in_srgb,var(--color-hp-ink)_4%,var(--color-hp-raised))]"
        key={attack}
        onClick={() => onPick(attack)}
        type="button"
      >
        {key}
      </button>
    );
  };
  return (
    <div
      className={cn("grid grid-cols-[1fr_auto_1fr] items-center gap-[calc(var(--size)*0.27)]", className)}
      style={{ "--size": `${size}px` } as Vars}
    >
      <span className="flex justify-end gap-[inherit]">{around.slice(0, half).map(renderKey)}</span>
      <MilePayKey size={Math.round(1.27 * size)} />
      <span className="flex gap-[inherit]">{around.slice(half).map(renderKey)}</span>
    </div>
  );
}
