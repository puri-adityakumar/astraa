import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";

import { GET } from "@/app/api/stats/route";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("shares GitHub requests and serves only cached repository stats", async () => {
  const fetchStats = vi.fn()
    .mockResolvedValueOnce(Response.json({ stargazers_count: 30 }))
    .mockResolvedValueOnce(Response.json([{ type: "User", login: "test", id: 1 }]));
  vi.stubGlobal("fetch", fetchStats);
  const request = new NextRequest("https://astraa.test/api/stats");
  const responses = await Promise.all([GET(request), GET(request)]);
  for (const response of [...responses, await GET(request)]) {
    expect(await response.json()).toEqual({
      stars: 30,
      contributors: 1,
      faces: [{ id: 1, login: "test" }],
    });
  }
  expect(fetchStats).toHaveBeenCalledTimes(2);
});
