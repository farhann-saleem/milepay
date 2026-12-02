import type { Metadata } from "next";
import { DashboardView } from "./DashboardView";

export const metadata: Metadata = { title: "Dashboard" };

/** /dashboard: role-aware overview in unfair.so's layout (OverviewView). */
export default function DashboardPage() {
  return <DashboardView />;
}
