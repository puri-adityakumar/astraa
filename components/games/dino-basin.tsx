import { memo, useEffect, useRef, type RefObject } from "react";

export const SAGUARO = `M-5 0V-35Q-26-34-26-50V-65A4 4 0 0 1-18-65V-52Q-18-43-5-44V-94
  A5 5 0 0 1 5-94V-57Q15-57 15-66V-78A4 4 0 0 1 23-78V-61Q23-49 5-48V0Z`;

function paint(ctx: CanvasRenderingContext2D, trail: HTMLElement): void {
  const { canvas } = ctx;
  const { width: w, height: h, top } = canvas.getBoundingClientRect();
  if (!w || !h) return;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.scale(ratio, ratio);
  const field = trail.getBoundingClientRect();
  const floor = field.top - top + field.height;
  const size = Math.min(h, w * 1.42);
  const horizon = floor - size * .21;
  const portrait = w < h;
  const sunX = field.left + field.width * (portrait ? .69 : .76);
  const sunY = Math.min(horizon - size * .17, h * (portrait ? .27 : h < 550 ? .23 : .38));
  const radius = size * .108;
  let seed = 459;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function gradient(y: number, end: number, ...colors: string[]) {
    const fill = ctx.createLinearGradient(0, y, 0, end);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }

  function path(d: string, fill: string | CanvasGradient): void {
    ctx.fillStyle = fill;
    ctx.fill(new Path2D(d));
  }

  function circle(x: number, y: number, r: number, fill: string | CanvasGradient): void {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  ctx.fillStyle = gradient(0, horizon, "#101333", "#3c2962", "#99467c", "#fd8364", "#ffd888");
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(sunX, sunY, radius, sunX, sunY, size * .65);
  glow.addColorStop(0, "#ffb341bf");
  glow.addColorStop(.45, "#ff86364d");
  glow.addColorStop(1, "#ff8c3300");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < w * horizon / 2200; i++) {
    const x = rand() * w;
    const y = rand() * horizon * .62;
    ctx.globalAlpha = rand() * .55 + .15;
    circle(x, y, .35 + rand() * .78, "#fffddd");
    if (i % 13 === 0) {
      ctx.save();
      ctx.translate(x, y);
      path("M0-5Q0 0 3 0Q0 0 0 5Q0 0-3 0Q0 0 0-5", "#ffedde");
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  circle(sunX, sunY, radius * 1.14, "#ffce7f2b");
  circle(sunX, sunY, radius * 1.035, "#fff3c455");
  circle(sunX, sunY, radius, gradient(sunY - radius, sunY + radius, "#ffffdc", "#ffe87e"));

  for (let i = 0; i < 22; i++) {
    const x = rand() * w;
    const y = (.35 + rand() * .62) * horizon;
    ctx.fillStyle = y < horizon * .64 ? "#ffb08a2e" : "#ffdb9c47";
    for (let j = 0; j < 7; j++) {
      const length = (rand() * .23 + .035) * size;
      ctx.beginPath();
      ctx.ellipse(x + rand() * length, y + rand() * size * .019,
        length / 2, length * .012, -.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const [dx, dy, scale] of [[-.94, .43, .64], [-.24, -.17, 1], [.38, -.55, .45]] as const) {
    ctx.save();
    ctx.translate(sunX + radius * dx, sunY + radius * dy);
    ctx.scale(radius * scale / 100, radius * scale / 100);
    path("M-39-11Q-15-7-4 0L3-1Q15-14 36-14L16-6 6 3 14 5H3L0 8-5 5-18 6-9 3-22-5Z", "#8e4351");
    ctx.restore();
  }

  for (let layer = 0; layer < 3; layer++) {
    const base = horizon + size * layer * .05;
    ctx.beginPath();
    ctx.moveTo(0, floor);
    for (let x = 0; x < w + size * .05; x += size * .022) {
      const peak = Math.sin(x * 29 / size + layer * 2) * .024;
      ctx.lineTo(x, base - size * (rand() * .027 + peak + .028));
    }
    ctx.lineTo(w, floor);
    ctx.fillStyle = ["#ea8460", "#cf5e53", "#ad4757"][layer]!;
    ctx.fill();
  }

  function mesa(x: number, y: number, scale: number, distant = false): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, Math.abs(scale));
    path(`M-95 0-51-23-41-42-37-84-29-86-27-113-23-118 20-118 23-113
      24-83 35-81 37-61 44-58 47-34 59-18 92 0Z`,
      gradient(-118, 0, distant ? "#b34c57" : "#482245", distant ? "#de6955" : "#9d3c4d"));
    path(`M-21-118H20L23-113 9-111 6-89 2-88-2-111-22-114Z
      M-35-78-26-83-22-104-18-56-14-52-12-97-11-44-31-25Z`,
      distant ? "#d56855" : "#83304a");
    path(`M20-118 23-113 24-83 35-81 37-61 44-58 47-34 59-18 92 0 16-5
      35-21 18-36 21-66 14-69 13-88 10-95 13-113Z`,
      distant ? "#ff9a5d" : "#d65546");
    path("M-23-118H20L23-113 24-83 35-81 37-61 44-58 47-34 41-53 31-56 31-78 18-79 20-112Z",
      "#ffab5e");
    path("M-61-13-28-28-9-36 1-49 12-37-4-38-11-28Z M-33-69-27-74-29-51Z M8-87 10-60 4-54Z",
      "#51274b55");
    ctx.restore();
  }

  mesa(w * .35, horizon + size * .068, size * .00135, true);
  mesa(w * .43, horizon + size * .06, -size * .0008, true);
  mesa(sunX + size * .073, horizon + size * .09, -size * .00085, true);
  mesa(w * .035, horizon + size * .12, size * .0029);
  mesa(w * .15, horizon + size * .124, size * .0021);
  mesa(w * .93, horizon + size * .15, -size * .0031);
  mesa(w * .83, horizon + size * .147, -size * .0019);

  ctx.fillStyle = gradient(horizon + size * .08, floor, "#ff966000", "#f97b51", "#792742");
  ctx.fillRect(0, horizon, w, floor - horizon);
  for (let i = 0; i < w / 3; i++) {
    ctx.fillStyle = i % 3 ? "#ffd5864d" : "#94345147";
    ctx.fillRect(rand() * w, floor - rand() * size * .1, 1 + rand() * size * .042, 1);
  }

  for (const side of [0, 1]) {
    const direction = side ? -1 : 1;
    const scale = size * .00175;
    ctx.save();
    ctx.translate(w * (side + direction * .017), floor);
    ctx.scale(direction * scale, scale);
    path(SAGUARO, "#351b38");
    path("M1-98Q5-98 5-94V-57H2ZM20-81Q23-81 23-78V-62L20-56ZM5-48V-6L2-48Z", "#f18a51");
    ctx.restore();
  }
  for (let i = 0; i < w / 5; i++) {
    const x = rand() * w;
    const rock = size * (.015 + rand() * .02) * (.25 + Math.abs(x / w - .5) * 1.5);
    circle(x, floor, rock, "#351b38");
  }

  ctx.fillStyle = gradient(floor, h, "#a5443c", "#4b1d37", "#190f29", "#100e23");
  ctx.fillRect(0, floor, w, h - floor);
  for (let i = 0; i < w / size * 160; i++) {
    const x = rand() * w;
    const y = floor + rand() * (h - floor);
    const length = size * (.02 + rand() * .18);
    ctx.fillStyle = i % 3 ? "#170f2d40" : "#fa85471a";
    ctx.fillRect(x, y, length, length * .043);
  }
  ctx.fillStyle = gradient(floor, floor + size * .047, "#ffe48a", "#f49446", "#dc6438");
  ctx.fillRect(0, floor - size * .009, w, size * .044);
  ctx.fillStyle = "#ffbf60";
  ctx.fillRect(0, floor + size * .034, w, size * .003);
  for (const side of [0, 1]) {
    ctx.save();
    ctx.translate(w * side, h);
    const scale = (h - floor) * .008;
    ctx.scale(side ? -scale : scale, scale);
    path("M0-77 72-56 99-34 138-28 166-11 250 0H0Z", "#140e24");
    path("M0-77 72-56 99-34 64-45Z M99-34 138-28 166-11 128-21Z", "#4f233b");
    for (const [x, y, leaf] of [[22, -57, 1], [94, -26, .75], [113, -24, .46]] as const) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(leaf, leaf);
      path(`M-8 0Q-17-16-34-15Q-24-23-12-16L-21-33Q-6-24-5-21L-1-46 6-21
        Q15-35 26-35Q14-25 12-16Q26-23 39-14Q22-16 10 0Z`, "#140e24");
      path("M-1-46 6-21 2-14Z M26-35Q14-25 12-16L8-14Q17-31 26-35", "#763047");
      ctx.restore();
    }
    ctx.restore();
  }
}

export const DinoBasin = memo(function DinoBasin({ trail }: {
  trail: RefObject<HTMLSpanElement | null>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    const field = trail.current;
    if (!ctx || !field) return;
    const observer = new ResizeObserver(() => paint(ctx, field));
    observer.observe(ctx.canvas);
    observer.observe(field);
    return () => observer.disconnect();
  }, [trail]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />;
});
