// "Print" effect, copied from cal.com's photo printer: a photo is cropped to the canvas,
// quantised to a few tone levels with a 4x4 ordered (Bayer) dither, and drawn in two inks
// (--color-hp-print-ink on --color-hp-paper) so it looks like a risograph print.

/** 4x4 Bayer matrix, as thresholds in (0, 1). */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

export type Tone = { levels: number; contrast: number };
export type Crop = { x?: number; y: number; zoom?: number };
type Inks = { levels: number; contrast: number; ink: number[]; paper: number[] };

/** Ordered-dithers RGBA pixels of a `width`-wide image into `levels` steps between ink and paper. */
export function dither(pixels: Uint8ClampedArray, width: number, { levels, contrast, ink, paper }: Inks) {
  const out = new Uint8ClampedArray(pixels.length);
  const steps = Math.max(1, levels - 1);
  for (let i = 0; i < pixels.length; i += 4) {
    const p = i / 4;
    const threshold = BAYER[(Math.floor(p / width) % 4) * 4 + ((p % width) % 4)] ?? 0.5;
    for (let c = 0; c < 3; c++) {
      const value = Math.min(1, Math.max(0, ((pixels[i + c] ?? 0) / 255 - 0.5) * contrast + 0.5));
      const t = Math.min(steps, Math.floor(value * steps + threshold)) / steps;
      const from = ink[c] ?? 0;
      out[i + c] = from + ((paper[c] ?? 255) - from) * t;
    }
    out[i + 3] = pixels[i + 3] ?? 255;
  }
  return out;
}

/** "#rrggbb" -> [r, g, b]. */
function hexRgb(hex: string) {
  const n = Number.parseInt(hex.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Renders one print of `image` sized for `target`, at one pixel per `cell` CSS pixels.
 * The photo is cover-cropped around (x, y) and zoomed by `zoom`.
 */
export function develop(
  image: HTMLImageElement,
  target: HTMLCanvasElement,
  cell: number,
  { x = 0.5, y, zoom = 1 }: Crop,
  tone: Tone,
) {
  const w = Math.max(1, Math.ceil(target.clientWidth / cell));
  const h = Math.max(1, Math.ceil(target.clientHeight / cell));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight) * zoom;
  const src = { w: w / scale, h: h / scale };
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, (image.naturalWidth - src.w) * x, (image.naturalHeight - src.h) * y, src.w, src.h, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const style = getComputedStyle(target);
  data.data.set(
    dither(data.data, w, {
      levels: tone.levels * 2,
      contrast: 1 + (tone.contrast - 1) / 2,
      ink: hexRgb(style.getPropertyValue("--color-hp-print-ink")),
      paper: hexRgb(style.getPropertyValue("--color-hp-paper")),
    }),
  );
  ctx.putImageData(data, 0, 0);
  return canvas;
}

/** Blits a developed print onto the visible canvas at device resolution, without smoothing (crisp pixels). */
export function show(canvas: HTMLCanvasElement, print: HTMLCanvasElement, scale: number) {
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(print, 0, 0, canvas.width, canvas.height);
}
