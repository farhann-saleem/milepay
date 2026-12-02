import type { Metadata } from "next";
import { SignInView } from "./SignInView";

export const metadata: Metadata = { title: "Sign in" };

/** /signin: email sign-in plus the demo accounts, grouped by role. Static shell, client form. */
export default function SignInPage() {
  return <SignInView />;
}
