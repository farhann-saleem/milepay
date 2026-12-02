"use client";

// 8x.life's sunrise curve. A huge night planet rises out of the section before it, with a white,
// orange and violet glow along its rim, and the horizon flattens as it fills the screen. The
// wrapped sections sit on the night surface and render with the dark theme tokens.
//
// Scroll drives one transform on the planet (no layout work), only while the edge is on screen.
// Reduced motion shows the final, flat horizon.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { still } from "@/lib/motion";

export const NIGHT = "#070914";
const LIFT = 160;

/** Planet rim: thin blue white line, white hot core, orange, red, then a wide violet haze. */
const GLOW = [
  "0 0 0 2px rgb(214 228 255 / 0.9)",
  "0 -6px 22px 4px rgb(255 255 255 / 0.85)",
  "0 -22px 70px 18px rgb(255 168 88 / 0.85)",
  "0 -46px 150px 48px rgb(236 86 62 / 0.45)",
  "0 -70px 200px 50px rgb(112 72 232 / 0.18)",
].join(", ");

function SunriseEdge() {
  const box = useRef<HTMLDivElement>(null);
  const planet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const disc = planet.current;
    if (!el || !disc) return;

    // p = 0: strongly curved dome just entering the screen; p = 1: flat horizon, final place.
    const place = (p: number) => {
      const h = el.clientHeight - LIFT;
      const y = LIFT + h * (0.62 - 0.44 * p); // the dome climbs faster than the page scrolls
      const flat = 1 + 2.2 * p ** 1.4; // stretching the circle sideways flattens the horizon
      disc.style.transform = `translate3d(-50%, ${y.toFixed(1)}px, 0) scaleX(${flat.toFixed(3)})`;
    };

    if (still()) {
      place(1);
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const top = el.getBoundingClientRect().top + LIFT;
      const h = el.clientHeight - LIFT;
      const vh = window.innerHeight;
      // From the dome peeking in at the bottom (top + 0.62h = vh) to resting 20% from the top.
      place(Math.min(1, Math.max(0, (vh - 0.62 * h - top) / (0.8 * vh - 0.44 * h))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    // Listen to scroll only while the edge is on screen.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        update();
      } else {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      }
    });
    observer.observe(el);
    update();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    // The box reaches LIFT px up into the section before, so the glow has room, and clips the
    // planet at its bottom, where the night surface takes over.
    <div
      aria-hidden="true"
      className="pointer-events-none relative h-[calc(var(--edge)+160px)] overflow-clip [--edge:clamp(280px,32vw,480px)]"
      ref={box}
      style={{ marginTop: -LIFT }}
    >
      <div
        className="absolute top-0 left-1/2 aspect-square w-[180%] origin-top rounded-full will-change-transform max-tablet:w-[260%]"
        ref={planet}
        style={{
          backgroundColor: NIGHT,
          boxShadow: GLOW,
          transform: `translate3d(-50%, calc(${LIFT}px + var(--edge) * 0.18), 0) scaleX(3.2)`,
        }}
      />
    </div>
  );
}

export function SunriseScene({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      <SunriseEdge />
      {/* Night surface: dark theme tokens, with the page background set to the night colour. */}
      <div
        className="dark relative text-hp-ink"
        style={{ backgroundColor: NIGHT, "--background": NIGHT } as CSSProperties}
      >
        {children}
      </div>
    </div>
  );
}
