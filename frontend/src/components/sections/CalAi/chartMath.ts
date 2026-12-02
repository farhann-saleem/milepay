// The small slice of d3 the trend chart needs: nice linear domains, ticks and the "natural"
// cubic spline path, written so the output matches visx/d3 to the character.

const E10 = Math.sqrt(50);
const E5 = Math.sqrt(10);
const E2 = Math.sqrt(2);

/** d3's tickIncrement: a 1/2/5 x 10^n step giving about `count` ticks. */
export function tickIncrement(start: number, stop: number, count: number) {
  const step = (stop - start) / Math.max(0, count);
  const power = Math.floor(Math.log10(step));
  const error = step / 10 ** power;
  const factor = error >= E10 ? 10 : error >= E5 ? 5 : error >= E2 ? 2 : 1;
  return power >= 0 ? factor * 10 ** power : -(10 ** -power) / factor;
}

/** d3 scaleLinear().nice(): widen [start, stop] to round step boundaries. */
export function niceDomain(start: number, stop: number, count = 10): [number, number] {
  let previous: number | undefined;
  for (let i = 0; i < 10; i++) {
    const step = tickIncrement(start, stop, count);
    if (step === previous) break;
    if (step > 0) {
      start = Math.floor(start / step) * step;
      stop = Math.ceil(stop / step) * step;
    } else if (step < 0) {
      start = Math.ceil(start * step) / step;
      stop = Math.floor(stop * step) / step;
    } else break;
    previous = step;
  }
  return [start, stop];
}

/** d3 scale.ticks(count) for a positive domain. */
export function ticks(start: number, stop: number, count: number) {
  const step = tickIncrement(start, stop, count);
  const out: number[] = [];
  if (step > 0) for (let i = Math.ceil(start / step); i <= Math.floor(stop / step); i++) out.push(i * step);
  else for (let i = Math.ceil(start * -step); i <= Math.floor(stop * -step); i++) out.push(i / -step);
  return out;
}

/** d3-path number formatting (3 decimals). */
const fmt = (n: number) => String(Math.round(n * 1000) / 1000);

/** Control points of a natural cubic spline through `v` (d3 curveNatural). */
function controlPoints(v: number[]): [number[], number[]] {
  const n = v.length - 1;
  const a = new Array<number>(n);
  const b = new Array<number>(n);
  const r = new Array<number>(n);
  a[0] = 0;
  b[0] = 2;
  r[0] = v[0]! + 2 * v[1]!;
  for (let i = 1; i < n - 1; ++i) {
    a[i] = 1;
    b[i] = 4;
    r[i] = 4 * v[i]! + 2 * v[i + 1]!;
  }
  a[n - 1] = 2;
  b[n - 1] = 7;
  r[n - 1] = 8 * v[n - 1]! + v[n]!;
  for (let i = 1; i < n; ++i) {
    const m = a[i]! / b[i - 1]!;
    b[i]! -= m;
    r[i]! -= m * r[i - 1]!;
  }
  a[n - 1] = r[n - 1]! / b[n - 1]!;
  for (let i = n - 2; i >= 0; --i) a[i] = (r[i]! - a[i + 1]!) / b[i]!;
  b[n - 1] = (v[n]! + a[n - 1]!) / 2;
  for (let i = 0; i < n - 1; ++i) b[i] = 2 * v[i + 1]! - a[i + 1]!;
  return [a, b];
}

/** Path segment for a natural spline; starts with `M` (or `L` when continuing a path). */
function naturalSegment(xs: number[], ys: number[], start: "M" | "L") {
  let d = `${start}${fmt(xs[0]!)},${fmt(ys[0]!)}`;
  if (xs.length === 2) return `${d}L${fmt(xs[1]!)},${fmt(ys[1]!)}`;
  const [px0, px1] = controlPoints(xs);
  const [py0, py1] = controlPoints(ys);
  for (let i = 1; i < xs.length; i++) {
    d += `C${fmt(px0[i - 1]!)},${fmt(py0[i - 1]!)},${fmt(px1[i - 1]!)},${fmt(py1[i - 1]!)},${fmt(xs[i]!)},${fmt(ys[i]!)}`;
  }
  return d;
}

/** visx LinePath with curveNatural. */
export function naturalLine(xs: number[], ys: number[]) {
  return naturalSegment(xs, ys, "M");
}

/** visx AreaClosed with curveNatural: the line, then back along the baseline, closed. */
export function naturalArea(xs: number[], ys: number[], baseline: number) {
  const backX = [...xs].reverse();
  const backY = backX.map(() => baseline);
  return `${naturalSegment(xs, ys, "M")}${naturalSegment(backX, backY, "L")}Z`;
}
