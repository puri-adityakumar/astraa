import { evaluateExpression, formatFiniteResult } from "@/lib/calculator/calculator-utils";
import type { CommandContext, CommandResult, TerminalCommand } from "../types";

function fallbackMessage(args: string): string {
  if (/[+\-*/×÷^(]$/.test(args)) {
    return `Incomplete expression "${args}". Try /calc (2+3)*4. Opening Calculator…`;
  }
  return `I don't understand "${args}". Opening Calculator…`;
}

export const calculatorCommand: TerminalCommand = {
  name: "calculator",
  aliases: ["calc"],
  summary: "Evaluate inline (radians), or open the scientific keypad",
  usage: ["/calc (2+3)*4", "/calc sqrt(81)+sin(pi/2)", "/calculator"],
  category: "Utilities",
  slug: "calculator",
  status: "live",
  run(args: string, _ctx: CommandContext): CommandResult {
    const expression = args.trim();
    if (expression === "") {
      return { type: "open", slug: "calculator" };
    }
    try {
      const result = formatFiniteResult(evaluateExpression(expression));
      if (result === null) {
        return { type: "fallback", slug: "calculator", message: fallbackMessage(expression) };
      }
      return {
        type: "answer",
        output: [{ type: "text", text: `= ${result}` }],
      };
    } catch {
      return { type: "fallback", slug: "calculator", message: fallbackMessage(expression) };
    }
  },
};
