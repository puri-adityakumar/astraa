import { describe, expect, it, vi } from "vitest";
import { historyEntryFor } from "@/lib/terminal/history";
import {
  closestCommand,
  closestCommandIn,
  commandForSlug,
  getCommands,
  promptSuggestions,
  register,
  resolveCommand,
  resolveCommandIn,
  runInput,
  suggest,
  suggestIn,
} from "@/lib/terminal/registry";
import type { CommandContext, TerminalCommand } from "@/lib/terminal/types";

function fixtureCommand(overrides: Partial<TerminalCommand> = {}): TerminalCommand {
  return {
    name: "fixture",
    aliases: ["fix"],
    summary: "Fixture command",
    usage: ["/fixture 1"],
    category: "Utilities",
    slug: "calculator",
    status: "live",
    run: () => ({ type: "answer", output: [{ type: "text", text: "fixture" }] }),
    ...overrides,
  };
}

describe("registry list", () => {
  it("starts with the built-ins plus registered tool commands in a stable order", () => {
    expect(getCommands().map((c) => c.name)).toEqual([
      "help",
      "clear",
      "config",
      "theme",
      "legacy",
      "calculator",
      "units",
      "base64",
      "hash",
      "regex",
      "json",
      "password",
      "currency",
      "text",
      "image",
      "markdown",
      "snippet",
      "music",
      "sql",
      "browser",
    ]);
  });

  it("register() adds a command and the disposer removes it", () => {
    const undo = register(fixtureCommand());
    try {
      expect(getCommands().map((c) => c.name)).toContain("fixture");
    } finally {
      undo();
    }
    expect(getCommands().map((c) => c.name)).not.toContain("fixture");
  });
});

describe("resolveCommand", () => {
  it("resolves built-ins by exact name", () => {
    expect(resolveCommand("help")?.name).toBe("help");
    expect(resolveCommand("clear")?.name).toBe("clear");
    expect(resolveCommand("config")?.name).toBe("config");
    expect(resolveCommand("SETTINGS")?.name).toBe("config");
  });

  it("resolves names case-insensitively", () => {
    expect(resolveCommand("HELP")?.name).toBe("help");
    expect(resolveCommand("Help")?.name).toBe("help");
  });

  it("resolves the registered calculator command and alias case-insensitively", () => {
    expect(resolveCommand("CALC")?.name).toBe("calculator");
    expect(resolveCommand("Calculator")?.name).toBe("calculator");
  });

  it("resolves fixture aliases case-insensitively once registered", () => {
    const undo = register(fixtureCommand());
    try {
      expect(resolveCommand("FIXTURE")?.name).toBe("fixture");
      expect(resolveCommand("Fix")?.name).toBe("fixture");
    } finally {
      undo();
    }
  });

  it("returns undefined for unknown names", () => {
    expect(resolveCommand("nope")).toBeUndefined();
    expect(resolveCommand("")).toBeUndefined();
  });

  it("resolveCommandIn works on a provided list", () => {
    const list = [fixtureCommand()];
    expect(resolveCommandIn(list, "FIXTURE")?.name).toBe("fixture");
    expect(resolveCommandIn([], "help")).toBeUndefined();
  });
});

describe("commandForSlug", () => {
  it("finds live commands by their tool slug", () => {
    expect(commandForSlug("calculator")?.name).toBe("calculator");
    expect(commandForSlug("image")?.name).toBe("image");
    expect(commandForSlug("snippet-generator")?.name).toBe("snippet");
  });

  it("registers Lofi as live with inline help and both workspace spellings", async () => {
    expect(commandForSlug("music")?.status).toBe("live");
    expect(resolveCommand("lofi")).toBe(commandForSlug("music"));
    expect(await runInput("/music", "mocha")).toMatchObject({ type: "answer" });
    expect(await runInput("/music open", "mocha")).toMatchObject({ type: "open", slug: "music" });
    expect(await runInput("/lofi --open", "mocha")).toMatchObject({ type: "open", slug: "music" });
  });

  it("registers SQL as live with usage and explicit editor entry", async () => {
    expect(commandForSlug("sql")?.status).toBe("live");
    expect(await runInput("/sql", "mocha")).toMatchObject({ type: "answer" });
    expect(await runInput("/sql --open", "mocha")).toMatchObject({ type: "open", slug: "sql" });
  });

  it("returns undefined for slugs without a command", () => {
    expect(commandForSlug("nope" as never)).toBeUndefined();
  });
});

