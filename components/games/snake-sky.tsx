import { useEffect, useRef } from "react";

function paint(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scale = Math.max(1.5, canvas.clientWidth / 640);
  const w = canvas.width = Math.round(canvas.clientWidth / scale);
  const h = canvas.height = Math.round(canvas.clientHeight / scale);
  if (!w || !h) return;
  const horizon = Math.round(h * 0.65);
  let seed = 421;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rect = (x: number, y: number, width: number, height: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  };
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  ["#070923", "#131844", "#333997", "#7652b4", "#fe9296", "#49357e", "#121738", "#05091e"]
    .forEach((color, i) => sky.addColorStop([0, .22, .4, .54, .65, .66, .8, 1][i]!, color));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 850; i++) {
    const x = rand() * w;
    const y = rand() * h * .52;
    rect(x, y, 1, 1, rand() < .35 ? "#f9faff" : "#b7bbff80");
    if (i % 13 === 0) {
      rect(x - 1, y, 3, 1, "#d8cbff85");
      rect(x, y - 2, 1, 5, "#d8cbff85");
    }
  }
  const moon = [w * .117, h * .242] as const;
  const radius = Math.round(Math.min(w, h) * .048);
  const glow = ctx.createRadialGradient(...moon, radius, ...moon, radius * 3);
  glow.addColorStop(0, "#ffbca660");
  glow.addColorStop(1, "#ff9c9700");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  for (let y = -radius; y <= radius; y++) {
    const dx = Math.sqrt(radius ** 2 - y ** 2);
    rect(moon[0] - dx, moon[1] + y, 2 * dx, 1, y < radius * .4 ? "#fff1bf" : "#ffce98");
  }
  for (let i = 0; i < 25; i++) {
    const x = rand() * w;
    const y = (.25 + rand() * .31) * h;
    for (let j = 0; j < 12; j++) {
      rect(x + rand() * 38, y + rand() * 5, 4 + rand() * 32, 1, "#ffc2dd30");
    }
  }
  for (let i = 0; i < 750; i++) {
    rect(rand() * w, horizon + rand() * h * .32, 2 + rand() * 12, 1, "#8e96ec32");
  }
  const pine = (x: number, y: number, height: number, color: string) => {
    rect(x - 1, y - height, 2, height, color);
    for (let j = 0; j < height * .87; j++) {
      const r = j * (.12 + .08 * rand()) * (.7 + (j % 9) / 23);
      rect(x - r, y - height + j, r * 2, 2, color);
    }
  };
  ["#604c9a", "#41377c", "#272764", "#141840", "#090e2b"].forEach((color, layer) => {
    let noise = 0;
    for (let x = 0; x < w; x++) {
      noise = .93 * noise + rand() * 2 - 1;
      const dist = Math.min(x, w - x) / w;
      const crest = Math.abs(((x / (h * .34) + layer * .41) % 1) - .5);
      const y = horizon + h * (.061 * layer - .16 + dist * .42 + .12 * crest) + noise;
      const base = horizon + layer * h * .03;
      if (y > base) continue;
      rect(x, y, 1, base - y + 1, color);
      if (layer >= 2 && rand() < .24) pine(x, y + 2, rand() * h * .055 + 3, color);
    }
  });
  for (const side of [0, 1]) {
    for (let x = 0; x < w * .35; x++) {
      const y = h * (.78 + x / w + rand() * .025);
      const px = side ? w - x - 1 : x;
      rect(px, y, 1, h, "#060a22");
      if (rand() < .19) pine(px, y + 6, h * (.1 + rand() * .31) * (1 - x / (w * .35)), "#060a22");
    }
  }
}

export function SnakeSky() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(() => paint(canvas));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return (
    <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full"
      style={{ imageRendering: "pixelated" }} />
  );
}
