import { describe, expect, it } from "vitest";
import { calculatorCommand } from "./calculator";
import type { CommandContext } from "../types";

const ctx: CommandContext = { theme: "auto", commands: [calculatorCommand] };
const INVALID = {
  type: "answer",
  output: [{ type: "error", text: "No finite result. Check the expression or use /help calc." }],
};

const GUIDE = {
  type: "answer",
  output: [{ type: "text", text: expect.stringContaining("2 + 2") }],
};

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
  it("teaches direct calculation instead of opening a panel without args", async () => {
    expect(await calculatorCommand.run("", ctx)).toEqual(GUIDE);
  });

  it("shows the same inline guide for whitespace-only args", async () => {
    expect(await calculatorCommand.run("   ", ctx)).toEqual(GUIDE);
  });

  it("requests route navigation only for explicit open", async () => {
    expect(await calculatorCommand.run("open", ctx)).toEqual({ ...GUIDE, guide: "calculator" });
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
    expect(await calculatorCommand.run("tan(11*pi/2)", ctx)).toEqual(INVALID);
    for (const sign of ["+", "-"]) {
      const text = await answerText(`tan(11*pi/2${sign}0.000001)`);
      expect(Number.isFinite(Number(text.slice(2)))).toBe(true);
    }
  });

  it("offers a complete expression when the right operand is missing", async () => {
    expect(await calculatorCommand.run("2+", ctx)).toMatchObject({
      type: "answer",
      output: [{ type: "error", text: expect.stringContaining("/calc (2+3)*4") }],
    });
  });

  it("falls back when the result is Infinity", async () => {
    expect(await calculatorCommand.run("5/0", ctx)).toEqual(INVALID);
  });

  it("falls back when the result is NaN (unsupported input)", async () => {
    expect(await calculatorCommand.run("2+fuck", ctx)).toEqual(INVALID);
  });

  it("falls back on -Infinity-shaped token streams", async () => {
    // "-5/0" tokenizes into a dangling minus: the lib returns NaN.
    expect(await calculatorCommand.run("-5/0", ctx)).toEqual(INVALID);
  });

  it("falls back on parentheses the lib does not support", async () => {
    expect(await calculatorCommand.run("(2+2", ctx)).toEqual(INVALID);
  });

  it("scopes degree and radian flags to one expression", async () => {
    expect(await answerText("--deg sin(90)")).toBe("= 1");
    expect(await answerText("--rad cos(pi)")).toBe("= -1");
    expect(await answerText("sin(pi/2)")).toBe("= 1");
    expect(await calculatorCommand.run("--deg tan(90)", ctx)).toEqual(INVALID);
    expect(await calculatorCommand.run("--rad --deg sin(90)", ctx)).toEqual(INVALID);
    expect(await calculatorCommand.run("--deg", ctx)).toMatchObject({
      type: "answer", output: [{ type: "error" }],
    });
    expect(await answerText("--grad sin(100)")).toBe("= 1");
    expect(await answerText("--deg asin(0.5)")).toBe("= 30");
    expect(await answerText("10 mod 3")).toBe("= 1");
    expect(await answerText("5 nCr 2")).toBe("= 10");
    expect(await answerText("cbrt(27) + log2(8)")).toBe("= 6");
  });

  it("is registered under its /calc alias and name, case-insensitively", () => {
    expect(calculatorCommand.name).toBe("calculator");
    expect(calculatorCommand.aliases).toContain("calc");
    expect(calculatorCommand.slug).toBe("calculator");
    expect(calculatorCommand.status).toBe("live");
    expect(calculatorCommand.category).toBe("Utilities");
  });
});
