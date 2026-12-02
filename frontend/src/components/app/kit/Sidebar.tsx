"use client";

// The signed-in app's left sidebar (unfair.so's layout): wordmark, role-aware nav with icons,
// then at the bottom Stack & API, the theme switch, sign out and the account row. Below 1024px it becomes a compact top bar whose menu opens the same sidebar in
// a sheet (Base UI dialog: focus trap, Escape, focus return).
import { Dialog as Base } from "@base-ui/react/dialog";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ComponentType, type SVGProps } from "react";
import { THEME_ICONS } from "@/components/sections/Nav/ThemeMenu";
import { cn } from "@/lib/cn";
import { useInbox, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { THEME_OPTIONS, useThemeRadios } from "@/lib/theme";
import { signOut } from "@/lib/milepay/store";
import type { Role } from "@/lib/milepay/types";
import { Skeleton } from "../EmptyState";
import { LogOutIcon, MoonIcon, SunIcon, UsersIcon, XIcon } from "../icons";
import { AccountMenu, AppLogo } from "../shell/parts";
import { FlagIcon, HomeIcon, LedgerIcon, MailIcon, MenuIcon, StackIcon, WalletIcon } from "./icons";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

interface NavItem {
  label: string;
  href: string;
  icon: IconType;
  /** Path prefixes that keep this item active. */
  match: string[];
  badge?: "inbox";
}

export const NAV: Record<Role, NavItem[]> = {
  freelancer: [
    { label: "Overview", href: routes.dashboard, icon: HomeIcon, match: ["/dashboard"] },
    { label: "Clients", href: routes.clients, icon: UsersIcon, match: ["/clients"] },
    { label: "Milestones", href: "/milestones", icon: FlagIcon, match: ["/milestones"] },
    { label: "Inbox", href: routes.inbox, icon: MailIcon, match: ["/inbox"], badge: "inbox" },
    { label: "Ledger", href: routes.ledger, icon: LedgerIcon, match: ["/ledger"] },
  ],
  client: [
    { label: "Overview", href: routes.dashboard, icon: HomeIcon, match: ["/dashboard"] },
    { label: "Freelancers", href: routes.freelancers, icon: UsersIcon, match: ["/freelancers"] },
    { label: "Milestones", href: "/milestones", icon: FlagIcon, match: ["/milestones"] },
    { label: "Inbox", href: routes.inbox, icon: MailIcon, match: ["/inbox"], badge: "inbox" },
    { label: "Payments", href: routes.payments, icon: WalletIcon, match: ["/payments"] },
  ],
};

const isOn = (path: string, match: string[]) => match.some((m) => path === m || path.startsWith(m + "/"));

/** One sidebar row: 36px tall, radius 8, 16px icon then the label. Active: white with a hairline. */
const ITEM =
  "group/item flex h-9 w-full min-w-0 items-center gap-2.5 rounded-[8px] border px-2.5 text-[14px] leading-5 font-medium no-underline outline-none transition-[background-color,border-color,color] duration-150 ease-hp focus-visible:ring-2 focus-visible:ring-(--u-blue-ink) motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0";
const ITEM_ON = "border-(--u-line) bg-(--u-active) text-(--u-ink)";
const ITEM_OFF = "border-transparent text-(--u-body) hover:bg-(--u-hover) hover:text-(--u-ink)";

function InboxCount() {
  const { unread } = useInbox(50);
  if (!unread) return null;
  return (
    <span className="ml-auto text-[12px] leading-4 font-semibold text-(--u-blue-ink) tabular-nums">
      {unread}
      <span className="sr-only"> unread</span>
    </span>
  );
}

/**
 * The theme row: "Theme" and a System / Light / Dark segmented control (a radio group: one tab
 * stop, arrow keys move and select). Shares src/lib/theme.ts with every other theme control.
 */
function ThemeRow() {
  const { groupProps, itemProps } = useThemeRadios();
  return (
    <div className={cn(ITEM, "border-transparent pr-1 text-(--u-body)")}>
      <MoonIcon className="dark:hidden" />
      <SunIcon className="hidden dark:block" />
      <span>Theme</span>
      <div {...groupProps} className="ml-auto flex gap-0.5 rounded-[8px] bg-(--u-hover) p-0.5">
        {THEME_OPTIONS.map(({ value, label }) => {
          const Icon = THEME_ICONS[value];
          return (
            <button
              key={value}
              {...itemProps(value)}
              aria-label={label}
              className="grid size-7 place-items-center rounded-[6px] border border-transparent text-(--u-muted) outline-none transition-colors duration-150 ease-hp hover:text-(--u-ink) focus-visible:ring-2 focus-visible:ring-(--u-blue-ink) data-checked:border-(--u-line) data-checked:bg-(--u-active) data-checked:text-(--u-ink) motion-reduce:transition-none"
              title={label}
            >
              <Icon />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The sidebar's content (shared by the desktop column and the mobile sheet). */
function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useSession();
  const items = user ? NAV[user.role] : null;

  return (
    <div className="flex h-full min-h-0 flex-col px-2 pt-5 pb-3">
      {/* 11px = the nav rows' 1px border + 10px padding, so the logo, icons and avatar share one left edge */}
      <div className="flex h-8 items-center px-[11px]">
        <AppLogo />
      </div>

      <nav aria-label="App" className="mt-6 min-h-0 flex-1 overflow-y-auto">
        {items ? (
          <ul className="m-0 grid list-none gap-0.5 p-0">
            {items.map((item) => {
              const on = isOn(pathname, item.match);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link aria-current={on ? "page" : undefined} className={cn(ITEM, on ? ITEM_ON : ITEM_OFF)} href={item.href} onClick={onNavigate}>
                    <Icon />
                    <span className="truncate">{item.label}</span>
                    {item.badge === "inbox" ? <InboxCount /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div aria-hidden="true" className="grid gap-3 px-2.5 pt-2">
            {[72, 64, 84, 52, 60].map((w, i) => (
              <span key={i} style={{ width: w }}>
                <Skeleton className="h-4" />
              </span>
            ))}
          </div>
        )}
      </nav>

      <div className="grid gap-0.5 pt-3">
        <Link
          aria-current={pathname === routes.architecture ? "page" : undefined}
          className={cn(ITEM, pathname === routes.architecture ? ITEM_ON : ITEM_OFF)}
          href={routes.architecture}
          onClick={onNavigate}
        >
          <StackIcon />
          Stack and API
        </Link>
        <ThemeRow />
        {user ? (
          <button
            className={cn(ITEM, ITEM_OFF, "text-left")}
            onClick={() => {
              signOut();
              router.replace(routes.signIn());
            }}
            type="button"
          >
            <LogOutIcon />
            Sign out
          </button>
        ) : null}

        <div className="mt-2">{user ? <AccountMenu user={user} variant="row" /> : <Skeleton className="mx-2 h-10" />}</div>
      </div>
    </div>
  );
}

/** Desktop sidebar: full height, sticky, 1024px and up. */
export function Sidebar() {
  return (
    <aside className="sticky top-0 h-dvh border-r border-(--u-line) max-lg:hidden">
      <SidebarBody />
    </aside>
  );
}

/** Below 1024px: a compact top bar with a menu button that opens the sidebar in a sheet. */
export function MobileBar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the sheet when the route changes (links also close it on click).
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-(--u-line) bg-(--u-page) px-4 lg:hidden">
      <AppLogo />
      <Base.Root onOpenChange={setOpen} open={open}>
        <Base.Trigger
          aria-label="Open menu"
          className="ml-auto grid size-9 place-items-center rounded-[8px] border border-(--u-line) bg-(--u-card) text-(--u-ink) outline-none transition-colors duration-150 hover:bg-(--u-plate) focus-visible:ring-2 focus-visible:ring-(--u-blue-ink)"
        >
          <MenuIcon className="size-4" />
        </Base.Trigger>
        <Base.Portal>
          <Base.Backdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
          <Base.Popup className="fixed inset-y-0 left-0 z-50 w-[272px] max-w-[85vw] border-r border-(--u-line) bg-(--u-page) outline-none transition-transform duration-300 ease-hp data-ending-style:-translate-x-full data-starting-style:-translate-x-full motion-reduce:transition-none">
            <Base.Title className="sr-only">Menu</Base.Title>
            <Base.Close
              aria-label="Close menu"
              className="absolute top-4 right-3 z-10 grid size-8 place-items-center rounded-[8px] text-(--u-muted) outline-none hover:bg-(--u-hover) hover:text-(--u-ink) focus-visible:ring-2 focus-visible:ring-(--u-blue-ink)"
            >
              <XIcon className="size-4" />
            </Base.Close>
            <SidebarBody onNavigate={() => setOpen(false)} />
          </Base.Popup>
        </Base.Portal>
      </Base.Root>
    </header>
  );
}
