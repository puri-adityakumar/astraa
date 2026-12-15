import {
  calculatorTokens,
  evaluateExpression,
  formatFiniteResult,
  scientificFunctions,
  type AngleMode,
} from "./calculator-utils";

export interface KeypadState {
  expression: string;
  angle: AngleMode;
  answer: number;
  phase: "entry" | "result" | "unary" | "error";
}

export const initialKeypad: KeypadState = {
  expression: "",
  angle: "RAD",
  answer: 0,
  phase: "entry",
};

export const SCIENTIFIC_KEYS = [
  "1/x", "abs", "x!",
  "(", ")", "%",
  "sin", "cos", "tan",
  "ln", "log", "√",
  "π", "e", "^",
];

export const NUMERIC_KEYS = [
  "C", "÷", "×", "⌫",
  "7", "8", "9", "-",
  "4", "5", "6", "+",
  "1", "2", "3", "=",
  "0", ".",
];

const ENDS_OPERAND = /[\d.)!%πe]$|pi$/;
const OPERATOR = /^[+\-×÷*/^]$/;

function wrapOperand(expression: string, key: string): string | null {
  const matches = calculatorTokens(expression);
  if (!matches?.length || !ENDS_OPERAND.test(expression)) return null;
  const tokens = matches.map((match) => match[0]);
  let start = tokens.length - 1;
  while (tokens[start] === "%" || tokens[start] === "!") start--;
  if (tokens[start] === ")") {
    let depth = 1;
    while (depth && --start >= 0) {
      if (tokens[start] === ")") depth++;
      if (tokens[start] === "(") depth--;
    }
    if (depth) return null;
    const before = tokens[start - 1];
    if (before && (before === "√" || Object.hasOwn(scientificFunctions, before))) start--;
  }
  while (start > 0 && /^[+-]$/.test(tokens[start - 1] ?? "")) {
    if (start > 1 && ENDS_OPERAND.test(tokens[start - 2] ?? "")) break;
    start--;
  }
  const offset = matches[start]?.index;
  if (offset === undefined) return null;
  const prefix = expression.slice(0, offset);
  const operand = expression.slice(offset);
  if (key === "x!") {
    const base = /^[+-]/.test(operand) ? `(${operand})` : operand;
    return `${prefix}${base}!`;
  }
  const name = key === "1/x" ? "inv" : key;
  const grouped = operand.startsWith("(") && operand.endsWith(")");
  return prefix + name + (grouped ? operand : `(${operand})`);
}

export function preview(state: KeypadState): string | null {
  if (state.phase === "error") return null;
  if (state.phase === "result") return formatFiniteResult(state.answer);
  return formatFiniteResult(evaluateExpression(state.expression, state.angle));
}

export function keypadShortcut(character: string): string | null {
  if (character === "!") return "x!";
  return /^[0-9.+\-*/^()%]$/.test(character) ? character : null;
}

export function editExpression(state: KeypadState, expression: string): KeypadState {
  if (state.phase === "result" && expression.startsWith(state.expression)) {
    const key = keypadShortcut(expression.slice(state.expression.length));
    if (key) return pressKey(state, key);
  }
  return { ...state, expression, phase: "entry" };
}

export function pressKey(state: KeypadState, key: string): KeypadState {
  if (key === "RAD" || key === "DEG") {
    if (state.angle === key) return state;
    if (state.phase === "unary" || state.phase === "result") {
      return { ...state, expression: String(state.answer), angle: key, phase: "result" };
    }
    return { ...state, angle: key, phase: "entry" };
  }
  if (key === "C" || (key === "⌫" && state.phase === "error")) {
    return { ...initialKeypad, angle: state.angle };
  }
  if (key === "=") {
    if (state.phase === "result" || state.phase === "error") return { ...state };
    const answer = evaluateExpression(state.expression, state.angle);
    return Number.isFinite(answer)
      ? { ...state, answer, phase: "result" }
      : { ...state, phase: "error" };
  }

  let text = state.expression.trimEnd();
  if (key === "⌫") return { ...state, expression: text.slice(0, -1), phase: "entry" };
  if (state.phase === "error" && !/^[\d.(πe-]$/.test(key)) return state;
  if (state.phase === "error" || (state.phase === "result" && /^[\d.(πe]$/.test(key))) {
    text = "";
  } else if (state.phase === "result") {
    text = state.answer < 0 ? `(${state.answer})` : String(state.answer);
  }

  if (key === "x!" || key === "1/x" || key === "√" || Object.hasOwn(scientificFunctions, key)) {
    const expression = wrapOperand(text || "0", key);
    if (!expression) return { ...state, phase: "error" };
    if (expression.split("(").length > expression.split(")").length) {
      return { ...state, expression, phase: "entry" };
    }
    const answer = evaluateExpression(expression, state.angle);
    return Number.isFinite(answer)
      ? { ...state, expression, answer, phase: "unary" }
      : { ...state, expression, phase: "error" };
  }
  if (key === ")" || key === "%") {
    if (!ENDS_OPERAND.test(text)) return state;
    if (key === ")" && text.split("(").length <= text.split(")").length) return state;
  } else if (OPERATOR.test(key)) {
    if (!text && key !== "-" && key !== "+") text = "0";
    if (text.endsWith("(") && !["-", "+"].includes(key)) return state;
    if (OPERATOR.test(text.slice(-1)) && key !== "-") text = text.slice(0, -1);
  } else if (key === "(" || key === "π" || key === "e") {
    if (ENDS_OPERAND.test(text)) text += "×";
  } else if (/^[\d.]$/.test(key)) {
    if (/[)!%πe]$|pi$/.test(text)) text += "×";
    if (key === ".") {
      if (/\.\d*$/.test(text)) return state;
      if (!/\d$/.test(text)) text += "0";
    }
  }
  return { ...state, phase: "entry", expression: text + key };
}
