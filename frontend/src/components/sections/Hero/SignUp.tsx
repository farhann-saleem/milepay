"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { DEMO_LINKS, DEMO_SIGN_IN, SIGN_UP_BUTTONS, type DemoLinkKey } from "./data";

const BUTTON_BASE =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap border font-medium outline-none transition-shadow before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0";

const SIGN_UP_CLASS = {
  default:
    "px-[calc(--spacing(4)-1px)] sm:h-10 sm:[&_svg:not([class*='size-'])]:size-4.5 not-disabled:inset-shadow-[0_1px_--theme(--color-white/16%)] border-primary bg-primary text-primary-foreground shadow-primary/24 shadow-xs hover:bg-primary/90 data-pressed:bg-primary/90 *:data-[slot=button-loading-indicator]:text-primary-foreground [:active,[data-pressed]]:inset-shadow-[0_1px_--theme(--color-black/8%)] [:disabled,:active,[data-pressed]]:shadow-none",
  outline:
    "px-[calc(--spacing(4)-1px)] sm:h-10 sm:[&_svg:not([class*='size-'])]:size-4.5 border-input bg-popover not-dark:bg-clip-padding text-foreground shadow-xs/5 not-disabled:not-active:not-data-pressed:before:shadow-[0_1px_--theme(--color-black/4%)] hover:bg-accent/50 data-pressed:bg-accent/50 *:data-[slot=button-loading-indicator]:text-foreground dark:bg-input/32 dark:data-pressed:bg-input/64 dark:hover:bg-input/64 dark:not-disabled:before:shadow-[0_-1px_--theme(--color-white/2%)] dark:not-disabled:not-active:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/6%)] [:disabled,:active,[data-pressed]]:shadow-none",
};
const SIGN_UP_SIZE =
  "h-14 w-full rounded-xl md:flex-1 text-lg md:h-16 md:text-xl sm:text-lg [&_svg:not([class*='size-'])]:size-5";

const TOOLTIP_POPUP_CLASS =
  "relative flex h-(--popup-height,auto) w-(--popup-width,auto) origin-(--transform-origin) text-balance rounded-md border bg-popover not-dark:bg-clip-padding text-popover-foreground text-xs shadow-md/5 transition-[width,height,scale,opacity] before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-md)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] data-ending-style:scale-98 data-starting-style:scale-98 data-ending-style:opacity-0 data-starting-style:opacity-0 data-instant:duration-0 dark:before:shadow-[0_-1px_--theme(--color-white/6%)]";
const TOOLTIP_VIEWPORT_CLASS =
  "relative size-full overflow-clip px-(--viewport-inline-padding) py-1 [--viewport-inline-padding:--spacing(2)] data-instant:transition-none **:data-current:data-ending-style:opacity-0 **:data-current:data-starting-style:opacity-0 **:data-previous:data-ending-style:opacity-0 **:data-previous:data-starting-style:opacity-0 **:data-current:w-[calc(var(--popup-width)-2*var(--viewport-inline-padding)-2px)] **:data-previous:w-[calc(var(--popup-width)-2*var(--viewport-inline-padding)-2px)] **:data-previous:truncate **:data-current:opacity-100 **:data-previous:opacity-100 **:data-current:transition-opacity **:data-previous:transition-opacity";

/**
 * Solid 24px-grid glyph, drawn at 20px. cal.com's hero marks (the Claude, ChatGPT, Grok and
 * Perplexity logos) are filled shapes, so these are filled too (same optical weight), with
 * the details cut out (even-odd holes or a mask) so they work on any background.
 */
function Glyph({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      fillRule="evenodd"
      height="24"
      viewBox="0 0 24 24"
      width="24"
    >
      {children}
    </svg>
  );
}

/** A person with a round badge cut into their shoulder; `badge` is drawn black in the badge's mask. */
function PersonWithBadge({ id, badge }: { id: string; badge: ReactNode }) {
  return (
    <>
      <defs>
        <mask id={`${id}-gap`}>
          <rect fill="#fff" height="24" width="24" />
          <circle cx="18" cy="17.5" fill="#000" r="6.6" />
        </mask>
        <mask id={`${id}-badge`}>
          <rect fill="#fff" height="24" width="24" />
          {badge}
        </mask>
      </defs>
      <g mask={`url(#${id}-gap)`}>
        <circle cx="9.5" cy="7" r="4.75" />
        <path d="M1.25 20.25c0-4.6 3.7-7.75 8.25-7.75s8.25 3.15 8.25 7.75c0 .97-.78 1.75-1.75 1.75H3c-.97 0-1.75-.78-1.75-1.75Z" />
      </g>
      <circle cx="18" cy="17.5" mask={`url(#${id}-badge)`} r="5" />
    </>
  );
}

