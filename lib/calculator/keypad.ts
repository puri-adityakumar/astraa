import {
  calculatorTokens,
  decimalAdd,
  decimalSubtract,
  evaluateExpression,
  formatFiniteResult,
  formatScientificResult,
  scientificFunctions,
  type AngleMode,
} from "./calculator-utils";

export type NotationMode = "STD" | "SCI";

export interface KeypadState {
  expression: string;
  angle: AngleMode;
  answer: number;
  memory: number | null;
  second: boolean;
  hyp: boolean;
  notation: NotationMode;
  phase: "entry" | "result" | "unary" | "error";
}

export const initialKeypad: KeypadState = {
  expression: "",
  angle: "RAD",
  answer: 0,
  memory: null,
  second: false,
  hyp: false,
  notation: "STD",
  phase: "entry",
};

export interface ScientificKeySpec {
  id: string;
  key: string;
  label: string;
  ariaLabel?: string;
  title?: string;
  shifted?: boolean;
  active?: boolean;
  isMode?: boolean;
}

export const MEMORY_KEYS = [
  { key: "MC", label: "MC", ariaLabel: "Memory clear", title: "Clear memory" },
  { key: "MR", label: "MR", ariaLabel: "Memory recall", title: "Recall memory" },
  { key: "M+", label: "M+", ariaLabel: "Memory add", title: "Add to memory" },
  { key: "M-", label: "M-", ariaLabel: "Memory subtract", title: "Subtract from memory" },
  { key: "MS", label: "MS", ariaLabel: "Memory store", title: "Store in memory" },
] as const;

export const SCIENTIFIC_KEYS = [
  "2nd", "HYP", "(", ")", "1/x",
  "sin", "cos", "tan", "x²", "^",
  "ln", "log", "log2", "√", "logᵧ",
  "abs", "floor", "x!", "nCr", "mod",
  "π", "e", "EXP", "Rand", "Ans",
];

export const NUMERIC_KEYS = [
  "C", "%", "⌫", "÷",
  "7", "8", "9", "×",
  "4", "5", "6", "-",
  "1", "2", "3", "+",
  "±", "0", ".", "=",
];

