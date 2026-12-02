// The fake computer screen: wallpaper, macOS menu bar on top, Windows taskbar at the bottom
// (cal.com shows one or the other with its `win:` variant).
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { FolderClosedIcon } from "./icons";
import { HIDDEN, MENU_BAR, SCENE_APPS, SHOWN, TASKBAR_APPS, type SceneId, type TaskbarApp } from "./data";
import { Wallpaper } from "./Wallpaper";

/** Menu-bar extra: a small lock, next to the amount held in escrow ("PKR 150,000 in escrow"). */
function TrayGlyph() {
  return (
    <svg aria-hidden="true" className="h-[12px] w-[11px] shrink-0" fill="currentColor" viewBox="0 0 22 24">
      <path
        clipRule="evenodd"
        d="M6 9V6.6a5 5 0 0 1 10 0V9h.6A2.4 2.4 0 0 1 19 11.4v8.2A2.4 2.4 0 0 1 16.6 22H5.4A2.4 2.4 0 0 1 3 19.6v-8.2A2.4 2.4 0 0 1 5.4 9H6Zm2.6 0h4.8V6.6a2.4 2.4 0 0 0-4.8 0V9Zm2.4 4.2a1.6 1.6 0 0 0-.9 2.92V18a.9.9 0 0 0 1.8 0v-1.88A1.6 1.6 0 0 0 11 13.2Z"
        fillRule="evenodd"
      />
    </svg>
  );
}

/** The focused app's name in bold. Every app name is stacked in one grid cell and cross-fades. */
function AppName({ scene }: { scene: SceneId }) {
  const names = [...new Set(Object.values(SCENE_APPS).map((app) => app.name))];
  return (
    <span className="inline-grid">
      {names.map((name) => (
        <span key={name} className={cn("[grid-area:1/1]", name === SCENE_APPS[scene].name ? SHOWN : HIDDEN)}>
          {name}
        </span>
      ))}
    </span>
  );
}

function MenuBar({ scene }: { scene: SceneId }) {
  return (
    <div
      aria-hidden="true"
      className="hp-bar flex items-center gap-5 bg-hp-surface/80 px-5 font-os text-[13px] text-hp-ink leading-none shadow-[inset_0_-1px_0_var(--color-hp-line-2)] md:px-7 [&_span]:[text-box:trim-both_cap_alphabetic] h-[30px] win:hidden"
      data-menu-bar="true"
    >
      <span
        aria-hidden="true"
        className="-me-1 inline-block h-[14px] w-3 shrink-0 bg-current [mask:url(/system/apple.svg)_center/contain_no-repeat]"
      />
      <span className="font-bold">
        <AppName scene={scene} />
      </span>
      {MENU_BAR.menus.map((menu) => (
        <span key={menu} className="max-sm:hidden">
          {menu}
        </span>
      ))}
      <span className="ms-auto flex items-center gap-3.5">
        <span className="-mx-1.5 flex h-[22px] items-center gap-1.5 rounded-[5px] px-1.5" data-tray="true">
          <TrayGlyph />
          <span className="whitespace-nowrap tabular-nums">{MENU_BAR.title}</span>
        </span>
        <svg aria-hidden="true" className="h-[12px] w-[25px] shrink-0 max-sm:hidden" fill="none" viewBox="0 0 25 12">
          <rect height="11" opacity="0.4" rx="3.5" stroke="currentColor" width="21" x="0.5" y="0.5" />
          <rect fill="currentColor" height="8" rx="2" width="18" x="2" y="2" />
          <path d="M23 4v4c.8-.3 1.4-1.1 1.4-2S23.8 4.3 23 4Z" fill="currentColor" opacity="0.4" />
        </svg>
        <svg aria-hidden="true" className="h-[12px] w-[16px] shrink-0" fill="currentColor" viewBox="0 -0.8 16 12">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4.2.2.5.2.7 0l.9-.9c.2-.2.2-.5 0-.7C13.6 1.1 10.9 0 8 0S2.4 1.1.4 3c-.2.2-.2.5 0 .7l.9.9c.2.2.5.2.7 0C3.6 3.1 5.7 2.2 8 2.2Z" />
          <path d="M8 5.6c1.4 0 2.6.5 3.6 1.3.2.2.5.2.7 0l.9-.9c.2-.2.2-.5 0-.7A7.5 7.5 0 0 0 8 3.4a7.5 7.5 0 0 0-5.2 1.9c-.2.2-.2.5 0 .7l.9.9c.2.2.5.2.7 0 1-.8 2.2-1.3 3.6-1.3Z" />
          <path d="M10.4 8.4c.2-.2.2-.5 0-.7A3.7 3.7 0 0 0 8 6.9c-.9 0-1.7.3-2.4.8-.2.2-.2.5 0 .7l2.1 2.1c.2.2.5.2.7 0l2-2.1Z" />
        </svg>
        <svg
          aria-hidden="true"
          className="size-[14px] shrink-0 max-sm:hidden"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          viewBox="0 0 14 14"
        >
          <circle cx="5.8" cy="5.8" r="4.6" strokeWidth="1.6" />
          <path d="m9.2 9.2 3.8 3.8" strokeWidth="1.9" />
        </svg>
        <svg aria-hidden="true" className="h-[13px] w-[15px] shrink-0 max-sm:hidden" fill="none" viewBox="0 0 15 13">
          <rect height="5.2" rx="2.6" stroke="currentColor" strokeWidth="1.3" width="13.6" x="0.7" y="0.65" />
          <circle cx="3.6" cy="3.25" fill="currentColor" r="1.6" />
          <rect fill="currentColor" height="5.2" rx="2.6" width="15" y="7.15" />
          <circle className="text-hp-surface" cx="11.4" cy="9.75" fill="currentColor" r="1.6" />
        </svg>
        <span className="whitespace-nowrap tabular-nums max-sm:hidden">{MENU_BAR.clock}</span>
      </span>
    </div>
  );
}

