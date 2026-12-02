"use client";

// One theme model for the whole site: "system" (default, follows the OS live), "light" or "dark".
//
// Where it lives:
// - The `theme` cookie holds "light" or "dark"; no cookie means "system". The cookie is what the
//   head script in src/app/layout.tsx reads before paint, so there is never a flash.
// - localStorage `theme` mirrors the choice only so other open tabs get a `storage` event.
// - The head script owns the <html> state: `.dark`, `color-scheme` and `data-theme-choice`
//   (system | light | dark). It also listens to the OS (matchMedia change), other tabs
//   (storage) and bfcache restores (pageshow), and fires THEME_EVENT after every apply.
//
// Every control (homepage nav and footer, app top bar and sidebar) uses `useTheme` or
// `useThemeRadios` from here. Keep the names below in sync with the head script.
import { useCallback, useSyncExternalStore, type KeyboardEvent } from "react";

export type ThemeChoice = "system" | "light" | "dark";

export const THEME_COOKIE = "theme";
export const THEME_STORAGE_KEY = "theme";
/** Fired on window by the head script after it applies a theme (any cause). */
export const THEME_EVENT = "milepay:theme";

export const THEME_OPTIONS: readonly { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

declare global {
  interface Window {
    /** Set by the head theme script: re-reads the cookie and applies it (with a view transition). */
    __applyTheme?: () => void;
  }
}

/** The saved choice, read from the cookie. */
export function readThemeChoice(): ThemeChoice {
  const match = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=(light|dark)(?:;|$)`));
  return (match?.[1] as ThemeChoice | undefined) ?? "system";
}

/** Saves the choice (cookie for 1 year, or no cookie for System), tells other tabs, applies it. */
export function setThemeChoice(choice: ThemeChoice) {
  document.cookie =
    choice === "system"
      ? `${THEME_COOKIE}=; path=/; max-age=0; samesite=lax`
      : `${THEME_COOKIE}=${choice}; path=/; max-age=31536000; samesite=lax`;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // Storage blocked: this tab still switches; other tabs pick it up on their next apply.
  }
  if (window.__applyTheme) window.__applyTheme();
  else {
    const dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    root.setAttribute("data-theme-choice", choice);
    window.dispatchEvent(new Event(THEME_EVENT));
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
}

/** "choice:resolved", a stable string snapshot so useSyncExternalStore can compare it. */
function snapshot() {
  return `${readThemeChoice()}:${document.documentElement.classList.contains("dark") ? "dark" : "light"}`;
}

/**
 * The current choice and the theme actually showing. Both are null on the server and during
 * hydration (the server cannot know them), then update on the first client render, so there is
 * never a hydration mismatch. Re-renders when the choice, the OS or another tab changes it.
 */
export function useTheme() {
  const snap = useSyncExternalStore(subscribe, snapshot, () => null);
  const [choice, resolved] = snap ? (snap.split(":") as [ThemeChoice, "light" | "dark"]) : [null, null];
  return { choice, resolved, setChoice: setThemeChoice };
}

/**
 * Radio group behaviour for a row of System / Light / Dark buttons (WAI-ARIA radio group):
 * one tab stop on the checked option, arrow keys (and Home / End) move and select.
 */
export function useThemeRadios() {
  const { choice, setChoice } = useTheme();
  const current = choice ?? "system";

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      const index = THEME_OPTIONS.findIndex((o) => o.value === current);
      let next: number | null = null;
      if (event.key in keys) next = (index + keys[event.key]! + THEME_OPTIONS.length) % THEME_OPTIONS.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = THEME_OPTIONS.length - 1;
      if (next === null) return;
      event.preventDefault();
      const value = THEME_OPTIONS[next]!.value;
      setChoice(value);
      event.currentTarget.querySelector<HTMLElement>(`[data-theme-value="${value}"]`)?.focus();
    },
    [current, setChoice],
  );

  return {
    choice,
    groupProps: { role: "radiogroup" as const, "aria-label": "Theme", onKeyDown },
    itemProps: (value: ThemeChoice) => ({
      role: "radio" as const,
      "aria-checked": choice === value,
      "data-theme-value": value,
      "data-checked": choice === value ? "" : undefined,
      tabIndex: current === value ? 0 : -1,
      onClick: () => setChoice(value),
      type: "button" as const,
    }),
  };
}
