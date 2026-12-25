import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearDraft, flushDraft, recoverDraft, updateDraft, useLatex } from "./latex";

const storage = vi.hoisted(() => ({
  getItem: vi.fn<() => Promise<string | null>>(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
}));
vi.mock("./storage", () => ({ createZustandStorage: () => storage }));

describe("interrupted LaTeX saves", () => {
  const draft = { name: "notes.tex", source: "latest", images: [] };
  const pending = "latex-draft-v1-pending";
  const local = new Map<string, string>();

  beforeEach(() => {
    useLatex.setState(useLatex.getInitialState(), true);
    local.clear();
    vi.stubGlobal("localStorage", {
      setItem: (key: string, value: string) => local.set(key, value),
      getItem: (key: string) => local.get(key) ?? null,
      removeItem: (key: string) => local.delete(key),
    });
    storage.getItem.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("records pending edits synchronously and clears both copies on request", async () => {
    updateDraft(draft);
    flushDraft();
    expect(local.get(pending)).toContain("latest");
    await clearDraft();
    expect(local.has(pending)).toBe(false);
    expect(storage.removeItem).toHaveBeenCalledWith("latex-draft-v1");
  });

  it.each([1, 2])("reuses persisted images only for the same document (%i)", async (id) => {
    const images = [{ name: "plot.png", data: "AQ==" }];
    const saved = { ...draft, documentId: 1, updated: 1, source: "before", images };
    storage.getItem.mockResolvedValueOnce(JSON.stringify(saved));
    local.set(pending, JSON.stringify({ ...draft, documentId: id, updated: 2 }));
    await recoverDraft();
    expect(useLatex.getState().draft).toEqual({ ...draft, images: id === 1 ? images : [] });
  });

  it("does not replay a checkpoint older than the confirmed save", async () => {
    local.set(pending, JSON.stringify({ ...draft, updated: 1, source: "before" }));
    storage.getItem.mockResolvedValueOnce(JSON.stringify({ ...draft, updated: 2 }));
    await recoverDraft();
    expect(useLatex.getState().draft).toEqual(draft);
    expect(local.has(pending)).toBe(false);
  });
});
