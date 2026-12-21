export type Operation = {
  symbol: string;
  precedence: number;
  execute: (a: number, b: number) => number;
};

function decimalParts(value: number): [number, number] {
  const [mantissa = "", exponent] = value.toExponential().split("e");
  const digits = mantissa.replace(".", "");
  return [Number(digits), Number(exponent) - (mantissa.split(".")[1]?.length ?? 0)];
}

function decimalOperation(a: number, b: number, op: "+" | "-" | "*"): number {
  const execute = (x: number, y: number) => (op === "+" ? x + y : op === "-" ? x - y : x * y);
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

export function decimalAdd(a: number, b: number): number {
  return decimalOperation(a, b, "+");
}

export function decimalSubtract(a: number, b: number): number {
  return decimalOperation(a, b, "-");
}

function decimalRemainder(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return NaN;
  if (Number.isSafeInteger(a) && Number.isSafeInteger(b)) {
    const r = a % b;
    return r === 0 ? 0 : r;
  }
  const [left, x] = decimalParts(a);
  const [right, y] = decimalParts(b);
  const exponent = Math.min(x, y);
  const first = left * 10 ** (x - exponent);
  const second = right * 10 ** (y - exponent);
  if (Number.isSafeInteger(first) && Number.isSafeInteger(second) && second !== 0) {
    const rem = first % second;
    return rem === 0 ? 0 : Number(`${rem}e${exponent}`);
  }
  const native = a % b;
  return native === 0 ? 0 : native;
}

function nthRoot(x: number, y: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(y) || y === 0) return NaN;
  if (y === 1) return x;
  if (y === 2) return Math.sqrt(x);
  if (y === 3) return Math.cbrt(x);
  if (x === 0) return y > 0 ? 0 : NaN;
  if (x < 0) {
    if (!Number.isInteger(y) || Math.abs(y % 2) !== 1) return NaN;
    const mag = Math.pow(-x, 1 / y);
    const rounded = Math.round(mag);
    if (Number.isSafeInteger(-x) && Math.pow(rounded, y) === -x) return -rounded;
    return -mag;
  }
  const result = Math.pow(x, 1 / y);
  const rounded = Math.round(result);
  if (Number.isSafeInteger(x) && Number.isSafeInteger(y) && Math.pow(rounded, y) === x) {
    return rounded;
  }
  return result;
}

function logBase(x: number, base: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(base)) return NaN;
  if (x <= 0 || base <= 0 || base === 1) return NaN;
  const result = Math.log(x) / Math.log(base);
  const rounded = Math.round(result);
  if (Number.isSafeInteger(x) && Number.isSafeInteger(base) && Math.pow(base, rounded) === x) {
    return rounded;
  }
  return result;
}

function permutations(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) return NaN;
  let result = 1;
  for (let i = 0; i < r; i++) {
    result *= n - i;
    if (!Number.isFinite(result)) return Infinity;
  }
  return result;
}

function combinations(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) return NaN;
  const k = Math.min(r, n - r);
  let result = 1;
  for (let i = 1; i <= k; i++) {
    result = (result * (n - k + i)) / i;
    if (!Number.isFinite(result)) return Infinity;
  }
  return result <= Number.MAX_SAFE_INTEGER ? Math.round(result) : result;
}

export const operations: { [key: string]: Operation } = {
  "+": { symbol: "+", precedence: 1, execute: (a, b) => decimalOperation(a, b, "+") },
  "-": { symbol: "-", precedence: 1, execute: (a, b) => decimalOperation(a, b, "-") },
  "*": { symbol: "×", precedence: 2, execute: (a, b) => decimalOperation(a, b, "*") },
  "/": { symbol: "÷", precedence: 2, execute: (a, b) => a / b },
  mod: { symbol: "mod", precedence: 2, execute: decimalRemainder },
  "^": { symbol: "^", precedence: 3, execute: (a, b) => Math.pow(a, b) },
  yroot: { symbol: "ʸ√", precedence: 3, execute: nthRoot },
  logbase: { symbol: "logᵧ", precedence: 3, execute: logBase },
  ncr: { symbol: "nCr", precedence: 3, execute: combinations },
  npr: { symbol: "nPr", precedence: 3, execute: permutations },
};

const OPERATOR_ALIASES: Record<string, string> = {
  "ʸ√": "yroot",
  "logᵧ": "logbase",
  nCr: "ncr",
  nPr: "npr",
};

export const scientificFunctions = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sec: (n: number) => 1 / Math.cos(n),
  csc: (n: number) => 1 / Math.sin(n),
  cot: (n: number) => 1 / Math.tan(n),
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  asinh: Math.asinh,
  acosh: Math.acosh,
  atanh: Math.atanh,
  sech: (n: number) => 1 / Math.cosh(n),
  csch: (n: number) => 1 / Math.sinh(n),
  coth: (n: number) => 1 / Math.tanh(n),
  log: Math.log10,
  ln: Math.log,
  log2: Math.log2,
  exp: Math.exp,
  pow10: (n: number) => Math.pow(10, n),
  pow2: (n: number) => Math.pow(2, n),
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  sq: (n: number) => decimalOperation(n, n, "*"),
  cube: (n: number) => decimalOperation(decimalOperation(n, n, "*"), n, "*"),
  abs: Math.abs,
  inv: (n: number) => 1 / n,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  fact: (n: number) => {
    if (n < 0 || !Number.isInteger(n)) return NaN;
    if (n > 170) return Infinity;
    if (n === 0 || n === 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
  },
};

