import { describe, expect, it } from "vitest";

import { outputToLiveText } from "../live-text";
import { commandForSlug, promptSuggestions, runInput } from "../registry";
import { isCommandOnly } from "../types";

describe("/epoch", () => {
  it.each([
    "/epoch 1700000000123 --ms",
    "/epoch 1700000000.123 --s",
    "/epoch 1700000000123",
    "/epoch 2023-11-15T03:43:20.123+05:30",
  ])("shows four copyable values inline for %s", async (line) => {
    const result = await runInput(line, "foldout");
    if (result?.type !== "answer") throw new Error("Missing inline answer");
    expect(result.output).toMatchObject([
      { type: "text" },
      { type: "kv", entries: [
        { copyText: "2023-11-14T22:13:20.123Z" },
        { key: expect.stringMatching(/^Local · .+/), copyText: expect.stringContaining(".123") },
        { copyText: "1700000000.123" },
        { copyText: "1700000000123" },
      ] },
    ]);
    expect(outputToLiveText(result.output)).toContain("Unix seconds: 1700000000.123");
  });

  it("asks about ambiguous units and handles negative values in either flag order", async () => {
    expect(await runInput("/epoch -1", "auto")).toMatchObject({
      output: [{ type: "error", text: expect.stringMatching(/--s.*--ms/) }],
    });
    for (const args of ["-1 --ms", "--ms -1"]) {
      const result = await runInput(`/epoch ${args}`, "auto");
      if (result?.type !== "answer") throw new Error("Missing answer");
      expect(outputToLiveText(result.output)).toContain("1969-12-31T23:59:59.999Z");
    }
  });

  it.each([
    "--s", "1 --us", "1 --s --ms", "1 --s --s", "1 2 --ms", "2023-11-15T03:43:20",
    "2024-02-31T00:00:00Z", "2023-11-15T03:43:20Z --ms", "9999999999999999 --ms",
  ])("returns only an error for %s", async (args) => {
    expect(await runInput(`/epoch ${args}`, "auto")).toMatchObject({
      type: "answer", output: [{ type: "error" }],
    });
  });

  it("exposes runnable help, the inline route guide and flag completion", async () => {
    expect(isCommandOnly("epoch")).toBe(true);
    const usage = commandForSlug("epoch")?.usage;
    expect(usage).toHaveLength(3);
    expect(await runInput("/help epoch", "auto")).toMatchObject({
      output: [{ type: "kv" }, { type: "list", runnable: true, items: usage }],
    });
    expect(await runInput("/epoch open", "auto")).toMatchObject({ guide: "epoch" });
    expect(promptSuggestions("/ep")[0]?.input).toBe("/epoch");
    expect(promptSuggestions("/epoch -1 --m")[0]?.input).toBe("/epoch -1 --ms ");
  });
});
