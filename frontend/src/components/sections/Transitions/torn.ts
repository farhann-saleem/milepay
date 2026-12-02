// A ripped paper line, like 8x.life's torn sheets: three octaves of smooth value noise for the
// long waves, fine jitter for the fibres and a few sharp peaks where the paper tore unevenly.
// Seeded, so the server and the browser draw the same edge.

export const TORN_WIDTH = 1440;
export const TORN_HEIGHT = 72;

/** mulberry32: small deterministic PRNG returning numbers in [0, 1). */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smoothstep value noise with one random value every `step` px, scaled to +-amp. */
function octave(next: () => number, step: number, amp: number) {
  const knots = Array.from({ length: Math.ceil(TORN_WIDTH / step) + 2 }, () => next() * 2 - 1);
  return (x: number) => {
    const i = Math.floor(x / step);
    const t = x / step - i;
    const s = t * t * (3 - 2 * t);
    return ((knots[i] ?? 0) * (1 - s) + (knots[i + 1] ?? 0) * s) * amp;
  };
}

export type TornEdge = { line: string; above: string; below: string };

/** One torn line across a 1440 x 72 box: `line` for the fibre rim, `above`/`below` to fill a sheet. */
export function tornEdge(seed: number): TornEdge {
  const next = random(seed);
  const waves = [octave(next, 280, 9), octave(next, 96, 6), octave(next, 30, 3), octave(next, 10, 1.4)];
  const peaks = Array.from({ length: 7 }, () => ({
    x: next() * TORN_WIDTH,
    w: 6 + next() * 12,
    h: 7 + next() * 9,
  }));
  const mid = TORN_HEIGHT / 2;
  const points: string[] = [];
  for (let x = 0; x <= TORN_WIDTH; x += 3) {
    let y = mid + waves.reduce((sum, wave) => sum + wave(x), 0) + (next() - 0.5) * 1.6;
    for (const p of peaks) y -= p.h * Math.exp(-(((x - p.x) / p.w) ** 2));
    points.push(`${x},${Math.min(58, Math.max(14, y)).toFixed(1)}`);
  }
  const line = `M${points.join("L")}`;
  return {
    line,
    above: `M0,0L${points.join("L")}L${TORN_WIDTH},0Z`,
    below: `M0,${TORN_HEIGHT}L${points.join("L")}L${TORN_WIDTH},${TORN_HEIGHT}Z`,
  };
}
