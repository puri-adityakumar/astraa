import { describe, expect, it } from "vitest";
import { scrollAction, transcriptOverflows } from "./scroll-policy";

describe("scrollAction", () => {
  it("keeps a fresh empty home at the top", () => {
    expect(
      scrollAction({ panelOpen: false, panelChanged: false, hasEntries: false }),
    ).toBe("top");
  });

  it("keeps the home at the top after /clear", () => {
    // /clear empties the entries and closes the panel in one commit.
    expect(
      scrollAction({ panelOpen: false, panelChanged: true, hasEntries: false }),
    ).toBe("top");
  });

  it("keeps an empty home at the top when a panel closes", () => {
    expect(
      scrollAction({ panelOpen: false, panelChanged: true, hasEntries: false }),
    ).toBe("top");
  });

  it("chases the bottom when an answer lands in nonempty scrollback", () => {
    expect(
      scrollAction({ panelOpen: false, panelChanged: false, hasEntries: true }),
    ).toBe("bottom");
  });

  it("chases the bottom when a panel closes onto remaining scrollback", () => {
    expect(
      scrollAction({ panelOpen: false, panelChanged: true, hasEntries: true }),
    ).toBe("bottom");
  });

  it("scrolls a newly opened or switched panel to the top of the column", () => {
    expect(
      scrollAction({ panelOpen: true, panelChanged: true, hasEntries: false }),
    ).toBe("panel");
    expect(
      scrollAction({ panelOpen: true, panelChanged: true, hasEntries: true }),
    ).toBe("panel");
  });

  it("never scroll-jacks while a panel stays open", () => {
    expect(
      scrollAction({ panelOpen: true, panelChanged: false, hasEntries: true }),
    ).toBe("none");
  });

  it("does not scroll a directly loaded panel", () => {
    expect(
      scrollAction({ panelOpen: true, panelChanged: false, hasEntries: false }),
    ).toBe("none");
  });

  it("returns to the current panel on an explicit reopen after an inline answer", () => {
    const mounted = { panelOpen: true, panelChanged: false, hasEntries: true };
    expect(scrollAction({ ...mounted, request: "answer" })).toBe("answer");
    expect(scrollAction({ ...mounted, request: "refocus" })).toBe("refocus");
    expect(scrollAction({ ...mounted, request: null })).toBe("none");
  });

  it("ignores requests for a panel that has changed or closed", () => {
    const changed = { panelChanged: true, hasEntries: true, request: "refocus" } as const;
    expect(scrollAction({ ...changed, panelOpen: true })).toBe("panel");
    expect(scrollAction({ ...changed, panelOpen: false })).toBe("bottom");
  });
});

describe("transcriptOverflows", () => {
  it("is false while the column shows everything", () => {
    expect(transcriptOverflows(600, 600)).toBe(false);
    expect(transcriptOverflows(240, 600)).toBe(false);
  });

  it("ignores sub-pixel rounding up to one pixel", () => {
    expect(transcriptOverflows(600.4, 600)).toBe(false);
  });

  it("is true once content passes the fold by more than a pixel", () => {
    expect(transcriptOverflows(601.4, 600)).toBe(true);
    expect(transcriptOverflows(1714, 600)).toBe(true);
  });
});
