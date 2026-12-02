"use client";

// "Same truth" section (cal.com's Cal.ai slot): "One milestone. Both sides see the same truth."
// Header with two CTAs, then the view tabs (Client / Freelancer / Tax ledger / Activity log),
// each showing that MilePay screen while one milestone moves through it.
import type { CSSProperties } from "react";
import { SectionBadge } from "@/components/ui/Overline";
import { useArrived } from "@/lib/motion";
import { CalAiTabs } from "./CalAiTabs";

/**
 * Scroll reveal: fades up 24px over 600ms once the section has arrived (`data-in` on the
 * section), staggered 60ms per `--i`.
 */
const REVEAL =
  "translate-y-6 opacity-0 transition-[opacity,transform] duration-600 ease-hp [transition-delay:calc(var(--i,0)*60ms)] group-data-in/section:translate-y-0 group-data-in/section:opacity-100 data-in:translate-y-0 data-in:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none";
const stagger = (i: number) => ({ "--i": String(i) }) as CSSProperties;

/** Button tones; hover / pressed states are pure CSS (darken the primary, tint the gray). */
const BUTTON_TONE = {
  dark: "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 not-disabled:inset-shadow-[0_1px_--theme(--color-white/16%)] border-primary bg-primary text-primary-foreground shadow-primary/24 shadow-xs hover:bg-primary/90 data-pressed:bg-primary/90 *:data-[slot=button-loading-indicator]:text-primary-foreground [:active,[data-pressed]]:inset-shadow-[0_1px_--theme(--color-black/8%)] [:disabled,:active,[data-pressed]]:shadow-none rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px]",
  gray: "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 border-input bg-popover not-dark:bg-clip-padding text-foreground shadow-xs/5 not-disabled:not-active:not-data-pressed:before:shadow-[0_1px_--theme(--color-black/4%)] hover:bg-accent/50 data-pressed:bg-accent/50 *:data-[slot=button-loading-indicator]:text-foreground dark:bg-input/32 dark:data-pressed:bg-input/64 dark:hover:bg-input/64 dark:not-disabled:before:shadow-[0_-1px_--theme(--color-white/2%)] dark:not-disabled:not-active:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/6%)] [:disabled,:active,[data-pressed]]:shadow-none rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px]",
};

const CTAS: { href: string; label: string; tone: keyof typeof BUTTON_TONE }[] = [
  { href: "/signin", label: "Try as Client", tone: "dark" },
  { href: "/signin", label: "Try as Freelancer", tone: "gray" },
];

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="10"
      style={{ transform: "rotate(0deg)", flexShrink: "0", width: "7px", height: "10px" }}
      viewBox="0 0 7 10"
      width="7"
    >
      <path d="M1.5 9 5.5 5 1.5 1" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function CalAiHeader() {
  return (
    <header className="grid items-start gap-6 desktop:grid-cols-2 desktop:gap-16">
      <div className="grid justify-items-start gap-6">
        <SectionBadge>Shared record</SectionBadge>
        <h2 className="m-0 text-hp-ink font-display text-balance text-[56px] leading-[1.05] max-desktop:text-[44px] max-tablet:text-[34px] max-tablet:hyphens-auto max-tablet:[hyphenate-limit-chars:14_6_6] max-tablet:[overflow-wrap:anywhere]">
          <span className="block">One milestone.</span> <span className="block">Both sides see the same truth.</span>
        </h2>
      </div>
      <div className="grid justify-items-start gap-6">
        <p
          className={`font-hp-display geom-50 m-0 max-w-[640px] text-2xl leading-[1.35] font-medium text-pretty text-hp-quiet max-tablet:text-[19px] max-tablet:text-hp-muted ${REVEAL} desktop:[text-box:trim-start_cap_alphabetic]`}
          style={stagger(1)}
        >
          The client locks the money and approves. The freelancer does the work and gets paid. Both read the same
          log.
        </p>
        <div className={`${REVEAL} flex flex-wrap gap-2`} style={stagger(2)}>
          {CTAS.map((cta) => (
            <a className={BUTTON_TONE[cta.tone]} data-slot="button" href={cta.href} key={cta.label}>
              {cta.label} <Chevron />
            </a>
          ))}
        </div>
      </div>
    </header>
  );
}

export function CalAi() {
  // The tabs block is the arrival target; once it is 30% into the viewport the section gets
  // `data-in` (reveals run) and the app windows start their scripted run.
  const [ref, arrived] = useArrived<HTMLDivElement>();
  return (
    <section id="both-sides"
      aria-label="One milestone, both sides"
      className="page-measure section-y group/section grid grid-cols-[minmax(0,1fr)] gap-14 max-desktop:gap-10"
      data-calai="true"
      data-in={arrived || undefined}
    >
      <CalAiHeader />
      <div className={REVEAL} ref={ref} style={stagger(3)}>
        <CalAiTabs seen={arrived} />
      </div>
    </section>
  );
}
