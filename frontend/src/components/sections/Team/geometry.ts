// Crop and timeline maths for the Team scroll sequence (shared by the static and animated views).
import type { TeamMember } from "./data";

export type Rect = { x: number; y: number; w: number; h: number };

/** Card shape (width / height), like 8x's team cards (4:5). */
export const CARD_ASPECT = 0.8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const clamp01 = (v: number) => clamp(v, 0, 1);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
});
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** 8x's rise curve, cubic-bezier(0.2, 0.75, 0.2, 1), close enough for scroll use. */
export const easeOut = (t: number) => 1 - (1 - t) ** 3.2;

/**
 * Where the photo sits so it covers a `box` (w x h at x, y), zoomed by `zoom` and keeping the
 * face (`focus`, percent of the photo) near `anchorY` of the box height.
 */
export function coverRect(box: Rect, m: TeamMember, zoom: number, anchorY: number): Rect {
  const aspect = m.photo.width / m.photo.height;
  const h0 = Math.max(box.h, box.w / aspect);
  const h = h0 * zoom;
  const w = h * aspect;
  const fx = m.focus[0] / 100;
  const fy = m.focus[1] / 100;
  const x = clamp(box.w / 2 - fx * w, box.w - w, 0);
  const y = clamp(box.h * anchorY - fy * h, box.h - h, 0);
  return { x: box.x + x, y: box.y + y, w, h };
}

/** The card crop as CSS percentages of the card, for the static (no animation) cards. */
export function cardCropStyle(m: TeamMember) {
  const r = coverRect({ x: 0, y: 0, w: 1, h: 1 / CARD_ASPECT }, m, m.cardZoom, 0.42);
  return {
    left: `${r.x * 100}%`,
    top: `${r.y * CARD_ASPECT * 100}%`,
    width: `${r.w * 100}%`,
    height: `${r.h * CARD_ASPECT * 100}%`,
  };
}

/**
 * Scroll timeline in screens (1 = one viewport height of scrolling), measured from 8x.life's
 * #team at 1024 x 723: the card sits next to the name (0.35), grows to full screen (0.6), each
 * person holds with the outlined marquee (0.8), an organic blob reveals the next person (0.4),
 * the last card shrinks into the row (0.6) and the names rise under the cards (0.35).
 */
export function timeline(count: number) {
  const intro = 0.35;
  const grow = 0.6;
  const full = 0.8;
  const blob = 0.4;
  const shrink = 0.6;
  const names = 0.35;
  const hold = 0.25;
  const growStart = intro;
  const growEnd = intro + grow;
  const fullStart = (i: number) => growEnd + i * (full + blob);
  const fullEnd = (i: number) => fullStart(i) + full;
  const blobStart = (i: number) => fullEnd(i - 1); // blob that reveals person i (i >= 1)
  const blobEnd = (i: number) => blobStart(i) + blob;
  const shrinkStart = fullEnd(count - 1);
  const shrinkEnd = shrinkStart + shrink;
  const namesStart = shrinkStart + shrink * 0.55;
  const namesEnd = namesStart + names;
  const total = namesEnd + hold;
  return { growStart, growEnd, fullStart, fullEnd, blobStart, blobEnd, shrinkStart, shrinkEnd, namesStart, namesEnd, total, grow, blob, shrink, names };
}

/**
 * 8x's opening frame (measured at 1024 x 723 and 1512 x 945): the first card stands alone, 71.5%
 * of the viewport tall, its centre 17% of the viewport height left of the middle, with the name
 * one word per line overlapping its right edge.
 */
export function introRect(W: number, H: number, navH: number): Rect {
  const h = Math.min(H * 0.715, (H - navH) * 0.86, (W * 0.5) / CARD_ASPECT);
  const w = h * CARD_ASPECT;
  const cx = W / 2 - Math.min(H * 0.172, W * 0.16);
  const y = navH + (H - navH - h) / 2;
  return { x: cx - w / 2, y, w, h };
}

/** Wobbly circle, like the organic blob 8x uses to reveal the next person. */
export function blobPolygon(cx: number, cy: number, r: number, phase: number) {
  const points: string[] = [];
  const n = 56;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const wobble = 1 + 0.075 * Math.sin(3 * a + phase) + 0.045 * Math.sin(5 * a - phase * 1.4) + 0.03 * Math.sin(8 * a + phase * 0.7);
    points.push(`${(cx + Math.cos(a) * r * wobble).toFixed(1)}px ${(cy + Math.sin(a) * r * wobble).toFixed(1)}px`);
  }
  return `polygon(${points.join(",")})`;
}
