// The "film print" look of cal.com's photo canvases (`develop` / `dither` / `show` in its Print
// module), used here by the logo. A photo is shrunk to one sample per `cell` CSS pixels,
// posterised with a 4x4 ordered (Bayer) dither between two theme colours
// (--color-hp-print-ink and --color-hp-paper), then blown back up with smoothing off.
import { screenScale } from "@/lib/motion";

export type Tone = { levels: number; contrast: number };
export type Crop = { x?: number; y: number; zoom?: number };

// 4x4 Bayer matrix, as thresholds in (0, 1).
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

type Rgb = [number, number, number];

/** Cell sizes to develop through, halving from `coarsest` down to `finest`. */
export function passes(coarsest: number, finest: number) {
  const sizes: number[] = [];
  for (let size = coarsest; size > finest; size /= 2) sizes.push(Math.round(size));
  return [...sizes, finest];
}

/** Ordered-dither RGBA pixels into `levels` steps per channel, mapped from `ink` to `paper`. */
function dither(data: Uint8ClampedArray, width: number, { levels, contrast, ink, paper }: Tone & { ink: Rgb; paper: Rgb }) {
  const out = new Uint8ClampedArray(data.length);
  const steps = Math.max(1, levels - 1);
  for (let i = 0; i < data.length; i += 4) {
    const px = i / 4;
    const threshold = BAYER[(Math.floor(px / width) % 4) * 4 + ((px % width) % 4)] ?? 0.5;
    for (let ch = 0; ch < 3; ch++) {
      const value = Math.min(1, Math.max(0, ((data[i + ch] ?? 0) / 255 - 0.5) * contrast + 0.5));
      const level = Math.min(steps, Math.floor(value * steps + threshold)) / steps;
      const from = ink[ch] ?? 0;
      out[i + ch] = from + ((paper[ch] ?? 255) - from) * level;
    }
    out[i + 3] = data[i + 3] ?? 255;
  }
  return out;
}

function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Draw the cropped photo at one sample per `cell` px and dither it. Returns an offscreen canvas. */
export function develop(image: HTMLImageElement, canvas: HTMLCanvasElement, cell: number, { x = 0.5, y, zoom = 1 }: Crop, tone: Tone) {
  const w = Math.max(1, Math.ceil(canvas.clientWidth / cell));
  const h = Math.max(1, Math.ceil(canvas.clientHeight / cell));
  const film = document.createElement("canvas");
  film.width = w;
  film.height = h;
  const ctx = film.getContext("2d", { willReadFrequently: true });
  if (!ctx) return film;
  // "object-fit: cover" scale, then zoomed in, positioned by the crop's focus point.
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight) * zoom;
  const src = { w: w / scale, h: h / scale };
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, (image.naturalWidth - src.w) * x, (image.naturalHeight - src.h) * y, src.w, src.h, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h);
  const style = getComputedStyle(canvas);
  pixels.data.set(
    dither(pixels.data, w, {
      levels: tone.levels * 2,
      contrast: 1 + (tone.contrast - 1) / 2,
      ink: hexToRgb(style.getPropertyValue("--color-hp-print-ink")),
      paper: hexToRgb(style.getPropertyValue("--color-hp-paper")),
    }),
  );
  ctx.putImageData(pixels, 0, 0);
  return film;
}

/** Paint a developed print onto the visible canvas at device resolution, pixels kept hard. */
export function show(canvas: HTMLCanvasElement, film: HTMLCanvasElement) {
  const scale = screenScale();
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(film, 0, 0, canvas.width, canvas.height);
}
