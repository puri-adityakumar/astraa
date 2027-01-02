import { beforeEach, describe, expect, it } from "vitest";
import { useJsonEditor } from "@/lib/stores/json-editor";
import { MAX_PERSIST_BYTES } from "../defaults";
import { MAX_CSV_BYTES } from "./csv";
import { previewCsv, replaceWithCsv } from "./csv-import";

const draft = '{"keep":"existing draft"}';
const csv = 'sku,item,stock\n007,"Tea, mint",12\n018,Cocoa,8\n024,Chamomile,15';

beforeEach(() => {
  const editor = useJsonEditor.getState();
  editor.reset();
  editor.setText(draft);
  editor.setView("convert");
  editor.setConvertFormat("csv");
});

describe("CSV staging", () => {
  it("keeps cancel, errors and a valid preview out of the saved draft until Replace", async () => {
    const before = useJsonEditor.getState();
    const saved = useJsonEditor.persist.getOptions().partialize!;
    const preview = await previewCsv(csv, 2);
    expect(preview).toMatchObject({ ok: true, count: 3, exceedsDraft: false });
    expect(replaceWithCsv(null)).toBe(false);
    expect(replaceWithCsv(await previewCsv("a,b\n1", 2))).toBe(false);
    expect(useJsonEditor.getState()).toBe(before);
    expect(saved(useJsonEditor.getState())).toMatchObject({ text: draft });

    expect(replaceWithCsv(preview)).toBe(true);
    const editor = useJsonEditor.getState();
    expect(editor.view).toBe("text");
    expect(JSON.parse(editor.text)).toEqual([
      { sku: "007", item: "Tea, mint", stock: "12" },
      { sku: "018", item: "Cocoa", stock: "8" },
      { sku: "024", item: "Chamomile", stock: "15" },
    ]);
    expect(saved(editor)).toMatchObject({ text: editor.text });
    expect(JSON.stringify(saved(editor))).not.toContain("sku,item,stock");
  });

  it("does not overwrite a draft still loading from storage", async () => {
    useJsonEditor.setState({ draftReady: false });
    expect(replaceWithCsv(await previewCsv(csv, 2))).toBe(false);
    expect(useJsonEditor.getState().text).toBe(draft);
  });

  it("samples only five rows but checks and imports all rows from a local file", async () => {
    const source = `n\r\n${Array.from({ length: 100 }, (_, i) => i).join("\r\n")}`;
    const preview = await previewCsv(new File([source], "numbers.CSV"), "tab");
    expect(preview.ok).toBe(true);
    if (preview.ok) {
      expect(preview.sample).toHaveLength(5);
      expect(preview.count).toBe(100);
      expect(preview.json).toContain('\t\t"n": "99"');
      expect(JSON.parse(preview.json)).toHaveLength(100);
    }
    expect(await previewCsv(`${source}\r\nextra,field`, 2)).toMatchObject({
      ok: false, error: expect.stringContaining("Row 102"),
    });
  });

  it("flags JSON too large for full draft recovery before replacement", async () => {
    const source = `value\n${"x".repeat(MAX_PERSIST_BYTES)}`;
    expect(await previewCsv(source, 4)).toMatchObject({ ok: true, exceedsDraft: true });
    expect(useJsonEditor.getState().text).toBe(draft);
  });

  it("rejects non-CSV files, invalid UTF-8 and oversized files", async () => {
    for (const file of [
      new File([draft], "data.json"),
      new File([new Uint8Array([0xff, 0xfe, 0x00])], "invalid.csv"),
      new File([new Uint8Array(MAX_CSV_BYTES + 1)], "large.csv"),
    ]) {
      expect(await previewCsv(file, 2)).toMatchObject({ ok: false, source: "" });
    }
    expect(useJsonEditor.getState().text).toBe(draft);
  });
});
