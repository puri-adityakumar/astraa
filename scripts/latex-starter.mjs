import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { basename, join } from "node:path";

const [, , tstex, ams] = process.argv;
const root = join(tstex, "bundles/minimal");
const out = "public/tools/latex";
const files = new Map();
const packages = [
  "amsmath", "amsfonts", "base", "booktabs", "geometry", "graphics", "graphics-cfg",
  "graphics-def", "l3kernel", "tools", "xcolor", "float", "fancyhdr",
];
for (const dir of [
  "fmt", "fonts/tfm/public/cm", "fonts/tfm/public/amsfonts", "fonts/type1/public/amsfonts",
  "tex/generic/iftex", ...packages.map((pkg) => `tex/latex/${pkg}`),
]) {
  for (const file of readdirSync(join(root, dir), { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue;
    const path = join(file.parentPath, file.name);
    files.set(path.slice(root.length + 1), readFileSync(path));
  }
}
for (const [ext, type] of [["pfb", "type1"], ["tfm", "tfm"]]) {
  for (const name of readdirSync(join(ams, ext)).filter((n) => /^ms[ab]m\d+\./.test(n))) {
    files.set(`fonts/${type}/public/amsfonts/symbols/${name}`, readFileSync(join(ams, ext, name)));
  }
}
const names = new Set([...files.keys()].map((path) => basename(path)));
const map = "fonts/map/pdftex/updmap/pdftex.map";
const rows = readFileSync(join(root, map), "utf8").split("\n")
  .filter((row) => names.has(row.split("<").at(-1)));
files.set(map, Buffer.from(rows.join("\n") + "\n"));
const entries = [...files.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
const header = entries.map(([path, bytes]) => [path, bytes.length]);
const data = Buffer.concat([Buffer.from(JSON.stringify(header) + "\n"), ...entries.map((e) => e[1])]);
writeFileSync(`${out}/starter.bin`, gzipSync(data, { level: 9 }));
const license = readFileSync(join(ams, "doc/OFL.txt"), "utf8");
writeFileSync(`${out}/OFL.txt`, license.replace(/[ \t]+$/gm, ""));
