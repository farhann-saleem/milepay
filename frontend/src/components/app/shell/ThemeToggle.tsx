"use client";

import { ThemeMenu } from "@/components/sections/Nav/ThemeMenu";
import { ROUND_BUTTON } from "./parts";

/**
 * The app bars' theme control (sign in, sign up, onboarding and the workspace bar): the same
 * System / Light / Dark menu as the homepage nav (src/lib/theme.ts), on the bar's round icon
 * button so it matches the bell and the avatar next to it.
 */
export function ThemeToggle({ className }: { className?: string }) {
  return <ThemeMenu className={className} triggerClassName={ROUND_BUTTON} />;
}
