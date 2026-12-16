import {
  generateLorem,
  LOREM_LIMITS,
  parseLoremUnit,
  type RandomGenerator,
} from "@/lib/text/lorem";
import type { CommandContext, CommandResult, TerminalCommand } from "../types";

const EXAMPLE = "/text 5 words";
const WORKSPACE = "/text --open";

export function runText(args: string, random?: RandomGenerator): CommandResult {
  const input = args.trim();
  if (input === "--open") {
    return { type: "open", slug: "text" };
  }
  const usage = `Use a whole number and words, sentences, or paragraphs. Try ${EXAMPLE}.`;
  if (input === "") {
    return {
      type: "answer",
      output: [
        { type: "text", text: usage },
        { type: "text", text: `For repeat generation, use ${WORKSPACE}.` },
      ],
    };
  }
  const tokens = input.split(/\s+/);
  const unit = tokens.length === 2 ? parseLoremUnit(tokens[1] ?? "") : null;
  const count = Number(tokens[0]);
  if (unit === null || !Number.isInteger(count)) {
    return { type: "answer", output: [{ type: "error", text: usage }] };
  }
  const { min, max } = LOREM_LIMITS[unit];
  if (count < min || count > max) {
    return {
      type: "answer",
      output: [{ type: "error", text: `Choose ${min}–${max} ${unit}, e.g. /text ${max} ${unit}.` }],
    };
  }
  const text = generateLorem({ count, unit, ...(random ? { random } : {}) });
  return { type: "answer", output: [{ type: "text", text }] };
}

export const textCommand: TerminalCommand = {
  name: "text",
  aliases: ["lorem"],
  summary: "Generate lorem ipsum placeholder text",
  usage: [EXAMPLE, "/text 2 paragraphs", WORKSPACE],
  category: "Utilities",
  slug: "text",
  status: "live",
  run(args: string, _ctx: CommandContext): CommandResult {
    return runText(args);
  },
};
