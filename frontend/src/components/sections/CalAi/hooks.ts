"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PICK_PAUSE_MS, RUN_STEP_DELAYS } from "./data";

/**
 * Which tab is selected, and whether the tabs are walking on their own.
 * `next` advances (wrapping). `pick` selects a tab by hand and stops the walk for
 * PICK_PAUSE_MS, after which it resumes from the picked tab.
 */
export function useWalk(count: number) {
  const [at, setAt] = useState(0);
  const [walking, setWalking] = useState(true);
  const resume = useRef(0);
  useEffect(() => () => window.clearTimeout(resume.current), []);
  const next = useCallback(() => setAt((i) => (i + 1) % count), [count]);
  const pick = useCallback((i: number) => {
    setAt(i);
    setWalking(false);
    window.clearTimeout(resume.current);
    resume.current = window.setTimeout(() => setWalking(true), PICK_PAUSE_MS);
  }, []);
  return { at, walking, next, pick };
}

/**
 * The scripted run every window plays: 0 = before, 1 = someone acts (approve, release, write),
 * 2 = the server is working, 3 = the result is shown. Steps land 400ms, 1500ms and 3100ms after
 * the section is seen, and restart from 0 whenever `runKey` (the selected tab) changes.
 * Reduced motion jumps straight to the result.
 */
export function useScriptRun(seen: boolean, still: boolean, runKey = 0) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
    if (!seen || still) return;
    let at = 0;
    const timers = RUN_STEP_DELAYS.map((delay, i) => {
      at += delay;
      return window.setTimeout(() => setStep(i + 1), at);
    });
    return () => timers.forEach(clearTimeout);
  }, [seen, still, runKey]);
  return still ? 3 : step;
}
