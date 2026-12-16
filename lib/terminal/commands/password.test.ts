import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { passwordCommand } from "./password";
import type { CommandContext, CommandResult } from "../types";

const ctx: CommandContext = { theme: "auto", commands: [passwordCommand] };

const SYMBOLS = "!@#$%^&*()_+-=[]{}|;:,.<>?";
const CORRECTION = "Use a whole number from 8 to 128, e.g. /password 24.";

function expectSecret(result: CommandResult): string {
  if (result.type !== "answer") {
    throw new Error(`Expected an answer, got ${result.type}`);
  }
  const block = result.output[0];
  if (!block || block.type !== "secret") {
    throw new Error(`Expected a secret block, got ${block?.type ?? "nothing"}`);
  }
  return block.secret;
}

async function expectFallback(args: string): Promise<string> {
  const result = await passwordCommand.run(args, ctx);
  if (result.type !== "answer" || result.output[0]?.type !== "error") {
    throw new Error("Expected an inline correction");
  }
  expect(result.output).toHaveLength(1);
  return result.output[0].text;
}

describe("password command", () => {
  it("answers a bare call with a 16-character secret plus the syntax hint", async () => {
    const result = await passwordCommand.run("", ctx);
    if (result.type !== "answer") {
      throw new Error(`Expected an answer, got ${result.type}`);
    }
    expect(result.output).toHaveLength(2);
    const secret = expectSecret(result);
    expect(secret).toHaveLength(16);
    expect(result.output[1]).toEqual({
      type: "text",
      text: "Try /password 24 or /help password.",
    });
  });

  it("treats whitespace-only args as a bare call", async () => {
    const result = await passwordCommand.run("   ", ctx);
    const secret = expectSecret(result);
    expect(secret).toHaveLength(16);
  });

  it("generates every character type", async () => {
    for (let i = 0; i < 3; i++) {
      const secret = expectSecret(await passwordCommand.run("", ctx));
      expect(secret).toMatch(/[A-Z]/);
      expect(secret).toMatch(/[a-z]/);
      expect(secret).toMatch(/[0-9]/);
      expect(secret.split("").some((ch) => SYMBOLS.includes(ch))).toBe(true);
    }
  });

  it("honours an explicit length", async () => {
    const secret = expectSecret(await passwordCommand.run("24", ctx));
    expect(secret).toHaveLength(24);
  });

  it("answers the explicit length without the hint", async () => {
    const result = await passwordCommand.run("24", ctx);
    if (result.type !== "answer") throw new Error("expected answer");
    expect(result.output).toHaveLength(1);
  });

  it("accepts the boundary lengths 8 and 128", async () => {
    expectSecret(await passwordCommand.run("8", ctx));
    const max = expectSecret(await passwordCommand.run("128", ctx));
    expect(max).toHaveLength(128);
  });

  it("falls back below the lower bound", async () => {
    expect(await expectFallback("7")).toBe(CORRECTION);
  });

  it("falls back above the upper bound", async () => {
    expect(await expectFallback("129")).toBe(CORRECTION);
    expect(await expectFallback("999")).toBe(CORRECTION);
  });

  it("falls back on non-numeric lengths without repeating the argument", async () => {
    expect(await expectFallback("invalid-sample-input")).toBe(CORRECTION);
  });

  it("falls back on non-integer lengths", async () => {
    expect(await expectFallback("24.5")).toBe(CORRECTION);
  });

  it("turns the legacy panel entry into an inline guide without generating", async () => {
    expect(passwordCommand.usage).toContain("/password --pin 6");
    expect(await passwordCommand.run(" open ", ctx)).toEqual({
      type: "answer",
      guide: "password",
      output: [{ type: "text", text: expect.stringContaining("/password --length 24") }],
    });
  });

  it("guides users to retry inline if secure generation throws", async () => {
    const random = vi.spyOn(crypto, "getRandomValues").mockImplementationOnce(() => {
      throw new Error("Fixture: secure random unavailable");
    });
    try {
      expect(await expectFallback("24")).toBe(
        "Generation failed. Run the command again.",
      );
      expect(expectSecret(await passwordCommand.run("24", ctx)).length).toBe(24);
    } finally {
      random.mockRestore();
    }
  });

  it.each([6, 7, 8, 24, 128])("supports explicit length %i and toggles", async (n) => {
    const flags = `--length ${n} --symbols --numbers`;
    const mixed = expectSecret(await passwordCommand.run(flags, ctx));
    expect(mixed.length).toBe(n);
    expect(/\d/.test(mixed) && /[^a-zA-Z0-9]/.test(mixed)).toBe(true);
    const plain = `--no-numbers --length ${n} --no-symbols`;
    expect(/^[a-zA-Z]+$/.test(expectSecret(await passwordCommand.run(plain, ctx)))).toBe(true);
  });

  it.each(["--pin 3", "--pin --length 12", "--pin"])("makes digits only for %s", async (args) => {
    const pin = expectSecret(await passwordCommand.run(args, ctx));
    expect(/^\d+$/.test(pin)).toBe(true);
    expect(pin.length).toBe(Number(args.match(/\d+/)?.[0] ?? 4));
  });

  it.each([
    "--length", "--length 5", "--length 129", "--length 8.5", "--length 12 8",
    "8 9", "1e2", "0x18", "--numbers --no-numbers", "--symbols --symbols",
    "--unknown", "--pin 2", "--pin 13", "--pin --words 3", "--pin --no-symbols",
    "--memorable --length 12", "--memorable --pin", "--words 2", "--words 16",
    "--words 5 --numbers", "--words", "--capitalize", "--help 24", "open 16",
  ])("rejects %s before requesting randomness", async (args) => {
    const random = vi.spyOn(crypto, "getRandomValues");
    try {
      expect((await expectFallback(args)).length).toBeGreaterThan(0);
      expect(random.mock.calls.length).toBe(0);
    } finally {
      random.mockRestore();
    }
  });

  describe("memorable", () => {
    beforeAll(() => vi.stubGlobal("window", { Uint8Array }));
    afterAll(() => vi.unstubAllGlobals());

    it.each(Array.from({ length: 13 }, (_, i) => i + 3))("honours %i words", async (count) => {
      const flags = `--memorable --words ${count} --capitalize`;
      const words = expectSecret(await passwordCommand.run(flags, ctx)).split("-");
      expect(words.length).toBe(count);
      expect(words.every((word) => /^[A-Z]/.test(word))).toBe(true);
      const lower = expectSecret(
        await passwordCommand.run(`--words ${count} --no-capitalize`, ctx),
      );
      expect(lower === lower.toLowerCase()).toBe(true);
    });
  });

  it("is registered with the /pw and /pass aliases", () => {
    expect(passwordCommand.name).toBe("password");
    expect(passwordCommand.aliases).toEqual(["pw", "pass"]);
    expect(passwordCommand.slug).toBe("password");
    expect(passwordCommand.status).toBe("live");
    expect(passwordCommand.category).toBe("Utilities");
  });
});
