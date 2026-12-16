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
  composition.style.setProperty("--snippet-padding", `${padding}px`);
  const preferred = layoutSize(composition);
  const effective = fittedCodePadding(size, preferred, aspect, padding);
  if (effective !== padding) composition.style.setProperty("--snippet-padding", `${effective}px`);
  const fitted = effective === padding ? preferred : layoutSize(composition);
  const scale = fittedCodeScale(size, fitted, fontSize);
  composition.style.transform = scale !== null && scale < 1 ? `scale(${scale})` : "";
  composition.style.visibility = scale === null ? "hidden" : "";
  return scale !== null;
}
