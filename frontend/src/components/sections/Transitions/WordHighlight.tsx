"use client";

// 8x.life's lit statement: as the line scrolls up through the screen its words turn from grey to
// white one by one, and four small bracket corners jump to frame the word being lit.
// Reduced motion shows every word lit with the brackets on the last word.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { still } from "@/lib/motion";

const CORNERS = [
  "border-t-2 border-l-2",
  "border-t-2 border-r-2",
  "border-b-2 border-l-2",
  "border-b-2 border-r-2",
] as const;

export function WordHighlight({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  const line = useRef<HTMLParagraphElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  // Index of the word being lit; -1 before the line starts. Server render: nothing lit yet.
  const [lit, setLit] = useState(-1);

  // Scroll: the line lights from when its middle is 85% down the screen until it is 30% down.
  useEffect(() => {
    const el = line.current;
    if (!el) return;
    if (still()) {
      setLit(words.length - 1);
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.85 - (box.top + box.height / 2)) / (vh * 0.55);
      setLit(p <= 0 ? -1 : Math.min(words.length - 1, Math.floor(p * words.length)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        window.addEventListener("scroll", onScroll, { passive: true });
        update();
      } else {
        window.removeEventListener("scroll", onScroll);
      }
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [words.length]);

  // Move the bracket frame onto the lit word (and again when the line rewraps).
  useLayoutEffect(() => {
    const el = line.current;
    const box = frame.current;
    if (!el || !box) return;
    const place = () => {
      const word = el.children[Math.max(0, lit)] as HTMLElement | undefined;
      if (!word || lit < 0) {
        box.style.opacity = "0";
        return;
      }
      const pad = 0.16 * parseFloat(getComputedStyle(el).fontSize);
      box.style.opacity = "1";
      box.style.transform = `translate3d(${word.offsetLeft - pad}px, ${word.offsetTop - pad * 0.4}px, 0)`;
      box.style.width = `${word.offsetWidth + pad * 2}px`;
      box.style.height = `${word.offsetHeight + pad * 0.8}px`;
    };
    place();
    const resize = new ResizeObserver(place);
    resize.observe(el);
    return () => resize.disconnect();
  }, [lit]);

  return (
    <div className={cn("page-measure pt-0 pb-20 max-tablet:pb-12", className)}>
      <p
        className="relative mx-auto my-0 max-w-[21em] text-center font-display text-[clamp(28px,3.6vw,52px)] leading-[1.2] tracking-[-0.01em] text-balance"
        ref={line}
      >
        {words.map((word, i) => (
          <Fragment key={`${word}-${i}`}>
            {i > 0 && " "}
            <span
              className={cn(
                "inline-block transition-colors",
                i <= lit
                  ? "text-[#f5f5f7] duration-150"
                  : "text-[#8b8fa0] duration-[350ms] ease-[cubic-bezier(0.3,0.9,0.1,1)]",
              )}
            >
              {word}
            </span>
          </Fragment>
        ))}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 opacity-0 transition-[transform,width,height,opacity] duration-[350ms] ease-[cubic-bezier(0.3,0.9,0.1,1)] motion-reduce:transition-none"
          ref={frame}
        >
          {CORNERS.map((edges, i) => (
            <span
              className={cn(
                "absolute size-[0.2em] border-[#ffb060]",
                edges,
                i % 2 ? "right-0" : "left-0",
                i < 2 ? "top-0" : "bottom-0",
              )}
              key={edges}
            />
          ))}
        </span>
      </p>
    </div>
  );
}
