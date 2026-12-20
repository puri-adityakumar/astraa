import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import { fitCodeCanvas, SnippetCodeFitError } from "./code-composition";
import type { ExportSize } from "./capture";

export type { ExportSize };
export type ExportScale = 1 | 2;

export function buildExportFilename(filename: string, timestamp: number): string {
  const trimmed = filename.trim();
  const base = trimmed.length === 0 ? "snippet" : trimmed.replace(/\.[^.]+$/, "");
  const safe = base.replace(/[^a-zA-Z0-9-_]/g, "-");
  return `${safe}-${timestamp}.png`;
}

/**
 * Web exports follow the display bounds. Terminal exports retain the selected
 * resolution while preserving the layout of the edited image.
 */
export async function exportSnippet(
  node: HTMLElement,
  scale: ExportScale,
  size?: ExportSize | undefined,
): Promise<Blob> {
  await document.fonts.ready;
  const mod = await import("dom-to-image-more");
  const toBlob = mod.default.toBlob ?? mod.toBlob;
  const base = {
    cacheBust: true,
    quality: 1,
  };
  const composition = node.querySelector<HTMLElement>("[data-snippet-composition]");
  if (composition) {
    const { aspect, padding, font: { size: fontSize } } = useSnippetGenerator.getState();
    if (!fitCodeCanvas(node, composition, aspect, padding, fontSize)) {
      throw new SnippetCodeFitError("Snippet code cannot fit legibly");
    }
  }
  let blob: Blob | null;
  if (composition) {
    const { width, height } = node.getBoundingClientRect();
    const options = {
      ...base,
      width,
      height,
      copyDefaultStyles: false,
      filter: (child: Node) =>
        !(child instanceof HTMLElement && child.hasAttribute("data-snippet-editor")),
    };
    if (size) {
      const toCanvas = mod.default.toCanvas ?? mod.toCanvas;
      const targetWidth = size.width * scale;
      const targetHeight = size.height * scale;
      const rendered = await toCanvas(node, { ...options, scale: targetWidth / width });
      let raster = rendered;
      if (rendered.width !== targetWidth || rendered.height !== targetHeight) {
        raster = document.createElement("canvas");
        raster.width = targetWidth;
        raster.height = targetHeight;
        const context = raster.getContext("2d");
        if (!context) throw new Error("Export failed: canvas not available");
        context.drawImage(rendered, 0, 0, targetWidth, targetHeight);
      }
      blob = await new Promise((resolve) => raster.toBlob(resolve, "image/png"));
    } else {
      blob = await toBlob(node, { ...options, scale });
    }
  } else if (size) {
    const { width, height } = size;
    blob = await toBlob(node, {
      ...base,
      width,
      height,
      scale,
    });
  } else {
    const { width, height } = node.getBoundingClientRect();
    blob = await toBlob(node, {
      ...base,
      width: width * scale,
      height: height * scale,
      style: {
        transform: `scale(${scale})`,
        transformOrigin: "top left",
      },
    });
  }
  if (!blob) throw new Error("Export failed: empty blob");
  return blob;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export async function copyBlobToClipboard(blob: Blob): Promise<void> {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    throw new Error("Clipboard API unavailable");
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

export function isClipboardSupported(): boolean {
  return (
    typeof ClipboardItem !== "undefined" &&
    typeof navigator !== "undefined" &&
    !!navigator.clipboard?.write
  );
}
