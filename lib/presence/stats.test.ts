import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";

import { GET } from "@/app/api/stats/route";

const get = vi.hoisted(() => vi.fn());
vi.mock("@/lib/redis", () => ({
  getRedis: () => ({ get }),
  REDIS_KEYS: { VISITOR_COUNT: "total" },
}));
vi.mock("@/lib/rate-limit", () => ({
  createRateLimiter: () => async () => ({ success: true }),
  localRequestLimit: () => () => true,
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps GitHub stats when the cached Redis total is malformed", async () => {
  get.mockResolvedValue("invalid");
  const fetchStats = vi.fn()
    .mockResolvedValueOnce(Response.json({ stargazers_count: 30 }))
    .mockResolvedValueOnce(Response.json([{ type: "User", login: "test", id: 1 }]));
  vi.stubGlobal("fetch", fetchStats);
  const request = new NextRequest("https://astraa.test/api/stats");
  for (const response of await Promise.all([GET(request), GET(request)])) {
    expect(await response.json()).toMatchObject({ visitors: null, stars: 30, contributors: 1 });
  }
  expect(get).toHaveBeenCalledTimes(1);
  expect(fetchStats).toHaveBeenCalledTimes(2);
});
