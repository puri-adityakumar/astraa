import { setImmediate } from "node:timers/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createParseClient } from "./parse-client";

type Request = { id: number; text: string };

class MockWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  terminateThrows = false;
  private readonly requests: Request[] = [];

  postMessage(request: Request) {
    this.requests.push(request);
  }

  reply() {
    const request = this.requests.shift();
    if (!request) throw new Error("No pending worker request");
    const { id, text } = request;
    this.onmessage?.({
      data: { id, value: JSON.parse(text), diagnostics: [], bytes: text.length, parseMs: 1 },
    } as MessageEvent);
  }

  terminate() {
    this.requests.length = 0;
    if (this.terminateThrows) throw new Error("terminate failed");
  }
}

describe("createParseClient", () => {
  let worker: MockWorker;
  let client: ReturnType<typeof createParseClient>;

  beforeEach(() => {
    worker = new MockWorker();
    client = createParseClient(worker as unknown as Worker);
  });

  it("parses simple JSON", async () => {
    const pending = client.parse("{\"a\":1}");
    worker.reply();
    const result = await pending;
    expect(result?.value).toEqual({ a: 1 });
  });

  it("returns latest result only when multiple requests are queued", async () => {
    const p1 = client.parse("{\"a\":1}");
    const p2 = client.parse("{\"a\":2}");
    worker.reply();
    worker.reply();
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r2?.value).toEqual({ a: 2 });
    expect(r1).toBeNull();
  });

  it("settles pending and future requests when destroyed", async () => {
    const pending = client.parse("{\"a\":1}");
    client.destroy();
    await expect(pending).resolves.toBeNull();
    await expect(client.parse("{}")).resolves.toBeNull();
  });

  it("settles stale requests without waiting for their worker replies", async () => {
    const stale = client.parse("{\"a\":1}");
    const settled = vi.fn();
    void Promise.allSettled([stale]).then(([result]) => settled(result));
    const latest = client.parse("{\"a\":2}");
    await setImmediate();
    expect(settled).toHaveBeenCalledExactlyOnceWith({ status: "fulfilled", value: null });
    client.destroy();
    await expect(latest).resolves.toBeNull();
  });

  it("rejects pending requests when the worker fails", async () => {
    const pending = client.parse("{}");
    worker.onerror?.();
    await expect(pending).rejects.toThrow("JSON parser worker failed");
    client.destroy();
  });

  it("rejects requests issued after the worker fails", async () => {
    worker.onerror?.();
    await expect(client.parse("{}")).rejects.toThrow("JSON parser worker failed");
    await expect(client.parse("{\"a\":1}")).rejects.toThrow("JSON parser worker failed");
    client.destroy();
  });

  it("settles pending requests even when terminate throws", async () => {
    worker.terminateThrows = true;
    const pending = client.parse("{\"a\":1}");
    expect(() => client.destroy()).not.toThrow();
    await expect(pending).resolves.toBeNull();
    expect(() => client.destroy()).not.toThrow();
  });
});
