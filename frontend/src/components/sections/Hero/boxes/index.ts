// The milestone box in the hero headline ("Where [photo] all work [box] / gets paid ...").
// Five versions mixing cal.com's clean UI chip with OrionEdits' tilted tiles and knitted wool
// objects, plus the original chip (0). HERO_BOX picks the one on the homepage; `?box=0..5` in
// the URL overrides it in the browser. Compare them all at /preview/hero-boxes.
import { useSyncExternalStore, type ComponentType } from "react";
import { MilestoneChip } from "../MilestoneChip";
import { Box1 } from "./Box1";
import { Box2 } from "./Box2";
import { Box3 } from "./Box3";
import { Box4 } from "./Box4";
import { Box5 } from "./Box5";
import type { BoxProps } from "./shared";

export type BoxId = 0 | 1 | 2 | 3 | 4 | 5;

/** The version shown on the homepage. */
export const HERO_BOX: BoxId = 5;

/**
 * The slot every new version fills. Same footprint as the original chip (measured: 1.66em x
 * 0.86em at 80px type, 1.68em at 60px, 1.94em x 0.98em at 42px), so the headline keeps
 * cal.com's line breaks. Tilted tiles and knitted objects may spill out of it visually.
 */
const SLOT =
  "relative inline-block h-[0.86em] w-[1.6625em] text-left text-[1em] tracking-normal align-[-0.12em] max-desktop:w-[1.683em] max-tablet:h-[0.98em] max-tablet:w-[1.94em] max-tablet:align-[-0.16em]";

/** The original chip's frame (cal.com's booking slot widget). */
const CHIP_FRAME =
  "relative inline-block overflow-hidden rounded-[0.2em] bg-hp-field p-[0.125em] text-left text-[1em] tracking-normal align-[-0.12em] shadow-[inset_0_0_0_1px_var(--color-hp-line)] max-tablet:p-[0.15em] max-tablet:align-[-0.16em]";

export const BOXES: Record<BoxId, { name: string; frame: string; Box: ComponentType<BoxProps> }> = {
  0: { name: "Original chip", frame: CHIP_FRAME, Box: MilestoneChip },
  1: { name: "Refined cal.com chip with a knitted coin", frame: SLOT, Box: Box1 },
  2: { name: "Orion tile with a progress ring", frame: SLOT, Box: Box2 },
  3: { name: "Knitted invoice that collects a coin and a seal", frame: SLOT, Box: Box3 },
  4: { name: "Client to freelancer card, the coin moves across", frame: SLOT, Box: Box4 },
  5: { name: "Slot reel on a tilted Orion tile", frame: SLOT, Box: Box5 },
};

const isBoxId = (n: number): n is BoxId => Number.isInteger(n) && n >= 0 && n <= 5;

function readQuery(): BoxId | null {
  const raw = new URLSearchParams(window.location.search).get("box");
  if (raw === null) return null;
  const n = Number(raw);
  return isBoxId(n) ? n : null;
}
const noSubscribe = () => () => {};

/**
 * HERO_BOX, or `?box=` from the URL. The server render and hydration use HERO_BOX (server
 * snapshot), then the client re-renders with the query, so there is no hydration mismatch.
 */
export function useHeroBox(): BoxId {
  return useSyncExternalStore(noSubscribe, readQuery, () => null) ?? HERO_BOX;
}