const FORWARD_TRIG = new Set(["sin", "cos", "tan", "sec", "csc", "cot"]);
const INVERSE_TRIG = new Set(["asin", "acos", "atan"]);
const PHI = (1 + Math.sqrt(5)) / 2;

/**
 * Display text for a computed value, or null when the value is not a real
 * number (NaN, ±Infinity). Division by zero, literal overflow (1e999),
 * exponent overflow and domain errors all surface through here so the UI
 * rejects them instead of printing a raw sentinel.
 */
export function formatFiniteResult(value: number): string | null {
  return Number.isFinite(value) ? String(value) : null;
}

export function formatScientificResult(value: number): string | null {
  if (!Number.isFinite(value)) return null;
  const normalized = value === 0 ? 0 : value;
  return normalized.toExponential();
}

export type AngleMode = "RAD" | "DEG" | "GRAD";

function halfTurnFor(mode: AngleMode): number {
  if (mode === "DEG") return 180;
  if (mode === "GRAD") return 200;
  return Math.PI;
}

function applyFunction(
  name: keyof typeof scientificFunctions,
  n: number,
  mode: AngleMode,
): number {
  if (!Number.isFinite(n)) return NaN;

  if (INVERSE_TRIG.has(name)) {
    const radians = scientificFunctions[name](n);
    if (!Number.isFinite(radians)) return NaN;
    if (mode === "RAD") return radians;
    const converted = radians * (halfTurnFor(mode) / Math.PI);
    return Number(converted.toPrecision(15));
  }

  if (!FORWARD_TRIG.has(name)) {
    return scientificFunctions[name](n);
  }

  const halfTurn = halfTurnFor(mode);
  const angle = n % (2 * halfTurn);
  const quarterTurn = halfTurn / 2;
  const turns = Math.round(n / quarterTurn);
  const isPole =
    mode !== "RAD"
      ? Math.abs(angle % halfTurn) === quarterTurn
      : Math.abs(turns % 2) === 1 && turns * quarterTurn === n;
  const isHalfTurn = angle % halfTurn === 0;

  if (isPole) {
    if (name === "tan" || name === "sec") return NaN;
    if (name === "cos" || name === "cot") return 0;
  }
  if (isHalfTurn) {
    if (name === "sin" || name === "tan") return 0;
    if (name === "csc" || name === "cot") return NaN;
  }

  const radians = mode === "RAD" ? n : angle * (Math.PI / halfTurn);
  const result = scientificFunctions[name](radians);

  if (mode === "DEG") {
    const modHalf = Math.abs(angle % 180);
    if (modHalf === 30) {
      if (name === "sin") return 0.5 * Math.sign(result);
      if (name === "csc") return 2 * Math.sign(result);
    }
    if (modHalf === 60) {
      if (name === "cos") return 0.5 * Math.sign(result);
      if (name === "sec") return 2 * Math.sign(result);
    }
  }

  if ((name === "tan" || name === "cot") && Math.abs(angle % (halfTurn / 2)) === halfTurn / 4) {
    return Math.sign(result);
  }
  return result;
}

const TOKEN_RE =
  /(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|log2|pow10|pow2|logbase|logᵧ|yroot|ʸ√|nCr|nPr|ncr|npr|Ans|ans|[a-z]+|[πτφ√∛()!+\-*/^%]/g;

export function calculatorTokens(expression: string): RegExpExecArray[] | null {
  const normalized = expression
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-");
  const matches = Array.from(normalized.matchAll(TOKEN_RE));
  return matches.map((match) => match[0]).join("") === normalized.replace(/\s+/g, "")
    ? matches
    : null;
}

export function evaluateExpression(
  expression: string,
  mode: AngleMode = "RAD",
  ans = 0,
): number {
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
    } else if (token === "τ" || token === "tau") {
      value = 2 * Math.PI;
    } else if (token === "e") {
      value = Math.E;
    } else if (token === "φ" || token === "phi") {
      value = PHI;
    } else if (token === "Ans" || token === "ans") {
      value = ans;
    } else if (
      token === "√" ||
      token === "∛" ||
      (token && Object.hasOwn(scientificFunctions, token))
    ) {
      if (tokens[index++] !== "(") return NaN;
      const argument = parseBinary(1, depth + 1);
      if (tokens[index++] !== ")") return NaN;
      const name =
        token === "√"
          ? "sqrt"
          : token === "∛"
            ? "cbrt"
            : (token as keyof typeof scientificFunctions);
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
      const rawToken = tokens[index] ?? "";
      const token = OPERATOR_ALIASES[rawToken] ?? rawToken;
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
