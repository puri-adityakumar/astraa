import { fittedCodePadding, fittedCodeScale } from "./capture";
import type { ExportSize } from "./capture";
import type { AspectRatio } from "./types";

export const SNIPPET_FIT_MESSAGE =
  "Try less padding, a different aspect ratio, or shorter code lines.";

export class SnippetCodeFitError extends Error {}

function layoutSize(node: HTMLElement): ExportSize {
  const { width, height } = getComputedStyle(node);
  return { width: parseFloat(width), height: parseFloat(height) };
}

export function fitCodeCanvas(
  canvas: HTMLElement,
  composition: HTMLElement,
  aspect: AspectRatio,
  padding: number,
  fontSize: number,
): boolean {
  const size = layoutSize(canvas);
  const wrappingWidth = Math.max(100, size.width - Math.min(padding * 4, size.width / 3));
  composition.style.setProperty("--snippet-line-width", `${wrappingWidth}px`);
  const styled = canvas.dataset["snippetFinish"] !== "classic";
  const editorWidth = styled
    ? Math.min(500, Math.max(0, (size.width - 280) * 0.72))
    : Math.min(384, Math.max(0, (size.width - 340) * 0.65));
  composition.style.setProperty("--snippet-editor-width", `${editorWidth}px`);
  composition.style.setProperty("--snippet-padding", `${padding}px`);
  const preferred = layoutSize(composition);
  const effective = fittedCodePadding(size, preferred, aspect, padding);
  if (effective !== padding) composition.style.setProperty("--snippet-padding", `${effective}px`);
  const fitted = effective === padding ? preferred : layoutSize(composition);
  const scale = fittedCodeScale(size, fitted, fontSize);
  composition.style.transform = scale !== null && scale < 1 ? `scale(${scale})` : "";
  return scale !== null;
}
