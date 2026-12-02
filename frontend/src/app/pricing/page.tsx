import type { Metadata } from "next";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { PricingPlans } from "./PricingPlans";

export const metadata: Metadata = {
  title: "Pricing",
  description: "MilePay plans: Free, Pro and Agency. Escrow tracking and the tax ledger are free on every plan.",
};

export default function PricingPage() {
  return (
    <>
      <div className="contents">
        <Nav />
      </div>
      <main>
        <div className="hp relative overflow-x-clip bg-hp-page font-sans text-hp-ink antialiased">
          <PricingPlans />
        </div>
      </main>
      <Footer />
    </>
  );
}
