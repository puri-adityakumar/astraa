import {
  calculatorTokens,
  evaluateExpression,
  formatFiniteResult,
  operations,
  scientificFunctions,
  type AngleMode,
} from "@/lib/calculator/calculator-utils";
import { buildCommandHelp } from "../help";
import type { CommandContext, CommandResult, TerminalCommand } from "../types";

const ANGLE_FLAGS = [
  { name: "--deg", summary: "Degrees" },
  { name: "--rad", summary: "Radians (default)" },
  { name: "--grad", summary: "Gradians" },
  { name: "--help", summary: "Functions and examples" },
];

const CONSTANTS = new Set(["ans", "pi", "tau", "e", "phi"]);
const SYMBOL_OPERATORS = new Set(["ʸ√", "logᵧ", "ncr", "npr"]);

export function isArithmetic(input: string): boolean {
  const tokens = calculatorTokens(input.toLowerCase());
  if (!tokens?.length) return false;
  let math = false;
  for (const [i, [token]] of tokens.entries()) {
    if (CONSTANTS.has(token) || /^[πτφ\d.]/.test(token)) {
      math = true;
    } else if (
      SYMBOL_OPERATORS.has(token) ||
      (Object.hasOwn(operations, token) && /^[a-z]/.test(token))
    ) {
      if (i === 0 || i === tokens.length - 1) return false;
    } else if (token === "√" || token === "∛" || /^[a-z]/.test(token)) {
      if (token !== "√" && token !== "∛" && !Object.hasOwn(scientificFunctions, token)) {
        return false;
      }
      if (tokens[i + 1]?.[0] === "(") math = true;
    }
  }
  return math;
}

export function calculate(input: string, ans = 0, bare = false): CommandResult {
  const mode = bare ? null : /^--(deg|rad|grad)(?:\s+|$)/i.exec(input);
  const expression = input.slice(mode?.[0].length ?? 0).toLowerCase();
  const flag = mode?.[1]?.toLowerCase();
  const angle: AngleMode = flag === "deg" ? "DEG" : flag === "grad" ? "GRAD" : "RAD";
  const value =
    expression && !/^--[a-z]/.test(expression)
      ? evaluateExpression(expression, angle, ans)
      : NaN;
  const result = formatFiniteResult(value);
  if (result === null) {
    const text =
      !expression || /[+\-*/×÷^(]$/.test(expression)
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
    "Radians by default. Use --deg, --rad, or --grad for one calculation.",
    "+ − × ÷ ^ mod yroot logbase nCr nPr % !   pi tau e phi",
    "sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh",
    "sqrt cbrt log log2 ln exp pow10 pow2 abs inv floor ceil round fact",
  ].join("\n"),
  flags: (args) => (args ? [] : ANGLE_FLAGS),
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
        output: [
          {
            type: "text",
            text: [
              "Type 2 + 2 and press Enter.",
              "Last answer: sqrt(81) + Ans",
              "Degrees: /calc --deg sin(90)",
              "/help calc for functions",
            ].join("\n"),
          },
        ],
      };
    }
    return calculate(input, ctx.ans);
  },
};
