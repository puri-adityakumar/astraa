import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/presence/route";

const { getRedis } = vi.hoisted(() => ({ getRedis: vi.fn() }));
vi.mock("@/lib/redis", () => ({ getRedis }));

function checkIn(site = "same-origin", length = "0") {
  return new NextRequest("https://astraa.test/api/presence", {
    method: "POST",
    headers: {
      "Sec-Fetch-Site": site,
      "X-Astraa-Presence": "1",
      "Content-Length": length,
    },
  });
}

beforeEach(() => {
  getRedis.mockReset();
});

describe("presence endpoint", () => {
  it("ignores cross-site requests and unexpected payloads before contacting Redis", async () => {
    expect((await POST(checkIn("cross-site"))).status).toBe(403);
    expect((await POST(checkIn("same-origin", "20"))).status).toBe(403);
    expect(getRedis).not.toHaveBeenCalled();
  });

  it("never invents counts or sets an identifier without working storage", async () => {
    getRedis.mockReturnValueOnce(null).mockReturnValueOnce({
      eval: vi.fn().mockRejectedValue(new Error("unavailable")),
    });
    for (const status of [204, 503]) {
      const response = await POST(checkIn());
      expect(response.status).toBe(status);
      expect(response.headers.has("set-cookie")).toBe(false);
      expect(await response.text()).toBe("");
    }
  });

  it("only returns aggregate counts with an endpoint-scoped private cookie", async () => {
    getRedis.mockReturnValue({ eval: vi.fn().mockResolvedValue([8, 3]) });
    const response = await POST(checkIn());
    expect(await response.json()).toEqual({ today: 8, active: 3 });
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.cookies.get("astraa_presence")).toMatchObject({
      path: "/api/presence",
      httpOnly: true,
      secure: true,
      sameSite: "strict",
    });
  });
});
