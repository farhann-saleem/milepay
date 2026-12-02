"use client";

// "Clients and freelancers, from wherever they already are.": where MilePay's users come from.
// The heading reveals once the hub below scrolls 30% into view.
import { useArrived } from "@/lib/motion";
import { AppsHeader, reveal } from "./Header";
import { Integrations } from "./Integrations";

export function Apps() {
  const [ref, arrived] = useArrived<HTMLDivElement>();
  return (
    <section id="community"
      aria-label="Where users come from"
      className="page-measure section-y group/section grid gap-14 max-desktop:gap-10 max-tablet:gap-8"
      data-in={arrived || undefined}
    >
      <AppsHeader />
      <div className={reveal} ref={ref} style={{ "--i": 3 } as React.CSSProperties}>
        <Integrations />
      </div>
    </section>
  );
}
