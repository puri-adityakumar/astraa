import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_STATE } from "./defaults";
import { createJsonDraftStorage } from "./draft-storage";

function snapshot(text: string) {
  return { state: { ...DEFAULT_STATE, text }, version: 1 };
}

const key = "json-editor";
const recoveryKey = "json-editor:pending";
const session = new Map<string, string>();
const storage = {
  getItem: vi.fn(async (_name: string): Promise<string | null> => null),
  setItem: vi.fn(async (_name: string, _raw: string): Promise<void> => {}),
  removeItem: vi.fn(async (_name: string): Promise<void> => {}),
};

function leave() {
  window.dispatchEvent(new Event("pagehide"));
}

beforeEach(() => {
  session.clear();
  vi.resetAllMocks();
  vi.stubGlobal("window", Object.assign(new EventTarget(), {
    sessionStorage: {
      getItem: (name: string) => session.get(name) ?? null,
      setItem: (name: string, value: string) => session.set(name, value),
      removeItem: (name: string) => session.delete(name),
    },
  }));
});

afterEach(() => vi.unstubAllGlobals());

describe("JSON draft recovery", () => {
  it("journals only an unfinished small write on exit and restores it once", async () => {
    const latest = snapshot("{\"x\":9007199254740993}");
    const draft = createJsonDraftStorage(storage);
    const writing = draft.setItem(key, latest);
    expect(session.size).toBe(0);
    leave();
    expect(session.size).toBe(1);
    await writing;
    storage.getItem.mockResolvedValueOnce(JSON.stringify(snapshot("old")));
    const restored = await createJsonDraftStorage(storage).getItem(key);
    expect(restored?.state.text).toBe(latest.state.text);
    expect(session.size).toBe(0);
    expect(storage.setItem).toHaveBeenCalledTimes(2);
    expect(storage.setItem.mock.calls[1]?.[1]).toBe(storage.setItem.mock.calls[0]?.[1]);
  });

  it("does not let a previous completion clear a newer pending draft", async () => {
    const draft = createJsonDraftStorage(storage);
    let finish = () => {};
    const first = draft.setItem(key, snapshot("first"));
    storage.setItem.mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; }));
    const second = draft.setItem(key, snapshot("second"));
    await first;
    leave();
    expect(session.get(recoveryKey)).toContain("second");
    session.clear();
    finish();
    await second;
    leave();
    expect(session.size).toBe(0);
  });

  it("never replays an older backup over a newer committed document", async () => {
    const draft = createJsonDraftStorage(storage);
    const first = draft.setItem(key, snapshot("stale"));
    leave();
    await first;
    await draft.setItem(key, snapshot("newer"));
    storage.getItem.mockResolvedValueOnce(storage.setItem.mock.calls[1]![1]);
    const result = await createJsonDraftStorage(storage).getItem(key);
    expect(result?.state.text).toBe("newer");
    expect(session.size).toBe(0);
  });

  it("does not hydrate over a fresh local edit", async () => {
    storage.getItem.mockResolvedValueOnce(JSON.stringify(snapshot("old")));
    const draft = createJsonDraftStorage(storage);
    const reading = draft.getItem(key);
    await draft.setItem(key, snapshot("fresh"));
    expect(await reading).toBeNull();
  });

  it("never saves the initial sample over a slow read when changing views", async () => {
    storage.getItem.mockResolvedValueOnce(JSON.stringify(snapshot("saved")));
    const draft = createJsonDraftStorage(storage);
    const reading = draft.getItem(key);
    await draft.setItem(key, { version: 1, state: { ...DEFAULT_STATE, view: "tree" } });
    expect((await reading)?.state.text).toBe("saved");
    expect(storage.setItem).not.toHaveBeenCalled();
    await draft.setItem(key, snapshot(DEFAULT_STATE.text));
    expect(storage.setItem).toHaveBeenCalledTimes(1);
  });

  it("skips large documents and clears recovery on removal", async () => {
    const draft = createJsonDraftStorage(storage);
    const big = draft.setItem(key, snapshot("x".repeat(16 * 1024)));
    leave();
    expect(session.size).toBe(0);
    await big;
    const small = draft.setItem(key, snapshot("remove me"));
    leave();
    await draft.removeItem(key);
    await small;
    expect(session.size).toBe(0);
    expect(storage.removeItem).toHaveBeenCalledWith(key);
  });

  it("keeps ordinary storage working if session access is denied or corrupted", async () => {
    const draft = createJsonDraftStorage(storage);
    session.set(recoveryKey, "{");
    storage.getItem.mockResolvedValue(JSON.stringify(snapshot("saved")));
    expect((await draft.getItem(key))?.state.text).toBe("saved");
    Object.defineProperty(window, "sessionStorage", {
      get: () => { throw new Error("unavailable"); },
    });
    const writing = draft.setItem(key, snapshot("local"));
    leave();
    await writing;
    expect((await draft.getItem(key))?.state.text).toBe("saved");
  });

  it("can still initialize the editor if the browser blocks storage access", async () => {
    Object.defineProperty(window, "indexedDB", {
      get: () => { throw new Error("blocked"); },
    });
    const draft = createJsonDraftStorage();
    expect(await draft.getItem(key)).toBeNull();
    await draft.setItem(key, snapshot("local"));
    await draft.removeItem(key);
  });
});
