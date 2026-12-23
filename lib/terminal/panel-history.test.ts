import { describe, expect, it } from "vitest";
import {
  closePanelTransition,
  homeDocTitle,
  openPanelTransition,
  PANEL_STATE_KEY,
  popstatePanel,
  toolDocTitle,
} from "./panel-history";

describe("openPanelTransition", () => {
  it("pushes when opening from home", () => {
    expect(openPanelTransition(null, "calculator")).toEqual({
      kind: "push",
      url: "/tools/calculator",
      state: { [PANEL_STATE_KEY]: "calculator" },
      title: "Scientific Calculator | Astraa",
      panel: "calculator",
    });
  });

  it("does nothing when the same panel is already open", () => {
    expect(openPanelTransition("calculator", "calculator").kind).toBe("none");
  });

  it("replaces when switching from one panel to another", () => {
    expect(openPanelTransition("calculator", "units")).toEqual({
      kind: "replace",
      url: "/tools/units",
      state: { [PANEL_STATE_KEY]: "units" },
      title: "Unit Converter | Astraa",
      panel: "units",
    });
    expect(openPanelTransition("units", "base64")).toEqual({
      kind: "replace",
      url: "/tools/base64",
      state: { [PANEL_STATE_KEY]: "base64" },
      title: "Base64 Encoder & Decoder | Astraa",
      panel: "base64",
    });
    expect(openPanelTransition("base64", "hash")).toEqual({
      kind: "replace",
      url: "/tools/hash",
      state: { [PANEL_STATE_KEY]: "hash" },
      title: "Hash Generator | Astraa",
      panel: "hash",
    });
    expect(openPanelTransition("hash", "regex")).toEqual({
      kind: "replace",
      url: "/tools/regex",
      state: { [PANEL_STATE_KEY]: "regex" },
      title: "Regex Tester | Astraa",
      panel: "regex",
    });
    expect(openPanelTransition("regex", "json")).toEqual({
      kind: "replace",
      url: "/tools/json",
      state: { [PANEL_STATE_KEY]: "json" },
      title: "JSON Editor | Astraa",
      panel: "json",
    });
    expect(openPanelTransition("json", "password")).toEqual({
      kind: "replace",
      url: "/tools/password",
      state: { [PANEL_STATE_KEY]: "password" },
      title: "Password Generator | Astraa",
      panel: "password",
    });
    expect(openPanelTransition("password", "currency")).toEqual({
      kind: "replace",
      url: "/tools/currency",
      state: { [PANEL_STATE_KEY]: "currency" },
      title: "Currency Converter | Astraa",
      panel: "currency",
    });
    expect(openPanelTransition("currency", "text")).toEqual({
      kind: "replace",
      url: "/tools/text",
      state: { [PANEL_STATE_KEY]: "text" },
      title: "Lorem Ipsum Generator | Astraa",
      panel: "text",
    });
    for (const slug of ["image", "markdown", "snippet-generator", "music"] as const) {
      expect(openPanelTransition("text", slug)).toEqual({ kind: "none" });
      expect(openPanelTransition(null, slug)).toEqual({ kind: "none" });
    }
  });
});

describe("closePanelTransition", () => {
  it("backs out of an entry we pushed", () => {
    expect(closePanelTransition(true)).toEqual({
      kind: "back",
      panel: null,
      title: homeDocTitle(),
    });
  });

  it("replaces to / when the entry was not pushed (direct load)", () => {
    expect(closePanelTransition(false)).toEqual({
      kind: "replace",
      url: "/",
      state: {},
      title: homeDocTitle(),
      panel: null,
    });
  });
});

describe("popstatePanel", () => {
  it("opens the panel for entries carrying panel state", () => {
    expect(popstatePanel({ [PANEL_STATE_KEY]: "calculator" })).toEqual({
      panel: "calculator",
      pushed: true,
      title: "Scientific Calculator | Astraa",
    });
  });

  it("closes for entries without panel state", () => {
    expect(popstatePanel(null).panel).toBeNull();
    expect(popstatePanel({}).panel).toBeNull();
    expect(popstatePanel({ [PANEL_STATE_KEY]: "garbage" }).panel).toBeNull();
    expect(popstatePanel(null).pushed).toBe(false);
  });

  it("restores the directory title when returning to /tools", () => {
    expect(popstatePanel(null, "/tools").title).toBe("Tools | Astraa");
  });

  it("keeps the Regex inspector on native fragment history entries", () => {
    const next = popstatePanel(null, "/tools/regex");
    expect(next).toEqual({
      panel: "regex",
      pushed: false,
      title: "Regex Tester | Astraa",
    });
    expect(closePanelTransition(next.pushed)).toEqual({
      kind: "replace",
      url: "/",
      state: {},
      title: homeDocTitle(),
      panel: null,
    });
  });

  it("preserves pushed Regex entries and does not open other unmarked routes", () => {
    expect(popstatePanel({ [PANEL_STATE_KEY]: "regex" }, "/tools/regex").pushed).toBe(true);
    expect(popstatePanel(null, "/tools/json").panel).toBeNull();
    expect(popstatePanel(null, "/").panel).toBeNull();
  });
});

describe("document titles from shared metadata", () => {
  it("renders the tool title through the root layout template", () => {
    expect(toolDocTitle("calculator")).toBe("Scientific Calculator | Astraa");
  });

  it("uses the home metadata absolute title", () => {
    expect(homeDocTitle()).toBe(
      "Free Online Utility Tools for Developers & Creators",
    );
  });
});