export function getScientificKeys(
  state: Pick<KeypadState, "second" | "hyp">,
): ScientificKeySpec[] {
  const { second, hyp } = state;
  const trig = (base: "sin" | "cos" | "tan", name: string): ScientificKeySpec => {
    const key = `${second ? "a" : ""}${base}${hyp ? "h" : ""}`;
    const label = `${base}${hyp ? "h" : ""}${second ? "⁻¹" : ""}`;
    const desc = [
      second ? "Inverse" : "",
      hyp ? "hyperbolic" : "",
      name,
    ]
      .filter(Boolean)
      .join(" ");
    return {
      id: base,
      key,
      label,
      ariaLabel: desc.charAt(0).toUpperCase() + desc.slice(1),
      title: desc.charAt(0).toUpperCase() + desc.slice(1),
      shifted: second || hyp,
    };
  };

  return [
    {
      id: "2nd",
      key: "2nd",
      label: "2nd",
      ariaLabel: "Toggle second functions",
      title: "Toggle alternate functions",
      active: second,
      isMode: true,
    },
    {
      id: "HYP",
      key: "HYP",
      label: "HYP",
      ariaLabel: "Toggle hyperbolic functions",
      title: "Toggle hyperbolic trig",
      active: hyp,
      isMode: true,
    },
    { id: "(", key: "(", label: "(", ariaLabel: "Open parenthesis" },
    { id: ")", key: ")", label: ")", ariaLabel: "Close parenthesis" },
    { id: "inv", key: "1/x", label: "1/x", ariaLabel: "Reciprocal", title: "Reciprocal (1/x)" },

    trig("sin", "sine"),
    trig("cos", "cosine"),
    trig("tan", "tangent"),
    second
      ? {
          id: "sq",
          key: "x³",
          label: "x³",
          ariaLabel: "Cube",
          title: "Cube (x³)",
          shifted: true,
        }
      : { id: "sq", key: "x²", label: "x²", ariaLabel: "Square", title: "Square (x²)" },
    second
      ? {
          id: "pow",
          key: "ʸ√",
          label: "ʸ√x",
          ariaLabel: "Nth root",
          title: "Nth root (x ʸ√ y)",
          shifted: true,
        }
      : { id: "pow", key: "^", label: "xʸ", ariaLabel: "Power", title: "Power (x^y)" },

    second
      ? {
          id: "ln",
          key: "exp",
          label: "eˣ",
          ariaLabel: "e to the power of x",
          title: "Exponential (eˣ)",
          shifted: true,
        }
      : { id: "ln", key: "ln", label: "ln", ariaLabel: "Natural logarithm", title: "Natural log" },
    second
      ? {
          id: "log",
          key: "10^x",
          label: "10ˣ",
          ariaLabel: "10 to the power of x",
          title: "Base-10 exponential (10ˣ)",
          shifted: true,
        }
      : {
          id: "log",
          key: "log",
          label: "log",
          ariaLabel: "Base-10 logarithm",
          title: "Base-10 log",
        },
    second
      ? {
          id: "log2",
          key: "2^x",
          label: "2ˣ",
          ariaLabel: "2 to the power of x",
          title: "Base-2 exponential (2ˣ)",
          shifted: true,
        }
      : {
          id: "log2",
          key: "log2",
          label: "log₂",
          ariaLabel: "Base-2 logarithm",
          title: "Base-2 log",
        },
    second
      ? {
          id: "sqrt",
          key: "∛",
          label: "∛x",
          ariaLabel: "Cube root",
          title: "Cube root",
          shifted: true,
        }
      : { id: "sqrt", key: "√", label: "√x", ariaLabel: "Square root", title: "Square root" },
    {
      id: "logbase",
      key: "logᵧ",
      label: "logᵧx",
      ariaLabel: "Logarithm base y",
      title: "Log base y (x logᵧ y)",
    },

    second
      ? {
          id: "abs",
          key: "round",
          label: "round",
          ariaLabel: "Round to nearest integer",
          title: "Round",
          shifted: true,
        }
      : {
          id: "abs",
          key: "abs",
          label: "|x|",
          ariaLabel: "Absolute value",
          title: "Absolute value",
        },
    second
      ? {
          id: "floor",
          key: "ceil",
          label: "⌈x⌉",
          ariaLabel: "Ceiling",
          title: "Ceiling (round up)",
          shifted: true,
        }
      : {
          id: "floor",
          key: "floor",
          label: "⌊x⌋",
          ariaLabel: "Floor",
          title: "Floor (round down)",
        },
    { id: "fact", key: "x!", label: "x!", ariaLabel: "Factorial", title: "Factorial" },
    second
      ? {
          id: "comb",
          key: "nPr",
          label: "nPr",
          ariaLabel: "Permutations",
          title: "Permutations (n nPr r)",
          shifted: true,
        }
      : {
          id: "comb",
          key: "nCr",
          label: "nCr",
          ariaLabel: "Combinations",
          title: "Combinations (n nCr r)",
        },
    { id: "mod", key: "mod", label: "mod", ariaLabel: "Modulo", title: "Remainder (a mod b)" },

    second
      ? {
          id: "pi",
          key: "τ",
          label: "τ",
          ariaLabel: "Tau (2 pi)",
          title: "Tau (2π)",
          shifted: true,
        }
      : { id: "pi", key: "π", label: "π", ariaLabel: "Pi", title: "Pi (3.14159...)" },
    second
      ? {
          id: "e",
          key: "φ",
          label: "φ",
          ariaLabel: "Golden ratio phi",
          title: "Golden ratio (φ)",
          shifted: true,
        }
      : { id: "e", key: "e", label: "e", ariaLabel: "Euler's number", title: "Euler's number (e)" },
    {
      id: "EXP",
      key: "EXP",
      label: "EXP",
      ariaLabel: "Scientific notation exponent",
      title: "Enter exponent (×10ⁿ)",
    },
    {
      id: "Rand",
      key: "Rand",
      label: "Rand",
      ariaLabel: "Random number between 0 and 1",
      title: "Random number [0, 1)",
    },
    {
      id: "Ans",
      key: "Ans",
      label: "Ans",
      ariaLabel: "Last saved answer",
      title: "Insert last answer",
    },
  ];
}

