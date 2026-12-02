"use client";

import { useEffect, useRef, useState } from "react";
import { still, useStill } from "@/lib/motion";

/**
 * Steps through a list of named states. `play()` schedules every step after the first, each
 * `waits[step]` ms after the one before, and does nothing if it already ran; `settle()` cancels
 * and jumps back to the first step. With reduced motion the last step is shown and nothing plays.
 */
export function useSteps(steps: readonly string[], waits: Record<string, number>) {
  const reduced = useStill();
  const first = steps[0] ?? "";
  const last = steps[steps.length - 1] ?? first;
  const [step, setStep] = useState(first);
  const timers = useRef<number[]>([]);

  // Clear pending timers on unmount.
  useEffect(
    () => () => {
      for (const id of timers.current) clearTimeout(id);
    },
    [],
  );

  const play = () => {
    if (still() || timers.current.length) return;
    let elapsed = 0;
    timers.current = steps.slice(1).map((name) => {
      elapsed += waits[name] ?? 0;
      return window.setTimeout(() => setStep(name), elapsed);
    });
  };

  const settle = () => {
    for (const id of timers.current) clearTimeout(id);
    timers.current = [];
    setStep(first);
  };

  return { step: reduced ? last : step, play, settle };
}
