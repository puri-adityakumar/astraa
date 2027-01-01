import { copyFile, mkdir } from "node:fs/promises";
import { build } from "esbuild";

const out = "public/tools/latex/runtime";
await mkdir(out, { recursive: true });
await build({
  entryPoints: ["lib/latex/compiler.ts"],
  outfile: `${out}/compiler.js`,
  bundle: true,
  minify: true,
  banner: { js: "/*! tstex + Astraa compiler adapter | GPL-3.0-or-later | ../NOTICE.txt */" },
});
await Promise.all([
  ["lib/latex/compiler.ts", "compiler.ts.txt"],
  ["scripts/latex-runtime.mjs", "build.txt"],
  ["node_modules/@lsd-cat/tstex/LICENSE", "GPL.txt"],
  ["node_modules/@codemirror/legacy-modes/LICENSE", "CodeMirror.txt"],
  ["node_modules/pdfjs-dist/LICENSE", "Apache.txt"],
  ["node_modules/pdfjs-dist/build/pdf.min.mjs", "pdf.mjs"],
  ["node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "pdf.worker.mjs"],
].map(([from, file]) => copyFile(from, `${out}/${file}`)));
