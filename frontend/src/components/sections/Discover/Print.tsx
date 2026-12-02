"use client";

// Canvas "film print": draws a photo as a two-tone ordered-dither print in the page's ink and
// paper colours. Rewritten from cal.com's `Print` (the `reveal` hover mode is not used here).
import { useEffect, useRef } from "react";
import { screenScale } from "@/lib/motion";
import { cn } from "@/lib/cn";

type Photo = { src: string; alt: string; focusY: number };
type Tone = { levels: number; contrast: number };
type Crop = { x?: number; y?: number; zoom?: number };

const DEFAULT_TONE: Tone = { levels: 6, contrast: 1.05 };

/** 4×4 Bayer matrix, as thresholds in 0..1. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** Ordered dither of RGBA pixels into `levels` steps between the ink and paper colours. */
function dither(
  data: Uint8ClampedArray,
  width: number,
  { levels, contrast, ink, paper }: { levels: number; contrast: number; ink: number[]; paper: number[] },
) {
  const out = new Uint8ClampedArray(data.length);
  const steps = Math.max(1, levels - 1);
  for (let i = 0; i < data.length; i += 4) {
    const px = i / 4;
    const threshold = BAYER[(Math.floor(px / width) % 4) * 4 + ((px % width) % 4)] ?? 0.5;
    for (let c = 0; c < 3; c++) {
      const v = Math.min(1, Math.max(0, ((data[i + c] ?? 0) / 255 - 0.5) * contrast + 0.5));
      const q = Math.min(steps, Math.floor(v * steps + threshold)) / steps;
      const from = ink[c] ?? 0;
      out[i + c] = from + ((paper[c] ?? 255) - from) * q;
    }
    out[i + 3] = data[i + 3] ?? 255;
  }
  return out;
}

const hexToRgb = (hex: string) => {
  const n = Number.parseInt(hex.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Renders the photo, cropped to cover the canvas, at one pixel per `cell` CSS pixels. */
function develop(img: HTMLImageElement, canvas: HTMLCanvasElement, cell: number, crop: Crop, tone: Tone) {
  const { x = 0.5, y = 0.5, zoom = 1 } = crop;
  const w = Math.max(1, Math.ceil(canvas.clientWidth / cell));
  const h = Math.max(1, Math.ceil(canvas.clientHeight / cell));
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const ctx = off.getContext("2d", { willReadFrequently: true });
  if (!ctx) return off;
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const src = { w: w / scale, h: h / scale };
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (img.naturalWidth - src.w) * x, (img.naturalHeight - src.h) * y, src.w, src.h, 0, 0, w, h);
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
  return off;
}

/** Scales the developed print up to the canvas's device pixels without smoothing. */
function show(canvas: HTMLCanvasElement, print: HTMLCanvasElement) {
  const scale = screenScale();
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(print, 0, 0, canvas.width, canvas.height);
}

export function Print({
  photo,
  className,
  cell = 1,
  tone = DEFAULT_TONE,
  crop,
}: {
  photo: Photo;
  className?: string;
  cell?: number;
  tone?: Tone;
  crop?: Crop;
  /** Ignored: the original picks an optimised image width; this rebuild serves the file as is. */
  width?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { levels, contrast } = tone;
  const cropX = crop?.x;
  const cropY = crop?.y ?? photo.focusY;
  const cropZoom = crop?.zoom;

  // Load the photo once the canvas is within a screen of the viewport, then draw it and
  // redraw whenever the canvas changes size.
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let alive = true;
    let img: HTMLImageElement | undefined;
    const draw = () => {
      if (!alive || !img?.naturalWidth || canvas.clientWidth === 0) return;
      show(canvas, develop(img, canvas, cell, { x: cropX, y: cropY, zoom: cropZoom }, { levels, contrast }));
      canvas.toggleAttribute("data-developed", false);
    };
    const load = () => {
      img = new Image();
      img.src = photo.src;
      img.decode().then(draw, () => {});
    };
    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          near.disconnect();
          load();
        }
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(canvas);
    return () => {
      alive = false;
      resize.disconnect();
      near.disconnect();
    };
  }, [photo.src, cell, cropX, cropY, cropZoom, levels, contrast]);

  return (
    <canvas
      aria-label={photo.alt}
      className={cn("block size-full bg-hp-paper [image-rendering:pixelated] dark:brightness-[0.88]", className)}
      ref={ref}
      role="img"
    />
  );
}