const ICONS: Record<(typeof SIGN_UP_BUTTONS)[number]["icon"] | DemoLinkKey, ReactNode> = {
  // I'm a client: a briefcase with its seam and clasp cut in.
  briefcase: (
    <path d="M9 2.5h6A2.5 2.5 0 0 1 17.5 5v1h-2.25V5c0-.14-.11-.25-.25-.25H9c-.14 0-.25.11-.25.25v1H6.5V5A2.5 2.5 0 0 1 9 2.5ZM5 7h14a3 3 0 0 1 3 3v2.5h-7.5V12h-5v.5H2V10a3 3 0 0 1 3-3Zm-3 7.5h7.5V16h5v-1.5H22V18a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-3.5ZM10.25 12.75h3.5v2.5h-3.5v-2.5Z" />
  ),
  // I'm a freelancer: a laptop with a play mark cut into the screen.
  laptop: (
    <path d="M5 3.5h14A2.5 2.5 0 0 1 21.5 6v9h-19V6A2.5 2.5 0 0 1 5 3.5Zm5.25 4.1v5.8l5-2.9-5-2.9ZM1 16.75h22v.75A2.5 2.5 0 0 1 20.5 20h-17A2.5 2.5 0 0 1 1 17.5v-.75Z" />
  ),
  // Try as Client: a person with a check badge (approves the work).
  client: (
    <PersonWithBadge
      badge={<path d="m15.6 17.6 1.7 1.7 3.2-3.3" fill="none" stroke="#000" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />}
      id="mp-hero-client"
    />
  ),
  // Try as Freelancer: a person with a pencil badge (delivers the work).
  freelancer: (
    <PersonWithBadge
      badge={<path d="m15.7 19.8.4-1.7 2.8-2.8 1.3 1.3-2.8 2.8-1.7.4Z" fill="#000" stroke="#000" strokeLinejoin="round" strokeWidth="0.6" />}
      id="mp-hero-freelancer"
    />
  ),
  // Open the tax ledger: a receipt with its lines cut out.
  ledger: (
    <path d="M5.5 2h13A1.5 1.5 0 0 1 20 3.5V22l-2.67-1.6L14.67 22 12 20.4 9.33 22l-2.66-1.6L4 22V3.5A1.5 1.5 0 0 1 5.5 2ZM8 6.5v2h8v-2H8Zm0 4v2h8v-2H8Zm0 4v2h5v-2H8Z" />
  ),
  // Open /architecture: three solid blocks and the lines between them.
  architecture: (
    <>
      <rect height="6.5" rx="1.75" width="6.5" x="8.75" y="1.5" />
      <rect height="6.5" rx="1.75" width="6.5" x="1.5" y="16" />
      <rect height="6.5" rx="1.75" width="6.5" x="16" y="16" />
      <path d="M11 8h2v3.5h5.75c.69 0 1.25.56 1.25 1.25V16h-2v-2.5H6V16H4v-3.25c0-.69.56-1.25 1.25-1.25H11V8Z" />
    </>
  ),
};

/** "I'm a client" / "I'm a freelancer": cal.com's two sign-up buttons, same sizes and styles. */
function SignUpButtons() {
  return (
    <div className="flex flex-col gap-4 md:flex-row">
      {SIGN_UP_BUTTONS.map((button) => (
        <a
          key={button.label}
          href={button.href}
          className={cn(BUTTON_BASE, SIGN_UP_CLASS[button.variant], SIGN_UP_SIZE)}
          data-slot="button"
          data-tracking-id={button.trackingId}
        >
          {/* cal.com's button icons are full-opacity images; "opacity-100" opts out of BUTTON_BASE's 80%. */}
          <Glyph className="size-5 opacity-100">{ICONS[button.icon]}</Glyph>
          {button.label}
        </a>
      ))}
    </div>
  );
}

/** Row of demo shortcuts (cal.com's agent row: same 36px hit areas, gaps and tooltips). */
function DemoLinks() {
  return (
    <Tooltip.Provider>
      <ul className="m-0 flex list-none justify-center gap-3 p-0 text-hp-ink" data-demo-links="true">
        {DEMO_LINKS.map((link) => (
          <li key={link.key}>
            <Tooltip.Root>
              <Tooltip.Trigger
                data-slot="tooltip-trigger"
                render={
                  <a
                    aria-label={link.label}
                    className="inline-flex size-9 items-center justify-center rounded-lg no-underline transition-colors duration-150 ease-hp hover:bg-hp-plate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none"
                    href={link.href}
                  />
                }
              >
                <Glyph className="size-5 shrink-0">{ICONS[link.key]}</Glyph>
                <span className="sr-only">{link.label}</span>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Positioner
                  align="center"
                  className="z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom,transform] data-instant:transition-none"
                  data-slot="tooltip-positioner"
                  side="top"
                  sideOffset={4}
                >
                  <Tooltip.Popup className={TOOLTIP_POPUP_CLASS} data-slot="tooltip-popup">
                    <Tooltip.Viewport className={TOOLTIP_VIEWPORT_CLASS} data-slot="tooltip-viewport">
                      {link.label}
                    </Tooltip.Viewport>
                  </Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>
          </li>
        ))}
      </ul>
    </Tooltip.Provider>
  );
}

/** Sign-up buttons, the demo-account footnote, and the row of demo shortcuts. */
export function SignUp({ className }: { className?: string }) {
  return (
    <div className={cn("mx-auto mt-6 flex w-full max-w-[640px] flex-col gap-4 md:mx-0", className)}>
      <SignUpButtons />
      <p className="text-center text-muted-foreground text-sm leading-normal md:text-left">
        {"Just looking? "}
        <a
          href={DEMO_SIGN_IN}
          data-tracking-id="button-demo-signin-(hero)"
          className="font-medium text-foreground no-underline hover:text-muted-foreground"
        >
          Open a demo account.
        </a>{" "}
        No real money moves.
      </p>
      <DemoLinks />
    </div>
  );
}
