import { describe, expect, it } from "vitest";
import { unitsCommand } from "./units";
import type { CommandContext } from "../types";

const ctx: CommandContext = { theme: "auto", commands: [unitsCommand] };

async function answerText(args: string): Promise<string> {
  const result = await unitsCommand.run(args, ctx);
  if (result.type !== "answer") {
    throw new Error(`Expected an answer for "${args}", got ${result.type}`);
  }
  return result.output
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("\n");
}

describe("units command", () => {
  it.each(["", "   "])("shows inline help for %j", async (input) => {
    const help = await answerText(input);
    expect(help).toContain("/units 10 km to mi");
    expect(help).toContain("/units --open");
  });

  it("opens the workspace only on the standalone flag", async () => {
    expect(await unitsCommand.run(" --open  ", ctx)).toEqual({ type: "open", slug: "units" });
    expect(await unitsCommand.run("--open data", ctx)).toMatchObject({ type: "answer" });
  });

  it("answers a length conversion km to mi", async () => {
    expect(await answerText("10 km to mi")).toBe("10 km = 6.2137 mi");
  });

  it("answers a temperature conversion with the offset formula", async () => {
    expect(await answerText("100 c to f")).toBe("100 °C = 212 °F");
  });

  it.each(["1e308", "-1e308"])("answers a representable extreme for %s °F", async (input) => {
    const amount = Number(input);
    const text = await answerText(`${input} f to c`);
    const converted = Number(text.split(" = ")[1]?.split(" ")[0]);
    expect(converted / amount).toBeCloseTo(5 / 9, 14);
  });

  it.each(["1e308 c to f", "1e309 f to c", "1e308 km to mm"])(
    "shows an inline correction instead of an infinite result for %s",
    async (input) => {
      const result = await unitsCommand.run(input, ctx);
      expect(result).toEqual({
        type: "answer",
        output: [{
          type: "error",
          text: "Outside the supported number range. Try another amount or unit.",
        }],
      });
    },
  );

  it("does not round a small nonzero result to zero", async () => {
    expect(await answerText("1 nm to m")).toBe("1 nm = 1e-9 m");
  });

  it("accepts the full temperature unit names case-insensitively", async () => {
    expect(await answerText("100 celsius to fahrenheit")).toBe("100 °C = 212 °F");
  });

  it("accepts the temperature symbols", async () => {
    expect(await answerText("100 °C to °F")).toBe("100 °C = 212 °F");
  });

  it("answers kelvin to celsius", async () => {
    expect(await answerText("0 k to c")).toBe("0 K = -273.15 °C");
  });

  it("answers a same-scale conversion exactly", async () => {
    expect(await answerText("1 km to m")).toBe("1 km = 1000 m");
  });

  it("matches unit tokens case-insensitively", async () => {
    expect(await answerText("5 KM to Mi")).toBe("5 km = 3.1069 mi");
  });

  it("accepts common plural names", async () => {
    expect(await answerText("10 kilometers to miles")).toBe("10 km = 6.2137 mi");
  });

  it("answers a mass conversion", async () => {
    expect(await answerText("2 lb to oz")).toBe("2 lb = 32 oz");
  });

  it.each([
    ["KiB", 1024],
    ["MiB", 1048576],
    ["GiB", 1073741824],
    ["TiB", 1099511627776],
    ["KB", 1000],
    ["MB", 1000000],
    ["GB", 1000000000],
    ["TB", 1000000000000],
  ])("reports exact %s byte counts in both directions", async (symbol, count) => {
    expect(await answerText(`1 ${symbol} to B`)).toBe(`1 ${symbol} = ${count} B`);
    expect(await answerText(`${count} B to ${symbol}`)).toBe(`${count} B = 1 ${symbol}`);
  });

  it("answers a same-unit request", async () => {
    expect(await answerText("3 km to km")).toBe("3 km = 3 km");
  });

  it.each([
    ["10 km to zorp", "Unknown unit"],
    ["10 kg to m", "same category"],
    ["ten km to mi", "numeric amount"],
    ["10 km mi", "source unit"],
    ["10 km to", "target unit"],
    ["10 km to mi please", "target unit"],
  ])("answers %j with a correction and an example", async (input, reason) => {
    expect(await unitsCommand.run(input, ctx)).toMatchObject({
      type: "answer",
      output: [{ type: "error", text: expect.stringContaining(reason) }],
    });
    expect(JSON.stringify(await unitsCommand.run(input, ctx))).toContain("/units 10 km to mi");
  });

  it("is registered under its /unit and /convert aliases", () => {
    expect(unitsCommand.name).toBe("units");
    expect(unitsCommand.aliases).toEqual(["unit", "convert"]);
    expect(unitsCommand.slug).toBe("units");
    expect(unitsCommand.status).toBe("live");
    expect(unitsCommand.category).toBe("Utilities");
  });
});
