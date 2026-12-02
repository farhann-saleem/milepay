"use client";

// The app's top bar, LoopAI's layout in MilePay's theme: logo, connected platforms, role-aware
// view tabs (underlined, no pills), theme, notifications and the account menu. On /signin,
// /signup and onboarding it becomes the minimal entry bar (logo + steps).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { ONBOARDING_STEPS } from "@/lib/milepay/constants";
import { useOnboardingDraft, useSession } from "@/lib/milepay/hooks";
import { isEntryPath, routes, VIEW_TABS } from "@/lib/milepay/routes";
import { signOut } from "@/lib/milepay/store";
import type { Role } from "@/lib/milepay/types";
import { Skeleton } from "../EmptyState";
import { Stepper } from "../Stepper";
import { TabLinks } from "../Tabs";
import { AccountMenu, AppLogo, NotificationsBell, PlatformStack } from "./parts";
import { ThemeToggle } from "./ThemeToggle";

/** The bar's frosted surface (same as the homepage Nav). */
const BAR =
  "rounded-2xl bg-[rgba(244,244,244,0.72)] backdrop-blur-[12px] dark:bg-[rgba(23,23,23,0.72)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]";

const TEXT_LINK =
  "rounded-md px-1 text-[14px] leading-5 font-medium text-hp-ink no-underline transition-colors duration-150 hover:text-hp-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/** Static placeholder with the same height, used as the Suspense fallback. */
export function TopBarFallback() {
  return (
    <div className="sticky top-2 z-40 mt-2 page-measure">
      <div className={cn(BAR, "flex h-16 items-center px-(--page-gutter)")}>
        <AppLogo href={routes.home} />
      </div>
    </div>
  );
}

export function TopBar() {
  const pathname = usePathname();
  return isEntryPath(pathname) ? <EntryBar pathname={pathname} /> : <WorkspaceBar pathname={pathname} />;
}

function WorkspaceBar({ pathname }: { pathname: string }) {
  const { hydrated, user } = useSession();
  const tabs = user ? VIEW_TABS[user.role] : [];
  const items = tabs.map((t) => ({ href: t.href, label: t.label, current: t.match.some((m) => pathname === m || pathname.startsWith(m.endsWith("/") ? m : m + "/")) }));
  const tabNav = user ? <TabLinks className="h-16 items-end" items={items} label="Views" /> : <TabsSkeleton />;

  return (
    <header className="sticky top-2 z-40 mt-2 page-measure">
      <div className={cn(BAR, "px-(--page-gutter)")}>
        <div className="flex h-16 items-center gap-6">
          <AppLogo />
          <div className="hidden min-w-0 items-center md:flex">{user ? <PlatformStack platforms={user.platforms ?? []} /> : null}</div>
          {/* tabs sit in the middle on wide screens */}
          <div className="hidden min-w-0 flex-1 justify-center self-stretch lg:flex">{tabNav}</div>
          <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
            <ThemeToggle />
            {user ? (
              <>
                <NotificationsBell />
                <AccountMenu user={user} />
              </>
            ) : (
              <>
                <Skeleton className="size-9 rounded-full" />
                <Skeleton className="size-9 rounded-full" />
              </>
            )}
          </div>
        </div>
        {/* below 1024px the tabs get their own row */}
        <div className="-mt-2 flex h-11 min-w-0 lg:hidden [&_nav]:h-11">{tabNav}</div>
      </div>
      {!hydrated ? <span className="sr-only">Loading your workspace</span> : null}
    </header>
  );
}

function TabsSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-full items-center gap-6">
      {[64, 56, 76, 44, 52].map((width, i) => (
        <span key={i} style={{ width }}>
          <Skeleton className="h-4" />
        </span>
      ))}
    </div>
  );
}

function EntryBar({ pathname }: { pathname: string }) {
  const { user } = useSession();
  const draft = useOnboardingDraft();
  const onboardingRole = pathname.startsWith("/onboarding/") ? (pathname.split("/")[2] as Role) : null;
  const steps = onboardingRole && ONBOARDING_STEPS[onboardingRole] ? ONBOARDING_STEPS[onboardingRole] : null;

  return (
    <header className="sticky top-2 z-40 mt-2 page-measure">
      <div className={cn(BAR, "flex h-16 items-center gap-6 px-(--page-gutter)")}>
        <AppLogo href={routes.home} />
        <div className="flex min-w-0 flex-1 justify-center">
          {steps ? (
            <Stepper
              className="w-full max-w-[360px] max-tablet:hidden"
              current={Math.min(draft?.step ?? 0, steps.length - 1)}
              label="Onboarding progress"
              steps={steps.map((label) => ({ label }))}
              variant="bar"
            />
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <ThemeToggle />
          {pathname === "/signin" ? (
            <Link className={TEXT_LINK} href={routes.signUp()}>
              Create account
            </Link>
          ) : pathname === "/signup" ? (
            <Link className={TEXT_LINK} href={routes.signIn()}>
              Sign in
            </Link>
          ) : user ? (
            <button
              className={TEXT_LINK}
              onClick={() => {
                signOut();
                window.location.assign(routes.signIn());
              }}
              type="button"
            >
              Sign out
            </button>
          ) : null}
        </div>
      </div>
      {steps ? (
        // Same frosted background as the bar, so page text never shows through while scrolling.
        <div className={cn(BAR, "mt-2 px-(--page-gutter) py-3 tablet:hidden")}>
          <Stepper current={Math.min(draft?.step ?? 0, steps.length - 1)} label="Onboarding progress" steps={steps.map((label) => ({ label }))} variant="bar" />
        </div>
      ) : null}
    </header>
  );
}
