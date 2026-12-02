// Window chrome shared by the MilePay app windows: macOS traffic lights, Windows caption buttons,
// the generic app frame, the browser frame (Safari on macOS, Chrome on Windows), the MilePay
// lock mark and the app sidebar the prototype uses on every signed-in page.
import type { ReactNode } from "react";
import { Face, type PersonKey } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { Lucide, type IconName } from "../icons";

/** macOS close / minimise / zoom dots (hidden on Windows, where CaptionButtons show). */
export function TrafficLights({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex shrink-0 gap-2 win:hidden", className)}>
      <span className="size-3 rounded-full bg-hp-mac-close" />
      <span className="size-3 rounded-full bg-hp-mac-minimize" />
      <span className="size-3 rounded-full bg-hp-mac-zoom" />
    </span>
  );
}

const CAPTION_GLYPHS: ReactNode[] = [
  <path d="M0 5.5h10" key="min" />,
  <rect height="9" rx="1.5" width="9" x=".5" y="1" key="max" />,
  <path d="M.5 1l9 9m0-9l-9 9" key="close" />,
];

/** Windows minimise / maximise / close buttons (only shown on Windows). */
export function CaptionButtons({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("hidden shrink-0 items-center text-hp-subtle win:flex", className)}
      data-caption-buttons="true"
    >
      {CAPTION_GLYPHS.map((glyph, i) => (
        <span className="grid h-full min-h-7 w-9 place-items-center @max-[420px]:w-7" key={i}>
          <svg aria-hidden="true" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="1" viewBox="0 0 10 11">
            {glyph}
          </svg>
        </span>
      ))}
    </span>
  );
}

/** Generic desktop app window. */
export function AppFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "hp-window @container flex flex-col overflow-hidden rounded-[12px] win:rounded-[8px] text-left font-os text-[13px] text-hp-ink shadow-[0_0_0_1px_var(--color-hp-line-2),0_20px_44px_-20px_rgba(0,0,0,0.3)]",
        className,
      )}
      data-app-frame="true"
    >
      {children}
    </div>
  );
}

/** The MilePay padlock glyph (same path as /milepay/icon.svg), drawn in currentColor. */
export function LockMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={cn("shrink-0", className)} fill="currentColor" viewBox="3 1.6 16 20.4">
      <path
        clipRule="evenodd"
        d="M6 9V6.6a5 5 0 0 1 10 0V9h.6A2.4 2.4 0 0 1 19 11.4v8.2A2.4 2.4 0 0 1 16.6 22H5.4A2.4 2.4 0 0 1 3 19.6v-8.2A2.4 2.4 0 0 1 5.4 9H6Zm2.6 0h4.8V6.6a2.4 2.4 0 0 0-4.8 0V9Zm2.4 4.2a1.6 1.6 0 0 0-.9 2.92V18a.9.9 0 0 0 1.8 0v-1.88A1.6 1.6 0 0 0 11 13.2Z"
        fillRule="evenodd"
      />
    </svg>
  );
}

/** The MilePay favicon: the lock tile. */
export function MilePayIcon({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      aria-hidden="true"
      className={cn("shrink-0 object-contain", className)}
      decoding="async"
      height="32"
      loading="lazy"
      src="/milepay/icon.svg"
      width="32"
    />
  );
}

/** A browser window that shows Chrome-style chrome on Windows and Safari-style chrome on macOS. */
export function BrowserFrame({
  className,
  url,
  title,
  children,
}: {
  className?: string;
  url: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <AppFrame className={cn("bg-hp-plate", className)}>
      {/* Windows: tab strip + toolbar */}
      <div className="hidden shrink-0 flex-col win:flex">
        <div className="flex h-[38px] shrink-0 items-end gap-1 ps-4 pe-2 win:ps-2">
          <TrafficLights className="mb-[13px] me-3" />
          <span className="relative flex h-[31px] w-[220px] min-w-0 items-center gap-2 rounded-t-[10px] bg-hp-surface px-3 text-[12px] win:rounded-t-[8px]">
            <MilePayIcon className="size-4 rounded-[3px]" />
            <span className="min-w-0 flex-1 truncate">{title}</span>
            <Lucide className="size-3 shrink-0 text-hp-subtle" name="x" />
          </span>
          <Lucide className="mb-[9px] ms-1 size-4 shrink-0 text-hp-subtle" name="plus" strokeWidth={1.75} />
          <CaptionButtons className="-me-2 ms-auto self-stretch" />
        </div>
        <div className="flex h-10 shrink-0 items-center gap-3 bg-hp-surface px-3 text-hp-subtle">
          <Lucide className="size-4 shrink-0" name="arrowLeft" strokeWidth={1.75} />
          <Lucide className="size-4 shrink-0 opacity-50 @max-[420px]:hidden" name="arrowRight" strokeWidth={1.75} />
          <Lucide className="size-3.5 shrink-0 @max-[420px]:hidden" name="rotateCw" strokeWidth={1.75} />
          <span className="flex h-7 min-w-0 flex-1 items-center gap-2 rounded-full bg-hp-tint/[0.06] ps-1 pe-3 text-[12.5px]">
            <span className="grid size-5 shrink-0 place-items-center rounded-full">
              <Lucide className="size-3" name="slidersHorizontal" />
            </span>
            <span className="truncate text-hp-ink">{url}</span>
            <Lucide className="ms-auto size-3.5 shrink-0 @max-[420px]:hidden" name="star" strokeWidth={1.75} />
          </span>
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-hp-tint/[0.08]">
            <Lucide className="size-3.5" name="userRound" strokeWidth={1.75} />
          </span>
          <Lucide className="size-4 shrink-0" name="ellipsisVertical" strokeWidth={1.75} />
        </div>
      </div>
      {/* macOS: Safari toolbar */}
      <div className="flex h-[46px] shrink-0 items-center gap-3 px-4 text-hp-subtle win:hidden">
        <TrafficLights className="me-2" />
        <Lucide className="size-4 shrink-0 @max-[480px]:hidden" name="panelLeft" strokeWidth={1.75} />
        <span className="flex items-center gap-2 @max-[420px]:hidden">
          <Lucide className="size-4 shrink-0" name="chevronLeft" />
          <Lucide className="size-4 shrink-0 opacity-40" name="chevronRight" />
        </span>
        <span className="mx-auto flex h-7 min-w-0 max-w-[460px] flex-1 items-center gap-1.5 rounded-[8px] bg-hp-tint/[0.06] px-2.5 text-[12.5px]">
          <MilePayIcon className="size-3.5 rounded-[3px]" />
          <span className="flex min-w-0 flex-1 items-center justify-center gap-1">
            <Lucide className="size-3 shrink-0" name="lock" />
            <span className="truncate text-hp-ink">{url}</span>
          </span>
          <Lucide className="size-3 shrink-0 @max-[420px]:hidden" name="rotateCw" />
        </span>
        <span className="flex items-center gap-3.5 @max-[560px]:hidden">
          <Lucide className="size-4 shrink-0" name="share" strokeWidth={1.75} />
          <Lucide className="size-4 shrink-0" name="plus" strokeWidth={1.75} />
          <Lucide className="size-4 shrink-0" name="squareStack" strokeWidth={1.75} />
        </span>
      </div>
      <div className="relative min-h-0 flex-1 bg-hp-surface shadow-[inset_0_1px_0_var(--color-hp-line-2)]">{children}</div>
    </AppFrame>
  );
}

