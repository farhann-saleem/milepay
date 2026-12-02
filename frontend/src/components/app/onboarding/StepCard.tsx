"use client";

// One onboarding step as unfair.so's "Your first campaign" hero card:
//   grey top panel with a small animated MilePay preview of what this step sets up, faces
//   floating around it
//   display title (one short question), at most one short line
//   optional: the relationship in 3 numbered steps (first step of each role)
//   inputs
//   [Primary, unfair blue] [secondary]                    [Back]
// The form's submit is the primary button, so Enter continues from any field. On a step change
// the heading takes focus (screen readers announce the step) and the page scrolls up. Motion:
// each block rises 24px over 600ms on ease-hp, staggered; reduced motion drops the movement.
import { motion } from "motion/react";
import { useEffect, useRef, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Avatar } from "../Avatar";
import { ChevronLeftIcon } from "../icons";
import { Steps } from "../kit/FirstTime";
import { HERO_FACES } from "../kit/previews";
import { U_BTN_BLUE, U_BTN_WHITE, U_CARD, U_HERO_TITLE, U_PLATE } from "../kit/tokens";
import { ArrowRightIcon } from "./icons";
import { Rise, Stagger } from "./motion";

/** The one relationship line, as three numbered steps. */
export const RELATIONSHIP: [string, string, string] = ["Client locks the money", "Freelancer does the work", "Client approves, freelancer gets paid"];

export { U_BTN_BLUE, U_BTN_WHITE };

export interface StepCardProps {
  steps: readonly string[];
  /** 0-based. */
  step: number;
  /** A small realistic preview for the grey panel (decorative). */
  preview: ReactNode;
  /** Faces floating around the preview (never the user's own). */
  faces?: { name: string; src: string }[];
  title: ReactNode;
  /** At most one short line. */
  description?: ReactNode;
  /** Show "Client locks the money · Freelancer does the work · Client approves…". */
  relationship?: boolean;
  children?: ReactNode;
  onContinue: () => void;
  continueLabel?: ReactNode;
  continueLoading?: boolean;
  /** Buttons next to the primary one (use U_BTN_WHITE). */
  secondary?: ReactNode;
  onBack?: () => void;
  /** Focus the heading on mount (true after the user moved between steps). */
  focusHeading?: boolean;
  /** Changes when the card's content changes inside one step (replays the entrance). */
  variant?: string;
}

/** Positions follow unfair's hero: around the preview, never on top of it. */
const SPOTS: { left: string; top: string; size: number; hideSm?: boolean }[] = [
  { left: "13%", top: "9%", size: 34 },
  { left: "5%", top: "58%", size: 30, hideSm: true },
  { left: "84%", top: "16%", size: 34 },
  { left: "88%", top: "64%", size: 30, hideSm: true },
  { left: "20%", top: "84%", size: 28, hideSm: true },
];

function FloatingFaces({ faces }: { faces: { name: string; src: string }[] }) {
  return (
    <>
      {faces.slice(0, SPOTS.length).map((f, i) => {
        const spot = SPOTS[i]!;
        return (
          <motion.span
            animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }}
            className={cn("absolute", spot.hideSm && "max-tablet:hidden")}
            initial={{ opacity: 0, scale: 0.9, y: 0 }}
            key={f.src}
            style={{ left: spot.left, top: spot.top }}
            transition={{
              opacity: { duration: 0.6, delay: 0.15 + i * 0.07 },
              scale: { duration: 0.6, delay: 0.15 + i * 0.07, ease: [0.19, 1, 0.22, 1] },
              y: { duration: 4.6 + i * 0.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.35 },
            }}
          >
            <Avatar className="ring-2 ring-(--u-card)" name={f.name} size={spot.size} src={f.src} />
          </motion.span>
        );
      })}
    </>
  );
}

export function StepCard({
  steps,
  step,
  preview,
  faces = HERO_FACES,
  title,
  description,
  relationship,
  children,
  onContinue,
  continueLabel = "Continue",
  continueLoading,
  secondary,
  onBack,
  focusHeading,
  variant = "",
}: StepCardProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!focusHeading) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    heading.current?.focus({ preventScroll: true });
  }, [focusHeading, step, variant]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!continueLoading) onContinue();
  };

  // Browsers only submit on Enter from text fields. Make Enter continue from the focused heading
  // and from option cards (radios, checkboxes) too.
  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== "Enter" || e.defaultPrevented || e.nativeEvent.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const t = e.target as HTMLElement;
    const option = t instanceof HTMLInputElement && (t.type === "radio" || t.type === "checkbox");
    if (t === heading.current || option) {
      e.preventDefault();
      e.currentTarget.requestSubmit();
    }
  };

  return (
    <form className="mx-auto w-full max-w-[640px] min-w-0" noValidate onKeyDown={onKeyDown} onSubmit={submit}>
      <Stagger className={cn(U_CARD, "grid min-w-0 grid-cols-1 overflow-hidden")} key={`step-${step}-${variant}`}>
        <div aria-hidden="true" className={cn(U_PLATE, "pointer-events-none relative grid h-[248px] place-items-center overflow-hidden px-4 select-none max-tablet:h-[228px]")}>
          <FloatingFaces faces={faces} />
          <Rise className="relative w-full max-w-[360px] max-tablet:max-w-[300px]">{preview}</Rise>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-6 px-8 pt-6 pb-8 max-tablet:px-5 max-tablet:pb-6">
          <Rise>
            <header className="grid gap-3">
              <p className="sr-only">
                Step {step + 1} of {steps.length}: {steps[step]}
              </p>
              <h1 className={cn(U_HERO_TITLE, "text-balance outline-none")} ref={heading} tabIndex={-1}>
                {title}
              </h1>
              {description ? <p className="m-0 max-w-[440px] text-[15px] leading-[22px] text-(--u-muted)">{description}</p> : null}
            </header>
          </Rise>

          {relationship ? (
            <Rise>
              <Steps steps={RELATIONSHIP} />
            </Rise>
          ) : null}

          {children}

          <Rise>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button className={cn(U_BTN_BLUE, "max-tablet:w-full")} disabled={continueLoading} type="submit">
                {continueLabel}
                <ArrowRightIcon />
              </button>
              {secondary}
              {onBack ? (
                <button
                  className="ml-auto inline-flex h-10 items-center gap-1 rounded-[10px] px-2 text-[14px] leading-5 font-medium text-(--u-muted) outline-none transition-colors hover:text-(--u-ink) focus-visible:ring-2 focus-visible:ring-(--u-blue-ink) [&_svg]:size-4"
                  onClick={onBack}
                  type="button"
                >
                  <ChevronLeftIcon />
                  Back
                </button>
              ) : null}
            </div>
          </Rise>
        </div>
      </Stagger>
    </form>
  );
}
