// Browser side of the real backend: Supabase Auth for the session, /api/mp for everything else.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ChainCheck } from "./engine";
import type { ApiResult, MilePayDB, Session } from "./types";

export const DEMO_PASSWORD = "MilePay-Demo-2026"; // demo accounts only; public on purpose

let client: SupabaseClient | null = null;

/** One Supabase client. The session lives in localStorage so you stay signed in across tabs and reloads. */
export function supabase(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: true, autoRefreshToken: true, storage: window.localStorage, storageKey: "milepay-auth" },
    });
  }
  return client;
}

export async function accessToken(): Promise<string | null> {
  const { data } = await supabase().auth.getSession();
  return data.session?.access_token ?? null;
}

export interface ServerSnapshot {
  db: MilePayDB;
  session: Session | null;
  chain: ChainCheck;
  dbChain: { ok: boolean; count: number; brokenAt?: number } | null;
}

export interface ServerReply {
  result: ApiResult & { note?: string };
  snapshot?: ServerSnapshot;
}

export async function call(body: Record<string, unknown>): Promise<ServerReply> {
  const token = await accessToken();
  if (!token) return { result: { ok: false, status: 401, code: "no_session", note: "Sign in first" } as ApiResult };
  try {
    const r = await fetch("/api/mp", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    return (await r.json()) as ServerReply;
  } catch {
    return { result: { ok: false, status: 503, code: "offline", note: "Can't reach the server. Check your connection." } as ApiResult };
  }
}
