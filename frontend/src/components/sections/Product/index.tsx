// "How MilePay keeps both sides safe.": six feature cards, each with a small demo that
// plays on hover / focus (or when scrolled into view on touch screens).
import { FeatureGrid } from "./FeatureGrid";

export function Product() {
  return (
    <section id="features" className="page-measure section-y">
      <h2 className="m-0 text-hp-ink font-display text-balance text-[56px] leading-[1.05] max-desktop:text-[44px] max-tablet:text-[34px] max-tablet:hyphens-auto max-tablet:[hyphenate-limit-chars:14_6_6] max-tablet:[overflow-wrap:anywhere]">
        <span className="block">How MilePay keeps both sides safe.</span> <span className="block">Simple rules. Nobody gets cheated.</span>
      </h2>
      <FeatureGrid />
    </section>
  );
}
