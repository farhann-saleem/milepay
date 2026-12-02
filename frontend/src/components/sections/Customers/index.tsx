// Customers ("Built for the way Pakistan freelances."): cal.com's customer story accordion,
// now MilePay's three demo scenarios (each labelled "Example"), with the auto-advancing
// progress ring, then a rotating product statement in place of cal.com's quotes.
// Server component; the interactive parts (StoryRows, QuoteCarousel) are client components.
import { statements } from "./data";
import { QuoteCarousel } from "./QuoteCarousel";
import { StoryRows } from "./StoryRows";
import { Chevron, GRAY_BUTTON } from "./ui";

export function Customers() {
  return (
    <section id="examples" className="page-measure section-y">
      <header className="grid max-w-[760px] justify-items-start gap-6">
        <h2 className="m-0 text-hp-ink font-display text-balance text-[56px] leading-[1.05] max-desktop:text-[44px] max-tablet:text-[34px] max-tablet:hyphens-auto max-tablet:[hyphenate-limit-chars:14_6_6] max-tablet:[overflow-wrap:anywhere]">
          <span className="block">Built for the way</span> <span className="block">Pakistan freelances.</span>
        </h2>
        <a href="/signin" className={GRAY_BUTTON} data-slot="button">
          Try as Freelancer <Chevron />
        </a>
      </header>
      <StoryRows className="mt-14 max-tablet:mt-10" />
      <QuoteCarousel className="mt-[120px] mb-0 max-tablet:mt-20" quotes={statements} />
    </section>
  );
}
