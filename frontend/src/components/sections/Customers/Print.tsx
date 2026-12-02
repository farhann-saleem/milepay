"use client";

// Print: cal.com's "photo print" canvas. The photo is cover-cropped, scaled down to one
// pixel per `cell` CSS pixels, ordered-dithered (4x4 Bayer) into a few tones between the
// theme's print-ink and paper colours, then blown back up with nearest-neighbour scaling.
// Rewritten from `Print` / `develop` / `dither` / `show` in cal.com's 3t727fi371u-e.js.
// (The original also has a hover "reveal" mode that steps through finer passes; no section
// here uses it, so it is left out.)
import { useEffect, useRef, type RefObject } from "react";
import { screenScale } from "@/lib/motion";
import { cn } from "@/lib/cn";

export type PrintPhoto = { src: string; alt: string; focusY: number };
type Crop = { x?: number; y: number; zoom?: number };
type Tone = { levels: number; contrast: number };

const DEFAULT_TONE: Tone = { levels: 6, contrast: 1.05 };

/** 4x4 Bayer matrix, as thresholds in 0..1. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** Widths the Next image optimizer accepts here (cal.com used 384/640/1280; 1280 maps to 1200). */
const IMAGE_WIDTHS = [384, 640, 1200];

/** URL of the resized image from Next's image optimizer (cal.com used its own /_next/image). */
function optimized(src: string, width: number) {
  const w = IMAGE_WIDTHS.find((candidate) => candidate >= width) ?? IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1];
  return `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
}

/** Smallest image width that still covers the canvas at device resolution (never above `max`). */
function pickWidth(canvas: HTMLCanvasElement, max: number, zoom = 1) {
  const needed = Math.max(canvas.clientWidth, canvas.clientHeight) * window.devicePixelRatio * zoom;
  if (needed === 0) return max;
  return [384, 640, 1280].find((w) => w >= needed && w <= max) ?? max;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Quantise each channel to `levels` steps between ink and paper, using the Bayer threshold. */
function dither(
  pixels: Uint8ClampedArray,
  width: number,
  { levels, contrast, ink, paper }: Tone & { ink: number[]; paper: number[] },
) {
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

/** Draw the cropped photo into a small offscreen canvas (one pixel per cell) and dither it. */
function develop(image: HTMLImageElement, canvas: HTMLCanvasElement, cell: number, crop: Crop, tone: Tone) {
  const { x = 0.5, y, zoom = 1 } = crop;
  const w = Math.max(1, Math.ceil(canvas.clientWidth / cell));
  const h = Math.max(1, Math.ceil(canvas.clientHeight / cell));
  const small = document.createElement("canvas");
  small.width = w;
  small.height = h;
  const ctx = small.getContext("2d", { willReadFrequently: true });
  if (!ctx) return small;
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight) * zoom;
  const source = { w: w / scale, h: h / scale };
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    image,
    (image.naturalWidth - source.w) * x,
    (image.naturalHeight - source.h) * y,
    source.w,
    source.h,
    0,
    0,
    w,
    h,
  );
  const data = ctx.getImageData(0, 0, w, h);
  const styles = getComputedStyle(canvas);
  data.data.set(
    dither(data.data, w, {
      levels: 2 * tone.levels,
      contrast: 1 + (tone.contrast - 1) / 2,
      ink: hexToRgb(styles.getPropertyValue("--color-hp-print-ink")),
      paper: hexToRgb(styles.getPropertyValue("--color-hp-paper")),
    }),
  );
  ctx.putImageData(data, 0, 0);
  return small;
}

/** Scale the small print up onto the visible canvas without smoothing (crisp pixels). */
function show(canvas: HTMLCanvasElement, print: HTMLCanvasElement) {
  const scale = screenScale();
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(print, 0, 0, canvas.width, canvas.height);
}

type PrintProps = {
  photo: PrintPhoto;
  className?: string;
  /** CSS pixels per print pixel. */
  cell?: number;
  tone?: Tone;
  crop?: { x?: number; y?: number; zoom?: number };
  /** Largest image width to request. */
  width?: number;
  /** Start loading when this element (default: the canvas) is within one screen of the viewport. */
  near?: RefObject<Element | null>;
};

export function Print({
  photo,
  className,
  cell = 1,
  tone = DEFAULT_TONE,
  crop,
  width = 1280,
  near,
}: PrintProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { levels, contrast } = tone;
  const cropX = crop?.x;
  const cropY = crop?.y ?? photo.focusY;
  const zoom = crop?.zoom;

  // Lazy-load the photo when it is near the viewport, then (re)draw the print on every resize.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let alive = true;
    let image: HTMLImageElement | undefined;

    const draw = () => {
      if (!alive || !image?.naturalWidth || canvas.clientWidth === 0) return;
      show(canvas, develop(image, canvas, cell, { x: cropX, y: cropY, zoom }, { levels, contrast }));
    };

    const load = () => {
      image = new Image();
      image.src = optimized(photo.src, pickWidth(canvas, width, zoom));
      image.decode().then(draw, () => {});
    };

    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    const nearby = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          nearby.disconnect();
          load();
        }
      },
      { rootMargin: "100% 0px" },
    );
    nearby.observe(near?.current ?? canvas);

    return () => {
      alive = false;
      resize.disconnect();
      nearby.disconnect();
    };
  }, [photo.src, width, cell, cropX, cropY, zoom, levels, contrast, near]);

  return (
    <canvas
      aria-label={photo.alt}
      className={cn(
        "block size-full bg-hp-paper [image-rendering:pixelated] dark:brightness-[0.88]",
        className,
      )}
      ref={canvasRef}
      role="img"
    />
  );
}
