import { generatePassword } from "@/lib/password/password-utils";
import type { PasswordResult } from "@/lib/password/password-utils";
import type { CommandContext, CommandResult, OutputBlock, TerminalCommand } from "../types";

const DEFAULT_LENGTH = 16;
const MIN_LENGTH = 8;
const MAX_LENGTH = 128;
const HINT = "Use /password <8-128> or open the generator";
const ALL_CHAR_TYPES = {
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
} as const;

export const passwordCommand: TerminalCommand = {
  name: "password",
  aliases: ["pw", "pass"],
  summary: "Generate a masked password inline, or open the generator for more options",
  usage: ["/password", "/password 24", "/password open"],
  category: "Utilities",
  slug: "password",
  status: "live",
  run(args: string, _ctx: CommandContext): CommandResult {
    const input = args.trim();
    if (input.toLowerCase() === "open") return { type: "open", slug: "password" };

    const bare = input === "";
    const length = bare ? DEFAULT_LENGTH : Number(input);
    if (!Number.isInteger(length) || length < MIN_LENGTH || length > MAX_LENGTH) {
      return {
        type: "fallback",
        slug: "password",
        message: "Use a whole-number length from 8 to 128, e.g. /password 24. Opening Password…",
      };
    }

    let result: PasswordResult;
    try {
      result = generatePassword(length, ALL_CHAR_TYPES);
    } catch {
      result = { success: false, error: "Couldn't generate a password." };
    }
    if (!result.success) {
      return {
        type: "fallback",
        slug: "password",
        message: `${result.error} Opening Password so you can try again…`,
      };
    }

    const output: OutputBlock[] = [{ type: "secret", secret: result.password }];
    if (bare) output.push({ type: "text", text: HINT });
    return { type: "answer", output };
  },
};
