/**
 * Built-in commands: /help, /clear, /config, /theme, /legacy. Their results
 * are either pure output (/help, /theme list, errors) or BuiltinActions the
 * UI executes (clear the scrollback, switch the scheme, switch flavour).
 */
import { isTermTheme, TERM_THEMES, type TermTheme } from "./cookies";
import { parseConfigArgs } from "./config";
import {
  BUILTIN_CATEGORY,
  buildCommandHelp,
  buildHelpOutput,
  findHelpTopic,
} from "./help";
import { SCHEMES } from "./themes";
import type { CommandContext, CommandResult, OutputBlock, TerminalCommand } from "./types";

/** The scheme list with the active preference marked. */
export function buildThemeList(active: TermTheme): OutputBlock {
  const entries = [
    ...SCHEMES.map((scheme) => ({
      key: scheme.id,
      value: scheme.kind === "dark" ? "dark" : "light",
    })),
    {
      key: "auto",
      value: "follows the system setting (mocha in dark mode, latte in light mode)",
    },
  ];
  return {
    type: "kv",
    entries: entries.map((entry) => ({
      key: entry.key === active ? `${entry.key} — active` : entry.key,
      value: entry.value,
    })),
  };
}

const helpCommand: TerminalCommand = {
  name: "help",
  aliases: [],
  summary: "List every command with usage",
  usage: ["/help", "/help <command>"],
  category: BUILTIN_CATEGORY,
  slug: null,
  status: "live",
  run(args: string, ctx: CommandContext): CommandResult {
    const topic = args.trim();
    if (topic === "") return { type: "answer", output: buildHelpOutput(ctx.commands) };
    const target = findHelpTopic(ctx.commands, topic);
    if (!target) {
      return {
        type: "answer",
        output: [
          { type: "error", text: `No help for "/${topic}". Type /help to see all commands.` },
        ],
      };
    }
    return { type: "answer", output: buildCommandHelp(target) };
  },
};

const clearCommand: TerminalCommand = {
  name: "clear",
  aliases: [],
  summary: "Clear the screen",
  usage: ["/clear"],
  category: BUILTIN_CATEGORY,
  slug: null,
  status: "live",
  run(): CommandResult {
    return { type: "builtin", action: { kind: "clear" } };
  },
};

const themeCommand: TerminalCommand = {
  name: "theme",
  aliases: [],
  summary: "Preview flavours or switch with /theme paper",
  usage: ["/theme", "/theme <name>", "/theme firecrawl", "/theme list", "/theme auto"],
  category: BUILTIN_CATEGORY,
  slug: null,
  status: "live",
  run(args: string, ctx: CommandContext): CommandResult {
    const requested = args.trim().toLowerCase();
    if (requested === "") {
      return { type: "builtin", action: { kind: "config" } };
    }
    if (requested === "list") {
      return { type: "answer", output: [buildThemeList(ctx.theme)] };
    }
    if (!isTermTheme(requested)) {
      return {
        type: "answer",
        output: [
          {
            type: "error",
            text:
              `Unknown theme "${requested}". Try /theme paper or /theme to preview. ` +
              `Valid schemes: ${TERM_THEMES.join(", ")}.`,
          },
        ],
      };
    }
    return {
      type: "builtin",
      action: { kind: "theme", theme: requested },
      output: [{ type: "text", text: `Theme set to ${requested}.` }],
    };
  },
};

const legacyCommand: TerminalCommand = {
  name: "legacy",
  aliases: [],
  summary: "Switch to Web",
  usage: ["/legacy"],
  category: BUILTIN_CATEGORY,
  slug: null,
  status: "live",
  run(): CommandResult {
    return { type: "builtin", action: { kind: "legacy" } };
  },
};

const configCommand: TerminalCommand = {
  name: "config",
  aliases: ["settings"],
  summary: "Change theme and interface settings",
  usage: ["/config", "/config theme <name>", "/config interface web", "/config interface legacy"],
  category: BUILTIN_CATEGORY,
  slug: null,
  status: "live",
  run(args: string, ctx: CommandContext): CommandResult | Promise<CommandResult> {
    const request = parseConfigArgs(args);
    switch (request.kind) {
      case "open":
        return {
          type: "builtin",
          action: { kind: "config" },
          output: [{ type: "text", text: "Opening settings." }],
        };
      case "theme":
        return themeCommand.run(request.name, ctx);
      case "legacy":
        return legacyCommand.run("", ctx);
      case "invalid":
        return {
          type: "answer",
          output: [
            {
              type: "error",
              text:
                "Use /config, /config theme <name> or /config interface web. " +
                "/config interface legacy and /config legacy also work.",
            },
          ],
        };
    }
  },
};

/** Registered into the registry by default, in this order. */
export const BUILTIN_COMMANDS: readonly TerminalCommand[] = [
  helpCommand,
  clearCommand,
  configCommand,
  themeCommand,
  legacyCommand,
];
