export type CanvasPaint = string | CanvasGradient;

export function backdropRandom(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export function verticalGradient(
  ctx: CanvasRenderingContext2D, top: number, bottom: number, ...colors: string[]
): CanvasGradient {
  const fill = ctx.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  return fill;
}

export function fillPath(ctx: CanvasRenderingContext2D, path: string, paint: CanvasPaint): void {
  ctx.fillStyle = paint;
  ctx.fill(new Path2D(path));
}

export function fillCircle(
  ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, paint: CanvasPaint,
): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = paint;
  ctx.fill();
}

export function fillOval(
  ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number,
  paint: CanvasPaint, angle = 0,
): void {
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}
