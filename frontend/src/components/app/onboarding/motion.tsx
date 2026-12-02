"use client";

// cal.com-style entrance for onboarding steps: each item rises 24px and fades in over 600ms on
// ease-hp, staggered. `reducedMotion="user"` drops the rise (opacity only) when the visitor
// prefers reduced motion.
import { MotionConfig, motion, type Variants } from "motion/react";
import type { ReactNode } from "react";

/** The theme's --ease-hp, as a motion cubic-bezier. */
export const EASE_HP = [0.19, 1, 0.22, 1] as const;

const GROUP: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.02 } },
};

const ITEM: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_HP } },
};

/**
 * A staggered group. Give it a `key` that changes per step so the entrance replays:
 *
 * ```tsx
 * <Stagger key={step}><Rise>…</Rise><Rise>…</Rise></Stagger>
 * ```
 */
export function Stagger({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" }) {
  const Tag = as === "section" ? motion.section : motion.div;
  return (
    <MotionConfig reducedMotion="user">
      <Tag animate="show" className={className} initial="hidden" variants={GROUP}>
        {children}
      </Tag>
    </MotionConfig>
  );
}

/** One item of a <Stagger>. */
export function Rise({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={ITEM}>
      {children}
    </motion.div>
  );
}
