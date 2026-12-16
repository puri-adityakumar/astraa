import { describe, expect, it } from "vitest";

import { markdownWorkspaceShortcut } from "./workspace-shortcut";

const key = (key: string, flags: Partial<Parameters<typeof markdownWorkspaceShortcut>[0]> = {}) =>
  markdownWorkspaceShortcut({
    key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, isComposing: false,
    defaultPrevented: false, ...flags,
  }, true);

describe("Markdown workspace shortcuts", () => {
  it("lets Alt+Enter expand or exit without consuming normal Enter or modified variants", () => {
    expect(key("Enter", { altKey: true })).toBe("fullscreen");
    expect(key("Enter")).toBeNull();
    expect(key("Enter", { altKey: true, ctrlKey: true })).toBeNull();
    expect(key("Enter", { altKey: true, shiftKey: true })).toBeNull();
  });

  it("recognizes save on Windows and Mac without consuming bare letters or Save As", () => {
    expect(key("s", { ctrlKey: true })).toBe("save");
    expect(key("s", { metaKey: true })).toBe("save");
    expect(key("s")).toBeNull();
    expect(key("s", { ctrlKey: true, altKey: true })).toBeNull();
    expect(key("S", { ctrlKey: true, shiftKey: true })).toBeNull();
  });

  it("does not interrupt composition, child shortcuts, or an unmodified Escape", () => {
    expect(key("Enter", { altKey: true, isComposing: true })).toBeNull();
    expect(key("s", { ctrlKey: true, defaultPrevented: true })).toBeNull();
    expect(key("Escape")).toBeNull();
  });

  it("does not hijack browser Save in preview mode", () => {
    expect(markdownWorkspaceShortcut({
      key: "s", altKey: false, ctrlKey: true, metaKey: false, shiftKey: false, isComposing: false,
      defaultPrevented: false,
    }, false)).toBeNull();
  });
});
