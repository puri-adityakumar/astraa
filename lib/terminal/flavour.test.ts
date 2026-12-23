import { describe, expect, it } from "vitest";
import {
  isTerminalCapablePath,
  terminalRewritePath,
} from "@/lib/terminal/flavour";

describe("terminalRewritePath", () => {
  it.each([
    ["/", "/terminal"],
    ["/tools", "/terminal/tools"],
    ["/tools/", "/terminal/tools"],
  ])("maps the home and tools index %s to %s", (path, expected) => {
    expect(terminalRewritePath(path)).toBe(expected);
  });

  it("maps a registered tool slug to its terminal route", () => {
    expect(terminalRewritePath("/tools/calculator")).toBe(
      "/terminal/tools/calculator",
    );
    expect(terminalRewritePath("/tools/units")).toBe("/terminal/tools/units");
    expect(terminalRewritePath("/tools/base64")).toBe("/terminal/tools/base64");
    expect(terminalRewritePath("/tools/hash")).toBe("/terminal/tools/hash");
    expect(terminalRewritePath("/tools/regex")).toBe("/terminal/tools/regex");
    expect(terminalRewritePath("/tools/json")).toBe("/terminal/tools/json");
    expect(terminalRewritePath("/tools/password")).toBe(
      "/terminal/tools/password",
    );
    expect(terminalRewritePath("/tools/currency")).toBe("/terminal/tools/currency");
    expect(terminalRewritePath("/tools/text")).toBe("/terminal/tools/text");
    expect(terminalRewritePath("/tools/sql")).toBe("/terminal/tools/sql");
  });

  it("maps a registered tool slug with a trailing slash", () => {
    expect(terminalRewritePath("/tools/calculator/")).toBe(
      "/terminal/tools/calculator",
    );
  });

  it("returns null for an unregistered or unknown slug", () => {
    expect(terminalRewritePath("/tools/nope")).toBeNull();
  });

  it("returns null for always-legacy routes and near misses", () => {
    expect(terminalRewritePath("/explore")).toBeNull();
    expect(terminalRewritePath("/changelog")).toBeNull();
    expect(terminalRewritePath("/privacy")).toBeNull();
    expect(terminalRewritePath("/tool")).toBeNull();
    expect(terminalRewritePath("/toolsfoo")).toBeNull();
  });

  it("agrees with isTerminalCapablePath on every path it accepts", () => {
    const paths = [
      "/",
      "/tools",
      "/tools/",
      "/tools/calculator",
      "/tools/calculator/",
      "/tools/units",
      "/tools/hash",
      "/tools/nope",
      "/explore",
      "/contribute",
      "/privacy",
      "/games",
      "/games/chess",
      "/arcade",
      "/arcade/snake",
      "/tool",
      "/toolsfoo",
      "/tools/ Calculator",
    ];
    for (const path of paths) {
      expect(terminalRewritePath(path) !== null, path).toBe(
        isTerminalCapablePath(path),
      );
    }
  });
});

describe("isTerminalCapablePath", () => {
  it.each(["/", "/tools", "/tools/"])("accepts the home and tools index %s", (path) => {
    expect(isTerminalCapablePath(path)).toBe(true);
  });

  it("accepts a registered tool slug", () => {
    expect(isTerminalCapablePath("/tools/calculator")).toBe(true);
  });

  it("accepts a registered tool slug with a trailing slash", () => {
    expect(isTerminalCapablePath("/tools/calculator/")).toBe(true);
  });

  it("accepts the milestone-4 tool slugs", () => {
    expect(isTerminalCapablePath("/tools/sql")).toBe(true);
  });

  it.each(["image", "markdown", "snippet-generator", "music"])(
    "leaves the Web-only tool %s on its Web page",
    (slug) => {
      for (const path of [`/tools/${slug}`, `/tools/${slug}/`]) {
        expect(terminalRewritePath(path)).toBeNull();
        expect(isTerminalCapablePath(path)).toBe(false);
      }
    },
  );

  it("rejects an unknown tool slug", () => {
    expect(isTerminalCapablePath("/tools/nope")).toBe(false);
  });

  it.each([
    "/explore", "/contribute", "/privacy", "/games", "/games/chess", "/arcade", "/arcade/snake",
  ])(
    "rejects the always-legacy route %s",
    (path) => {
      expect(isTerminalCapablePath(path)).toBe(false);
    },
  );

  it.each(["/tool", "/toolsfoo", "/tools/ Calculator"])(
    "rejects the near-miss path %s",
    (path) => {
      expect(isTerminalCapablePath(path)).toBe(false);
    },
  );
});
