import type { Metadata } from "next";
import { InboxView } from "./InboxView";

export const metadata: Metadata = { title: "Inbox" };

/** /inbox: notifications and activity. */
export default function Page() {
  return <InboxView />;
}
