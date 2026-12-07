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
// import { Team } from "@/components/sections/Team"; // hidden for now
import { Events } from "@/components/sections/Events";
import { Discover } from "@/components/sections/Discover";
import { Enterprise } from "@/components/sections/Enterprise";
import { Faq } from "@/components/sections/Faq";
import { GetStarted } from "@/components/sections/GetStarted";
import { Footer } from "@/components/sections/Footer";
import { PaperEdge, SunriseScene, WordHighlight } from "@/components/sections/Transitions";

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
          <SunriseScene>
            <WordHighlight text="The client locks the money. The freelancer does the work. The client approves, and the freelancer gets paid." />
          <Agents />
          </SunriseScene>
          <PaperEdge className="relative z-[1] -mt-[72px] max-tablet:-mt-14" seed={8} side="top" />
          <Customers />
          {/* <Team /> */}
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