describe("suggest", () => {
  it("suggests every command for an empty prefix", () => {
    expect(suggest("")).toHaveLength(getCommands().length);
    expect(suggest("/")).toHaveLength(getCommands().length);
  });

  it("filters by name and alias prefix, case-insensitively, tolerating a leading slash", () => {
    expect(suggest("th").map((c) => c.name)).toEqual(["theme"]);
    expect(suggest("/th").map((c) => c.name)).toEqual(["theme"]);
    expect(suggest("TH").map((c) => c.name)).toEqual(["theme"]);
    expect(suggest("/con").map((c) => c.name)).toEqual(["config", "units"]);
    expect(suggest("/SET").map((c) => c.name)).toEqual(["config"]);
  });

  it("matches alias prefixes once registered", () => {
    const fixture = fixtureCommand({ name: "unitron", aliases: ["convfix"], slug: "calculator" });
    const undo = register(fixture);
    try {
      expect(suggest("convf").map((c) => c.name)).toEqual(["unitron"]);
      expect(suggest("unitr").map((c) => c.name)).toEqual(["unitron"]);
      expect(suggest("con").map((c) => c.name)).toContain("units");
    } finally {
      undo();
    }
  });

  it("suggestIn returns [] when nothing matches", () => {
    expect(suggestIn(getCommands(), "zzz")).toEqual([]);
  });
});

describe("closestCommand", () => {
  it("suggests the registered calculator for the typo 'calculater'", () => {
    expect(closestCommand("calculater")?.name).toBe("calculator");
    expect(closestCommand("CALCULATER")?.name).toBe("calculator");
  });

  it("suggests built-ins for close typos", () => {
    expect(closestCommand("hlep")?.name).toBe("help");
    expect(closestCommand("clea")?.name).toBe("clear");
  });

  it("returns undefined beyond edit distance 2", () => {
    expect(closestCommand("zzzz")).toBeUndefined();
    expect(closestCommand("xxxxxxxxxx")).toBeUndefined();
  });

  it("does not suggest a command for an empty name", () => {
    expect(closestCommand("")).toBeUndefined();
    expect(closestCommandIn(getCommands(), "")).toBeUndefined();
  });

  it("closestCommandIn works on a provided list", () => {
    const list = [fixtureCommand()];
    expect(closestCommandIn(list, "fixure")?.name).toBe("fixture");
    expect(closestCommandIn([], "fixure")).toBeUndefined();
  });
});

