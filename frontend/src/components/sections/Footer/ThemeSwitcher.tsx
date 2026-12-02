"use client";

import { cn } from "@/lib/cn";
import { THEME_OPTIONS, useThemeRadios, type ThemeChoice } from "@/lib/theme";
import { Monitor, Moon, Sun } from "./icons";

const ICONS: Record<ThemeChoice, typeof Monitor> = { system: Monitor, light: Sun, dark: Moon };

/**
 * System / Light / Dark segmented control (cal.com's footer switcher) as a radio group: one tab
 * stop, arrow keys move and select. Nothing is checked until mount (the server can't read the
 * cookie), then the saved choice highlights. Shares src/lib/theme.ts with every other control.
 */
export function ThemeSwitcher() {
  const { groupProps, itemProps } = useThemeRadios();

  return (
    <div {...groupProps} className="flex w-fit min-w-0 gap-1 rounded-[11px] bg-white/[0.06] p-1">
      {THEME_OPTIONS.map(({ value, label }) => {
        const Icon = ICONS[value];
        return (
          <button
            key={value}
            {...itemProps(value)}
            aria-label={label}
            className={cn(
              "grid size-7 place-items-center rounded-[8px] text-white/60 transition-colors duration-100 ease-out hover:text-white focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-1",
              "data-checked:bg-white/[0.14] data-checked:text-white",
            )}
            title={label}
          >
            <Icon aria-hidden="true" className="size-3.5" />
          </button>
        );
      })}
    </div>
  );
}
