"use client";

// Section markup generated from cal.com's homepage (tools/html2jsx.mjs), then made interactive by hand.
import { useEffect, useRef, useState } from "react";
import { Announcement } from "@/components/ui/Overline";
import { cn } from "@/lib/cn";
import { useOnScreen, useStill } from "@/lib/motion";
import { Mascot } from "./Mascot";
import { HERO_PHOTOS, MONEY_STEPS, STEPS, STEP_MS, chipState, type Step } from "./data";
import { BOXES, useHeroBox, type BoxId } from "./boxes";
import { Print } from "./Print";
import { SignUp } from "./SignUp";

/** Shared look of the inline widgets in the headline. */
const WIDGET =
  "relative inline-block h-[0.86em] overflow-hidden rounded-[0.2em] bg-hp-field text-left text-[1em] tracking-normal align-[-0.12em] shadow-[inset_0_0_0_1px_var(--color-hp-line)] max-tablet:h-[0.98em] max-tablet:align-[-0.16em]";

/**
 * Walks the milestone loop (draft -> fund -> funded -> submit -> submitted -> approve -> approved -> released)
 * using STEP_MS, only while the headline is on screen. Reduced motion freezes it on "released".
 */
function useMilestoneStep(playing: boolean, still: boolean): Step {
  const [step, setStep] = useState<Step>("draft");
  const duration = STEP_MS[step];
  useEffect(() => {
    if (!playing || still) return;
    const timer = window.setTimeout(() => setStep(STEPS[(STEPS.indexOf(step) + 1) % STEPS.length] ?? "draft"), duration);
    return () => clearTimeout(timer);
  }, [playing, still, step, duration]);
  return still ? "released" : step;
}

/** Index of the photo in the first widget: moves to the next photo each time money is locked or released. */
function usePhotoIndex(step: Step, still: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!still && MONEY_STEPS.includes(step)) setIndex((i) => (i + 1) % HERO_PHOTOS.length);
  }, [step, still]);
  return still ? 0 : index;
}

/**
 * The headline with its three inline assets and its own milestone loop. `box` picks the
 * milestone box version (see boxes/index.ts); /preview/hero-boxes renders one per version.
 */
export function HeroHeadline({ box, as: Tag = "h1" }: { box: BoxId; as?: "h1" | "h2" }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const still = useStill();
  const playing = useOnScreen(headingRef);
  const step = useMilestoneStep(playing, still);
  const photoIndex = usePhotoIndex(step, still);
  const { Box, frame } = BOXES[box];

  return (
    <Tag
      aria-label="Where all work gets paid every time."
      className="mx-auto my-0 max-w-[980px] font-display text-[80px] leading-[1.08] text-balance text-hp-ink max-desktop:text-[60px] max-tablet:text-[42px]"
      data-box={box}
      data-step={step}
      ref={headingRef}
    >
      {/* cal.com's exact pattern, "Where [photo] people [slot] / find [clock] the time to meet":
          the box ends line 1 and the mascot sits inside line 2. No forced break: text-balance
          inside the 980px measure breaks it there, like cal.com. Measured at 1440 with a DOM
          Range: 817 / 870px (cal.com 795 / 860). "work" alone gave 722 / 870, "the work"
          852 / 870, so "all work" is the closest to cal.com's rhythm. */}
      Where{" "}
      <span aria-hidden="true" className={cn(WIDGET, "mp-tile w-[1.5em]")}>
        {/* Photos cross-fade: the incoming one fades in over 700ms, the outgoing out over 400ms. */}
        {HERO_PHOTOS.map(({ photo, crop }, i) => (
          <Print
            key={photo.src}
            className={cn(
              "absolute inset-0 opacity-0 transition-opacity duration-[400ms] ease-in",
              i === photoIndex && "opacity-100 duration-700 ease-out",
            )}
            crop={crop}
            photo={photo}
            priority={i === 0}
          />
        ))}
      </span>{" "}
      {/* "all" drops on phones so the headline keeps cal.com's three lines at 390px. */}
      <span className="max-sm:hidden">all </span>work{" "}
      <span aria-hidden="true" className={cn(frame, "mp-tile [--tile-delay:0.15s]")}>
        <Box state={chipState(step)} step={step} />
      </span>{" "}
      gets paid{" "}
      <span
        aria-hidden="true"
        className="mp-tile relative inline-block size-[1.05em] align-[-0.2em] [--tile-delay:0.3s] max-tablet:align-[-0.22em]"
      >
        <Mascot step={step} />
      </span>{" "}
      every time.
    </Tag>
  );
}

export function Hero() {
  const box = useHeroBox();
  return (
    <>
      <section id="top"
        className="page-measure section-y pt-[168px] pb-24 text-center max-desktop:pt-[136px] max-tablet:pt-28 max-tablet:pb-24"
        data-align-exempt="true"
      >
        <div className="mb-7 flex flex-wrap items-center justify-center gap-2 max-tablet:mb-5">
          <Announcement>Milestone escrow for freelancers</Announcement>
        </div>
        <HeroHeadline box={box} />
        <p className="mt-5 mb-0 text-xl leading-[1.4] font-medium text-balance text-hp-muted max-tablet:mt-4 max-tablet:text-[17px]">
          Client locks the money. Freelancer gets paid on approval.
        </p>
        <SignUp className="mx-auto mt-8 md:mx-auto [&_p]:text-center" />
      </section>
    </>
  );
}
