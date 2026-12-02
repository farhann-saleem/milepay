// Timing hooks that drive the product tour, rewritten from cal.com's homepage code.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { still, useStill } from "@/lib/motion";
import { AGENT_TURN_GAPS, RELEASE_PHASES, RELEASE_PHASE_MS, type ReleasePhase } from "./data";

/**
 * Walks through `steps` once, waiting `waits[step]` ms before entering each step.
 * `play()` starts the run (ignored while one is scheduled), `settle()` cancels and rewinds.
 * With reduced motion the last step is shown straight away.
 */
export function useSteps<S extends string>(steps: readonly S[], waits: Partial<Record<S, number>>) {
  const reduced = useStill();
  const first = steps[0];
  const last = steps[steps.length - 1] ?? first;
  const [step, setStep] = useState<S>(first);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer);
    },
    [],
  );

  return {
    step: reduced ? last : step,
    play: () => {
      if (still() || timers.current.length) return;
      let at = 0;
      timers.current = steps.slice(1).map((next) => {
        at += waits[next] ?? 0;
        return window.setTimeout(() => setStep(next), at);
      });
    },
    settle: () => {
      for (const timer of timers.current) clearTimeout(timer);
      timers.current = [];
      setStep(first);
    },
  };
}

/**
 * Plays a step sequence while `active`, rewinds it when not, and calls `onDone` once the last
 * step is reached. `at(step)` is true once the run has reached that step.
 */
export function useStepRun<S extends string>(
  steps: readonly S[],
  waits: Partial<Record<S, number>>,
  active: boolean,
  onDone?: () => void,
) {
  const run = useSteps(steps, waits);
  const { play, settle } = run;

  // Start when the scene becomes active, rewind when it leaves (only reacts to `active`).
  useEffect(() => {
    if (active) play();
    else settle();
  }, [active]);

  // Report completion so the tour can move on (`onDone` may be a fresh closure each render).
  const done = run.step === steps[steps.length - 1];
  useEffect(() => {
    if (active && done) onDone?.();
  }, [active, done]);

  return { step: run.step, at: (step: S) => steps.indexOf(run.step) >= steps.indexOf(step) };
}

export type StepRun<S extends string> = ReturnType<typeof useStepRun<S>>;

/**
 * The corner assistant's turns: 0 = draft typed in the composer, 1 = question sent,
 * 2 = working, 3 = answered. Advances at 400 / 1500 / 3100 ms after `active` turns on.
 */
export function useAgentRun(active: boolean, reduced: boolean) {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    setTurn(0);
    if (!active || reduced) return;
    let at = 0;
    const timers = AGENT_TURN_GAPS.map((gap, index) => {
      at += gap;
      return window.setTimeout(() => setTurn(index + 1), at);
    });
    return () => timers.forEach(clearTimeout);
  }, [active, reduced]);
  return reduced ? 3 : turn;
}

/**
 * The milestone page's simulated client. Steps through RELEASE_PHASES while the milestone scene is
 * showing and on screen (pausing, not resetting, when scrolled away or the tab is hidden), and
 * rewinds to "idle" when the scene leaves. Reduced motion jumps straight to "released".
 */
export function useReleasePhase(active: boolean, onScreen: boolean, reduced: boolean): ReleasePhase {
  const [phase, setPhase] = useState<ReleasePhase>("idle");
  const wait = RELEASE_PHASE_MS[phase];

  useEffect(() => {
    if (!active) setPhase("idle");
  }, [active]);

  useEffect(() => {
    if (!active || !onScreen || reduced || phase === "released") return;
    const timer = window.setTimeout(
      () => setPhase(RELEASE_PHASES[RELEASE_PHASES.indexOf(phase) + 1] ?? "released"),
      wait,
    );
    return () => clearTimeout(timer);
  }, [active, onScreen, reduced, phase, wait]);

  return reduced ? "released" : phase;
}

export const reached = (phase: ReleasePhase, target: ReleasePhase) =>
  RELEASE_PHASES.indexOf(phase) >= RELEASE_PHASES.indexOf(target);

/** Centre of `el` relative to `root`, summed through the offsetParent chain (ignores transforms). */
function centerWithin(el: HTMLElement, root: HTMLElement) {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  for (let node: HTMLElement | null = el; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
}

/**
 * Where the fake cursor should be for the current phase: resting at the bottom-right of the
 * preview, then on its play button, then on "Approve & release". `null` with reduced motion.
 */
export function useCursorTarget(rootRef: RefObject<HTMLElement | null>, phase: ReleasePhase, reduced: boolean) {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || reduced) return;
    const target = reached(phase, "toApprove") ? "approve" : reached(phase, "toPlay") ? "play" : "rest";
    const el = root.querySelector<HTMLElement>(`[data-cursor-target="${target}"]`);
    if (!el) return;
    const center = centerWithin(el, root);
    setPoint({ x: center.x - 4, y: center.y - 2 });
  }, [rootRef, phase, reduced]);
  return reduced ? null : point;
}
