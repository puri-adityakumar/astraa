import { describe, it, expect, vi } from "vitest";
import { jsonToCsv, csvToJson, isCsvCompatible, MAX_CSV_BYTES } from "./csv";

describe("isCsvCompatible", () => {
  it("returns true for array of flat objects", () => {
    expect(isCsvCompatible([{ a: 1 }, { a: 2 }])).toBe(true);
  });

  it("returns false for nested object inside array", () => {
    expect(isCsvCompatible([{ a: { b: 1 } }])).toBe(false);
  });

  it("returns false for non-array", () => {
    expect(isCsvCompatible({ a: 1 })).toBe(false);
  });

  it("returns false for empty array", () => {
    expect(isCsvCompatible([])).toBe(false);
  });
});

describe("jsonToCsv", () => {
  it("converts array of objects to CSV", async () => {
    const out = await jsonToCsv([{ a: 1, b: "x" }, { a: 2, b: "y" }]);
    expect(out).toContain("a,b");
    expect(out).toContain("1,x");
    expect(out).toContain("2,y");
  });
});

describe("csvToJson", () => {
  it("parses CSV into array of objects", async () => {
    const result = await csvToJson("a,b\n1,x\n2,y");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual([{ a: "1", b: "x" }, { a: "2", b: "y" }]);
    }
  });

  it("preserves strings, empty cells, CRLF, quoted delimiters and escaped quotes", async () => {
    const text = '\uFEFFsku,"item, name",stock,details\r\n'
      + '007,"Tea, mint",12,"He said ""hi""\r\nthen left"\r\n'
      + '018, Cocoa ,false,\r\n024,null,1e4,""';
    expect(await csvToJson(text)).toEqual({
      ok: true,
      headers: ["sku", "item, name", "stock", "details"],
      value: [
        {
          sku: "007", "item, name": "Tea, mint", stock: "12", details: 'He said "hi"\r\nthen left',
        },
        { sku: "018", "item, name": " Cocoa ", stock: "false", details: "" },
        { sku: "024", "item, name": "null", stock: "1e4", details: "" },
      ],
    });
  });

  it("round-trips CSV exports with a single column, unusual keys and quoted values", async () => {
    const rows = [{ "item name": "007" }, { "item name": 'two\n"lines"' }];
    expect(await csvToJson(await jsonToCsv(rows))).toMatchObject({ ok: true, value: rows });
    const parsed = await csvToJson("sku,2,__proto__,constructor,toString\n01,99,safe,ok,yes");
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.headers).toEqual(["sku", "2", "__proto__", "constructor", "toString"]);
      expect(JSON.parse(JSON.stringify(parsed.value))).toEqual([
        { sku: "01", "2": "99", ["__proto__"]: "safe", constructor: "ok", toString: "yes" },
      ]);
    }
  });

  it.each([
    ["", "header"],
    [" \t\r\n", "header"],
    ["sku,name\r\n", "data row"],
    [",item\n007,Tea", "Header 1 is blank"],
    ['id,"  ",n\n1,2,3', "Header 2 is blank"],
    ['id,"id"\n1,2', "Header 2 duplicates header 1"],
    ["id,b, id \n1,2,3", "Header 3 duplicates header 1"],
    ['x,"y\n1,2', "Header 2: malformed quotes"],
    ['id,name\n1,a"b', "Row 2, column 2: malformed quotes"],
    ['id,name\n1,"a"b"', "Row 2, column 2: malformed quotes"],
    ['id,name\n1,"a" ,x', "Row 2, column 2: malformed quotes"],
    ['id,name\n1,"a""', "Row 2, column 2: malformed quotes"],
    ['id,name\n1,"two\nlines"\n2,"open', "Row 3, column 2: malformed quotes"],
    ['id,name\n1,"two\nlines"\n2', "Row 3: expected 2 fields, found 1"],
    ["sku,item\n007,Tea,", "Row 2: expected 2 fields, found 3"],
    ["sku\n007,Tea", "Row 2: expected 1 field, found 2"],
    ["sku,item\n\n007,Tea", "Row 2: expected 2 fields, found 1"],
  ])("rejects %j with a specific location or instruction", async (text, message) => {
    const result = await csvToJson(text);
    expect(result).toEqual({ ok: false, error: expect.stringContaining(message) });
  });

  it("never logs colliding headers or their contents", async () => {
    const warn = vi.spyOn(console, "warn");
    try {
      const result = await csvToJson("private,private\nvalue,other");
      expect(result).toEqual({ ok: false, error: "Header 2 duplicates header 1." });
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("bounds UTF-8 input size, columns, cell count and repeated-key expansion", async () => {
    const large = `h\n${"é".repeat(MAX_CSV_BYTES / 2)}`;
    expect(await csvToJson(large)).toMatchObject({
      ok: false, error: expect.stringContaining("MiB"),
    });
    const wide = Array.from({ length: 257 }, (_, i) => `h${i}`).join(",");
    expect(await csvToJson(`${wide}\n1`)).toMatchObject({ ok: false });
    const header = Array.from({ length: 100 }, (_, i) => `h${i}`).join(",");
    const row = ",".repeat(99) + "\n";
    expect(await csvToJson(`${header}\n${row.repeat(2501)}`)).toMatchObject({
      ok: false, error: expect.stringContaining("250,000 cells"),
    });
    expect(await csvToJson(`${"h".repeat(1024 * 1024)}\n${"a\n".repeat(51)}`))
      .toMatchObject({ ok: false });
  });
});
