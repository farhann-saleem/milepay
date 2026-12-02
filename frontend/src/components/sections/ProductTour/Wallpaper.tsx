"use client";

// Desktop wallpaper: a MilePay work photo "printed" onto a canvas with an ordered (Bayer) dither in the
// theme's ink and paper colours. Rewritten from cal.com's Print component (non-revealing mode).
import { useEffect, useRef } from "react";
import { screenScale } from "@/lib/motion";
import { cn } from "@/lib/cn";

export type Photo = { src: string; alt: string; focusY: number };

export const DESK_BY_WINDOW: Photo = {
  src: "/milepay/film/studio-desk-window.webp",
  alt: "A quiet studio desk under a curtained window.",
  focusY: 0.5,
};

/** Default print tone: 6 ink levels, slight contrast boost. */
const TONE = { levels: 6, contrast: 1.05 };

/** 4x4 Bayer matrix, as thresholds in (0, 1). */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** Posterise each RGB channel to `levels` steps with the Bayer threshold, then map to ink → paper. */
function dither(
  data: Uint8ClampedArray,
  width: number,
  { levels, contrast, ink, paper }: { levels: number; contrast: number; ink: number[]; paper: number[] },
) {
  const out = new Uint8ClampedArray(data.length);
  const top = Math.max(1, levels - 1);
  for (let i = 0; i < data.length; i += 4) {
    const px = i / 4;
    const threshold = BAYER[(Math.floor(px / width) % 4) * 4 + ((px % width) % 4)] ?? 0.5;
    for (let c = 0; c < 3; c++) {
      const value = Math.min(1, Math.max(0, ((data[i + c] ?? 0) / 255 - 0.5) * contrast + 0.5));
      const level = Math.min(top, Math.floor(value * top + threshold)) / top;
      const from = ink[c] ?? 0;
      out[i + c] = from + ((paper[c] ?? 255) - from) * level;
    }
    out[i + 3] = data[i + 3] ?? 255;
  }
  return out;
}

const hexToRgb = (hex: string) => {
  const n = Number.parseInt(hex.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Cover-crop the photo into a small offscreen canvas (one pixel per `cell` CSS px) and dither it. */
function develop(image: HTMLImageElement, canvas: HTMLCanvasElement, cell: number, focusY: number) {
  const w = Math.max(1, Math.ceil(canvas.clientWidth / cell));
  const h = Math.max(1, Math.ceil(canvas.clientHeight / cell));
  const film = document.createElement("canvas");
  film.width = w;
  film.height = h;
  const ctx = film.getContext("2d", { willReadFrequently: true });
  if (!ctx) return film;
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const crop = { w: w / scale, h: h / scale };
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    image,
    (image.naturalWidth - crop.w) * 0.5,
    (image.naturalHeight - crop.h) * focusY,
    crop.w,
    crop.h,
    0,
    0,
    w,
    h,
  );
  const pixels = ctx.getImageData(0, 0, w, h);
  const style = getComputedStyle(canvas);
  pixels.data.set(
    dither(pixels.data, w, {
      levels: 2 * TONE.levels,
      contrast: 1 + (TONE.contrast - 1) / 2,
      ink: hexToRgb(style.getPropertyValue("--color-hp-print-ink")),
      paper: hexToRgb(style.getPropertyValue("--color-hp-paper")),
    }),
  );
  ctx.putImageData(pixels, 0, 0);
  return film;
}

/** Blow the small print up to the canvas's device-pixel size without smoothing (crisp dots). */
function show(canvas: HTMLCanvasElement, film: HTMLCanvasElement) {
  const scale = screenScale();
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(film, 0, 0, canvas.width, canvas.height);
}

export function Wallpaper({ photo = DESK_BY_WINDOW, cell = 1 }: { photo?: Photo; cell?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Load the photo once the desktop is within a screen of the viewport, then print it,
  // re-printing whenever the canvas is resized.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let alive = true;
    let image: HTMLImageElement | undefined;
    const paint = () => {
      if (!alive || !image?.naturalWidth || canvas.clientWidth === 0) return;
      show(canvas, develop(image, canvas, cell, photo.focusY));
    };
    const load = () => {
      image = new Image();
      image.src = photo.src;
      image.decode().then(paint, () => {});
    };
    const resize = new ResizeObserver(paint);
    resize.observe(canvas);
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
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
  }, [photo.src, photo.focusY, cell]);

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-hp-plate" data-wallpaper-layer="true">
      <canvas
        aria-label={photo.alt}
        className={cn(
          "block size-full bg-hp-paper [image-rendering:pixelated] dark:brightness-[0.88]",
          "absolute inset-0 opacity-[0.42]",
        )}
        ref={canvasRef}
        role="img"
      />
    </div>
  );
}
