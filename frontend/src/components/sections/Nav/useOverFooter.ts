"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True once the bottom edge of the page footer's first block has scrolled above the middle of
 * `ref`'s element, i.e. the element now floats over the dark footer and should switch to its
 * dark styles. Checked on scroll and resize, at most once per frame.
 */
export function useOverFooter(ref: RefObject<HTMLElement | null>) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const el = ref.current;
    const footer = document.querySelector("body > footer, main ~ footer");
    if (!el || !footer) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const edge = (footer.firstElementChild ?? footer).getBoundingClientRect().bottom;
      const box = el.getBoundingClientRect();
      setOver(edge <= box.top + box.height / 2);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ref]);
  return over;
}
