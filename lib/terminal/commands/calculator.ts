import {
  calculatorTokens,
  evaluateExpression,
  formatFiniteResult,
  scientificFunctions,
} from "@/lib/calculator/calculator-utils";
import { buildCommandHelp } from "../help";
import type { CommandContext, CommandResult, TerminalCommand } from "../types";

const ANGLE_FLAGS = [
  { name: "--deg", summary: "Degrees" },
  { name: "--rad", summary: "Radians (default)" },
  { name: "--help", summary: "Functions and examples" },
];

export function isArithmetic(input: string): boolean {
  const tokens = calculatorTokens(input.toLowerCase());
  if (!tokens?.length) return false;
  let math = false;
  for (const [i, [token]] of tokens.entries()) {
    if (token === "ans" || token === "pi" || token === "e" || /^[π\d.]/.test(token)) {
      math = true;
    } else if (token === "√" || /^[a-z]/.test(token)) {
      if (token !== "√" && !Object.hasOwn(scientificFunctions, token)) return false;
      if (tokens[i + 1]?.[0] === "(") math = true;
    }
  }
  return math;
}

export function calculate(input: string, ans = 0, bare = false): CommandResult {
  const mode = bare ? null : /^--(deg|rad)(?:\s+|$)/i.exec(input);
  const expression = input.slice(mode?.[0].length ?? 0).toLowerCase();
  const angle = mode?.[1]?.toLowerCase() === "deg" ? "DEG" : "RAD";
  const value = expression && !/^--[a-z]/.test(expression)
    ? evaluateExpression(expression.replace(/\bans\b/g, `(${ans})`), angle)
    : NaN;
  const result = formatFiniteResult(value);
  if (result === null) {
    const text = !expression || /[+\-*/×÷^(]$/.test(expression)
      ? "Incomplete expression. Try /calc (2+3)*4."
      : "No finite result. Check the expression or use /help calc.";
    return { type: "answer", output: [{ type: "error", text }] };
  }
  return {
    type: "answer",
    value,
    output: [{ type: "text", text: bare ? result : `= ${result}` }],
  };
}

export const calculatorCommand: TerminalCommand = {
  name: "calculator",
  aliases: ["calc"],
  summary: "Type 2 + 2 or /calc --deg sin(90)",
  usage: ["2 + 2", "/calculator (2+3)*4", "/calc --deg sin(90)", "sqrt(81) + Ans"],
  help: [
    "Type an expression directly. Ans holds the last answer until /clear.",
    "Radians by default. Use --deg or --rad for one calculation.",
    "+ − × ÷ ^ % !   pi  e   sin cos tan sqrt log ln abs inv fact",
  ].join("\n"),
  flags: (args) => args ? [] : ANGLE_FLAGS,
  category: "Utilities",
  slug: "calculator",
  status: "live",
  run(args: string, ctx: CommandContext): CommandResult {
    const input = args.trim();
    if (/^(?:help|--help)$/i.test(input)) {
      return { type: "answer", output: buildCommandHelp(calculatorCommand) };
    }
    const open = input.toLowerCase() === "open";
    if (!input || open) {
      return {
        type: "answer",
        ...(open ? { guide: "calculator" } : {}),
        output: [{
          type: "text",
          text: [
            "Type 2 + 2 and press Enter.",
            "Last answer: sqrt(81) + Ans",
            "Degrees: /calc --deg sin(90)",
            "/help calc for functions",
          ].join("\n"),
        }],
      };
    }
    return calculate(input, ctx.ans);
  },
};
