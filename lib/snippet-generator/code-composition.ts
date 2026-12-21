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
  preview = false,
): boolean {
  const size = layoutSize(canvas);
  const previewInset = preview && aspect.w < aspect.h ? Math.min(20, size.width * 0.1) : 0;
  const room = { width: size.width - previewInset, height: size.height };
  const wrappingWidth = Math.max(100, room.width - Math.min(padding * 4, room.width / 3));
  composition.style.setProperty("--snippet-line-width", `${wrappingWidth}px`);
  const styled = canvas.dataset["snippetFinish"] !== "classic";
  const editorWidth = styled
    ? Math.min(500, Math.max(0, (size.width - 280) * 0.72))
    : Math.min(384, Math.max(0, (size.width - 340) * 0.65));
  const text = composition.querySelector<HTMLElement>("[data-snippet-code-text]");
  if (text) text.style.minWidth = `max(12ch, ${editorWidth}px)`;
  composition.style.setProperty("--snippet-padding", `${padding}px`);
  const preferred = layoutSize(composition);
  const effective = fittedCodePadding(room, preferred, aspect, padding);
  if (effective !== padding) composition.style.setProperty("--snippet-padding", `${effective}px`);
  const fitted = effective === padding ? preferred : layoutSize(composition);
  const scale = fittedCodeScale(room, fitted, fontSize);
  const displayScale = scale ?? (preview && fitted.width > 0 && fitted.height > 0
    ? Math.min(1, room.width / fitted.width, room.height / fitted.height)
    : 1);
  composition.style.transform = displayScale < 1 ? `scale(${displayScale})` : "";
  return scale !== null;
}
