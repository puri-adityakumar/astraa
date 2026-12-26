import { isSourceNumber, parseJson } from "./numbers";
import { serialize } from "./serialize";
import type { JsonValue, SourceNumber } from "./types";

export const MAX_COMPARE_BYTES = 1024 * 1024;
export const MAX_COMPARE_DEPTH = 128;
export const MAX_COMPARE_ROWS = 100;
export const MAX_COMPARE_PATH = 1024;
const MAX_PREVIEW = 240;
export const COMPARE_SIZE_ERROR = "Compare supports up to 1 MiB per document.";

export type CompareInput = { value: JsonValue } | { error: string };
type Status = "added" | "removed" | "changed";
type Difference = {
  path: string;
  before: string | undefined;
  after: string | undefined;
  status: Status;
};

export type Comparison = {
  counts: Record<Status, number>;
  rows: Difference[];
  shortened: boolean;
  longPaths: boolean;
};

export function exceedsCompareLimit(text: string): boolean {
  if (text.length <= MAX_COMPARE_BYTES / 3) return false;
  return text.length > MAX_COMPARE_BYTES
    || new TextEncoder().encode(text).length > MAX_COMPARE_BYTES;
}

export function parseCompareInput(text: string): CompareInput {
  if (exceedsCompareLimit(text)) return { error: COMPARE_SIZE_ERROR };
  if (!text.trim()) return { error: "Enter a JSON value." };
  let depth = 0;
  let quoted = false;
  for (const [token] of text.matchAll(/\\.|"|[[\]{}]/g)) {
    if (token === '"') quoted = !quoted;
    else if (!quoted) {
      depth += token === "[" || token === "{" ? 1 : -1;
      if (depth > MAX_COMPARE_DEPTH) {
        return { error: `Compare supports up to ${MAX_COMPARE_DEPTH} levels of nesting.` };
      }
    }
  }
  try {
    return { value: parseJson(text) };
  } catch {
    return { error: "Invalid JSON. Check the syntax." };
  }
}

function isNumeric(value: JsonValue | undefined): value is number | SourceNumber {
  return typeof value === "number" || isSourceNumber(value);
}

function decimal(value: number | SourceNumber) {
  const [mantissa = "", exponent = "0"] = String(value).split(/e/i);
  const [whole = "", fraction = ""] = mantissa.replace("-", "").split(".");
  const digits = (whole + fraction).replace(/^0+/, "");
  if (!digits) return { coefficient: "0", scale: BigInt(0) };
  let end = digits.length;
  while (digits[end - 1] === "0") end--;
  return {
    coefficient: (mantissa.startsWith("-") ? "-" : "") + digits.slice(0, end),
    scale: BigInt(exponent) + BigInt(digits.length - end - fraction.length),
  };
}

function isRecord(value: JsonValue | undefined): value is Record<string, JsonValue> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    && !isSourceNumber(value);
}

function pointerSegment(key: string): string {
  return key.replaceAll("~", "~0").replaceAll("/", "~1");
}

export function displayPointer(path: string): string {
  if (!path) return "(root)";
  if (!/[\s"\\\p{Cc}\p{Cf}\p{Cs}]/u.test(path)) return path;
  return JSON.stringify(path).replace(/[\p{Cf}\u2028\u2029]/gu, (char) => char.split("")
    .map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`).join(""));
}

export function compareJson(before: JsonValue, after: JsonValue): Comparison {
  const counts = { added: 0, removed: 0, changed: 0 };
  const rows: Difference[] = [];
  let shortened = false;
  let longPaths = false;

  function preview(text: string): string {
    if (text.length <= MAX_PREVIEW) return text;
    shortened = true;
    return `${text.slice(0, MAX_PREVIEW / 2)}…${text.slice(-MAX_PREVIEW / 2)}`;
  }

  function display(value: JsonValue | undefined): string | undefined {
    if (value === undefined) return undefined;
    return preview(serialize(value, { indent: 0, sortKeys: false }));
  }

  function visit(left: JsonValue | undefined, right: JsonValue | undefined, path: string) {
    if (left === right) return;
    if (isNumeric(left) && isNumeric(right) && (isSourceNumber(left) || isSourceNumber(right))) {
      const a = decimal(left);
      const b = decimal(right);
      if (a.coefficient === b.coefficient && a.scale === b.scale) return;
    } else if (Array.isArray(left) && Array.isArray(right)) {
      for (let i = 0; i < Math.max(left.length, right.length); i++) {
        visit(left[i], right[i], `${path}/${i}`);
      }
      return;
    } else if (isRecord(left) && isRecord(right)) {
      const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
      for (const key of [...keys].sort()) {
        visit(
          Object.hasOwn(left, key) ? left[key] : undefined,
          Object.hasOwn(right, key) ? right[key] : undefined,
          `${path}/${pointerSegment(key)}`,
        );
      }
      return;
    }
    const status = left === undefined ? "added" : right === undefined ? "removed" : "changed";
    counts[status]++;
    if (rows.length === MAX_COMPARE_ROWS) return;
    if (path.length > MAX_COMPARE_PATH) {
      longPaths = true;
      return;
    }
    rows.push({ path, before: display(left), after: display(right), status });
  }

  visit(before, after, "");
  return { counts, rows, shortened, longPaths };
}
