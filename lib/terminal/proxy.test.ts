import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "@/proxy";
import { TERMINAL_TOOL_SLUGS, WEB_ONLY_TOOLS } from "./slugs";

const ORIGIN = "https://www.astraa.tech";

function route(path: string, preference?: string): Response {
  const headers = new Headers();
  if (preference !== undefined) headers.set("Cookie", `astraa_flavour=${preference}`);
  const response = proxy(new NextRequest(ORIGIN + path, { headers }));
  expect(response.headers.has("set-cookie")).toBe(false);
  return response;
}

describe("interface routing", () => {
  it.each(["/", "/tools", ...TERMINAL_TOOL_SLUGS.map((slug) => `/tools/${slug}`)])(
    "only rewrites %s for a saved Terminal choice",
    (path) => {
      for (const preference of [undefined, "", "legacy", "invalid", "Terminal", "terminal"]) {
        const response = route(`${path}?source=link`, preference);
        expect(response.headers.get("cache-control")).toContain("private");
        expect(response.headers.get("location")).toBeNull();
        if (preference === "terminal") {
          const suffix = path === "/" ? "" : path;
          expect(response.headers.get("x-middleware-rewrite"))
            .toBe(`${ORIGIN}/terminal${suffix}?source=link`);
        } else {
          expect(response.headers.get("x-middleware-next")).toBe("1");
        }
      }
    },
  );

  it.each([
    ...WEB_ONLY_TOOLS.map(({ slug }) => `/tools/${slug}`),
    "/arcade", "/arcade/snake", "/explore", "/privacy", "/tools/unknown", "/api/stats",
  ])("leaves %s and its cache policy alone", (path) => {
    const response = route(path, "terminal");
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.has("cache-control")).toBe(false);
  });

  it.each(["", "/tools", "/tools/regex"])("canonicalizes /terminal%s without switching", (path) => {
    for (const preference of [undefined, "legacy", "terminal"]) {
      const response = route(`/terminal${path}?source=link`, preference);
      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toBe(`${ORIGIN}${path || "/"}?source=link`);
    }
  });
});
