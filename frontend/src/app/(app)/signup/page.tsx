import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/app/shell/AuthGate";
import { SignUpView } from "./SignUpView";

export const metadata: Metadata = { title: "Create your account" };

/**
 * /signup?role=client|freelancer[&invite=c123&email=…]. The view reads the search params with
 * useSearchParams, so it sits in Suspense (the static shell stays prerendered).
 */
export default function SignUpPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SignUpView />
    </Suspense>
  );
}
