declare module "dom-to-image-more" {
  export interface DomToImageOptions {
    width?: number;
    height?: number;
    scale?: number;
    style?: Partial<CSSStyleDeclaration> | Record<string, string>;
    cacheBust?: boolean;
    copyDefaultStyles?: boolean;
    quality?: number;
    filter?: (node: Node) => boolean;
    onclone?: (clone: HTMLElement) => void;
    bgcolor?: string;
  }

  export function toBlob(node: HTMLElement, options?: DomToImageOptions): Promise<Blob | null>;
  export function toCanvas(node: HTMLElement, options?: DomToImageOptions): Promise<HTMLCanvasElement>;
  export function toPng(node: HTMLElement, options?: DomToImageOptions): Promise<string>;
  export function toSvg(node: HTMLElement, options?: DomToImageOptions): Promise<string>;
  export function toJpeg(node: HTMLElement, options?: DomToImageOptions): Promise<string>;
  export function toPixelData(node: HTMLElement, options?: DomToImageOptions): Promise<Uint8ClampedArray>;

  const _default: {
    toBlob: typeof toBlob;
    toCanvas: typeof toCanvas;
    toPng: typeof toPng;
    toSvg: typeof toSvg;
    toJpeg: typeof toJpeg;
    toPixelData: typeof toPixelData;
  };
  export default _default;
}
