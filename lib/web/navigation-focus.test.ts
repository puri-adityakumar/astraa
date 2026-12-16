import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { focusDirectory, restoreWebFocus } from "./navigation-focus";

function control(top: number, width = 44) {
  const target = {
    isConnected: true,
    getBoundingClientRect: () => ({
      top,
      bottom: top + 44,
      left: 12,
      right: 12 + width,
      width,
      height: 44,
    }),
    getClientRects: () => (width ? [{}] : []),
    closest: () => null,
    focus: vi.fn(() => {
      Object.assign(document, { activeElement: target });
    }),
  };
  return target as unknown as HTMLElement;
}

describe("Web navigation focus restoration", () => {
  let search: HTMLElement;
  let menu: HTMLElement;

  beforeEach(() => {
    search = control(24);
    menu = control(8, 0);
    vi.stubGlobal("window", {
      innerHeight: 844,
      innerWidth: 390,
      location: { pathname: "/tools" },
      scrollTo: vi.fn(),
    });
    vi.stubGlobal("document", {
      activeElement: null,
      querySelectorAll: () => [menu, search],
      getElementById: vi.fn().mockReturnValue(control(0)),
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("moves from the persistent footer to main without changing the departing history entry", () => {
    focusDirectory("/explore");
    expect(document.getElementById).toHaveBeenCalledWith("main-content");
    expect(document.activeElement).toBe(document.getElementById("main-content"));
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("returns to the top even when the footer links to the current directory", () => {
    focusDirectory("/tools");
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("returns to a visible shortcut origin without moving the page", () => {
    const card = control(320);
    restoreWebFocus(card);
    expect(card.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(search.focus).not.toHaveBeenCalled();
  });

  it.each([-1173, 2915])("uses Search when the original control scrolled to y=%i", (y) => {
    const card = control(y);
    restoreWebFocus(card);
    expect(card.focus).not.toHaveBeenCalled();
    expect(search.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("skips a menu trigger hidden by a desktop breakpoint after rotation", () => {
    restoreWebFocus(menu);
    expect(menu.focus).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(search);
  });

  it("does not move focus back into the shell after the original page unmounts", () => {
    const card = control(320);
    Object.assign(card, { isConnected: false });
    restoreWebFocus(card);
    expect(card.focus).not.toHaveBeenCalled();
    expect(search.focus).not.toHaveBeenCalled();
  });
});
