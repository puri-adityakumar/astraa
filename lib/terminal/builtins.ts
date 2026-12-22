/**
 * Built-in commands: /help, /about, /clear, /theme, /tools, /legacy. Their results
 * are either pure output (/help, /theme list, errors) or BuiltinActions the
 * UI executes (clear the scrollback, open trays, switch scheme, switch flavour).
 */
import packageJson from "@/package.json";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { isTermTheme, TERM_THEMES, type TermTheme } from "./cookies";
import {
  BUILTIN_CATEGORY,
  buildCommandHelp,
  buildHelpOutput,
  findHelpTopic,
  webOnlyHelp,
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
  summary: "List commands and Web-only tools",
  usage: ["/help", "/help <command>", "/help JSON"],
  category: BUILTIN_CATEGORY,
  slug: null,
  status: "live",
  run(args: string, ctx: CommandContext): CommandResult {
    const topic = args.trim();
    if (topic === "") return { type: "answer", output: buildHelpOutput(ctx.commands) };
    const target = findHelpTopic(ctx.commands, topic);
    if (!target) {
      const webOnly = webOnlyHelp(topic);
      if (webOnly) return { type: "answer", output: [webOnly] };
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

const aboutCommand: TerminalCommand = {
  name: "about",
  aliases: [],
  summary: "Show Astraa’s version, creator and source code",
  usage: ["/about", "about"],
  category: BUILTIN_CATEGORY,
  slug: null,
  status: "live",
  run(): CommandResult {
    return {
      type: "answer",
      output: [
        {
          type: "text",
          text: "Astraa is a free, open-source toolkit for math, conversions and code editing.",
        },
        {
          type: "kv",
          entries: [
            { key: "Version", value: `v${packageJson.version}` },
            { key: "Creator", value: "Aditya Kumar Puri" },
            { key: "License", value: "MIT" },
            {
              key: "Source",
              value: "GitHub",
              href: GITHUB_REPO_URL,
            },
          ],
        },
      ],
    };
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
  summary: "Open themes or switch with /theme paper",
  usage: ["/theme", "/theme <name>", "/theme firecrawl", "/theme list", "/theme auto"],
  category: BUILTIN_CATEGORY,
  slug: null,
  status: "live",
  run(args: string, ctx: CommandContext): CommandResult {
    const requested = args.trim().toLowerCase();
    if (requested === "") {
      return { type: "builtin", action: { kind: "themes" } };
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
              `Unknown theme "${requested}". Try /theme paper or /theme to browse. ` +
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

const toolsCommand: TerminalCommand = {
  name: "tools",
  aliases: [],
  summary: "Browse Terminal tools",
  usage: ["/tools"],
  category: BUILTIN_CATEGORY,
  slug: null,
  status: "live",
  run(): CommandResult {
    return { type: "builtin", action: { kind: "tools" } };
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

/** Registered into the registry by default, in this order. */
export const BUILTIN_COMMANDS: readonly TerminalCommand[] = [
  helpCommand,
  aboutCommand,
  clearCommand,
  themeCommand,
  toolsCommand,
  legacyCommand,
];
