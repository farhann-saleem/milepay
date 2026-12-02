import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/app/shell/AuthGate";
import { MilestoneView } from "./MilestoneView";

export const metadata: Metadata = { title: "Milestone" };

/** Navigations between /milestones/[id] pages must show their skeleton instantly (validated in dev). */
export const instant = true;

/**
 * /milestones/[id]: stepper, protected preview, actions, revisions, tax, hash-chained log.
 * The id is only known at request time (data lives in the browser), so the params promise is
 * passed down and unwrapped inside Suspense; the rest of the route stays in the static shell.
 */
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MilestoneView params={params} />
    </Suspense>
  );
}