const ENDS_OPERAND = /(?:[\d.)!%πτφ]|(?:^|[^a-zA-Z\d.])e|(?:^|[^a-zA-Z])(?:pi|tau|phi|Ans|ans))$/;
const ENDS_MULTIPLY_DIGIT =
  /(?:[)!%πτφ]|(?:^|[^a-zA-Z\d.])e|(?:^|[^a-zA-Z])(?:pi|tau|phi|Ans|ans))$/;
const OPERATOR_KEY = /^(?:[+\-×÷*/^]|mod|ʸ√|logᵧ|nCr|nPr)$/;
const WORD_OPERATOR = /^(?:mod|nCr|nPr)$/;
const TRAILING_OPERATOR = /(?:\s*(?:mod|nCr|nPr)\s*|[+\-×÷*/^]|ʸ√|logᵧ)$/;
const POSTFIX_UNARY = new Set(["x!", "1/x", "x²", "x³"]);
const EXP_POW_KEYS = new Set(["10^x", "2^x"]);
const CONSTANT_OR_VALUE = new Set(["π", "τ", "e", "φ", "Ans", "Rand"]);
const INCOMPLETE_EXPONENT = /\d\.?[eE]$/;
const SIGNED_INCOMPLETE_EXPONENT = /\d\.?[eE][+-]$/;

function isUnaryKey(key: string): boolean {
  return (
    POSTFIX_UNARY.has(key) ||
    EXP_POW_KEYS.has(key) ||
    key === "√" ||
    key === "∛" ||
    Object.hasOwn(scientificFunctions, key)
  );
}

function findOperandStart(expression: string): number | null {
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
    if (before && (before === "√" || before === "∛" || Object.hasOwn(scientificFunctions, before))) {
      start--;
    }
  }
  while (start > 0 && /^[+-]$/.test(tokens[start - 1] ?? "")) {
    if (start > 1 && ENDS_OPERAND.test(tokens[start - 2] ?? "")) break;
    start--;
  }
  return matches[start]?.index ?? null;
}

function wrapOperand(expression: string, key: string): string | null {
  const offset = findOperandStart(expression);
  if (offset === null) return null;
  const prefix = expression.slice(0, offset);
  const operand = expression.slice(offset);
  if (key === "x!") {
    const base = /^[+-]/.test(operand) ? `(${operand})` : operand;
    return `${prefix}${base}!`;
  }
  const grouped = operand.startsWith("(") && operand.endsWith(")");
  const wrapped = grouped ? operand : `(${operand})`;
  const name =
    key === "1/x"
      ? "inv"
      : key === "x²"
        ? "sq"
        : key === "x³"
          ? "cube"
          : key === "10^x"
            ? "pow10"
            : key === "2^x"
              ? "pow2"
              : key;
  return prefix + name + wrapped;
}

function toggleLastOperandSign(expression: string): string | null {
  // Flip exponent sign when entering scientific notation (e.g. 1.5e3 -> 1.5e-3).
  const expMatch = /(\d\.?\d*|\.\d+)([eE])([+-]?)(\d*)$/.exec(expression);
  if (expMatch) {
    const [full, mantissa = "", marker = "e", sign = "", digits = ""] = expMatch;
    const nextSign = sign === "-" ? "" : "-";
    return `${expression.slice(0, -full.length)}${mantissa}${marker}${nextSign}${digits}`;
  }

  const offset = findOperandStart(expression);
  if (offset === null) return null;
  const prefix = expression.slice(0, offset);
  const operand = expression.slice(offset);

  if (operand.startsWith("(-") && operand.endsWith(")")) {
    const inner = operand.slice(2, -1);
    if (inner.split("(").length === inner.split(")").length) {
      return `${prefix}${inner}`;
    }
  }
  if (operand.startsWith("-")) {
    return `${prefix}${operand.slice(1)}`;
  }
  if (operand.startsWith("+")) {
    return `${prefix}-${operand.slice(1)}`;
  }
  if (!prefix || prefix.endsWith("(")) {
    return `${prefix}-${operand}`;
  }
  return `${prefix}(-${operand})`;
}

