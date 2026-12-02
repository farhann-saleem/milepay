"use client";

// The sticky top navigation bar: MilePay wordmark, desktop mega-menus, Try the demo, sign-in
// buttons and the mobile menu. Markup generated from cal.com's homepage, then made interactive
// by hand.
import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { DesktopMenu } from "./DesktopMenu";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { demoLinks } from "./data";
import { DemoMenu } from "./DemoMenu";
import { NAV_ITEM_HOVER } from "./parts";
import { StoryProvider } from "./useStory";
import { ThemeMenu } from "./ThemeMenu";
import { useOverFooter } from "./useOverFooter";

const BUTTON_PRIMARY_MD =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 not-disabled:inset-shadow-[0_1px_--theme(--color-white/16%)] border-primary bg-primary text-primary-foreground shadow-primary/24 shadow-xs hover:bg-primary/90 data-pressed:bg-primary/90 *:data-[slot=button-loading-indicator]:text-primary-foreground [:active,[data-pressed]]:inset-shadow-[0_1px_--theme(--color-black/8%)] [:disabled,:active,[data-pressed]]:shadow-none rounded-[12px] pt-px before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px] ml-2 font-medium";

/**
 * Does the bar overflow? True when the logo, the menu's first item and the action buttons
 * come within 8px of each other, or the actions spill past the bar's right edge.
 */
function navOverflows(bar: HTMLElement) {
  const [logo, menu, actions] = [bar.children[0], bar.children[1], bar.children[2]];
  if (!logo || !menu || !actions) return false;
  const barBox = bar.getBoundingClientRect();
  const logoBox = logo.getBoundingClientRect();
  const actionsBox = actions.getBoundingClientRect();
  const menuNav = menu.firstElementChild;
  const menuBox = menuNav?.getClientRects().length ? menuNav.getBoundingClientRect() : null;
  const menuLeft = menuBox ? menuBox.left : menu.getBoundingClientRect().left;
  const menuRight = menuBox ? menuBox.right : menuLeft;
  return logoBox.right + 8 > menuLeft || menuRight + 8 > actionsBox.left || actionsBox.right > barBox.right - 1;
}

/**
 * Nav-fit: step `data-tight` from 0 up to 3 until the bar fits. CSS hides, in order, the
 * "Try the demo" label (1), the Sign in link (2), then the whole desktop menu in favour of
 * the hamburger (3).
 */
function fitNav(bar: HTMLElement) {
  let level = 0;
  bar.dataset.tight = "0";
  while (level < 3 && navOverflows(bar)) {
    level += 1;
    bar.dataset.tight = String(level);
  }
}

export function Nav() {
  const barRef = useRef<HTMLElement>(null);
  const overFooter = useOverFooter(barRef);

  // Re-fit the bar before paint, then on resize (once per frame) and when web fonts load.
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    let frame = 0;
    const fit = () => {
      frame = 0;
      fitNav(bar);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(fit);
    };
    fit();
    const observer = new ResizeObserver(schedule);
    observer.observe(bar);
    window.addEventListener("resize", schedule);
    document.fonts?.ready.then(schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, []);

  // Over the dark footer, the nav's wrapper (the `contents` div it shares with the Ask button)
  // gets the `dark` class, like cal.com's own wrapper.
  useLayoutEffect(() => {
    barRef.current?.parentElement?.classList.toggle("dark", overFooter);
  }, [overFooter]);

  return (
    <StoryProvider>
      <nav
        ref={barRef}
        aria-label="Main"
        data-nav-bar="true"
        data-tight="0"
        suppressHydrationWarning
        className="sticky top-2 z-40 mx-auto mt-2 flex h-16 w-[calc(100%-2*var(--page-margin))] max-w-(--page-max) items-center justify-between gap-4 rounded-2xl xl:gap-6 bg-[rgba(244,244,244,0.72)] px-(--page-gutter) backdrop-blur-[12px] dark:bg-[rgba(23,23,23,0.72)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
      >
        <div className="flex shrink-0">
          <Logo />
        </div>
        <div className="ml-2 flex min-w-0 flex-1 items-center xl:ml-6">
          <DesktopMenu />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {/* cal.com's breakpoints for "Talk to sales": hidden from 1024px to 1139px, where the menus need the room. */}
          <DemoMenu className="hidden md:block lg:hidden min-[71.25rem]:block" />
          {/* System / Light / Dark: an icon button with a small menu, next to Sign in. */}
          <ThemeMenu />
          <a
            href={demoLinks.dashboard}
            className={BUTTON_PRIMARY_MD}
            data-slot="button"
            data-when="signed-in"
            data-tracking-id="nav-link-button-go-to-app"
          >
            Open App
          </a>
          <a
            className={cn(NAV_ITEM_HOVER, "hidden sm:flex")}
            data-nav-sign-in="true"
            data-tracking-id="nav-link-button-sign-in"
            data-when="signed-out"
            href={demoLinks.signIn}
          >
            Sign in
          </a>
          <a
            href={demoLinks.getStarted}
            className={BUTTON_PRIMARY_MD}
            data-slot="button"
            data-tracking-id="nav-link-button-get-started"
            data-when="signed-out"
          >
            Get started
          </a>
          <MobileMenu />
        </div>
      </nav>
    </StoryProvider>
  );
}