type NavItem = { icon: IconName; label: string };

const CLIENT_NAV: NavItem[] = [
  { icon: "house", label: "Home" },
  { icon: "plus", label: "Hire a freelancer" },
  { icon: "clock", label: "Activity" },
];
const CONTRACTOR_NAV: NavItem[] = [
  { icon: "house", label: "Home" },
  { icon: "plus", label: "Add a client" },
  { icon: "textAlignStart", label: "Tax ledger" },
  { icon: "clock", label: "Activity" },
];

/** Each account shows its person's photo: Sara for Northwind Media, Hamza for EditSide Studio. */
const ACCOUNTS: Record<"client" | "contractor", { face: PersonKey; name: string; role: string; nav: NavItem[] }> = {
  client: { face: "sara", name: "Northwind Media", role: "Client account", nav: CLIENT_NAV },
  contractor: { face: "hamza", name: "EditSide Studio", role: "Freelancer account", nav: CONTRACTOR_NAV },
};

/**
 * The prototype's app sidebar: wordmark and theme button, the role's pages (one current) and the
 * signed-in account at the bottom. Hidden when the window is narrow.
 */
export function AppSidebar({ role, current }: { role: keyof typeof ACCOUNTS; current: string }) {
  const account = ACCOUNTS[role];
  return (
    <nav className="flex w-[184px] shrink-0 flex-col gap-px bg-hp-plate p-2.5 text-[12.5px] @max-[960px]:hidden">
      <span className="mb-3 flex h-8 items-center justify-between ps-2">
        <span className="flex items-center gap-1.5 font-display text-[16px] leading-none">
          <LockMark className="h-[14px] w-[11px]" />
          MilePay
        </span>
        <span className="grid size-7 place-items-center rounded-[8px] text-hp-subtle shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
          <Lucide className="size-3.5" name="moon" strokeWidth={1.75} />
        </span>
      </span>
      {account.nav.map((item) => (
        <span
          className={cn(
            "flex h-7 shrink-0 items-center gap-2 rounded-[7px] px-2",
            item.label === current ? "bg-hp-tint/[0.07] font-medium text-hp-ink" : "text-hp-body",
          )}
          key={item.label}
        >
          <Lucide className="size-3.5 shrink-0" name={item.icon} strokeWidth={1.75} />
          {item.label}
        </span>
      ))}
      <span className="mt-auto flex flex-col gap-1.5 rounded-[10px] p-2 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
        <span className="flex items-center gap-2">
          <Face className="size-7 shadow-[0_0_0_1px_var(--color-hp-line-2)]" who={account.face} />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-medium text-[12px]">{account.name}</span>
            <span className="block truncate text-[11px] text-hp-muted">{account.role}</span>
          </span>
        </span>
        <span className="flex h-6 items-center justify-center rounded-[6px] font-medium text-[11px] shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]">
          Switch account
        </span>
      </span>
    </nav>
  );
}

/** Page heading used by every app page: display title, a one-line description, optional action. */
export function PageHeading({ title, description, action }: { title: string; description: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p className="m-0 font-display text-[19px] leading-none">{title}</p>
        <p className="m-0 mt-1.5 text-[12px] text-hp-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

/** Card shell shared by the app pages (prototype "card": raised surface with a hairline ring). */
export const CARD = "min-w-0 rounded-[12px] bg-hp-plate shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]";

/** Small secondary button inside the app (bordered, not a pill). */
export const APP_BUTTON =
  "inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-hp-surface px-2.5 font-medium text-[11.5px] text-hp-ink shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]";

/** State colours (only for state, as the design system says), readable in both themes. */
export const TONE = {
  ok: "text-emerald-700 dark:text-emerald-400",
  wait: "text-amber-700 dark:text-amber-400",
  bad: "text-red-600 dark:text-red-400",
};
