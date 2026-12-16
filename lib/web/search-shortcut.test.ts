import { describe, expect, it } from "vitest";
import { searchShortcut } from "./search-shortcut";

const key = {
  key: "k",
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  isComposing: false,
  defaultPrevented: false,
};

describe("Web search shortcuts", () => {
  it.each(["ctrlKey", "metaKey"])("supports both search chords with %s", (modifier) => {
    const event = { ...key, [modifier]: true };
    expect(searchShortcut(event)).toBe("toggle");
    expect(searchShortcut({ ...event, key: "K" })).toBe("toggle");
    expect(searchShortcut({ ...event, key: "/" })).toBe("focus");
    expect(searchShortcut({ ...event, key: "Enter" })).toBeNull();
  });

  it.each(["k", "/", "Escape"])("leaves unmodified %s to the focused control", (value) => {
    expect(searchShortcut({ ...key, key: value })).toBeNull();
  });

  it.each(["altKey", "shiftKey", "isComposing", "defaultPrevented"])(
    "does not claim chords with %s",
    (flag) => {
      const event = { ...key, ctrlKey: true, [flag]: true };
      expect(searchShortcut(event)).toBeNull();
      expect(searchShortcut({ ...event, key: "/" })).toBeNull();
    },
  );
});
