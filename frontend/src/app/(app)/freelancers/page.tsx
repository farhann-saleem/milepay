import type { Metadata } from "next";
import { FreelancersView } from "./FreelancersView";

export const metadata: Metadata = { title: "Freelancers" };

/** /freelancers (client): everyone you hire, with totals. */
export default function Page() {
  return <FreelancersView />;
}
