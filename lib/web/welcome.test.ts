import { afterEach, describe, expect, it, vi } from "vitest";
import { claimWelcome, welcomeEnabled } from "./welcome";

afterEach(() => vi.unstubAllGlobals());

describe("2.0 welcome", () => {
  it("only targets the launch build outside the local preview", () => {
    expect(welcomeEnabled("1.2.1", true)).toBe(true);
    expect(welcomeEnabled("2.0.0", false)).toBe(true);
    for (const version of ["1.2.1", "2.0.0-rc.1", "2.0.1", "2.1.0"]) {
      expect(welcomeEnabled(version, false)).toBe(false);
    }
  });

  it("claims once before dismissal and leaves unrelated storage untouched", async () => {
    const data = new Map([["theme", "dark"]]);
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    });
    expect(await claimWelcome(() => false)).toBe(false);
    expect(await claimWelcome(() => true)).toBe(true);
    expect(await claimWelcome(() => true)).toBe(false);
    expect([...data]).toEqual([["theme", "dark"], ["astraa:welcome:2.0", "seen"]]);
    data.clear();
    expect(await claimWelcome(() => true)).toBe(true);
  });

  it("rechecks eligibility after acquiring the tab lock", async () => {
    const getItem = vi.fn();
    vi.stubGlobal("localStorage", { getItem });
    let active = true;
    const request = vi.fn(async (_name: string, callback: () => boolean) => {
      active = false;
      return callback();
    });
    vi.stubGlobal("navigator", { locks: { request } });
    expect(await claimWelcome(() => active)).toBe(false);
    expect(request).toHaveBeenCalledOnce();
    expect(getItem).not.toHaveBeenCalled();
  });

  it.each(["getItem", "setItem"])("stays quiet if %s fails", async (method) => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      [method]: () => { throw new Error("blocked"); },
    });
    expect(await claimWelcome(() => true)).toBe(false);
  });
});
