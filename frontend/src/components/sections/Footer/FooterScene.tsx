"use client";

// The footer's bottom scene, after 8x.life: halftone mountain ridges, birds crossing the sky, a
// giant "MilePay" wordmark and a dotted pine line in front of it. Light and dark themes each have
// their own ridge image; the pines are one alpha mask filled with a theme colour.
//
// Birds fly (and the ridges drift up a little as the footer arrives) only while the scene is on
// screen. Reduced motion: birds hold still in the sky and nothing drifts.
import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { still, useOnScreen } from "@/lib/motion";

/** Bird positions inside a flock (percent of the scene) and their own timing. */
type Bird = { x: number; y: number; size: number; flap: number; bob: number; delay: number };

const FLOCKS: { birds: Bird[]; from: string; to: string; cross: string; delay: string }[] = [
  {
    from: "-80%",
    to: "55%",
    cross: "64s",
    delay: "-22s",
    birds: [
      { x: 52, y: 22, size: 1, flap: 1.3, bob: 7.5, delay: 0 },
      { x: 56, y: 15, size: 0.8, flap: 1.1, bob: 8.6, delay: 0.4 },
      { x: 59, y: 27, size: 0.9, flap: 1.45, bob: 9.2, delay: 0.9 },
      { x: 63, y: 18, size: 0.75, flap: 1.2, bob: 7.9, delay: 0.2 },
      { x: 67, y: 24, size: 0.85, flap: 1.5, bob: 10, delay: 0.6 },
      { x: 71, y: 13, size: 0.7, flap: 1.25, bob: 8.2, delay: 1.1 },
      { x: 75, y: 21, size: 0.65, flap: 1.35, bob: 9.6, delay: 0.3 },
    ],
  },
  {
    from: "-25%",
    to: "90%",
    cross: "82s",
    delay: "-50s",
    birds: [
      { x: 12, y: 30, size: 0.9, flap: 1.4, bob: 8.8, delay: 0.5 },
      { x: 17, y: 24, size: 0.7, flap: 1.15, bob: 7.2, delay: 0 },
      { x: 21, y: 33, size: 0.75, flap: 1.55, bob: 9.9, delay: 0.8 },
    ],
  },
];

const IMAGE = "absolute inset-0 size-full object-cover object-bottom will-change-transform";

export function FooterScene() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);

  // Ridges and wordmark settle into place as the footer scrolls in (a small parallax).
  useEffect(() => {
    const el = ref.current;
    if (!el || !on || still()) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = el.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (window.innerHeight - top) / el.clientHeight));
      el.style.setProperty("--settle", (1 - p).toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [on]);

  return (
    <div
      aria-hidden="true"
      className="relative mt-2 h-[clamp(300px,34vw,600px)] overflow-hidden [container-type:size] data-[on=false]:**:[animation-play-state:paused]"
      data-on={on}
      ref={ref}
    >
      {/* Ridges: halftone dots, one image per theme (the hidden one is never loaded). */}
      <div className="absolute inset-0 translate-y-[calc(var(--settle,0)*56px)]">
        <img
          alt=""
          className={cn(IMAGE, "dark:hidden")}
          decoding="async"
          height={800}
          loading="lazy"
          src="/milepay/footer/mountains-light.webp"
          width={2400}
        />
        <img
          alt=""
          className={cn(IMAGE, "hidden dark:block")}
          decoding="async"
          height={800}
          loading="lazy"
          src="/milepay/footer/mountains-dark.webp"
          width={2400}
        />
      </div>

      {/* Birds: each flock crosses the sky; every bird bobs and flaps on its own beat. */}
      {FLOCKS.map((flock) => (
        <div
          className="absolute inset-0 animate-[mp-ft-cross_var(--cross)_linear_var(--delay)_infinite] motion-reduce:animate-none"
          key={flock.from}
          style={
            { "--from": flock.from, "--to": flock.to, "--cross": flock.cross, "--delay": flock.delay } as CSSProperties
          }
        >
          {flock.birds.map((bird) => (
            <span
              className="absolute block animate-[mp-ft-bob_var(--bob)_ease-in-out_var(--wait)_infinite_alternate] text-[#3a2f8f] motion-reduce:animate-none dark:text-[#b9b2f2]"
              key={`${bird.x}-${bird.y}`}
              style={
                {
                  left: `${bird.x}%`,
                  top: `${bird.y}%`,
                  width: `calc(${bird.size} * clamp(13px, 1.5vw, 22px))`,
                  "--bob": `${bird.bob}s`,
                  "--wait": `-${bird.delay * 3}s`,
                } as CSSProperties
              }
            >
              <svg
                className="block h-auto w-full origin-[50%_70%] animate-[mp-ft-flap_var(--flap)_ease-in-out_var(--beat)_infinite] motion-reduce:animate-none"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                style={{ "--flap": `${bird.flap}s`, "--beat": `-${bird.delay}s` } as CSSProperties}
                viewBox="0 0 20 10"
              >
                <path d="M1 6.5C4 2.5 7.5 2.5 10 7c2.5-4.5 6-4.5 9-.5" />
              </svg>
            </span>
          ))}
        </div>
      ))}

      {/* Mist settling over the low ridges, behind the wordmark. */}
      <div className="absolute inset-x-0 bottom-0 h-[46%] bg-linear-to-t from-[#f4f3ef] via-[#f4f3ef]/75 to-transparent dark:from-[#0b0c14] dark:via-[#0b0c14]/75" />

      {/* Giant wordmark (MilePay's Cal Sans logo), its foot behind the pines. */}
      <div className="absolute bottom-[9%] left-1/2 max-tablet:bottom-[24%] aspect-[99/22] w-[min(62%,940px)] -translate-x-1/2 translate-y-[calc(var(--settle,0)*24px)] bg-[#111] [mask:url(/milepay/logo.svg)_center/contain_no-repeat] dark:bg-[#f2f2f2] max-tablet:w-[78%]" />

      {/* Pines: one white alpha mask sized like the ridges (cover), filled with the theme colour. */}
      <div className="absolute inset-0 bg-[#462eaa] [mask-image:url(/milepay/footer/firs.webp)] [mask-position:center_bottom] [mask-repeat:no-repeat] [mask-size:max(100cqw,300cqh)_auto] dark:bg-[#1c1840]" />
    </div>
  );
}
