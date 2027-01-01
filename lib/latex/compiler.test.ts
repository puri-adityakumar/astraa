import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { BLANK, diagnostic, RESUME, TEMPLATE } from "./document";

afterEach(() => vi.unstubAllGlobals());

it("compiles offline templates and recovers without package requests", async () => {
  const scope = {
    onmessage: null as ((event: MessageEvent) => Promise<void>) | null,
    postMessage: vi.fn<(value: { pdf?: Uint8Array; log?: string }) => void>(),
  };
  const fetch = vi.fn();
  vi.stubGlobal("self", scope);
  vi.stubGlobal("fetch", fetch);
  await import("./compiler");
  const starter = new Blob([readFileSync("public/tools/latex/starter.bin")]);
  async function compile(source: string, bundle?: Blob) {
    scope.postMessage.mockClear();
    await scope.onmessage!(new MessageEvent("message", {
      data: { source, images: [], starter: bundle },
    }));
    return scope.postMessage.mock.calls[0]![0];
  }
  const notes = await compile(TEMPLATE, starter);
  expect(new TextDecoder().decode(notes.pdf?.slice(0, 5))).toBe("%PDF-");
  const broken = BLANK.replace("Start writing here.", "\\unknownCommand");
  const error = await compile(broken);
  expect(error.pdf).toBeUndefined();
  expect(diagnostic(error.log!, broken)).toMatchObject({ line: 5 });
  const missing = await compile(BLANK.replace("amsmath", "privatepackage"));
  expect(missing.log).toContain("privatepackage.sty");
  expect((await compile(RESUME)).pdf?.length).toBeGreaterThan(1000);
  const shell = BLANK.replace("Start", "\\immediate\\write18{echo test} Start");
  expect((await compile(shell)).pdf?.length).toBeGreaterThan(1000);
  expect(fetch).not.toHaveBeenCalled();
}, 30000);
