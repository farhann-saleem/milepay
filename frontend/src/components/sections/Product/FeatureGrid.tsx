"use client";

import { useArrived } from "@/lib/motion";
import { cards } from "./data";
import { FeatureCard } from "./FeatureCard";

/** The six cards. `data-in` is set once the grid scrolls 20% into view, which starts the staggered reveal. */
export function FeatureGrid() {
  const [ref, arrived] = useArrived<HTMLDivElement>("20%");
  return (
    <div
      className="grid gap-4 grid-cols-3 max-desktop:grid-cols-2 max-tablet:grid-cols-1 group/section mt-14"
      data-in={arrived || undefined}
      ref={ref}
    >
      {cards.map((card, index) => (
        <FeatureCard index={index} key={card.id} {...card} />
      ))}
    </div>
  );
}
