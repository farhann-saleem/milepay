// Server only. MilePay's own subscription (MilePay Pro) through Polar. Polar never touches escrow
// money: milestones are funded in the ledger, as the brief requires. This is our SaaS revenue.
import { createHmac, timingSafeEqual } from "node:crypto";

const SANDBOX = (process.env.POLAR_SERVER || "sandbox") !== "production";
export const POLAR_API = SANDBOX ? "https://sandbox-api.polar.sh/v1" : "https://api.polar.sh/v1";

export async function createCheckout(opts: { email: string; userId: string; successUrl: string }) {
  const r = await fetch(`${POLAR_API}/checkouts/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      products: [process.env.POLAR_PRODUCT_ID],
      // Demo accounts use reserved .example addresses, which Polar rejects: the payer types theirs instead.
      ...(/\.example$/i.test(opts.email) ? {} : { customer_email: opts.email }),
      external_customer_id: opts.userId,
      metadata: { milepay_email: opts.email },
      success_url: opts.successUrl,
    }),
    cache: "no-store",
  });
  const body = (await r.json().catch(() => ({}))) as { url?: string; detail?: unknown };
  if (!r.ok || !body.url) throw new Error(typeof body.detail === "string" ? body.detail : `Polar ${r.status}`);
  return body.url;
}

/** Standard Webhooks signature check (what Polar uses): HMAC-SHA256 over "id.timestamp.body". */
export function verifyWebhook(raw: string, headers: Headers): boolean {
  const secret = process.env.POLAR_WEBHOOK_SECRET || "";
  const id = headers.get("webhook-id"), ts = headers.get("webhook-timestamp"), sig = headers.get("webhook-signature");
  if (!secret || !id || !ts || !sig) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false; // replay window: 5 minutes
  // Polar's SDK base64-encodes the raw secret string to make the key; accept the whsec_ form too.
  const keys = [Buffer.from(secret, "utf8")];
  if (secret.startsWith("whsec_")) keys.push(Buffer.from(secret.slice(6), "base64"));
  const signed = `${id}.${ts}.${raw}`;
  const given = sig.split(" ").map((s) => s.split(",")[1]).filter(Boolean) as string[];
  return keys.some((key) => {
    const expected = Buffer.from(createHmac("sha256", key).update(signed).digest("base64"));
    return given.some((g) => {
      const b = Buffer.from(g);
      return b.length === expected.length && timingSafeEqual(b, expected);
    });
  });
}