function backspaceToken(expression: string): string {
  const multi = /(?:\s*(?:mod|nCr|nPr)\s*|ʸ√|logᵧ|Ans)$/.exec(expression);
  if (multi) return expression.slice(0, -multi[0].length);
  return expression.slice(0, -1);
}

function currentFiniteValue(state: KeypadState): number | null {
  if (state.phase === "error") return null;
  if (state.phase === "result") return Number.isFinite(state.answer) ? state.answer : null;
  const value = evaluateExpression(state.expression, state.angle, state.answer);
  return Number.isFinite(value) ? value : null;
}

function formatReadout(value: number, notation: NotationMode): string | null {
  return notation === "SCI" ? formatScientificResult(value) : formatFiniteResult(value);
}

export function preview(state: KeypadState): string | null {
  if (state.phase === "error") return null;
  if (state.phase === "result") return formatReadout(state.answer, state.notation);
  return formatReadout(
    evaluateExpression(state.expression, state.angle, state.answer),
    state.notation,
  );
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
  if (key === "RAD" || key === "DEG" || key === "GRAD") {
    if (state.angle === key) return state;
    if (state.phase === "unary" || state.phase === "result") {
      return { ...state, expression: String(state.answer), angle: key, phase: "result" };
    }
    return { ...state, angle: key, phase: "entry" };
  }
  if (key === "2nd") return { ...state, second: !state.second };
  if (key === "HYP") return { ...state, hyp: !state.hyp };
  if (key === "F-E") {
    return { ...state, notation: state.notation === "STD" ? "SCI" : "STD" };
  }
  if (key === "AC") {
    return { ...initialKeypad };
  }
  if (key === "C" || (key === "⌫" && state.phase === "error")) {
    return {
      ...initialKeypad,
      angle: state.angle,
      answer: state.answer,
      memory: state.memory,
      second: state.second,
      hyp: state.hyp,
      notation: state.notation,
    };
  }
  if (key === "MC") return { ...state, memory: null };
  if (key === "MS") {
    const value = currentFiniteValue(state);
    return value === null ? state : { ...state, memory: value };
  }
  if (key === "M+") {
    const value = currentFiniteValue(state);
    return value === null ? state : { ...state, memory: decimalAdd(state.memory ?? 0, value) };
  }
  if (key === "M-") {
    const value = currentFiniteValue(state);
    return value === null
      ? state
      : { ...state, memory: decimalSubtract(state.memory ?? 0, value) };
  }
  if (key === "=") {
    if (state.phase === "result" || state.phase === "error") return { ...state };
    const answer = evaluateExpression(state.expression, state.angle, state.answer);
    return Number.isFinite(answer)
      ? { ...state, answer, phase: "result" }
      : { ...state, phase: "error" };
  }

  let text = state.expression.trimEnd();
  if (key === "⌫") return { ...state, expression: backspaceToken(text), phase: "entry" };

  if (key === "MR") {
    if (state.memory === null) return state;
    const recalled = formatFiniteResult(state.memory) ?? "0";
    if (state.phase === "error" || state.phase === "result") {
      return { ...state, expression: recalled, phase: "entry" };
    }
    const piece =
      state.memory < 0 && text.length > 0 && !text.endsWith("(") ? `(${recalled})` : recalled;
    const sep = ENDS_OPERAND.test(text) ? "×" : "";
    return { ...state, expression: `${text}${sep}${piece}`, phase: "entry" };
  }

  if (key === "±") {
    if (state.phase === "error") return state;
    if (state.phase === "result") {
      const next = state.answer === 0 ? 0 : -state.answer;
      return { ...state, expression: String(next), answer: next, phase: "result" };
    }
    if (!text) return { ...state, expression: "-", phase: "entry" };
    if (text === "-") return { ...state, expression: "", phase: "entry" };
    const toggled = toggleLastOperandSign(text);
    if (toggled === null) return state;
    if (state.phase === "unary") {
      const answer = evaluateExpression(toggled, state.angle, state.answer);
      return Number.isFinite(answer)
        ? { ...state, expression: toggled, answer, phase: "unary" }
        : { ...state, expression: toggled, phase: "entry" };
    }
    return { ...state, expression: toggled, phase: "entry" };
  }

  if (key === "EXP") {
    if (state.phase === "error") {
      return { ...state, expression: "1e", phase: "entry" };
    }
    if (state.phase === "result") {
      const base = String(state.answer);
      return /[eE]/.test(base) ? state : { ...state, expression: `${base}e`, phase: "entry" };
    }
    if (/[eE][+-]?\d*$/.test(text)) return state;
    if (/\d\.?$/.test(text)) return { ...state, expression: `${text}e`, phase: "entry" };
    if (ENDS_OPERAND.test(text)) return { ...state, expression: `${text}×1e`, phase: "entry" };
    return { ...state, expression: `${text}1e`, phase: "entry" };
  }

  const startsFresh =
    /^[\d.(]$/.test(key) ||
    CONSTANT_OR_VALUE.has(key) ||
    (isUnaryKey(key) && !POSTFIX_UNARY.has(key));

  if (state.phase === "error" && !startsFresh && key !== "-") return state;
  if (
    state.phase === "error" ||
    (state.phase === "result" && (/^[\d.(]$/.test(key) || CONSTANT_OR_VALUE.has(key)))
  ) {
    text = "";
  } else if (state.phase === "result") {
    text = state.answer < 0 ? `(${state.answer})` : String(state.answer);
  }

  if (isUnaryKey(key)) {
    if (!POSTFIX_UNARY.has(key) && (!text || text.endsWith("("))) {
      const open = key === "10^x" ? "pow10(" : key === "2^x" ? "pow2(" : `${key}(`;
      return { ...state, expression: `${text}${open}`, phase: "entry" };
    }
    const expression = wrapOperand(text || "0", key);
    if (!expression) return { ...state, phase: "error" };
    if (expression.split("(").length > expression.split(")").length) {
      return { ...state, expression, phase: "entry" };
    }
    const answer = evaluateExpression(expression, state.angle, state.answer);
    return Number.isFinite(answer)
      ? { ...state, expression, answer, phase: "unary" }
      : { ...state, expression, phase: "error" };
  }

  if (key === ")" || key === "%") {
    if (!ENDS_OPERAND.test(text)) return state;
    if (key === ")" && text.split("(").length <= text.split(")").length) return state;
  } else if (OPERATOR_KEY.test(key)) {
    if ((key === "+" || key === "-") && INCOMPLETE_EXPONENT.test(text)) {
      return { ...state, phase: "entry", expression: text + key };
    }
    if ((key === "+" || key === "-") && SIGNED_INCOMPLETE_EXPONENT.test(text)) {
      return { ...state, phase: "entry", expression: text.slice(0, -1) + key };
    }
    if (!text && key !== "-" && key !== "+") text = "0";
    if (text.endsWith("(") && !["-", "+"].includes(key)) return state;
    if (TRAILING_OPERATOR.test(text) && key !== "-") {
      text = text.replace(TRAILING_OPERATOR, "");
    }
    const formatted = WORD_OPERATOR.test(key) ? ` ${key} ` : key;
    return { ...state, phase: "entry", expression: text + formatted };
  } else if (key === "(" || CONSTANT_OR_VALUE.has(key)) {
    if (ENDS_OPERAND.test(text)) text += "×";
    const valueText = key === "Rand" ? String(Number(Math.random().toFixed(6))) : key;
    return { ...state, phase: "entry", expression: text + valueText };
  } else if (/^[\d.]$/.test(key)) {
    if (ENDS_MULTIPLY_DIGIT.test(text)) text += "×";
    if (key === ".") {
      if (/[eE][+-]?\d*$/.test(text) || /\.\d*$/.test(text)) return state;
      if (!/\d$/.test(text)) text += "0";
    }
  }
  return { ...state, phase: "entry", expression: text + key };
}
