import type { Metadata } from "next";
import { LedgerView } from "./LedgerView";

export const metadata: Metadata = { title: "Ledger" };

/** /ledger (freelancer): released milestones with server-calculated tax. */
export default function Page() {
  return <LedgerView />;
}
