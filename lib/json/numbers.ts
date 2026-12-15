import type { JsonValue, SourceNumber } from "./types";

const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/;
const TOKEN = new RegExp(`\\\\.|"|${NUMBER.source}`, "g");
const NUMBER_INPUT = new RegExp(`^${NUMBER.source}$`);

export function isNumberInput(input: string): boolean {
  return NUMBER_INPUT.test(input);
}

export function isSourceNumber(value: unknown): value is SourceNumber {
  return value instanceof String;
}

export function mapNumberTokens(text: string, map: (token: string) => string): string {
  let quoted = false;
  let start = 0;
  let result = "";
  for (const match of text.matchAll(TOKEN)) {
    const token = match[0];
    if (token === "\"") {
      quoted = !quoted;
    } else if (!quoted) {
      result += text.slice(start, match.index) + map(token);
      start = match.index + token.length;
    }
  }
  return result + text.slice(start);
}

export function parseNumber(token: string): number | SourceNumber {
  if (!isNumberInput(token)) throw new SyntaxError("Invalid JSON number");
  const value = Number(token);
  return String(value) === token ? value : new String(token);
}

export function isInteger(value: number | SourceNumber): boolean {
  if (typeof value === "number") return Number.isInteger(value);
  const [mantissa = "", exponent = "0"] = value.toString().split(/e/i);
  const fraction = mantissa.split(".")[1] ?? "";
  const decimals = fraction.length - Number(exponent);
  return decimals <= 0 || !/[1-9]/.test(mantissa.replace(".", "").slice(-decimals));
}

export function parseJson(text: string): JsonValue {
  const parsed: JsonValue = JSON.parse(text);
  if (!/-0|\d{16}|\d[.eE]/.test(text)) return parsed;
  const numbers: JsonValue[] = [];
  let changed = false;
  const indexed = mapNumberTokens(text, (token) => {
    const value = parseNumber(token);
    if (isSourceNumber(value)) changed = true;
    numbers.push(value);
    return String(numbers.length - 1);
  });
  if (!changed) return parsed;
  const root = { value: JSON.parse(indexed) as JsonValue };
  const pending: object[] = [root];
  while (pending.length) {
    const container = pending.pop() as Record<string, JsonValue>;
    for (const key of Object.keys(container)) {
      const item = container[key];
      if (typeof item === "number") container[key] = numbers[item] as JsonValue;
      else if (item !== null && typeof item === "object") pending.push(item);
    }
  }
  return root.value;
}
