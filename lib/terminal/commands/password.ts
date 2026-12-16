import {
  generateMemorablePassword,
  generatePassword,
  generatePin,
  MAX_MEMORABLE_WORDS,
} from "@/lib/password/password-utils";
import { buildCommandHelp } from "../help";
import type { CommandResult, OutputBlock, TerminalCommand } from "../types";

const FLAGS = [
  { name: "--length", summary: "6–128 chars" },
  { name: "--symbols", summary: "Include symbols" },
  { name: "--no-symbols", summary: "Exclude symbols" },
  { name: "--numbers", summary: "Include digits" },
  { name: "--no-numbers", summary: "Exclude digits" },
  { name: "--pin", summary: "PIN · 3–12 digits" },
  { name: "--memorable", summary: "Passphrase" },
  { name: "--words", summary: `Passphrase · 3–${MAX_MEMORABLE_WORDS} words` },
  { name: "--capitalize", summary: "Capitalize words" },
  { name: "--no-capitalize", summary: "Lowercase words" },
  { name: "--help", summary: "Show examples" },
];

type Options =
  | { mode: "random"; count: number; numbers: boolean; symbols: boolean }
  | { mode: "pin"; count: number }
  | { mode: "memorable"; count: number; capitalize: boolean };

const LENGTH_ERROR = "Use a whole number from 8 to 128, e.g. /password 24.";
const USAGE_ERROR = "Check the flags. Try /password --length 24 or /help password.";

function parseOptions(input: string): Options | string {
  if (input.length > 160) return USAGE_ERROR;
  const tokens = input ? input.split(/\s+/) : [];
  const flags = new Map<string, boolean>();
  let size: number | undefined;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (/^\d{1,3}$/.test(token)) {
      if (size !== undefined) return USAGE_ERROR;
      size = Number(token);
      continue;
    }
    if (!FLAGS.some(({ name }) => name === token) || token === "--help") {
      return tokens.length === 1 && !token.startsWith("-") ? LENGTH_ERROR : USAGE_ERROR;
    }
    const key = token.replace(/^--(no-)?/, "");
    if (flags.has(key)) return USAGE_ERROR;
    flags.set(key, !token.startsWith("--no-"));
    if (key === "words" || key === "length") {
      const next = tokens[++i] ?? "";
      if (size !== undefined || !/^\d{1,3}$/.test(next)) return USAGE_ERROR;
      size = Number(next);
    }
  }

  const memorable = flags.has("memorable") || flags.has("words");
  const random = flags.has("symbols") || flags.has("numbers");
  if (flags.has("pin")) {
    if (memorable || random || flags.has("capitalize")) return USAGE_ERROR;
    const count = size ?? 4;
    return count >= 3 && count <= 12
      ? { mode: "pin", count }
      : "Use 3–12 digits, e.g. /password --pin 6.";
  }
  if (memorable) {
    if (random || flags.has("length")) return USAGE_ERROR;
    const count = size ?? 5;
    return count >= 3 && count <= MAX_MEMORABLE_WORDS
      ? { mode: "memorable", count, capitalize: flags.get("capitalize") ?? true }
      : `Use 3–${MAX_MEMORABLE_WORDS} words, e.g. /password --words 5.`;
  }
  if (flags.has("capitalize")) return "Use --capitalize or --no-capitalize with --words 5.";
  const count = size ?? 16;
  if (flags.has("length")) {
    if (count < 6 || count > 128) return "Use --length 6–128, e.g. /password --length 24.";
  } else if (count < 8 || count > 128) {
    return LENGTH_ERROR;
  }
  return {
    mode: "random",
    count,
    symbols: flags.get("symbols") ?? true,
    numbers: flags.get("numbers") ?? true,
  };
}

function passwordFlags(args: string): typeof FLAGS {
  const matching = FLAGS.filter(({ name }) => {
    if (name === "--help") return !args;
    if (name === "--memorable" && args.includes("--words")) return false;
    const example = name === "--length" ? " 8" : name === "--words" ? " 5" : "";
    return typeof parseOptions(`${args} ${name}${example}`.trim()) !== "string";
  });
  return args.includes("--pin")
    ? matching.map((flag) => ({ ...flag, summary: "3–12 digits" }))
    : matching;
}

export function passwordRecall(args: string): string {
  if (args.toLowerCase() === "open") return "/password open";
  if (typeof parseOptions(args) === "string") return "/help password";
  return args.includes("--") ? `/password ${args.split(/\s+/).join(" ")}` : "/password";
}

function failure(text: string): CommandResult {
  return { type: "answer", output: [{ type: "error", text }] };
}

export const passwordCommand: TerminalCommand = {
  name: "password",
  aliases: ["pw", "pass"],
  summary: "Masked password, PIN or passphrase",
  usage: [
    "/password 24",
    "/password 24 --no-symbols",
    "/password --pin 6",
    "/pw --words 5 --no-capitalize",
  ],
  help: [
    "Random: 16 characters",
    "/password 8–128",
    "--length 6–128",
    "Letters + --numbers + --symbols",
    "Omit: --no-numbers --no-symbols",
    "",
    "PIN: --pin 3–12 (default 4)",
    "--memorable: 5 words",
    `--words 3–${MAX_MEMORABLE_WORDS}`,
    "--capitalize or --no-capitalize",
    "",
    "Next command clears output.",
  ].join("\n"),
  flags: passwordFlags,
  category: "Utilities",
  slug: "password",
  status: "live",
  async run(args: string): Promise<CommandResult> {
    const input = args.trim();
    if (/^(?:help|--help)$/i.test(input)) {
      return { type: "answer", output: buildCommandHelp(passwordCommand) };
    }
    if (input.toLowerCase() === "open") {
      return {
        type: "answer",
        guide: "password",
        output: [{
          type: "text",
          text: [
            "Generate locally with:",
            "/password --length 24 --symbols",
            "/password --pin 6",
            "/password --words 5",
            "/help password for all flags",
          ].join("\n"),
        }],
      };
    }

    const options = parseOptions(input);
    if (typeof options === "string") return failure(options);
    try {
      const result = options.mode === "memorable"
        ? await generateMemorablePassword(options.count, options.capitalize)
        : options.mode === "pin"
          ? generatePin(options.count)
          : generatePassword(options.count, {
              uppercase: true,
              lowercase: true,
              numbers: options.numbers,
              symbols: options.symbols,
            });
      if (!result.success) {
        return failure(result.reason === "wordlist-load-failed"
          ? "Word list unavailable. Check your connection and reload, or try /password 24."
          : "Generation failed. Run the command again.");
      }
      const output: OutputBlock[] = [{ type: "secret", secret: result.password }];
      if (!input) output.push({ type: "text", text: "Try /password 24 or /help password." });
      return { type: "answer", output };
    } catch {
      return failure("Generation failed. Run the command again.");
    }
  },
};
