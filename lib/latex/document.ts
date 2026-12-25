export type ImageFile = { name: string; data: string };
export type Draft = { name: string; source: string; images: ImageFile[] };
export type Diagnostic = { message: string; line?: number };

export const SOURCE_LIMIT = 256 * 1024;
export const IMAGE_LIMIT = 5 * 1024 * 1024;
export const TEMPLATE = String.raw`\documentclass[12pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{amsmath, graphicx, booktabs, xcolor}
\definecolor{ink}{HTML}{203EA4}
\pagestyle{empty}
\setlength{\parindent}{0pt}

\begin{document}
\color{ink}
\textsf{\textbf{PHYSICS NOTES} \hfill 01 / Waves}
\par\rule{\linewidth}{1pt}

\bigskip
{\Huge The geometry of sound}
\color{black}

\section*{A vibrating string}
Pluck a guitar string and a standing wave forms
between its fixed ends. The length of the string
determines which frequencies we hear.

\[
  f_n = \frac{n}{2L}\sqrt{\frac{T}{\mu}}
  \qquad n = 1,2,3,\ldots
\]

Here $L$ is length, $T$ is tension, and $\mu$
is mass per unit length.

\section*{The harmonic series}
For a string tuned to A, each harmonic is a
whole-number multiple of the fundamental.

\begin{center}
\begin{tabular}{lcr}
  \toprule
  Harmonic & Note & Frequency \\
  \midrule
  First  & A3 & 220 Hz \\
  Second & A4 & 440 Hz \\
  Third  & E5 & 660 Hz \\
  \bottomrule
\end{tabular}
\end{center}

\bigskip
\textcolor{ink}{\textbf{Try it.}}
Halve the length. What happens to the pitch?
\end{document}`;

export const BLANK = String.raw`\documentclass{article}
\usepackage{amsmath,graphicx}

\begin{document}
Start writing here.
\end{document}`;

export const RESUME = String.raw`\documentclass[11pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{graphicx, xcolor}
\pagestyle{empty}
\setlength{\parindent}{0pt}

\begin{document}
{\Huge Alex Morgan} \hfill alex@example.com
\par\rule{\linewidth}{1pt}

\section*{Experience}
\textbf{Design Engineer} \hfill 2024 -- Present
\begin{itemize}
  \item Built an accessible design system for five product teams.
  \item Cut page load time by 30\% with smaller assets.
\end{itemize}

\section*{Education}
B.Sc. in Computer Science \hfill 2024

\section*{Skills}
TypeScript, React, interface design
\end{document}`;

export const EXAMPLE: Draft = { name: "waves.tex", source: TEMPLATE, images: [] };
export const TABLE = String.raw`
\begin{tabular}{lr}
  Item & Value \\ \hline
  A & 1 \\
  B & 2
\end{tabular}
`;

export function diagnostic(log: string, source: string): Diagnostic {
  const error = /^! (.+)$/m.exec(log);
  if (!error) {
    return { message: "No PDF produced. Add some text between \\begin and \\end{document}." };
  }
  const message = error[1]!.replace(/^LaTeX Error: /, "").slice(0, 250);
  const file = /File [`']([^']+)' not found/.exec(message)?.[1];
  if (file) {
    const pkg = /\.(sty|cls)$/.test(file);
    const name = file.replace(/\.(sty|cls)$/, "");
    const line = source.split("\n").findIndex((s) => {
      const text = s.split("%")[0]!;
      if (!pkg) return text.includes(name);
      const declaration = /\\(?:usepackage|documentclass)(?:\[[^\]]*\])?\{([^}]+)\}/.exec(text);
      return declaration?.[1]?.split(",").some((arg) => arg.trim() === name);
    });
    return {
      message: pkg
        ? `${file} is not in the local bundle. Remove it or use a supported package.`
        : /\.(png|jpe?g)$/i.test(file)
          ? `Missing ${file}. Add the local image or check the filename.`
          : `Missing ${file}. Only a single source file and local PNG or JPEG images are supported.`,
      ...(line >= 0 && { line: line + 1 }),
    };
  }
  const location = /^l\.(\d+)\b(.*)/m.exec(log.slice(error.index));
  if (location?.[2]?.includes("\\input{document.tex}")) return { message };
  const line = Number(location?.[1]);
  return { message, ...(line && line <= source.split("\n").length ? { line } : {}) };
}

export function imageName(name: string, images: ImageFile[]): string {
  const dot = name.lastIndexOf(".");
  const stem = name.slice(0, dot).replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 60) || "image";
  const ext = name.slice(dot);
  let candidate = stem + ext;
  for (let i = 2; images.some((file) => file.name === candidate); i++) {
    candidate = `${stem}-${i}${ext}`;
  }
  return candidate;
}

export function imageSnippet(
  source: string,
  name: string,
  position: number,
): { from: number; insert: string }[] | null {
  const begin = source.indexOf("\\begin{document}");
  if (begin < 0) return null;
  const start = begin + "\\begin{document}".length;
  const end = source.lastIndexOf("\\end{document}");
  const from = position < start || (end >= start && position > end)
    ? end >= start ? end : source.length
    : position;
  const packageLine = /\\usepackage(?:\[[^\]]*\])?\{[^}]*\bgraphicx\b/.test(source)
    ? [] : [{ from: begin, insert: "\\usepackage{graphicx}\n" }];
  const insert = `\n\\includegraphics[width=0.6\\linewidth]{${name}}\n`;
  return [...packageLine, { from, insert }];
}

export class ImageInputError extends Error {}

function pixelCount(bytes: Uint8Array, png: boolean): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (png) {
    if (bytes.length < 24 || view.getUint32(12) !== 0x49484452) return 0;
    return view.getUint32(16) * view.getUint32(20);
  }
  let offset = 2;
  while (offset < bytes.length && bytes[offset] === 0xff) {
    while (bytes[offset] === 0xff) offset++;
    if (offset + 3 > bytes.length) break;
    const marker = bytes[offset++]!;
    if (marker === 0xda || marker === 0xd9) break;
    const size = view.getUint16(offset);
    if (size < 2 || offset + size > bytes.length) break;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (size < 8) break;
      return view.getUint16(offset + 3) * view.getUint16(offset + 5);
    }
    offset += size;
  }
  return 0;
}

export async function readImage(file: File, images: ImageFile[]): Promise<ImageFile> {
  const size = images.reduce((n, image) => n + Math.floor(image.data.length * 0.75), 0);
  if (size + file.size > IMAGE_LIMIT || images.length >= 12) {
    throw new ImageInputError("Use up to 12 images, 5 MB total.");
  }
  if (!/\.(png|jpe?g)$/i.test(file.name)) throw new ImageInputError("Choose a PNG or JPEG image.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const png = /\.png$/i.test(file.name);
  const magic = png
    ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255];
  const declared = magic.every((b, i) => b === bytes[i]) ? pixelCount(bytes, png) : 0;
  if (!declared) throw new ImageInputError("Invalid PNG or JPEG file.");
  const tooLarge = "Resize the image to 12 megapixels or less.";
  if (declared > 12_000_000) throw new ImageInputError(tooLarge);
  const bitmap = await createImageBitmap(file);
  const pixels = bitmap.width * bitmap.height;
  bitmap.close();
  if (pixels > 12_000_000) throw new ImageInputError(tooLarge);
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read this image."));
    reader.onload = () => resolve(String(reader.result).split(",")[1]!);
    reader.readAsDataURL(file);
  });
  return { name: imageName(file.name, images), data };
}
