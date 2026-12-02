import type { Metadata } from "next";
import { ArchitectureView } from "./ArchitectureView";

export const metadata: Metadata = {
  title: "Stack & API flow",
  description: "How MilePay is built and how every request is checked before it touches the money. Live request feed from the demo engine.",
};

/**
 * /architecture: the hackathon's required "Stack & API flow" view. Public (readable signed in
 * or out, see PUBLIC_PATHS). Static shell; the live parts read the browser store after hydration.
 */
export default function Page() {
  return <ArchitectureView />;
}
