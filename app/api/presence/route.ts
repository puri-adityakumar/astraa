import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { recordVisit } from "@/lib/presence/server";
import { localRequestLimit } from "@/lib/rate-limit";
import { getRedis } from "@/lib/redis";

const COOKIE = "astraa_presence";
const allow = localRequestLimit(30);
const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (
    request.headers.get("x-astraa-presence") !== "1" ||
    request.headers.get("sec-fetch-site") !== "same-origin" ||
    Number(request.headers.get("content-length")) !== 0 ||
    request.headers.has("transfer-encoding")
  ) {
    return new NextResponse(null, { status: 403, headers });
  }
  const redis = getRedis();
  if (!redis) return new NextResponse(null, { status: 204, headers });
  if (!allow(request)) return new NextResponse(null, { status: 429, headers });
  try {
    const cookie = request.cookies.get(COOKIE)?.value;
    const visit = await recordVisit(redis, cookie);
    const response = NextResponse.json(visit.counts, { headers });
    if (visit.cookie !== cookie) {
      response.cookies.set(COOKIE, visit.cookie, {
        httpOnly: true,
        sameSite: "strict",
        secure: request.nextUrl.protocol === "https:",
        path: "/api/presence",
        expires: visit.expires,
      });
    }
    return response;
  } catch {
    return new NextResponse(null, { status: 503, headers });
  }
}
