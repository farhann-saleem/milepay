// Dev-only: render one section at a time, e.g. /preview/Hero.
// Each section is imported lazily so a broken section doesn't break the others' previews.
import { notFound } from "next/navigation";

const sections: Record<string, () => Promise<React.ComponentType>> = {
  Nav: () => import("@/components/sections/Nav").then((m) => m.Nav),
  AskCorner: () => import("@/components/sections/AskCorner").then((m) => m.AskCorner),
  Hero: () => import("@/components/sections/Hero").then((m) => m.Hero),
  ProductTour: () => import("@/components/sections/ProductTour").then((m) => m.ProductTour),
  OneLink: () => import("@/components/sections/OneLink").then((m) => m.OneLink),
  CalAi: () => import("@/components/sections/CalAi").then((m) => m.CalAi),
  Product: () => import("@/components/sections/Product").then((m) => m.Product),
  Apps: () => import("@/components/sections/Apps").then((m) => m.Apps),
  Agents: () => import("@/components/sections/Agents").then((m) => m.Agents),
  Customers: () => import("@/components/sections/Customers").then((m) => m.Customers),
  Events: () => import("@/components/sections/Events").then((m) => m.Events),
  Discover: () => import("@/components/sections/Discover").then((m) => m.Discover),
  Enterprise: () => import("@/components/sections/Enterprise").then((m) => m.Enterprise),
  Faq: () => import("@/components/sections/Faq").then((m) => m.Faq),
  GetStarted: () => import("@/components/sections/GetStarted").then((m) => m.GetStarted),
  Footer: () => import("@/components/sections/Footer").then((m) => m.Footer),
};

// Dev tool: render on request (reads the section name from the URL).
export const instant = false;

export default async function Preview({ params }: PageProps<"/preview/[section]">) {
  const { section } = await params;
  const load = sections[section];
  if (!load) notFound();
  const Section = await load();
  const inMain = !["Nav", "AskCorner", "Footer"].includes(section);
  return inMain ? (
    <main className="pt-24">
      <div className="hp relative overflow-x-clip bg-hp-page font-sans text-hp-ink antialiased">
        <Section />
      </div>
    </main>
  ) : (
    <div className="contents">
      <Section />
    </div>
  );
}
