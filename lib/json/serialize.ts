import { isSourceNumber, mapNumberTokens } from "./numbers";
import type { IndentOption, JsonValue } from "./types";

type SerializeOptions = {
  indent: IndentOption | 0;
  sortKeys: boolean;
};

const { rawJSON } = JSON as typeof JSON & { rawJSON?: (source: string) => object };

function sortDeep(value: JsonValue): JsonValue {
  if (isSourceNumber(value)) return value;
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value && typeof value === "object") {
    const out: Record<string, JsonValue> = Object.create(null);
    for (const key of Object.keys(value).sort()) {
      out[key] = sortDeep((value as Record<string, JsonValue>)[key] as JsonValue);
    }
    return out;
  }
  return value;
}

export function serialize(value: JsonValue, opts: SerializeOptions): string {
  const indent = opts.indent === "tab" ? "\t" : opts.indent;
  const prepared = opts.sortKeys ? sortDeep(value) : value;
  if (rawJSON) {
    try {
      return JSON.stringify(prepared, (_, item: JsonValue) =>
        isSourceNumber(item) ? rawJSON(item.valueOf()) : item, indent);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
  const sources = new Map<number, string>();
  let index = 0;
  const output = JSON.stringify(prepared, (_, item: JsonValue) => {
    if (isSourceNumber(item)) {
      sources.set(index++, item.valueOf());
      return 0;
    }
    if (typeof item === "number") index++;
    return item;
  }, indent);
  if (!sources.size) return output;
  index = 0;
  return mapNumberTokens(output, (token) => sources.get(index++) ?? token);
}
