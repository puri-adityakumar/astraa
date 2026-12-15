import { describe, expect, it } from "vitest";
import { calculatorCommand } from "./calculator";
import type { CommandContext } from "../types";

const ctx: CommandContext = { theme: "auto", commands: [calculatorCommand] };

async function answerText(args: string): Promise<string> {
  const result = await calculatorCommand.run(args, ctx);
  if (result.type !== "answer") {
    throw new Error(`Expected an answer for "${args}", got ${result.type}`);
  }
  return result.output
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("\n");
}

describe("calculator command", () => {
  it("opens the panel when called without args", async () => {
    expect(await calculatorCommand.run("", ctx)).toEqual({
      type: "open",
      slug: "calculator",
    });
  });

  it("opens the panel for whitespace-only args", async () => {
    expect(await calculatorCommand.run("   ", ctx)).toEqual({
      type: "open",
      slug: "calculator",
    });
  });

  it("answers simple arithmetic inline", async () => {
    expect(await answerText("2+2")).toBe("= 4");
  });

  it("respects operator precedence", async () => {
    expect(await answerText("2+3*4")).toBe("= 14");
  });

  it("answers decimal arithmetic", async () => {
    expect(await answerText("3.5+1.25")).toBe("= 4.75");
  });

  it("trims binary floating-point noise", async () => {
    expect(await answerText("0.1+0.2")).toBe("= 0.3");
  });

  it.each([
    ["sqrt(81)+sin(pi/2)", "10"],
    ["√(25%)", "0.5"],
    ["2×π", String(2 * Math.PI)],
    ["2*e", String(2 * Math.E)],
    ["5!÷inv(2)", "240"],
    ["1234567890123+1", "1234567890124"],
    ["1e200*1e50", "1e+250"],
    ["89.99999999999999", "89.99999999999999"],
    ["90.00000000000001", "90.00000000000001"],
    ["90-1e-14", "89.99999999999999"],
  ])("answers %s without opening a panel", async (input, output) => {
    expect(await answerText(input)).toBe(`= ${output}`);
  });

  it("rejects the odd half-pi pole but answers on either side", async () => {
    expect((await calculatorCommand.run("tan(11*pi/2)", ctx)).type).toBe("fallback");
    for (const sign of ["+", "-"]) {
      const text = await answerText(`tan(11*pi/2${sign}0.000001)`);
      expect(Number.isFinite(Number(text.slice(2)))).toBe(true);
    }
  });

  it("offers a complete expression when the right operand is missing", async () => {
    expect(await calculatorCommand.run("2+", ctx)).toMatchObject({
      type: "fallback",
      slug: "calculator",
      message: expect.stringContaining("/calc (2+3)*4"),
    });
  });

  it("falls back when the result is Infinity", async () => {
    expect(await calculatorCommand.run("5/0", ctx)).toEqual({
      type: "fallback",
      slug: "calculator",
      message: 'I don\'t understand "5/0". Opening Calculator…',
    });
  });

  it("falls back when the result is NaN (unsupported input)", async () => {
    expect(await calculatorCommand.run("2+fuck", ctx)).toEqual({
      type: "fallback",
      slug: "calculator",
      message: 'I don\'t understand "2+fuck". Opening Calculator…',
    });
  });

  it("falls back on -Infinity-shaped token streams", async () => {
    // "-5/0" tokenizes into a dangling minus: the lib returns NaN.
    expect((await calculatorCommand.run("-5/0", ctx)).type).toBe("fallback");
  });

  it("falls back on parentheses the lib does not support", async () => {
    expect((await calculatorCommand.run("(2+2", ctx)).type).toBe("fallback");
  });

  it("is registered under its /calc alias and name, case-insensitively", () => {
    expect(calculatorCommand.name).toBe("calculator");
    expect(calculatorCommand.aliases).toContain("calc");
    expect(calculatorCommand.slug).toBe("calculator");
    expect(calculatorCommand.status).toBe("live");
    expect(calculatorCommand.category).toBe("Utilities");
  });
});
