"use client";

// The FAQ section (MilePay's 8 questions in three groups): title and buttons on the left (sticky on
// desktop), the accordion and the Ask box
// on the right. Everything fades up in a stagger the first time the list scrolls into view.
// Section markup generated from cal.com's homepage (tools/html2jsx.mjs), then made interactive by hand.
import { Fragment } from "react";
import { Overline } from "@/components/ui/Overline";
import { useArrived } from "@/lib/motion";
import { FaqItem, FaqList } from "./FaqAccordion";
import { FaqAsk } from "./FaqAsk";
import { faqGroups } from "./data";

/** cal.com's reveal: hidden 24px low until the section gets `data-in`, then eases up with a 60ms stagger per `--i`. */
const reveal =
  "translate-y-6 opacity-0 transition-[opacity,transform] duration-600 ease-hp [transition-delay:calc(var(--i,0)*60ms)] group-data-in/section:translate-y-0 group-data-in/section:opacity-100 data-in:translate-y-0 data-in:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none";

export function Faq() {
  const [listRef, arrived] = useArrived<HTMLDivElement>();
  return (
    <section id="faq"
      aria-label="FAQ"
      className="page-measure section-y group/section grid grid-cols-[1fr_1.3fr] items-start gap-16 max-desktop:grid-cols-1 max-desktop:gap-10 max-tablet:gap-8"
      data-in={arrived || undefined}
    >
      <FaqIntro />
      <div className={`${reveal} [--faq-row:var(--color-hp-field)] [--faq-toggle:var(--color-hp-raised)]`} ref={listRef} style={{ "--i": "2" }}>
        <FaqList>
          {faqGroups.map((group, g) => (
            <Fragment key={group.title}>
              <h3 className={g === 0 ? "m-0 pb-1 pl-6 max-md:pl-4" : "m-0 pt-5 pb-1 pl-6 max-md:pl-4"}>
                <Overline>{group.title}</Overline>
              </h3>
              {group.items.map((faq) => (
                <FaqItem key={faq.key} question={faq.question}>
                  {faq.answer}
                </FaqItem>
              ))}
            </Fragment>
          ))}
          <FaqAsk />
        </FaqList>
      </div>
    </section>
  );
}

/** Title, intro line and the demo / sign-up buttons. */
function FaqIntro() {
  return (
    <div className="sticky top-28 grid gap-6 max-desktop:static">
      <h2 className="m-0 text-hp-ink font-display text-balance text-[56px] leading-[1.05] max-desktop:text-[44px] max-tablet:text-[34px] max-tablet:hyphens-auto max-tablet:[hyphenate-limit-chars:14_6_6] max-tablet:[overflow-wrap:anywhere]">
        <span className="block">Frequently asked</span> <span className="block">questions.</span>
      </h2>
      <p
        className="font-hp-display geom-50 m-0 max-w-[640px] text-2xl leading-[1.35] font-medium text-pretty text-hp-quiet max-tablet:text-[19px] max-tablet:text-hp-muted translate-y-6 opacity-0 transition-[opacity,transform] duration-600 ease-hp [transition-delay:calc(var(--i,0)*60ms)] group-data-in/section:translate-y-0 group-data-in/section:opacity-100 data-in:translate-y-0 data-in:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none"
        style={{
          "--i": "1",
        }}
      >
        The short ones are here. For anything else, ask below.
      </p>
      <div
        className="translate-y-6 opacity-0 transition-[opacity,transform] duration-600 ease-hp [transition-delay:calc(var(--i,0)*60ms)] group-data-in/section:translate-y-0 group-data-in/section:opacity-100 data-in:translate-y-0 data-in:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none flex flex-wrap gap-2"
        style={{
          "--i": "2",
        }}
      >
        <a
          href="/signin"
          className="relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 not-disabled:inset-shadow-[0_1px_--theme(--color-white/16%)] border-primary bg-primary text-primary-foreground shadow-primary/24 shadow-xs hover:bg-primary/90 data-pressed:bg-primary/90 *:data-[slot=button-loading-indicator]:text-primary-foreground [:active,[data-pressed]]:inset-shadow-[0_1px_--theme(--color-black/8%)] [:disabled,:active,[data-pressed]]:shadow-none rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px]"
          data-slot="button"
        >
          Try the demo{" "}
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
          href="/signup"
          className="relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 border-input bg-popover not-dark:bg-clip-padding text-foreground shadow-xs/5 not-disabled:not-active:not-data-pressed:before:shadow-[0_1px_--theme(--color-black/4%)] hover:bg-accent/50 data-pressed:bg-accent/50 *:data-[slot=button-loading-indicator]:text-foreground dark:bg-input/32 dark:data-pressed:bg-input/64 dark:hover:bg-input/64 dark:not-disabled:before:shadow-[0_-1px_--theme(--color-white/2%)] dark:not-disabled:not-active:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/6%)] [:disabled,:active,[data-pressed]]:shadow-none rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px]"
          data-slot="button"
        >
          Get started{" "}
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
      </div>
    </div>
  );
}
