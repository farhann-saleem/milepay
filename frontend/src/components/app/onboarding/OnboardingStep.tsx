"use client";

// The frame every onboarding step shares, typeform style: one centred column about 560px wide.
//   title (a short question)
//   one short helper line (optional)
//   inputs
//   [Back]                     [Continue]
// Progress ("Step 2 of 4" and a thin bar) lives in the minimal top bar, which reads
// ONBOARDING_STEPS. The form's submit is Continue, so Enter works from any field. On a step
// change the heading takes focus (screen readers announce the new step) and the page scrolls up.
import { useEffect, useRef, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "../Button";
import { ChevronLeftIcon } from "../icons";
import { ArrowRightIcon } from "./icons";
import { Rise, Stagger } from "./motion";

export interface OnboardingStepProps {
  steps: readonly string[];
  /** 0-based. */
  step: number;
  title: ReactNode;
  /** At most one short line. */
  description?: ReactNode;
  children?: ReactNode;
  /** Continue: validate, save, move on. */
  onContinue: () => void;
  onBack?: () => void;
  continueLabel?: ReactNode;
  continueLoading?: boolean;
  /** Focus the heading on mount (true after the user moved between steps). */
  focusHeading?: boolean;
  /** A quiet second action next to Continue (e.g. "Do it later"). */
  footerExtra?: ReactNode;
}

export function OnboardingStep({
  steps,
  step,
  title,
  description,
  children,
  onContinue,
  onBack,
  continueLabel = "Continue",
  continueLoading,
  focusHeading,
  footerExtra,
}: OnboardingStepProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!focusHeading) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    heading.current?.focus({ preventScroll: true });
  }, [focusHeading, step]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!continueLoading) onContinue();
  };

  // Browsers only submit on Enter from text-like fields. Make Enter continue from the focused
  // heading (where focus lands after each step) and from option cards (radios, checkboxes) too.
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
    <form className="mx-auto grid w-full max-w-[560px] min-w-0 grid-cols-1 gap-8 pt-6 max-tablet:pt-0" noValidate onKeyDown={onKeyDown} onSubmit={submit}>
      <Stagger className="grid min-w-0 grid-cols-1 gap-6" key={`step-${step}`}>
        <Rise>
          <header className="grid gap-2">
            <p className="sr-only">
              Step {step + 1} of {steps.length}: {steps[step]}
            </p>
            <h1
              className="m-0 font-display text-[32px] leading-[38px] font-semibold tracking-[-0.01em] text-balance text-hp-ink outline-none max-tablet:text-[28px] max-tablet:leading-[34px]"
              ref={heading}
              tabIndex={-1}
            >
              {title}
            </h1>
            {description ? <p className="m-0 text-[15px] leading-[22px] text-hp-body">{description}</p> : null}
          </header>
        </Rise>
        {children}
      </Stagger>

      {/* Phones: Continue first and full width, then Back and the quiet action below it. */}
      <div className="flex items-center gap-2 max-tablet:flex-wrap">
        {onBack ? (
          <Button className="-ml-3 shrink-0 max-tablet:order-2" onClick={onBack} size="lg" tone="ghost">
            <ChevronLeftIcon />
            Back
          </Button>
        ) : null}
        {footerExtra ? <div className="ml-auto flex shrink-0 max-tablet:order-3">{footerExtra}</div> : null}
        <Button className={cn("max-tablet:order-1 max-tablet:w-full", !footerExtra && "ml-auto")} loading={continueLoading} size="lg" tone="dark" type="submit">
          {continueLabel}
          <ArrowRightIcon />
        </Button>
      </div>
    </form>
  );
}

/** A group of fields inside a step (a Rise item). */
export function FieldGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <Rise className={cn("grid min-w-0 grid-cols-1 items-start gap-4", className)}>{children}</Rise>;
}

/** A small muted line with an optional icon, no box. */
export function Note({ icon, children, className }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <p className={cn("m-0 flex items-start gap-2 text-[13px] leading-5 text-hp-muted [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0", className)}>
      {icon}
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/** Form-level error line. */
export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p className="m-0 text-[14px] leading-5 text-destructive-foreground" role="alert">
      {children}
    </p>
  );
}
