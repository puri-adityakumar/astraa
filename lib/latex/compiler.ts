import { compileRuns } from "../../node_modules/@lsd-cat/tstex/dist/compile.js";
import { loadFormat } from "../../node_modules/@lsd-cat/tstex/dist/format.js";
import { bundleFS, type Index } from "../../node_modules/@lsd-cat/tstex/dist/platform/browser.js";

async function unpack(starter: Blob) {
  const stream = starter.stream().pipeThrough(new DecompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const end = bytes.indexOf(10);
  const manifest: [string, number][] = JSON.parse(new TextDecoder().decode(bytes.subarray(0, end)));
  const bundle = new Map<string, Uint8Array>();
  const files: NonNullable<Index["files"]> = {};
  let offset = end + 1;
  for (const [path, size] of manifest) {
    bundle.set(path, bytes.subarray(offset, offset + size));
    files[path.slice(path.lastIndexOf("/") + 1)] = { path, size };
    offset += size;
  }
  const format = await loadFormat(bundle.get("fmt/latex.fmt")!);
  return { bundle, format, files };
}

type Job = {
  starter?: Blob;
  source: string;
  images: { name: string; data: string }[];
};

let runtime: Awaited<ReturnType<typeof unpack>> | undefined;
self.onmessage = async ({ data }: MessageEvent<Job>) => {
  try {
    if (data.starter) runtime = await unpack(data.starter);
    if (!runtime) throw new Error();
    const { bundle, files, format } = runtime;
    const encoder = new TextEncoder();
    const inputs = new Map([
      ["main.tex", encoder.encode(String.raw`\def\DoNotLoadEpstopdf{}
\DeclareTextCommand{\textbullet}{OT1}{\ensuremath{\bullet}}
\input{document.tex}`)],
      ["document.tex", encoder.encode(data.source)],
    ]);
    for (const image of data.images) {
      inputs.set(image.name, Uint8Array.from(atob(image.data), (c) => c.charCodeAt(0)));
    }
    const fs = bundleFS({ files, version: "1" }, (path) => bundle.get(path) ?? null, inputs);
    const { engine } = await compileRuns({
      fs, format, file: "main.tex", limits: { main_memory: 1_000_000, expand_depth: 2000 },
    });
    const pdf = engine.history <= 1 ? engine.pdf : null;
    if (pdf && pdf.byteLength > 16 * 1024 * 1024) {
      self.postMessage({ error: "PDF exceeds 16 MB. Try smaller images or fewer pages." });
    } else if (!pdf?.length) {
      self.postMessage({ log: engine.log.slice(0, 32_768) });
    } else {
      self.postMessage({ pdf }, { transfer: [pdf.buffer] });
    }
  } catch {
    self.postMessage({ error: "Could not compile locally. Check the source or try a template." });
  }
};
