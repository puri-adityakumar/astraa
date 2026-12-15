import { describe, expect, it } from "vitest";
import {
  JSON_COMMANDS,
  jsonCommandHelp,
  parseJsonCommand,
  type JsonCommand,
} from "./commands";

function okCommand(input: string): JsonCommand {
  const result = parseJsonCommand(input);
  if (result.kind !== "ok") {
    throw new Error(`expected parseJsonCommand("${input}") to be ok`);
  }
  return result.command;
}

describe("parseJsonCommand", () => {
  it("parses a bare command with args", () => {
    expect(parseJsonCommand("conv yaml")).toEqual({
      kind: "ok",
      command: { name: "conv", args: ["yaml"], raw: "conv yaml" },
    });
  });

  it("returns empty for blank or sigil-only input", () => {
    expect(parseJsonCommand("")).toEqual({ kind: "empty" });
    expect(parseJsonCommand("   ")).toEqual({ kind: "empty" });
    expect(parseJsonCommand("$")).toEqual({ kind: "empty" });
  });

  it("returns unknown with a suggestion for a near miss", () => {
    expect(parseJsonCommand("fm")).toEqual({
      kind: "unknown",
      input: "fm",
      suggestion: "fmt",
    });
    expect(parseJsonCommand("zzz")).toEqual({
      kind: "unknown",
      input: "zzz",
      suggestion: null,
    });
  });

  it("strips a leading $ sigil and is case-insensitive", () => {
    expect(parseJsonCommand("$FMT")).toEqual({
      kind: "ok",
      command: { name: "fmt", args: [], raw: "FMT" },
    });
    expect(okCommand("$  Sort").name).toBe("sort");
  });

  it("resolves every alias to its canonical command", () => {
    const cases: readonly [string, string][] = [
      ["format", "fmt"],
      ["minify", "min"],
      ["check", "validate"],
      ["sortkeys", "sort"],
      ["dl", "download"],
      ["save", "download"],
      ["open", "upload"],
      ["cls", "clear"],
      ["?", "help"],
      ["generate", "gen"],
      ["convert", "conv"],
    ];
    for (const [input, name] of cases) {
      expect(okCommand(input).name, `alias ${input}`).toBe(name);
    }
  });

  it("normalizes gen and conv args to store format ids", () => {
    expect(okCommand("GEN TS").args).toEqual(["typescript"]);
    expect(okCommand("gen zod").args).toEqual(["zod"]);
    expect(okCommand("gen schema").args).toEqual(["json-schema"]);
    expect(okCommand("CONV MD").args).toEqual(["markdown"]);
    expect(okCommand("conv yml").args).toEqual(["yaml"]);
  });

  it("keeps unknown args and extra tokens verbatim", () => {
    expect(okCommand("conv xml").args).toEqual(["xml"]);
    expect(okCommand("clear confirm").args).toEqual(["confirm"]);
    expect(okCommand("gen ts extra").args).toEqual(["typescript", "extra"]);
  });

  it("covers every command name the help lists", () => {
    for (const command of JSON_COMMANDS) {
      const parsed = parseJsonCommand(command.usage.split(" ")[0] ?? "");
      expect(parsed.kind, command.name).toBe("ok");
    }
  });
});

describe("jsonCommandHelp", () => {
  it("lists every command name and summary", () => {
    const help = jsonCommandHelp();
    for (const command of JSON_COMMANDS) {
      expect(help).toContain(command.name);
      expect(help).toContain(command.usage);
      expect(help).toContain(command.summary);
    }
  });

  it("aligns rows on a shared summary column", () => {
    const rows = jsonCommandHelp().split("\n");
    expect(rows).toHaveLength(JSON_COMMANDS.length);
    const width = Math.max(...JSON_COMMANDS.map((command) => command.usage.length));
    JSON_COMMANDS.forEach((command, index) => {
      const row = rows[index] ?? "";
      expect(row.slice(0, width), command.name).toBe(command.usage.padEnd(width));
      expect(row.slice(width + 2), command.name).toBe(command.summary);
    });
  });
});
