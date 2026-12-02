import { verifyWebhook } from "@/lib/milepay/polar";
import { setPlan } from "@/lib/milepay/server-state";

// Polar calls this after a payment. Unsigned or forged calls are rejected before anything changes.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers)) return new Response("invalid signature", { status: 403 });
  const evt = JSON.parse(raw) as { type: string; data: Record<string, any> };
  const d = evt.data ?? {};
  const email: string | undefined = d.customer?.email || d.customer_email || d.metadata?.milepay_email || d.user?.email;
  if (email && ["order.paid", "subscription.active", "subscription.created", "checkout.updated"].includes(evt.type)) {
    if (evt.type !== "checkout.updated" || d.status === "succeeded") await setPlan(String(email).toLowerCase(), "pro", evt.type);
  }
  if (email && ["subscription.revoked", "subscription.canceled"].includes(evt.type)) await setPlan(String(email).toLowerCase(), "free", evt.type);
  return new Response("ok", { status: 202 });
}
