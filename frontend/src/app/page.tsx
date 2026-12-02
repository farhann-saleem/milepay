import { Nav } from "@/components/sections/Nav";
import { AskCorner } from "@/components/sections/AskCorner";
import { Hero } from "@/components/sections/Hero";
import { ProductTour } from "@/components/sections/ProductTour";
import { OneLink } from "@/components/sections/OneLink";
import { CalAi } from "@/components/sections/CalAi";
import { Product } from "@/components/sections/Product";
import { Apps } from "@/components/sections/Apps";
import { Agents } from "@/components/sections/Agents";
import { Customers } from "@/components/sections/Customers";
import { Events } from "@/components/sections/Events";
import { Discover } from "@/components/sections/Discover";
import { Enterprise } from "@/components/sections/Enterprise";
import { Faq } from "@/components/sections/Faq";
import { GetStarted } from "@/components/sections/GetStarted";
import { Footer } from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <div className="contents">
        <Nav />
        <AskCorner />
      </div>
      <main>
        <div className="hp relative overflow-x-clip bg-hp-page font-sans text-hp-ink antialiased">
          <Hero />
          <ProductTour />
          <OneLink />
          <CalAi />
          <Product />
          <Apps />
          <Agents />
          <Customers />
          <Events />
          <Discover />
          <Enterprise />
          <Faq />
          <GetStarted />
        </div>
      </main>
      <Footer />
    </>
  );
}
