export type Operation = {
  symbol: string
  precedence: number
  execute: (a: number, b: number) => number
}

function decimalParts(value: number): [number, number] {
  const [mantissa = "", exponent] = value.toExponential().split("e");
  const digits = mantissa.replace(".", "");
  return [Number(digits), Number(exponent) - (mantissa.split(".")[1]?.length ?? 0)];
}

function decimalOperation(a: number, b: number, op: "+" | "-" | "*"): number {
  const execute = (x: number, y: number) => op === "+" ? x + y : op === "-" ? x - y : x * y;
  const native = execute(a, b);
  if (Number.isSafeInteger(a) && Number.isSafeInteger(b)) return native;

  const [left, x] = decimalParts(a);
  const [right, y] = decimalParts(b);
  const exponent = op === "*" ? x + y : Math.min(x, y);
  const first = op === "*" ? left : left * 10 ** (x - exponent);
  const second = op === "*" ? right : right * 10 ** (y - exponent);
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(second)) return native;
  const result = execute(first, second);
  return Number.isSafeInteger(result) ? Number(`${result}e${exponent}`) : native;
}

export const operations: { [key: string]: Operation } = {
  "+": { symbol: "+", precedence: 1, execute: (a, b) => decimalOperation(a, b, "+") },
  "-": { symbol: "-", precedence: 1, execute: (a, b) => decimalOperation(a, b, "-") },
  "*": { symbol: "×", precedence: 2, execute: (a, b) => decimalOperation(a, b, "*") },
  '/': { symbol: '÷', precedence: 2, execute: (a, b) => a / b },
  '^': { symbol: '^', precedence: 3, execute: (a, b) => Math.pow(a, b) }
}

export const scientificFunctions = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  log: Math.log10,
  ln: Math.log,
  sqrt: Math.sqrt,
  abs: Math.abs,
  inv: (n: number) => 1 / n,
  fact: (n: number) => {
    if (n < 0 || !Number.isInteger(n)) return NaN;
    if (n > 170) return Infinity;
    if (n === 0 || n === 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
  }
}

/**
 * Display text for a computed value, or null when the value is not a real
 * number (NaN, ±Infinity). Division by zero, literal overflow (1e999),
 * exponent overflow and domain errors all surface through here so the UI
 * rejects them instead of printing a raw sentinel.
 */
export function formatFiniteResult(value: number): string | null {
  return Number.isFinite(value) ? String(value) : null;
}

export type AngleMode = "RAD" | "DEG";

function applyFunction(name: keyof typeof scientificFunctions, n: number, mode: AngleMode): number {
  if (!Number.isFinite(n)) return NaN;
  if (name !== "sin" && name !== "cos" && name !== "tan") {
    return scientificFunctions[name](n);
  }

  const halfTurn = mode === "DEG" ? 180 : Math.PI;
  const angle = n % (2 * halfTurn);
  const quarterTurn = halfTurn / 2;
  const turns = Math.round(n / quarterTurn);
  const isPole = mode === "DEG"
    ? Math.abs(angle % halfTurn) === quarterTurn
    : Math.abs(turns % 2) === 1 && turns * quarterTurn === n;
  if (isPole) {
    if (name === "tan") return NaN;
    if (name === "cos") return 0;
  }
  if (angle % halfTurn === 0 && name !== "cos") return 0;
  const result = scientificFunctions[name](mode === "DEG" ? angle * (Math.PI / 180) : n);
  return name === "tan" && Math.abs(angle % (halfTurn / 2)) === halfTurn / 4
    ? Math.sign(result)
    : result;
}

const TOKEN_RE = /(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[a-z]+|[π√()!+\-*/^%]/g;

export function calculatorTokens(expression: string): RegExpExecArray[] | null {
  const normalized = expression.replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");
  const matches = Array.from(normalized.matchAll(TOKEN_RE));
  return matches.map((match) => match[0]).join("") === normalized.replace(/\s+/g, "")
    ? matches
    : null;
}

export function evaluateExpression(expression: string, mode: AngleMode = "RAD"): number {
  expression = expression.trim();
  if (!expression) return 0;

  const tokens = calculatorTokens(expression)?.map((match) => match[0]) ?? [];
  let index = 0;

  function parseOperand(depth: number): number {
    const token = tokens[index++];
    let value: number;
    if (token === "+" || token === "-") {
      // Exponents bind more tightly than a leading sign: -2^2 = -(2^2).
      value = parseBinary(3, depth + 1) * (token === "-" ? -1 : 1);
    } else if (token === "(") {
      value = parseBinary(1, depth + 1);
      if (tokens[index++] !== ")") return NaN;
    } else if (token === "π" || token === "pi") {
      value = Math.PI;
    } else if (token === "e") {
      value = Math.E;
    } else if (token === "√" || (token && Object.hasOwn(scientificFunctions, token))) {
      if (tokens[index++] !== "(") return NaN;
      const argument = parseBinary(1, depth + 1);
      if (tokens[index++] !== ")") return NaN;
      const name = token === "√" ? "sqrt" : token as keyof typeof scientificFunctions;
      value = applyFunction(name, argument, mode);
    } else if (token && /^[\d.]/.test(token)) {
      value = Number(token);
    } else {
      return NaN;
    }
    while (tokens[index] === "%" || tokens[index] === "!") {
      value = tokens[index++] === "%" ? value / 100 : scientificFunctions.fact(value);
    }
    return value;
  }

  function parseBinary(minPrecedence: number, depth = 0): number {
    if (depth > 256) return NaN;
    let value = parseOperand(depth);
    while (index < tokens.length) {
      const token = tokens[index] ?? "";
      const operation = operations[token];
      if (!Object.hasOwn(operations, token) || !operation || operation.precedence < minPrecedence) {
        break;
      }
      index++;
      const right = parseBinary(operation.precedence + 1, depth + 1);
      if (!Number.isFinite(value) || !Number.isFinite(right)) return NaN;
      value = operation.execute(value, right);
    }
    return value;
  }

  const result = parseBinary(1);
  return index === tokens.length ? result : NaN;
}
