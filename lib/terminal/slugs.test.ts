import { describe, expect, it } from "vitest";
import { TERMINAL_TOOL_SLUGS, isTerminalToolSlug } from "@/lib/terminal/slugs";

describe("terminal tool slugs", () => {
  it("registers the milestone slugs in order", () => {
    expect([...TERMINAL_TOOL_SLUGS]).toEqual([
      "calculator",
      "units",
      "base64",
      "hash",
      "regex",
      "json",
      "password",
      "currency",
      "text",
      "sql",
      "epoch",
    ]);
  });

  it("accepts a slug in the list", () => {
    expect(isTerminalToolSlug("calculator")).toBe(true);
    expect(isTerminalToolSlug("units")).toBe(true);
    expect(isTerminalToolSlug("base64")).toBe(true);
    expect(isTerminalToolSlug("hash")).toBe(true);
    expect(isTerminalToolSlug("regex")).toBe(true);
    expect(isTerminalToolSlug("json")).toBe(true);
    expect(isTerminalToolSlug("password")).toBe(true);
    expect(isTerminalToolSlug("currency")).toBe(true);
    expect(isTerminalToolSlug("text")).toBe(true);
    expect(isTerminalToolSlug("sql")).toBe(true);
    expect(isTerminalToolSlug("epoch")).toBe(true);
  });

  it.each(["image", "markdown", "snippet-generator", "music"])(
    "keeps %s out of Terminal routes and history",
    (slug) => {
      expect(isTerminalToolSlug(slug)).toBe(false);
      expect(TERMINAL_TOOL_SLUGS).not.toContain(slug);
    },
  );

  it("rejects unknown, empty and casing-drifted slugs", () => {
    expect(isTerminalToolSlug("nope")).toBe(false);
    expect(isTerminalToolSlug("")).toBe(false);
    expect(isTerminalToolSlug("Calculator")).toBe(false);
    expect(isTerminalToolSlug("calculator/")).toBe(false);
    expect(isTerminalToolSlug("config")).toBe(false);
    expect(isTerminalToolSlug("settings")).toBe(false);
  });
});
