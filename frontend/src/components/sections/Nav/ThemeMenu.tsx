"use client";

// The theme menu: an icon button showing the current choice (System, Light or Dark) that opens a
// small menu with the three options and a check on the current one. Base UI Menu gives the menu
// semantics (menuitemradio, arrow keys, Escape, focus return). Used in the homepage nav and, with
// the app's round trigger, in the app's entry and workspace bars (app/shell/ThemeToggle).
import { Menu } from "@base-ui/react/menu";
import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/cn";
import { THEME_OPTIONS, useTheme, type ThemeChoice } from "@/lib/theme";
import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from "./icons";

export const THEME_ICONS: Record<ThemeChoice, ComponentType<SVGProps<SVGSVGElement>>> = {
  system: MonitorIcon,
  light: SunIcon,
  dark: MoonIcon,
};

/**
 * The trigger's three icons. The head script sets `data-theme-choice` on <html> before paint,
 * so CSS picks the right one on the first frame (no hydration flicker).
 */
function CurrentIcon() {
  return (
    <>
      <MonitorIcon className="size-4 [[data-theme-choice=dark]_&]:hidden [[data-theme-choice=light]_&]:hidden" />
      <SunIcon className="hidden size-4 [[data-theme-choice=light]_&]:block" />
      <MoonIcon className="hidden size-4 [[data-theme-choice=dark]_&]:block" />
    </>
  );
}

/** cal.com's nav icon button (a 36px square, 8px radius, hover tint). */
const NAV_TRIGGER =
  "relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-hp-ink outline-none transition-colors duration-150 ease-out hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-foreground/6 dark:text-foreground pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11";

const POPUP =
  "w-44 origin-(--transform-origin) rounded-[12px] border border-border bg-popover p-1 text-popover-foreground shadow-black/10 shadow-lg outline-none transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-98 data-ending-style:opacity-0 data-starting-style:scale-98 data-starting-style:opacity-0 motion-reduce:transition-none";

const ITEM =
  "flex h-8 cursor-default select-none items-center gap-2 rounded-[8px] px-2 text-sm text-foreground outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground [&>svg]:size-4 [&>svg]:shrink-0";

export function ThemeMenu({ className, triggerClassName }: { className?: string; triggerClassName?: string }) {
  const { choice, setChoice } = useTheme();
  const label = THEME_OPTIONS.find((o) => o.value === choice)?.label;

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={label ? `Theme: ${label}` : "Theme"}
        className={cn(triggerClassName ?? NAV_TRIGGER, className)}
        data-theme-menu=""
        title="Theme"
      >
        <CurrentIcon />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" className="z-50" side="bottom" sideOffset={8}>
          <Menu.Popup className={POPUP}>
            <Menu.RadioGroup aria-label="Theme" onValueChange={(value: ThemeChoice) => setChoice(value)} value={choice ?? "system"}>
              {THEME_OPTIONS.map(({ value, label: text }) => {
                const Icon = THEME_ICONS[value];
                return (
                  <Menu.RadioItem className={ITEM} closeOnClick key={value} value={value}>
                    <Icon className="opacity-80" />
                    <span className="flex-1">{text}</span>
                    <Menu.RadioItemIndicator className="grid place-items-center">
                      <CheckIcon className="size-4" />
                    </Menu.RadioItemIndicator>
                  </Menu.RadioItem>
                );
              })}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
