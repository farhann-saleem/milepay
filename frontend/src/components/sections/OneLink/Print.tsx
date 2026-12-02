"use client";

import { useEffect, useRef, type RefObject } from "react";
import { preload } from "react-dom";
import { cn } from "@/lib/cn";
import { DEFAULT_TONE, develop, show, type Crop, type Tone } from "./develop";

export type Photo = { src: string; alt: string; focusY: number };

type PrintProps = {
  photo: Photo;
  className?: string;
  /** CSS pixels per printed dot. */
  cell?: number;
  tone?: Tone;
  crop?: Partial<Crop>;
  /** Load straight away (and preload) instead of when the canvas comes near the viewport. */
  priority?: boolean;
  /** Element whose approach triggers the lazy load (defaults to the canvas). */
  near?: RefObject<Element | null>;
};

/**
 * A photo drawn onto a <canvas> as a dithered two-colour film print (cal.com's `Print`).
 * Server output is an empty canvas; the photo is loaded and developed on the client, and
 * re-developed whenever the canvas is resized.
 */
export function Print({ photo, className, cell = 1, tone = DEFAULT_TONE, crop, priority, near }: PrintProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { levels, contrast } = tone;
  const cropX = crop?.x;
  const cropY = crop?.y ?? photo.focusY;
  const zoom = crop?.zoom;

  // The hero's first photo is on screen at load, so it is preloaded with high priority.
  if (priority) preload(photo.src, { as: "image", fetchPriority: "high" });

  // Load the photo (now, or once the canvas is within one viewport of the screen), develop
  // it into a print, and redraw it whenever the canvas changes size.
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
      image.src = photo.src;
      image.decode().then(draw, () => {});
    };

    const resize = new ResizeObserver(draw);
    resize.observe(canvas);

    const lazy = priority
      ? undefined
      : new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              lazy?.disconnect();
              load();
            }
          },
          { rootMargin: "100% 0px" },
        );
    if (lazy) lazy.observe(near?.current ?? canvas);
    else load();

    return () => {
      alive = false;
      resize.disconnect();
      lazy?.disconnect();
    };
  }, [photo.src, cell, cropX, cropY, zoom, levels, contrast, priority, near]);

  return (
    <canvas
      aria-label={photo.alt}
      className={cn("block size-full bg-hp-paper [image-rendering:pixelated] dark:brightness-[0.88]", className)}
      ref={canvasRef}
      role="img"
    />
  );
}
