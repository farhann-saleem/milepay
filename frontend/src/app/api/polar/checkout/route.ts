import { createCheckout } from "@/lib/milepay/polar";
import { HttpError, verifyToken } from "@/lib/milepay/server-state";

export async function POST(req: Request) {
  try {
    const auth = await verifyToken(req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null);
    if (!process.env.POLAR_ACCESS_TOKEN || !process.env.POLAR_PRODUCT_ID) throw new HttpError(503, "Payments aren't set up yet");
    const origin = new URL(req.url).origin;
    const url = await createCheckout({ email: auth.email, userId: auth.id, successUrl: `${origin}/dashboard?upgraded=1` });
    return Response.json({ ok: true, url });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 502;
    return Response.json({ ok: false, note: e instanceof Error ? e.message : "Checkout failed" }, { status });
  }
}
