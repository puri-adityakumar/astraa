import { describe, expect, it } from "vitest";
import { base64Command } from "./base64";
import type { CommandContext } from "../types";

const ctx: CommandContext = { theme: "auto", commands: [base64Command] };

async function answerCode(args: string): Promise<string> {
  const result = await base64Command.run(args, ctx);
  if (result.type !== "answer") {
    throw new Error(`Expected an answer for "${args}", got ${result.type}`);
  }
  return result.output
    .map((block) => (block.type === "code" ? block.code : ""))
    .join("\n");
}

describe("base64 command", () => {
  it.each(["", "   "])("shows inline usage for %j", async (input) => {
    expect(await base64Command.run(input, ctx)).toMatchObject({
      type: "answer",
      output: [
        { type: "text", text: expect.stringContaining("/base64 decode aGVsbG8=") },
        { type: "text", text: expect.stringContaining("/base64 --open") },
      ],
    });
  });

  it("opens the workspace only on the standalone flag", async () => {
    expect(await base64Command.run(" --open  ", ctx)).toEqual({
      type: "open",
      slug: "base64",
    });
    expect(await answerCode("open")).toBe("b3Blbg==");
    expect(await answerCode("encode --open")).toBe(Buffer.from("--open").toString("base64"));
    expect(await answerCode("--open text")).toBe(Buffer.from("--open text").toString("base64"));
  });

  it("encodes the whole args by default", async () => {
    expect(await answerCode("hello")).toBe("aGVsbG8=");
  });

  it("encodes after an explicit encode keyword", async () => {
    expect(await answerCode("encode hello")).toBe("aGVsbG8=");
  });

  it("encodes non-ASCII text as UTF-8 bytes", async () => {
    expect(await answerCode("héllo")).toBe("aMOpbGxv");
  });

  it("encodes inner spacing verbatim after the keyword", async () => {
    expect(await answerCode("encode a  b")).toBe(
      await answerCode("a  b"),
    );
  });

  it("decodes valid base64 with the decode keyword", async () => {
    expect(await answerCode("decode aGVsbG8=")).toBe("hello");
  });

  it("decodes valid base64 with the -d keyword", async () => {
    expect(await answerCode("-d aGVsbG8=")).toBe("hello");
  });

  it("round-trips UTF-8 text through decode", async () => {
    expect(await answerCode("decode aMOpbGxv")).toBe("héllo");
  });

  it("accepts the decode keyword in any case", async () => {
    expect(await answerCode("Decode aGVsbG8=")).toBe("hello");
    expect(await answerCode("DECODE aGVsbG8=")).toBe("hello");
  });

  it("accepts the -d keyword in any case", async () => {
    expect(await answerCode("-D aGVsbG8=")).toBe("hello");
  });

  it("accepts the encode keyword in any case", async () => {
    expect(await answerCode("ENCODE hello")).toBe("aGVsbG8=");
  });

  it("keeps the payload case-sensitive after a keyword", async () => {
    expect(await answerCode("encode HeLLo")).toBe("SGVMTG8=");
  });

  it("treats a lone keyword token as the keyword in any case", async () => {
    const result = await base64Command.run("dEcOdE", ctx);
    expect(result).toMatchObject({
      type: "answer", output: [{ type: "error", text: expect.stringContaining("Add Base64") }],
    });
  });

  it.each([
    ["decode a!!!", "standard Base64 characters", "/base64 decode aGVsbG8="],
    ["decode aGVsbG", "padding", "/base64 decode aGVsbG8="],
    ["encode", "Add text to encode", "/base64 encode hello"],
    ["decode", "Add Base64 to decode", "/base64 decode aGVsbG8="],
    ["-d", "Add Base64 to decode", "/base64 decode aGVsbG8="],
  ])("shows a specific inline correction for %j", async (input, reason, example) => {
    expect(await base64Command.run(input, ctx)).toMatchObject({
      type: "answer",
      output: [{ type: "error", text: expect.stringContaining(reason) }],
    });
    expect(JSON.stringify(await base64Command.run(input, ctx))).toContain(example);
  });

  it("is registered under its /b64 alias", () => {
    expect(base64Command.name).toBe("base64");
    expect(base64Command.aliases).toEqual(["b64"]);
    expect(base64Command.slug).toBe("base64");
    expect(base64Command.status).toBe("live");
    expect(base64Command.category).toBe("Developer Tools");
  });
});
