// Dev only: the product tour's five dashboard scene versions, one under another, each looping.
import { DashboardCompare } from "@/components/sections/ProductTour/dashboard/Compare";

// Dev tool: render on request.
export const instant = false;

export default function DashboardScenesPreview() {
  return (
    <main className="pt-24">
      <div className="hp relative overflow-x-clip bg-hp-page font-sans text-hp-ink antialiased">
        <DashboardCompare />
      </div>
    </main>
  );
}
