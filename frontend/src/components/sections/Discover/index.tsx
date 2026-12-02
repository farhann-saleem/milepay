// The Discover section (MilePay: the /architecture view): intro copy and the animated request trace,
// which links to the prototype's /architecture page.
// Section markup generated from cal.com's homepage (tools/html2jsx.mjs), then made interactive by hand.
import { SectionBadge } from "@/components/ui/Overline";
import { ARCHITECTURE_URL, CLIENT_DEMO_URL } from "./data";
import { DiscoverPreview } from "./DiscoverPreview";

export function Discover() {
  return (
    <section className="page-measure section-y grid gap-14 max-tablet:gap-10" id="architecture">
      <DiscoverIntro />
      {/* The whole plate is one link to /architecture (outlined on keyboard focus). */}
      <a
        aria-label="Open /architecture in the demo"
        className="block rounded-[24px] no-underline focus-visible:outline-2 focus-visible:outline-hp-ink focus-visible:outline-offset-4 md:rounded-[28px]"
        href={ARCHITECTURE_URL}
      >
        <DiscoverPreview />
      </a>
    </section>
  );
}

/** Eyebrow, title, body and the two buttons. */
function DiscoverIntro() {
  return (
    <div className="grid max-w-[760px] justify-items-start gap-6">
      <SectionBadge>Architecture</SectionBadge>
      <h2 className="m-0 text-hp-ink font-display text-balance text-[56px] leading-[1.05] max-desktop:text-[44px] max-tablet:text-[34px] max-tablet:hyphens-auto max-tablet:[hyphenate-limit-chars:14_6_6] max-tablet:[overflow-wrap:anywhere]">
        <span className="block">Open the hood.</span>{" "}
        <span className="block">Every request, traced live.</span>
      </h2>
      <p className="font-hp-display geom-50 m-0 max-w-[640px] text-2xl leading-[1.35] font-medium text-pretty text-hp-quiet max-tablet:text-[19px] max-tablet:text-hp-muted">
        Every call passes the same checks in the same order: session, role, state, tax, ledger.
      </p>
      <div className="mt-2 flex flex-wrap gap-3 max-tablet:w-full max-tablet:[&>a]:flex-1">
        <a
          href={ARCHITECTURE_URL}
          className="relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 not-disabled:inset-shadow-[0_1px_--theme(--color-white/16%)] border-primary bg-primary text-primary-foreground shadow-primary/24 shadow-xs hover:bg-primary/90 data-pressed:bg-primary/90 *:data-[slot=button-loading-indicator]:text-primary-foreground [:active,[data-pressed]]:inset-shadow-[0_1px_--theme(--color-black/8%)] [:disabled,:active,[data-pressed]]:shadow-none rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px]"
          data-slot="button"
        >
          Open /architecture{" "}
          <svg
            aria-hidden="true"
            fill="none"
            height="10"
            style={{
              transform: "rotate(0deg)",
              flexShrink: "0",
              width: "7px",
              height: "10px",
            }}
            viewBox="0 0 7 10"
            width="7"
          >
            <path
              d="M1.5 9 5.5 5 1.5 1"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.6"
            />
          </svg>
        </a>
        <a
          href={CLIENT_DEMO_URL}
          className="relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 border-input bg-popover not-dark:bg-clip-padding text-foreground shadow-xs/5 not-disabled:not-active:not-data-pressed:before:shadow-[0_1px_--theme(--color-black/4%)] hover:bg-accent/50 data-pressed:bg-accent/50 *:data-[slot=button-loading-indicator]:text-foreground dark:bg-input/32 dark:data-pressed:bg-input/64 dark:hover:bg-input/64 dark:not-disabled:before:shadow-[0_-1px_--theme(--color-white/2%)] dark:not-disabled:not-active:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/6%)] [:disabled,:active,[data-pressed]]:shadow-none rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px]"
          data-slot="button"
        >
          Try as Client
        </a>
      </div>
    </div>
  );
}
