"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/cn";
import { type CardId, type Span, steps, waits } from "./data";
import { type DemoProps, DisputeFreeze, EscrowRow, InsertOnlyLog, RevisionMeter, ScopeCheck, Watermark } from "./demos";
import { useSteps } from "./useSteps";

const demos: Record<CardId, (props: DemoProps) => React.ReactNode> = {
  escrow: EscrowRow,
  scope: ScopeCheck,
  meter: RevisionMeter,
  dispute: DisputeFreeze,
  watermark: Watermark,
  log: InsertOnlyLog,
};

const spans: Record<Exclude<Span, 1>, string> = {
  two: "col-span-2 max-tablet:col-auto",
  "two-desktop": "col-span-2 max-desktop:col-span-1 max-tablet:col-auto",
};

/** Fades and rises into place when the grid arrives, staggered by `--i` (60ms apart). */
const reveal =
  "translate-y-6 opacity-0 transition-[opacity,transform] duration-600 ease-hp [transition-delay:calc(var(--i,0)*60ms)] group-data-in/section:translate-y-0 group-data-in/section:opacity-100 data-in:translate-y-0 data-in:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none";

type Props = {
  id: CardId;
  index: number;
  title: string;
  line: string;
  span: Span;
  plateClassName?: string;
};

export function FeatureCard({ id, index, title, line, span, plateClassName }: Props) {
  const cardSteps = steps[id];
  const { step, play, settle } = useSteps(cardSteps, waits[id]);
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  const reached = cardSteps.indexOf(step);
  const at = (name: string) => reached >= cardSteps.indexOf(name);
  const Demo = demos[id];

  // Latest play/settle for the observer below, which is set up once.
  const toggle = useRef<(on: boolean) => void>(() => {});
  toggle.current = (on) => (on ? play() : settle());

  // Touch screens have no hover: play the demo while most of the card is on screen instead.
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: none)").matches) return;
    const observer = new IntersectionObserver(([entry]) => toggle.current(!!entry?.isIntersecting), {
      threshold: 0.6,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "relative flex min-w-0 flex-col rounded-3xl bg-hp-surface px-2 pt-2 pb-[22px] shadow-[inset_0_0_0_1px_var(--color-hp-hairline)] outline-none focus-visible:shadow-[inset_0_0_0_1px_var(--color-hp-hairline),0_0_0_2px_var(--color-hp-surface),0_0_0_4px_var(--color-hp-ink)]",
        span !== 1 && spans[span],
        reveal,
      )}
      data-step={step}
      // Play on hover or keyboard focus; go back to rest when the pointer or focus leaves.
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) settle();
      }}
      onFocus={play}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") play();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "touch") settle();
      }}
      ref={ref}
      style={{ "--i": index } as React.CSSProperties}
      tabIndex={0}
    >
      <div
        aria-hidden="true"
        className={cn(
          "relative grid place-items-center overflow-hidden rounded-[18px] bg-hp-plate shadow-hp-plate",
          "mb-5 h-[248px]",
          plateClassName ?? "max-tablet:h-[232px]",
        )}
      >
        <Demo at={at} step={step} />
      </div>
      <h3 className={cn("m-0 font-display text-[17px] leading-[1.3] text-hp-ink", "px-3")} id={titleId}>
        {title}
      </h3>
      <div
        className={cn(
          "text-sm leading-normal font-normal text-pretty text-hp-body [&_a]:font-medium [&_a]:text-hp-ink [&_a]:underline [&_a]:decoration-hp-muted/50 [&_a]:underline-offset-[3px] hover:[&_a]:decoration-current",
          "mt-1.5 px-3",
        )}
      >
        {line}
      </div>
    </article>
  );
}
