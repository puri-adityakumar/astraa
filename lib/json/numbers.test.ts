import { describe, expect, it } from "vitest";
import { jsonToCsv } from "./convert/csv";
import { jsonToMarkdown } from "./convert/markdown";
import { jsonToYaml, yamlToJson } from "./convert/yaml";
import { flatten } from "./flatten";
import { generateJsonSchema } from "./generate/json-schema";
import { generateZod } from "./generate/zod";
import { isNumberInput, parseJson, parseNumber } from "./numbers";
import { applyPatch } from "./patch";
import { repair } from "./repair";
import { serialize } from "./serialize";

const compact = { indent: 0, sortKeys: false } as const;
const fields = "\"id\":9007199254740993,\"z\":1e400,\"small\":1e-400,\"zero\":-0,\"ratio\":1.2300";

describe("JSON number sources", () => {
  it.each(["-0", "1.2300", "9007199254740993", "-9E+3000", "1e-400", "0.12345678901234567890"])(
    "preserves %s as a numeric root across worker transfer",
    (token) => {
      const value = structuredClone(parseJson(token));
      expect(serialize(value, compact)).toBe(token);
      expect(flatten(value, new Set())[0]).toMatchObject({ type: "number", preview: token });
    },
  );

  it("keeps string escapes, number-like keys, object lookalikes and array order distinct", () => {
    const input = String.raw`{"1e400":"\"-0\\1.23","rawJSON":"-0","__proto__":[-0,0,1e400]}`;
    expect(serialize(parseJson(input), compact)).toBe(input);
    const sorted = serialize(parseJson(input), { indent: 0, sortKeys: true });
    expect(sorted).toBe(
      String.raw`{"1e400":"\"-0\\1.23","__proto__":[-0,0,1e400],"rawJSON":"-0"}`,
    );
  });

  it("moves number spellings with their values on delete, insert, edit and key sort", () => {
    const input = parseJson("{\"z\":[-1,0.000,0e4,1.0],\"a\":1e-400}");
    const removed = applyPatch(input, "z[0]", "remove");
    const added = applyPatch(removed, "z", "add", parseNumber("9007199254740993"));
    const edited = applyPatch(added, "z[1]", "set", parseNumber("3.4E+19"));
    expect(serialize(edited, { ...compact, sortKeys: true })).toBe(
      "{\"a\":1e-400,\"z\":[0.000,3.4E+19,1.0,9007199254740993]}",
    );
  });

  it.each(["", "-", "1.", "1e", "Infinity", "01", "0xF", "1,2", " 0"])(
    "rejects invalid number edits: %j",
    (value) => {
      expect(isNumberInput(value)).toBe(false);
      expect(() => parseNumber(value)).toThrow();
    },
  );

  it("does not turn invalid input into valid JSON by replacing tokens", () => {
    expect(() => parseJson("[1e400,01]")).toThrow();
  });

  it("can pass a long quoted string without recursive matching", () => {
    const source = `{"text":"${"x".repeat(16 * 1024 * 1024)}","id":1e400}`;
    expect(serialize(parseJson(source), compact)).toBe(source);
  });

  it.each(["1.00", "-0"])("restores %s past the recursive reviver limit", (token) => {
    const depth = 10_000;
    const source = "[".repeat(depth) + token + "]".repeat(depth);
    let value = parseJson(source);
    let levels = 0;
    while (Array.isArray(value)) {
      value = value[0]!;
      levels++;
    }
    expect(levels).toBe(depth);
    expect(serialize(value, compact)).toBe(token);
  });

  it("keeps valid numeric tokens during repair", async () => {
    const fixed = await repair(`{${fields},}`);
    expect(fixed).toEqual({ ok: true, text: `{${fields}}` });
  });

  it("retains exact values in tabular exports and a YAML round trip", async () => {
    const source = `[{${fields}}]`;
    const value = parseJson(source);
    expect(await jsonToCsv(value)).toContain("9007199254740993,1e400,1e-400,-0,1.2300");
    expect(jsonToMarkdown(value)).toContain("9007199254740993 | 1e400 | 1e-400 | -0 | 1.2300");
    const yaml = await jsonToYaml(value);
    const back = await yamlToJson(yaml);
    expect(back.ok && serialize(back.value, compact)).toBe(source);
  });

  it("reports unsupported YAML numbers rather than importing null", async () => {
    expect((await yamlToJson("limit: .inf")).ok).toBe(false);
  });

  it("emits repeated JSON rows directly without YAML references", async () => {
    const row = parseJson("{\"n\":1.00}");
    expect(await jsonToYaml([row, row])).toBe("- 'n': 1.00\n- 'n': 1.00\n");
  });

  it("does not drop numeric columns introduced after the first CSV row", async () => {
    const input = "[{\"name\":\"one\"},{\"name\":\"two\",\"id\":9007199254740993}]";
    expect(await jsonToCsv(parseJson(input))).toBe("name,id\r\none,\r\ntwo,9007199254740993");
  });

  it("leaves inherited CSV cells empty but keeps explicit names and tokens", async () => {
    const input = "[{\"id\":1},{\"id\":2,\"constructor\":1.00,\"toString\":-0," +
      "\"__proto__\":9007199254740993},{\"id\":3}]";
    expect(await jsonToCsv(parseJson(input))).toBe(
      "id,constructor,toString,__proto__\r\n1,,,\r\n2,1.00,-0,9007199254740993\r\n3,,,",
    );
  });

  it("infers integer types from exact scale rather than rounded values", async () => {
    const input =
      "{\"tiny\":1e-400,\"big\":1e400,\"rounded\":1.000000000000000001,\"whole\":20e-1}";
    expect(generateJsonSchema(parseJson(input)).properties).toEqual({
      tiny: { type: "number" },
      big: { type: "integer" },
      rounded: { type: "number" },
      whole: { type: "integer" },
    });
    expect(await generateZod(input, "Doc")).toContain("tiny: z.number(),");
  });
});
