import type { Metadata } from "next";
import { ClientsView } from "./ClientsView";

export const metadata: Metadata = { title: "Clients" };

/** /clients (freelancer): every client with totals. */
export default function Page() {
  return <ClientsView />;
}
