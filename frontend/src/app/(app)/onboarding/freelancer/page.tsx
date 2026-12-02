import type { Metadata } from "next";
import { FreelancerOnboarding } from "./FreelancerOnboarding";

export const metadata: Metadata = { title: "Set up your freelancer account" };

/** /onboarding/freelancer: 4 steps (you, tax, first contract, invite). See FreelancerOnboarding.tsx. */
export default function FreelancerOnboardingPage() {
  return <FreelancerOnboarding />;
}
