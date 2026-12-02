import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/app/shell/AuthGate";
import { ClientView } from "./ClientView";

export const metadata: Metadata = { title: "Client" };

/** Navigations between /clients/[id] pages must show their skeleton instantly (validated in dev). */
export const instant = true;

/**
 * /clients/[id] (freelancer): a client's profile with a timeline.
 * The id is only known at request time (data lives in the browser), so the params promise is
 * passed down and unwrapped inside Suspense; the rest of the route stays in the static shell.
 */
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ClientView params={params} />
    </Suspense>
  );
}
