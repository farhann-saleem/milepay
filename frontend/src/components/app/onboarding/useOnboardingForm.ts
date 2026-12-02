"use client";

// Local form state for a whole onboarding flow, saved to the engine's onboarding draft
// (saveOnboardingDraft) shortly after every change and right away on every step move, so a
// reload or a new tab resumes on the same step with the same answers.
//
// Mount the flow only once the store is hydrated (user !== null): the initial state is read
// from the draft on the first render.
import { useCallback, useEffect, useRef, useState } from "react";
import { useOnboardingDraft } from "@/lib/milepay/hooks";
import { saveOnboardingDraft } from "@/lib/milepay/store";
import type { ClientOnboarding, FreelancerOnboarding, Role } from "@/lib/milepay/types";

type DataFor<R extends Role> = R extends "freelancer" ? FreelancerOnboarding : ClientOnboarding;

/**
 * `T` is the flow's own form shape (it may hold "not chosen yet" nulls); it is saved as the
 * draft's `data` and read back through `defaults(saved)`.
 */
export function useOnboardingForm<R extends Role, T extends object>(defaults: (saved: Partial<DataFor<R>>) => T, steps: number) {
  const draft = useOnboardingDraft<R>();
  const [form, setForm] = useState<T>(() => defaults((draft?.data ?? {}) as Partial<DataFor<R>>));
  const [step, setStep] = useState(() => Math.max(0, Math.min(steps - 1, draft?.step ?? 0)));
  /** True once the user moved between steps (the new step's heading then takes focus). */
  const [moved, setMoved] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const formRef = useRef(form);
  formRef.current = form;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback((patch: { step?: number } = {}) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    saveOnboardingDraft<R>({ ...patch, data: formRef.current as never });
    setSavedAt(Date.now());
  }, []);

  /** Merge a patch into the form and save it a moment later. */
  const update = useCallback(
    (patch: Partial<T>) => {
      setForm((f) => ({ ...f, ...patch }));
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => flush(), 450);
    },
    [flush],
  );

  // Save on unmount / tab close so nothing typed is lost.
  useEffect(() => {
    const onHide = () => timer.current && flush();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      if (timer.current) flush();
    };
  }, [flush]);

  /** Move to a step (saved immediately; the top bar's progress follows). */
  const go = useCallback(
    (to: number, patch?: Partial<T>) => {
      const next = Math.max(0, Math.min(steps - 1, to));
      if (patch) formRef.current = { ...formRef.current, ...patch };
      if (patch) setForm(formRef.current);
      setStep(next);
      setMoved(true);
      flush({ step: next });
    },
    [flush, steps],
  );

  /** Drop a pending save (call before completeOnboarding, which deletes the draft). */
  const discard = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  return { form, update, step, go, moved, savedAt, flush, discard };
}
