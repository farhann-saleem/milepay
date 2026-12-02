"use client";

import { useEffect, useRef } from "react";
import { screenScale } from "@/lib/motion";
import { develop, show, type Tone } from "./print";

/** The footer's photo: a small agency team around one laptop (MilePay film photo, 1200x800). */
const PHOTO = {
  src: "/milepay/film/agency-team-laptop.webp",
  alt: "Three people of a small agency around one laptop.",
  focusY: 0.4,
};
const TONE: Tone = { levels: 6, contrast: 1.05 };

/**
 * Giant "MilePay" wordmark at the bottom of the footer: a canvas holding a dithered two-ink
 * print of a photo, cut to the logo shape by the parent's CSS mask. Static (no animation),
 * like cal.com: the photo loads once the footer is within one screen of the viewport, and the
 * print is redrawn whenever the canvas is resized.
 */
export function PrintWordmark() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let alive = true;
    let image: HTMLImageElement | undefined;

    // Develop at one print pixel per CSS pixel and draw it.
    const draw = () => {
      if (!alive || !image?.naturalWidth || canvas.clientWidth === 0) return;
      show(canvas, develop(image, canvas, 1, { y: PHOTO.focusY }, TONE), screenScale());
    };

    const load = () => {
      image = new Image();
      image.src = PHOTO.src;
      image.decode().then(draw, () => {});
    };

    const resize = new ResizeObserver(draw);
    resize.observe(canvas);

    // Lazy: start loading when the canvas is within 100% of the viewport height.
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
  }, []);

  return (
    <canvas
      aria-label={PHOTO.alt}
      className="block size-full bg-hp-paper [image-rendering:pixelated] dark:brightness-[0.88] absolute inset-0"
      ref={ref}
      role="img"
    />
  );
}
