// The logged-in product shell (no marketing nav/footer).
// - AppShell picks the frame from the path: the minimal top bar on /signin, /signup and
//   onboarding; unfair.so's sidebar frame on every signed-in page.
// - AuthGate redirects signed-out users to /signin and unfinished accounts to onboarding.
// Both read the pathname, which is unknown at prerender time on dynamic routes
// (/clients/[id]…), so they sit in a <Suspense> with a same-shape fallback: the static shell
// stays prerendered and nothing user-specific is rendered on the server.
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AppShell, AppShellFallback } from "@/components/app/kit/AppShell";
import { AuthGate } from "@/components/app/shell/AuthGate";
import "./app-shell.css";

export const metadata: Metadata = {
  title: { template: "%s · MilePay", default: "MilePay" },
  description: "Milestone escrow and tax ledger for freelancers. Demo data: no real money moves.",
  robots: { index: false },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <AppShell>
        <AuthGate>{children}</AuthGate>
      </AppShell>
    </Suspense>
  );
}
