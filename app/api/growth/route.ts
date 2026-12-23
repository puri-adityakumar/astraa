import { getCache } from "@vercel/functions";

import { scoreStore } from "@/lib/games/score-store";
import { localRequestLimit } from "@/lib/rate-limit";
import { REFRESH_MS, visitorSnapshot, type VisitorSnapshot } from "@/lib/web/growth";

const allow = localRequestLimit(30);
const headers = { "Cache-Control": "no-store" };
let local: { slot: number; result: Promise<VisitorSnapshot | null> } | undefined;

async function load(url: string, slot: number): Promise<VisitorSnapshot | null> {
  const key = `growth:v1:${slot}`;
  const cache = getCache();
  const hit = await cache.get(key).catch(() => undefined);
  if (hit != null) return visitorSnapshot(hit, Date.now());

  let snapshot = null;
  try {
    const sql = scoreStore(url);
    const [row] = await sql`SELECT payload FROM growth.snapshot WHERE singleton`;
    snapshot = visitorSnapshot(row?.payload, Date.now());
  } catch {
    snapshot = null;
  }
  await cache.set(key, snapshot ?? false, { ttl: REFRESH_MS / 1000 }).catch(() => {});
  return snapshot;
}

export async function GET(request: Request): Promise<Response> {
  const { VERCEL, VERCEL_ENV, ARCADE_DATABASE_URL: url } = process.env;
  if (!url || VERCEL_ENV === "preview" || (VERCEL === "1" && VERCEL_ENV !== "production")) {
    return new Response(null, { status: 204, headers });
  }
  if (!allow(request)) {
    return new Response(null, { status: 429, headers: { ...headers, "Retry-After": "60" } });
  }
  const slot = Math.floor(Date.now() / REFRESH_MS);
  if (local?.slot !== slot) {
    local = { slot, result: load(url, slot).catch(() => null) };
  }
  return Response.json(visitorSnapshot(await local.result, Date.now()), { headers });
}
