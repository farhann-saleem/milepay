"use client";

// Shared animation hooks, rewritten from cal.com's homepage code.
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** True when the visitor asked the OS for reduced motion (read once, outside React). */
export const still = () => window.matchMedia(REDUCED_MOTION).matches;

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Reactive version of `still()`. Always false during server render. */
export function useStill() {
  return useSyncExternalStore(subscribeReducedMotion, still, () => false);
}

/**
 * Becomes true once, the first time the element scrolls into view.
 * `margin` is how far the element must be inside the viewport's bottom edge
 * (cal.com uses 30% by default, 10% on phones). Put `data-in` on the element
 * to drive the `group-data-in/section:` reveal classes.
 */
export function useArrived<T extends Element = HTMLElement>(margin = "30%") {
  const ref = useRef<T>(null);
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const bottom = window.matchMedia("(max-width: 767px)").matches ? "10%" : `-${margin}`;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setArrived(true);
          observer.disconnect();
        }
      },
      { rootMargin: `0px 0px ${bottom} 0px` },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [margin]);
  return [ref, arrived] as const;
}

/** True while the element is on screen AND the browser tab is visible (pauses loops off-screen). */
export function useOnScreen(ref: RefObject<Element | null>) {
  const [intersecting, setIntersecting] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setIntersecting(!!entry?.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  useEffect(() => {
    const update = () => setTabVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return intersecting && tabVisible;
}

/** Device pixel ratio including the page zoom cal.com applies on very wide screens. */
export function screenScale() {
  const zoom = Number.parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  return (window.devicePixelRatio || 1) * zoom;
}