/** Thin-stroke Windows tray glyph. */
function WinGlyph({ className = "size-4", viewBox = "0 0 16 16", children }: { className?: string; viewBox?: string; children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className={cn(className, "shrink-0")}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

/** Windows 11 taskbar: start, search, pinned apps (the focused one underlined), tray and clock. */
function Taskbar({ active }: { active: TaskbarApp }) {
  const clock = MENU_BAR.clock.split(" ");
  const time = clock.pop();
  return (
    <div
      aria-hidden="true"
      className="hp-bar h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center bg-hp-surface/80 px-3 font-os md:px-5 text-[12px] text-hp-ink shadow-[inset_0_1px_0_var(--color-hp-line-2)] hidden win:grid"
      data-taskbar="true"
    >
      <span />
      <span className="flex items-center gap-1">
        <span className="grid size-10 place-items-center">
          <span className="grid size-[15px] shrink-0 grid-cols-2 gap-px">
            <span className="rounded-[1.5px] bg-current" />
            <span className="rounded-[1.5px] bg-current" />
            <span className="rounded-[1.5px] bg-current" />
            <span className="rounded-[1.5px] bg-current" />
          </span>
        </span>
        <span className="me-1 flex h-8 w-[180px] items-center gap-2 rounded-full bg-hp-tint/[0.06] px-3 text-[14px] text-hp-subtle max-md:hidden">
          <WinGlyph>
            <circle cx="9.5" cy="6.5" r="4.6" strokeWidth="1.3" />
            <path d="m6.2 9.8-4.2 4.2" strokeWidth="1.3" />
          </WinGlyph>
          Search
        </span>
        {TASKBAR_APPS.map(({ app, mark, phone }) => (
          <span
            key={app}
            className={cn(
              "relative grid size-10 place-items-center rounded-[4px]",
              app === active && "bg-hp-tint/[0.06]",
              !phone && "max-sm:hidden",
            )}
          >
            {mark ? (
              <img
                alt=""
                aria-hidden="true"
                loading="lazy"
                width="32"
                height="32"
                decoding="async"
                data-nimg="1"
                className="shrink-0 object-contain size-6"
                style={{ color: "transparent" }}
                src={mark}
              />
            ) : (
              <FolderClosedIcon className="size-6 text-hp-body" strokeWidth={1.75} />
            )}
            {app !== "explorer" && (
              <span
                className={cn(
                  "absolute bottom-0.5 h-[3px] rounded-full",
                  app === active ? "w-3.5 bg-hp-ink" : "w-1.5 bg-hp-subtle",
                )}
              />
            )}
          </span>
        ))}
      </span>
      <span className="flex items-center justify-end gap-3 pe-1">
        <span className="flex items-center gap-3 text-hp-body max-sm:hidden">
          <WinGlyph className="size-3.5" viewBox="0 0 14 14">
            <path d="m3.5 8.5 3.5-3.5 3.5 3.5" />
          </WinGlyph>
          <TrayGlyph />
          <WinGlyph>
            <path d="M1.5 6.4a9.2 9.2 0 0 1 13 0" />
            <path d="M3.7 8.7a6.1 6.1 0 0 1 8.6 0" />
            <path d="M5.9 11a3 3 0 0 1 4.2 0" />
            <circle cx="8" cy="13.2" fill="currentColor" r="0.9" stroke="none" />
          </WinGlyph>
          <WinGlyph>
            <path d="M2 6.2h2.2L7.6 3.4v9.2L4.2 9.8H2Z" />
            <path d="M10.2 6a2.8 2.8 0 0 1 0 4" />
            <path d="M12 4.2a5.3 5.3 0 0 1 0 7.6" />
          </WinGlyph>
          <WinGlyph className="h-4 w-5" viewBox="0 0 20 16">
            <rect height="8" rx="2" width="15" x="1.5" y="4" />
            <path d="M18.5 6.8v2.4" />
            <rect fill="currentColor" height="5" rx="0.8" stroke="none" width="12" x="3" y="5.5" />
          </WinGlyph>
        </span>
        <span className="flex flex-col items-end text-[12px] tabular-nums leading-[1.35]">
          <span>{time}</span>
          <span className="max-sm:hidden">{clock.join(" ")}</span>
        </span>
      </span>
    </div>
  );
}

/** The whole screen. `scene` picks the focused app shown in the menu bar and taskbar. */
export function DesktopScreen({ scene, children }: { scene: SceneId; children: ReactNode }) {
  return (
    <div
      className="relative isolate flex flex-col overflow-hidden rounded-[12px] bg-hp-plate text-hp-ink md:rounded-[16px] shadow-hp-plate after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_var(--color-hp-plate-line)] after:content-['']"
      data-desktop-screen="true"
      data-wallpaper="true"
    >
      <Wallpaper />
      <MenuBar scene={scene} />
      <div className="relative min-h-0 flex-1">{children}</div>
      <Taskbar active={SCENE_APPS[scene].taskbar} />
    </div>
  );
}
