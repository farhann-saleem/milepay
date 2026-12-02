import type { Metadata } from "next";
import { MilestonesView } from "./MilestonesView";

export const metadata: Metadata = { title: "Milestones" };

/** /milestones: every milestone on your contracts, filterable, in unfair.so's table. */
export default function MilestonesPage() {
  return <MilestonesView />;
}
