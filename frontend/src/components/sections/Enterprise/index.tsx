// Enterprise ("For small agencies with a team."). Server component.
// Left: cal.com's enterprise column (eyebrow, heading, buttons, feature ticks, a compliance
// row that is now MilePay's security points). Right: cal.com's plate with its three tilted
// photo prints (dithered canvases from the Customers section's `Print`), now MilePay film
// photos captioned with parts of the Agency plan. Same placement, tilts and motion: each print
// straightens from its tilt on hover / keyboard focus (CSS, 200ms ease-out, off with reduced
// motion). Nothing animates on its own.
import type { CSSProperties } from "react";
import { SectionBadge } from "@/components/ui/Overline";
import { Print } from "../Customers/Print";
import {
  AGENCY_SIGNUP_HREF,
  FREELANCER_DEMO_HREF,
  features,
  iconMask,
  securityPoints,
  storyPrints,
  type IconName,
  type StoryPrint,
} from "./data";

const BUTTON_BASE =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0";
const BUTTON_SIZE =
  "rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px]";
const PRIMARY_BUTTON = `${BUTTON_BASE} not-disabled:inset-shadow-[0_1px_--theme(--color-white/16%)] border-primary bg-primary text-primary-foreground shadow-primary/24 shadow-xs hover:bg-primary/90 data-pressed:bg-primary/90 *:data-[slot=button-loading-indicator]:text-primary-foreground [:active,[data-pressed]]:inset-shadow-[0_1px_--theme(--color-black/8%)] [:disabled,:active,[data-pressed]]:shadow-none ${BUTTON_SIZE}`;
const GRAY_BUTTON = `${BUTTON_BASE} border-input bg-popover not-dark:bg-clip-padding text-foreground shadow-xs/5 not-disabled:not-active:not-data-pressed:before:shadow-[0_1px_--theme(--color-black/4%)] hover:bg-accent/50 data-pressed:bg-accent/50 *:data-[slot=button-loading-indicator]:text-foreground dark:bg-input/32 dark:data-pressed:bg-input/64 dark:hover:bg-input/64 dark:not-disabled:before:shadow-[0_-1px_--theme(--color-white/2%)] dark:not-disabled:not-active:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/6%)] [:disabled,:active,[data-pressed]]:shadow-none ${BUTTON_SIZE}`;


const PRINT_CARD =
  "group relative block rounded-[3px] bg-hp-print-paper p-3 pb-6 text-hp-print-label no-underline shadow-[0_0_0_0.5px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.05),0_3px_8px_-3px_rgba(0,0,0,0.08)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3),0_3px_8px_-3px_rgba(0,0,0,0.4)] [rotate:var(--tilt)] hover:[rotate:0deg] focus-visible:[rotate:0deg] transition-[rotate] duration-200 ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-foreground focus-visible:outline-offset-4";

export function Enterprise() {
  return (
    <section
      className="page-measure section-y grid grid-cols-[minmax(0,1fr)_minmax(0,560px)] items-center gap-16 max-desktop:grid-cols-1 max-desktop:gap-12 max-tablet:gap-10"
      id="agencies"
    >
      <div className="grid justify-items-start gap-6">
        <SectionBadge>Agency plan</SectionBadge>
        <h2 className="m-0 text-hp-ink font-display text-balance text-[56px] leading-[1.05] max-desktop:text-[44px] max-tablet:text-[34px] max-tablet:hyphens-auto max-tablet:[hyphenate-limit-chars:14_6_6] max-tablet:[overflow-wrap:anywhere]">
          <span className="block">For small agencies</span> <span className="block">with a team.</span>
        </h2>
        <p className="font-hp-display geom-50 m-0 max-w-[640px] text-2xl leading-[1.35] font-medium text-pretty text-hp-quiet max-tablet:text-[19px] max-tablet:text-hp-muted">
          One workspace for the whole studio: every client contract, a seat for each editor and one tax summary
          at the end of the month.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <a className={PRIMARY_BUTTON} data-slot="button" href={AGENCY_SIGNUP_HREF}>
            Start free <Chevron />
          </a>
          <a className={GRAY_BUTTON} data-slot="button" href={FREELANCER_DEMO_HREF}>
            Try as Freelancer
          </a>
        </div>
        <ul className="m-0 mt-6 grid w-full list-none gap-x-6 gap-y-3 p-0 sm:grid-cols-2 max-tablet:mt-4">
          {features.map((feature) => (
            <li className="flex items-center gap-2.5 text-[15px] leading-[1.35] text-hp-body" key={feature}>
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-hp-tint/[0.07] text-hp-ink">
                <svg aria-hidden="true" fill="none" height="12" viewBox="0 0 16 16" width="12">
                  <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                </svg>
              </span>
              {feature}
            </li>
          ))}
        </ul>
        <div className="mt-4 max-tablet:mt-2">
          <ul aria-label="Security" className="m-0 flex list-none flex-wrap items-center gap-x-7 gap-y-3 p-0">
            {securityPoints.map((point) => (
              <li className="flex items-center gap-2 text-[14px] leading-8 font-medium text-hp-body" key={point.label}>
                <Icon name={point.icon} size={18} />
                {point.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div
        className="rounded-[28px] bg-hp-plate p-10 shadow-hp-plate max-tablet:rounded-[22px] max-tablet:p-5"
        data-enterprise-plate="true"
      >
        <ul
          className="relative m-0 aspect-[0.93] w-full list-none p-0 max-lg:mx-auto max-lg:max-w-[520px] max-sm:aspect-[0.6]"
          data-enterprise-prints="true"
        >
          {storyPrints.map((story) => (
            <li className={`absolute w-[46%] max-sm:w-[52%] ${story.placement}`} key={story.key}>
              <StoryPrintCard story={story} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** A tilted photo print (cal.com's customer-story print), linking to that part of the plan. */
function StoryPrintCard({ story }: { story: StoryPrint }) {
  return (
    <a className={PRINT_CARD} href={story.href} style={{ "--tilt": story.tilt } as CSSProperties}>
      <div aria-hidden="true" className="relative overflow-hidden aspect-[4/3]">
        <Print className="absolute inset-0" photo={story.photo} width={640} />
      </div>
      <div className="mt-4 flex items-center gap-2 px-1">
        {/* eslint-disable-next-line @next/next/no-img-element -- cal.com's 24px logo slot */}
        <img
          alt=""
          className="size-6 rounded-[5px] object-contain"
          data-nimg="1"
          decoding="async"
          height="24"
          loading="lazy"
          src="/milepay/tile.svg"
          style={{ color: "transparent" }}
          width="24"
        />
        <span className="truncate font-medium text-[13px] opacity-70">{story.label}</span>
      </div>
      <h3 className="m-0 mt-2.5 px-1 text-pretty font-medium text-[19px] leading-[1.28] geom-100">{story.headline}</h3>
    </a>
  );
}

/** A line icon drawn with custom.css's `enterprise-icon` mask class, in the current text colour. */
// Size goes inline: custom.css's unlayered `.enterprise-icon { width/height: 1rem }` beats utilities.
function Icon({ name, size = 16, className }: { name: IconName; size?: number | string; className?: string }) {
  const mask = iconMask(name);
  const style = {
    WebkitMaskImage: mask,
    maskImage: mask,
    backgroundColor: "currentColor",
    width: size,
    height: size,
  } as CSSProperties;
  return <span aria-hidden="true" className={`enterprise-icon shrink-0 ${className ?? ""}`} style={style} />;
}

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
