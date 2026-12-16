import { compileRegex } from "@/lib/regex-tester/compile";
import { MATCH_CAP } from "@/lib/regex-tester/match";
import { runMatchesSafe, type SafeMatchResult } from "@/lib/regex-tester/redos-client";
import type { CommandContext, CommandResult, OutputBlock, TerminalCommand } from "../types";

const LIST_CAP = 50;
const EXAMPLE = "/regex /\\d+/g a1b22";
const WORKSPACE = "/regex --open";
const INSPECTOR_HINT = `Use ${WORKSPACE} for captures, multiline text, and replacement.`;

function regexError(text: string): CommandResult {
  return { type: "answer", output: [{ type: "error", text }] };
}

export type ParsedRegexArgs = {
  pattern: string;
  flags: string;
  text: string;
};

/**
 * Splits "/<pattern>/<flags> <text>" into its parts. The pattern may contain
 * escaped forward slashes; the text is everything after the first whitespace
 * following the flags, kept verbatim. Returns null when the shape does not
 * match (missing delimiter).
 */
export function parseRegexArgs(input: string): ParsedRegexArgs | null {
  if (!input.startsWith("/") || input.length < 2) return null;
  let i = 1;
  let close = -1;
  let classSlash = -1;
  let inClass = false;
  while (i < input.length) {
    const ch = input.charAt(i);
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "[") inClass = true;
    if (ch === "]") inClass = false;
    if (ch === "/" && !inClass) {
      close = i;
      break;
    }
    if (ch === "/" && classSlash === -1) classSlash = i;
    i += 1;
  }
  if (close === -1) close = classSlash;
  if (close === -1) return null;
  const pattern = input.slice(1, close);
  const rest = input.slice(close + 1);
  const firstWhitespace = rest.search(/\s/);
  if (firstWhitespace === -1) {
    return { pattern, flags: rest, text: "" };
  }
  return {
    pattern,
    flags: rest.slice(0, firstWhitespace),
    text: rest.slice(firstWhitespace + 1),
  };
}

export const regexCommand: TerminalCommand = {
  name: "regex",
  aliases: ["re"],
  summary: "Match a regular expression against text inline",
  usage: [EXAMPLE, "/regex /[a-z]+/i Find Me", WORKSPACE],
  category: "Developer Tools",
  slug: "regex",
  status: "live",
  async run(args: string, _ctx: CommandContext): Promise<CommandResult> {
    const input = args.trimStart();
    if (input.trimEnd() === "--open") {
      return { type: "open", slug: "regex" };
    }
    if (input === "") {
      return {
        type: "answer",
        output: [{ type: "text", text: `Try ${EXAMPLE}. ${INSPECTOR_HINT}` }],
      };
    }

    const parsed = parseRegexArgs(input);
    if (!parsed) return regexError(`Use /pattern/flags and test text. Try ${EXAMPLE}.`);
    const compiled = compileRegex(parsed.pattern, parsed.flags);
    if (!compiled.ok) {
      return regexError(`${compiled.error}. Check the pattern and flags.`);
    }
    if (parsed.text === "" && !/\s$/.test(input)) {
      return regexError(`Add a space and the text to test. Try ${EXAMPLE}.`);
    }

    let safe: SafeMatchResult;
    try {
      safe = await runMatchesSafe(parsed.pattern, parsed.flags, parsed.text);
    } catch {
      return regexError("Could not run the Regex worker. Try again or reload this page.");
    }
    if (safe.timedOut || safe.hardTimeout) {
      return regexError("Matching exceeded its time limit. Try a simpler pattern.");
    }

    const total = safe.results.length;
    const shown = safe.results.slice(0, LIST_CAP);
    const output: OutputBlock[] = [
      { type: "text", text: total ? `${total} match${total === 1 ? "" : "es"}` : "No matches." },
    ];
    if (total) {
      output.push({
        type: "list",
        items: shown.map((m) => `${JSON.stringify(m.full)} at index ${m.index}`),
      });
    }
    if (shown.length < total) {
      output.push({
        type: "text",
        text: `… ${total - shown.length} more not shown.`,
      });
    }
    if (safe.capped) {
      output.push({
        type: "text",
        text: `Stopped at the ${MATCH_CAP}-match cap.`,
      });
    }
    return { type: "answer", output };
  },
};
