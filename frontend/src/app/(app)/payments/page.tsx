import type { Metadata } from "next";
import { PaymentsView } from "./PaymentsView";

export const metadata: Metadata = { title: "Payments" };

/** /payments (client): money locked in escrow and released. */
export default function Page() {
  return <PaymentsView />;
}