describe("runInput", () => {
  it.each([
    ["2 + 2", "4"], ["(-2)^2", "4"], ["-.5 × 4", "-2"], ["Ans^2", "9"],
    ["ans + Ans", "-6"], ["1e2 + π - pi", "100"], ["√(81) + sin(pi/2)", "10"],
    ["5! ÷ inv(2)", "240"], ["25% + 0.25", "0.5"],
  ])("evaluates %s directly in the normal prompt", async (input, expected) => {
    expect(await runInput(input, "auto", -3)).toEqual({
      type: "answer", value: Number(expected), output: [{ type: "text", text: expected }],
    });
  });

  it.each(["2+", "1/0", "sin(1", "tan(pi/2)", "1e999"])(
    "rejects invalid arithmetic %s without panel intent or updating Ans", async (input) => {
      expect(await runInput(input, "auto", 8)).toEqual({
        type: "answer",
        output: [{
          type: "error",
          text: expect.stringContaining(input === "2+" ? "/calc (2+3)*4" : "/help calc"),
        }],
      });
    },
  );

  it.each(["hello 2", "2 + cats", "sinister(2)", "alert(2)", "2;3", "sin", "x=1", "?"])(
    "keeps non-math input %s on the original guidance path", async (input) => {
      expect(await runInput(input, "auto")).toEqual(await runInput("hello", "auto"));
    },
  );

  it("provides text-only help instead of executing or opening either tool", async () => {
    for (const [topic, hint] of [["pw", "--no-symbols"], ["calc", "--deg"]] as const) {
      const help = await runInput(`/help ${topic}`, "auto");
      expect(help).toEqual(await runInput(`/${topic} --help`, "auto"));
      expect(help?.type === "answer" && help.output.every((b) => b.type === "text")).toBe(true);
      expect(JSON.stringify(help)).toContain(hint);
    }
  });

  it.each(["/calc", "/calculator", " /CaLc  "])(
    "displays %s inline without navigation intent", async (input) => {
      expect(await runInput(input, "auto")).toEqual({
        type: "answer", output: [{ type: "text", text: expect.stringContaining("2 + 2") }],
      });
    },
  );

  it.each(["sin(", "SIN  (", "sqrt(", "√(", "abs(inv("])(
    "recognizes the unfinished function %s as arithmetic", async (input) => {
      expect(await runInput(input, "auto")).toEqual({
        type: "answer",
        output: [{ type: "error", text: expect.stringContaining("Incomplete expression") }],
      });
    },
  );

  it.each(["sin", "sin (this)", "alert(", "new Date(", "cosmetics(", "sin(() => 7)"])(
    "does not treat %s as arithmetic", async (input) => {
      expect(await runInput(input, "auto")).toEqual(await runInput("hello", "auto"));
    },
  );

  it("is a no-op for empty and whitespace input", async () => {
    expect(await runInput("", "mocha")).toBeNull();
    expect(await runInput("   ", "mocha")).toBeNull();
    expect(await runInput("\t\n", "mocha")).toBeNull();
  });

  it("answers non-slash input with the exact guidance message", async () => {
    const result = await runInput("hello", "mocha");
    expect(result).toEqual({
      type: "answer",
      output: [{ type: "error", text: 'Commands start with "/". Type /help to see all commands.' }],
    });
  });

  it("reports unknown commands with the hint and no did-you-mean when far", async () => {
    const result = await runInput("/zzzz", "mocha");
    expect(result).toEqual({
      type: "answer",
      output: [
        { type: "error", text: 'Unknown command "/zzzz".' },
        { type: "text", text: "Type /help to see all commands." },
      ],
    });
  });

  it("adds a did-you-mean when a registered command is close", async () => {
    const result = await runInput("/calculater", "mocha");
    expect(result).toEqual({
      type: "answer",
      output: [
        { type: "error", text: 'Unknown command "/calculater".' },
        { type: "text", text: "Did you mean /calculator?" },
        { type: "text", text: "Type /help to see all commands." },
      ],
    });
  });

  it("runs a resolved command with trimmed args and the context", async () => {
    let seenArgs = "";
    let seenCtx: CommandContext | undefined;
    const undo = register(
      fixtureCommand({
        run: (args, runCtx) => {
          seenArgs = args;
          seenCtx = runCtx;
          return { type: "answer", output: [] };
        },
      }),
    );
    try {
      const result = await runInput("/fixture   2 + 2", "dracula");
      expect(result).toEqual({ type: "answer", output: [] });
      expect(seenArgs).toBe("2 + 2");
      expect(seenCtx?.theme).toBe("dracula");
      expect(seenCtx?.commands).toBe(getCommands());
    } finally {
      undo();
    }
  });

  it.each(["regex", "RE"])("dispatches and recalls the /%s suffix verbatim", async (name) => {
    const command = resolveCommand(name);
    expect(command?.name).toBe("regex");
    if (!command) throw new Error(`Missing command ${name}`);
    const run = vi.spyOn(command, "run").mockResolvedValue({ type: "answer", output: [] });
    try {
      const raw = `  /${name} \t /X $/ X \t\u00a0`;
      expect(await runInput(raw, "mocha")).toEqual({ type: "answer", output: [] });
      expect(await runInput(historyEntryFor(raw), "mocha")).toEqual({
        type: "answer",
        output: [],
      });
      expect(run.mock.calls.map(([args]) => args)).toEqual(["/X $/ X \t\u00a0", "/X $/ X \t\u00a0"]);
    } finally {
      run.mockRestore();
    }
  });

  it("returns the builtin action for /clear and /legacy", async () => {
    expect(await runInput("/clear", "mocha")).toEqual({
      type: "builtin",
      action: { kind: "clear" },
    });
    expect(await runInput("/legacy", "mocha")).toEqual({
      type: "builtin",
      action: { kind: "legacy" },
    });
  });

  it.each(["/config", "/settings", " /SeTtInGs \t "])(
    "opens settings through the registered command %j",
    async (input) => {
      expect(await runInput(input, "mocha")).toEqual({
        type: "builtin",
        action: { kind: "config" },
        output: [{ type: "text", text: "Opening settings." }],
      });
    },
  );

  it("runs config subcommands through its alias", async () => {
    expect(await runInput("/settings theme LATTE", "mocha")).toEqual(
      await runInput("/theme latte", "mocha"),
    );
    expect(await runInput("/config interface legacy", "mocha")).toEqual(
      await runInput("/legacy", "mocha"),
    );
  });

  it("never throws when a command throws synchronously", async () => {
    const undo = register(
      fixtureCommand({
        name: "explode",
        aliases: [],
        slug: null,
        run: () => {
          throw new Error("boom");
        },
      }),
    );
    try {
      const result = await runInput("/explode", "mocha");
      expect(result?.type).toBe("answer");
      expect(result).toEqual({
        type: "answer",
        output: [
          { type: "error", text: "/explode failed to run. Type /help to see all commands." },
        ],
      });
    } finally {
      undo();
    }
  });

  it("never throws when a command rejects asynchronously", async () => {
    const undo = register(
      fixtureCommand({
        name: "explode",
        aliases: [],
        slug: null,
        run: () => Promise.reject(new Error("boom")),
      }),
    );
    try {
      const result = await runInput("/explode", "mocha");
      expect(result?.type).toBe("answer");
    } finally {
      undo();
    }
  });

  it("never throws on pathological input", async () => {
    const weird = "/ / / /";
    const result = await runInput(weird, "mocha");
    expect(result?.type).toBe("answer");
    expect(await runInput("/", "mocha")).toEqual({
      type: "answer",
      output: [
        { type: "error", text: 'Unknown command "/".' },
        { type: "text", text: "Type /help to see all commands." },
      ],
    });
  });
});

describe("prompt completion", () => {
  it("keeps aliases and earlier flags when completing the last token", () => {
    expect(promptSuggestions("/PW --length 24 --sy").map((s) => s.input))
      .toEqual(["/PW --length 24 --symbols "]);
    expect(promptSuggestions("/calc --d")[0]?.input).toBe("/calc --deg ");
    expect(promptSuggestions("/pw")[0]?.input).toBe("/password");
  });

  it("filters duplicate and incompatible flags, without capturing unrelated inputs", () => {
    expect(promptSuggestions("/pw --pin --").map((s) => s.name)).toEqual(["--length"]);
    expect(promptSuggestions("/pw --words 15 --").map((s) => s.name))
      .toEqual(["--capitalize", "--no-capitalize"]);
    expect(promptSuggestions("/pw --numbers --no-n")).toEqual([]);
    expect(promptSuggestions("/calc --rad --")).toEqual([]);
    expect(promptSuggestions("/re /x/ --")).toEqual([]);
    expect(promptSuggestions("/web --")).toEqual([]);
    expect(promptSuggestions("2 -")).toEqual([]);
  });
});
