"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The <footer> element. While the footer reaches the very top of the viewport it adds a
 * `<meta name="theme-color">` with the footer's background, so mobile browser chrome turns
 * dark to match; the meta is removed again when the footer scrolls away.
 */
export function FooterRoot({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const footer = ref.current;
    if (!footer) return;
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    let observer: IntersectionObserver | undefined;

    // Watch only the top 1px line of the viewport (re-created on resize).
    const watch = () => {
      observer?.disconnect();
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            meta.content = getComputedStyle(footer).backgroundColor;
            document.head.append(meta);
          } else {
            meta.remove();
          }
        },
        { rootMargin: `0px 0px -${Math.max(0, window.innerHeight - 1)}px 0px` },
      );
      observer.observe(footer);
    };
    watch();
    window.addEventListener("resize", watch);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", watch);
      meta.remove();
    };
  }, []);

  return (
    <footer ref={ref} className={className}>
      {children}
    </footer>
  );
}
