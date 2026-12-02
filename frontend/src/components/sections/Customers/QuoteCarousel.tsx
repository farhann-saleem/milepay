"use client";

// QuoteCarousel: big rotating product statement (cal.com rotates customer quotes here; MilePay
// shows what the product does, in its own voice, with no names). Every 7s the next one cross-fades in (500ms opacity,
// all quotes stacked in one grid cell). Rotation pauses while the pointer is over the quote,
// while it is off-screen or the tab is hidden, and never runs with reduced motion.
// Rewritten from cal.com's `QuoteCarousel`.
import { useEffect, useRef, useState } from "react";
import { useOnScreen, useStill } from "@/lib/motion";
import { cn } from "@/lib/cn";
import type { Statement } from "./data";

const ROTATE_MS = 7_000;

export function QuoteCarousel({ quotes, className }: { quotes: Statement[]; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const onScreen = useOnScreen(ref);
  const still = useStill();
  const [hovered, setHovered] = useState(false);
  const [current, setCurrent] = useState(0);
  const rotating = onScreen && !still && !hovered;

  // Advance to the next quote; the timer restarts whenever the quote changes or rotation resumes.
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => setCurrent((i) => (i + 1) % quotes.length), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [rotating, current, quotes.length]);

  return (
    <figure
      aria-label="How MilePay works"
      className={cn("relative m-0 grid max-w-[880px]", className)}
      data-quote={quotes[current]?.key}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      ref={ref}
    >
      {quotes.map((quote, index) => {
        const active = index === current;
        return (
          <div
            aria-hidden={!active}
            className={cn(
              "[grid-area:1/1] transition-opacity duration-500 ease-out motion-reduce:transition-none",
              active ? "opacity-100" : "pointer-events-none opacity-0",
            )}
            inert={!active}
            key={quote.key}
          >
            <p className="m-0 font-display text-[40px] leading-[1.1] text-balance text-hp-ink max-desktop:text-[32px] max-tablet:text-[26px]">
              {quote.text}
            </p>
            <figcaption className="mt-7 flex items-center gap-3">
              <img
                alt=""
                className="size-10 rounded-[10px] object-cover"
                decoding="async"
                height="40"
                loading="lazy"
                src="/milepay/tile.svg"
                width="40"
              />
              <span className="grid text-left text-sm leading-[1.4] font-medium text-hp-muted">
                <b className="font-semibold text-hp-ink">{quote.topic}</b>
                {quote.detail}
              </span>
            </figcaption>
          </div>
        );
      })}
    </figure>
  );
}
