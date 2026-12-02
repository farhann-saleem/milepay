import type { Metadata } from "next";
import { ClientOnboarding } from "./ClientOnboarding";

export const metadata: Metadata = { title: "Set up your client account" };

/** /onboarding/client: 3 steps (company, invitation, first milestone). See ClientOnboarding.tsx. */
export default function ClientOnboardingPage() {
  return <ClientOnboarding />;
}
