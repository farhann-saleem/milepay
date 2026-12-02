"use client";

import { type RefObject, useEffect } from "react";

/**
 * Touch screens can't hover the app tiles, so while the hub is on screen this lights each visible
 * line in turn (adds `.lit`), one every 900ms, looping.
 */
export function useTouchLines(
  ref: RefObject<HTMLElement | null>,
  arrived: boolean,
  onScreen: boolean,
  reduced: boolean,
) {
  useEffect(() => {
    const root = ref.current;
    if (!root || !arrived || !onScreen || reduced || !window.matchMedia("(hover: none)").matches) return;
    // Only lines in the layout that is currently displayed.
    const lines = [...root.querySelectorAll("[data-line]")].filter((line) => line.getClientRects().length > 0);
    let current = -1;
    const timer = window.setInterval(() => {
      lines[current]?.classList.remove("lit");
      current = (current + 1) % lines.length;
      lines[current]?.classList.add("lit");
    }, 900);
    return () => {
      clearInterval(timer);
      for (const line of lines) line.classList.remove("lit");
    };
  }, [ref, arrived, onScreen, reduced]);
}
