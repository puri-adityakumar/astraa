import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import { fitCodeCanvas, SnippetCodeFitError } from "./code-composition";
import { groupCaptureTokens } from "./export-tokens";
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
 * Frame fitting is display-only. Web keeps its unbounded width-based PNG;
 * Terminal keeps its selected resolution and original composition scale.
 */
export async function exportSnippet(
  node: HTMLElement,
  scale: ExportScale,
  size?: ExportSize | undefined,
  layoutWidth?: number | undefined,
): Promise<Blob> {
  await document.fonts.ready;
  const mod = await import("dom-to-image-more");
  const toBlob = mod.default.toBlob ?? mod.toBlob;
  const base = {
    cacheBust: true,
    quality: 1,
  };
  const visibleComposition = node.querySelector<HTMLElement>("[data-snippet-composition]");
  if (visibleComposition) {
    const { aspect, padding, font: { size: fontSize } } = useSnippetGenerator.getState();
    const host = document.createElement("div");
    Object.assign(host.style, { position: "fixed", width: "0", height: "0", overflow: "hidden" });
    host.inert = true;
    const target = node.cloneNode(true) as HTMLElement;
    target.querySelector("[data-snippet-editor]")?.removeAttribute("id");
    if (layoutWidth) {
      target.style.width = `${layoutWidth}px`;
      target.style.height = "";
      target.style.aspectRatio = `${aspect.w} / ${aspect.h}`;
    }
    host.append(target);
    node.parentElement?.append(host);
    try {
      const composition = target.querySelector<HTMLElement>("[data-snippet-composition]")!;
      fitCodeCanvas(target, composition, aspect, padding, fontSize);
      await new Promise<void>((resolve) => {
        const fallback = window.setTimeout(resolve, 80);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          window.clearTimeout(fallback);
          resolve();
        }));
      });
      if (!fitCodeCanvas(target, composition, aspect, padding, fontSize)) {
        throw new SnippetCodeFitError("Snippet code cannot fit legibly");
      }
      const { width, height } = target.getBoundingClientRect();
      const tokens = groupCaptureTokens(target);
      const options = {
        ...base,
        width,
        height,
        copyDefaultStyles: false,
        filter: (child: Node) =>
          !tokens?.skip(child)
          && !(child instanceof HTMLElement && child.hasAttribute("data-snippet-editor")),
        ...(tokens && { onclone: tokens.restore }),
      };
      if (!size) {
        const blob = await toBlob(target, { ...options, scale });
        if (!blob) throw new Error("Export failed: empty blob");
        return blob;
      }
      const toCanvas = mod.default.toCanvas ?? mod.toCanvas;
      const targetWidth = size.width * scale;
      const targetHeight = size.height * scale;
      const rendered = await toCanvas(target, { ...options, scale: targetWidth / width });
      let raster = rendered;
      if (rendered.width !== targetWidth || rendered.height !== targetHeight) {
        raster = document.createElement("canvas");
        raster.width = targetWidth;
        raster.height = targetHeight;
        const context = raster.getContext("2d");
        if (!context) throw new Error("Export failed: canvas not available");
        context.drawImage(rendered, 0, 0, targetWidth, targetHeight);
      }
      const blob = await new Promise<Blob | null>((resolve) => raster.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Export failed: empty blob");
      return blob;
    } finally {
      host.remove();
    }
  }
  let blob: Blob | null;
  if (size) {
    const { width, height } = size;
    blob = await toBlob(node, {
      ...base,
      width,
      height,
      scale,
    });
  } else {
    const computed = getComputedStyle(node);
    const width = parseFloat(computed.width);
    const height = parseFloat(computed.height);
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
