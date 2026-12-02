import { handle, HttpError, verifyToken, type Op } from "@/lib/milepay/server-state";

const OPS = new Set(["state", "signup", "api", "profile", "draft", "complete", "inboxRead", "demoInvite", "reset"]);

export async function POST(req: Request) {
  try {
    const auth = await verifyToken(req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null);
    const body = (await req.json().catch(() => null)) as Op | null;
    if (!body || !OPS.has(body.op)) throw new HttpError(400, "Unknown operation");
    const out = await handle(auth, body);
    return Response.json(out, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    const note = e instanceof HttpError ? e.message : "Server error";
    if (!(e instanceof HttpError)) console.error(e);
    return Response.json({ result: { ok: false, status, code: "server", note } }, { status });
  }
}
