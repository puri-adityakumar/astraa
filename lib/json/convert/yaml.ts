import { isNumberInput, isSourceNumber, parseNumber } from "../numbers";
import type { Type } from "js-yaml";
import type { JsonValue } from "../types";

export type YamlResult =
  | { ok: true; value: JsonValue }
  | { ok: false; error: string };

export async function jsonToYaml(value: JsonValue): Promise<string> {
  const yaml = await import("js-yaml");
  const number = new yaml.Type("json-number", {
    kind: "scalar",
    resolve: () => false,
    predicate: isSourceNumber,
    represent: String,
  });
  const schema = yaml.JSON_SCHEMA.extend({ implicit: [number] });
  return yaml.dump(value, { indent: 2, lineWidth: 100, schema, noRefs: true });
}

export async function yamlToJson(text: string): Promise<YamlResult> {
  try {
    const yaml = await import("js-yaml");
    const { types } = yaml as typeof yaml & { types: { int: Type; float: Type } };
    const implicit = Object.entries({ int: types.int, float: types.float }).map(([tag, type]) =>
      new yaml.Type(`tag:yaml.org,2002:${tag}`, {
        kind: "scalar",
        resolve: type.resolve,
        construct: (input: string) => {
          if (isNumberInput(input)) return parseNumber(input);
          const value: number = type.construct(input);
          const unsafeInteger = Number.isInteger(value) && !Number.isSafeInteger(value);
          if (!Number.isFinite(value) || unsafeInteger) {
            throw new Error("Use a JSON number or quote this YAML value to keep it exact.");
          }
          return value;
        },
      }),
    );
    const schema = yaml.JSON_SCHEMA.extend({ implicit });
    const value = yaml.load(text, { schema }) as JsonValue | undefined;
    if (value === undefined) return { ok: false, error: "YAML document is empty." };
    JSON.stringify(value);
    return { ok: true, value };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
