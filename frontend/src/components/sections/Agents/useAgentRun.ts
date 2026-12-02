"use client";

import { useEffect, useState } from "react";

/** The attack demo's steps, in order (names kept from the original booking story). */
const STEPS = ["idle", "prompt", "search", "slots", "pick", "booked", "calling", "confirmed"] as const;
export type RunStep = (typeof STEPS)[number];

/** True once `step` has reached (or passed) `target`. */
export const reached = (step: RunStep, target: RunStep) => STEPS.indexOf(step) >= STEPS.indexOf(target);

/** Timing (ms). The prompt step lasts as long as typing the prompt (charMs per character) plus promptMs. */
const TIMING = { startMs: 500, charMs: 32, promptMs: 800, searchMs: 1300, stepMs: 1300, pressMs: 400 };

/**
 * Plays one attempt: idle → prompt (typing the request) → search (sending) → slots (the checks) →
 * pick (the check that refuses) → booked (the refusal) → calling (log entry) → confirmed (chain
 * intact), then stays there. Starts when `active` turns true and restarts from idle whenever
 * `runKey` or `prompt` changes (a new attack was picked). With reduced motion it jumps to the end.
 */
export function useAgentRun(active: boolean, reduced: boolean, runKey: number, prompt: string) {
  const [step, setStep] = useState<RunStep>("idle");

  useEffect(() => {
    if (!active || reduced) return;
    let live = true;
    setStep("idle");
    const { startMs, charMs, promptMs, searchMs, stepMs, pressMs } = TIMING;
    const schedule: [RunStep, number][] = [
      ["prompt", startMs],
      ["search", prompt.length * charMs + promptMs],
      ["slots", searchMs],
      ["pick", stepMs],
      ["booked", pressMs],
      ["calling", stepMs],
      ["confirmed", stepMs],
    ];
    let at = 0;
    const timers = schedule.map(([next, wait]) => {
      at += wait;
      return window.setTimeout(() => live && setStep(next), at);
    });
    return () => {
      live = false;
      for (const id of timers) clearTimeout(id);
    };
  }, [active, reduced, runKey, prompt]);

  return reduced ? "confirmed" : step;
}

/** Types `text` one character every 32ms while `active`; resets to 0 when inactive. Returns the count shown. */
export function useTyped(active: boolean, reduced: boolean, text: string) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduced) return;
    if (!active) {
      setCount(0);
      return;
    }
    let typed = 0;
    const timer = window.setInterval(() => {
      typed += 1;
      setCount(typed);
      if (typed >= text.length) window.clearInterval(timer);
    }, TIMING.charMs);
    return () => window.clearInterval(timer);
  }, [active, reduced, text]);

  return reduced ? text.length : count;
}
