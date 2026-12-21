import { memo, useEffect, useRef } from "react";

function paint(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.clientHeight || !canvas.clientWidth) return;
  const area = canvas.clientHeight * canvas.clientWidth;
  const ratio = Math.min(2, window.devicePixelRatio, Math.sqrt(6_000_000 / area));
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  const width = 1000 * canvas.width / canvas.height;
  ctx.scale(canvas.height / 1000, canvas.height / 1000);
  let seed = 1327;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const fill = (color: string | CanvasGradient, d: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  };
  const oval = (color: string | CanvasGradient, x: number, y: number, rx: number,
    ry = rx, tilt = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
    ctx.fill();
  };
  const halo = (color: string, x: number, y: number, r: number) => {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + "00");
    oval(light, x, y, r);
  };

  const sun = width * .102;
  const wash = ctx.createLinearGradient(0, 0, 0, 1000);
  ["#08152e", "#153759", "#346889", "#69b8bc", "#ffd29a", "#427b8b", "#093045", "#051226"]
    .forEach((color, i) => wash.addColorStop([0, .2, .35, .49, .62, .63, .79, 1][i]!, color));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, 1000);
  halo("#ffb77dbb", sun, 475, 290);
  halo("#fff0a9", sun, 475, 105);
  oval("#fff3c7", sun, 475, 56);
  for (let i = 0; i < width / 14; i++) {
    oval("#ffeac530", rand() * width, 340 + rand() * 230, 15 + rand() * 90, rand() * 4);
  }

  const temple = (x: number, y: number, size: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    fill("#194355", "M-2 0L0 -34L2 0Z");
    for (let i = 0; i < 3; i++) {
      fill("#194355", "M-23 18H23V56H-23Z M-46 12Q-30 21 0 -3Q30 21 46 12"
        + "Q32 25 0 24Q-32 25 -46 12");
      ctx.fillStyle = "#ffca84";
      for (let j = -2; j <= 2; j++) ctx.fillRect(j * 8 - 2, 26, 4, 7);
      ctx.translate(0, 34);
      ctx.scale(1.12, 1.12);
    }
    ctx.restore();
  };
  ["#69969c", "#387682", "#20586a", "#10394e"].forEach((color, layer) => {
    if (layer === 2) {
      temple(width * .047, 448, .92);
      temple(width * .82, 465, .8);
    }
    const ridge = new Path2D("M-1 631");
    for (let x = -1; x < width + 2; x += 2) {
      const edge = Math.min(1, Math.min(x, width - x) / 230);
      const y = 481 + layer * 43 - 57 * (1 - edge) - 30 * Math.sin(x / 73 + layer * 2)
        - 17 * Math.sin(x / 29 - layer) + rand() * 4;
      ridge.lineTo(x, y);
      if (rand() < .14) oval(color, x, y, 3 + rand() * 9, 5 + rand() * 12);
    }
    ridge.lineTo(width + 2, 631);
    ctx.fillStyle = color;
    ctx.fill(ridge);
  });

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 630, width, 370);
  ctx.clip();
  ctx.translate(0, 1260);
  ctx.scale(1, -1);
  ctx.globalAlpha = .42;
  ctx.drawImage(canvas, 0, 0, width, 1000);
  ctx.restore();
  for (let i = 0; i < width * .7; i++) {
    const x = rand() * width;
    const y = rand() * 270 + 630;
    const shine = Math.abs(x - sun) < (y - 600) * rand() * .5;
    oval(shine ? "#ffc78daa" : "#87e8d52b", x, y, rand() * 30, rand() * 1.8);
  }

  const lantern = (x: number, y: number, size: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = "#1e1930";
    ctx.fillRect(-2, -650, 4, 625);
    halo("#ff8625c9", 0, 0, 146);
    ctx.fillStyle = "#c34c35";
    ctx.fillRect(-1, 42, 2, 35);
    fill("#e1643e", "M0 69Q-5 72 -7 110L4 111Q6 84 0 69");
    oval("#ffcc6a", 0, 66, 6);
    const silk = ctx.createRadialGradient(-5, 4, 4, 0, 0, 53);
    silk.addColorStop(0, "#fff8ae");
    silk.addColorStop(.55, "#ffa443");
    silk.addColorStop(1, "#dc3b34");
    oval(silk, 0, 0, 37, 50);
    for (let j = -4; j <= 4; j++) {
      oval("#ae3b273f", 0, j * 10, 37 * Math.sqrt(1 - (j * .2) ** 2), 1.25);
    }
    for (const end of [-46, 46]) {
      ctx.fillStyle = "#4c2533";
      ctx.fillRect(-18, end - 5, 36, 10);
      ctx.fillStyle = "#ffaa45";
      ctx.fillRect(-16, end - 1, 32, 2);
    }
    ctx.restore();
  };

  const span = Math.min(540, width * .46);
  for (const right of [false, true]) {
    ctx.save();
    if (right) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.save();
    ctx.scale(span / 500, right ? 1.1 : 1);
    fill("#09182d", `M-20 480Q-4 224 117 158Q254 63 313 81Q375 59 535 -21H-20Z
      M-20 340Q40 175 222 139Q350 116 417 36Q311 113 221 115Q57 131 -20 223`);
    for (let i = 0; i < 290; i++) {
      const x = rand() * 480;
      const y = (185 - x * .37) * rand();
      oval(i < 160 ? "#122745" : "#12334b", x, y, 10 + rand() * 30, rand() * 14, rand());
    }
    ctx.restore();
    for (let i = 0; i < 38; i++) {
      const x = rand() * span;
      const base = (145 - x / span * 119) * rand();
      const length = (1 - .6 * x / span) * (80 + rand() * 220);
      for (let j = 0; j < length; j += 4) {
        const t = j / length;
        const c = (t + rand() * .72);
        const color = c < .6 ? "#272957" : c < 1 ? "#564584" : c < 1.4 ? "#9271be" : "#c9a3ef";
        const offset = (rand() - .5) * 36 * (1 - t);
        oval(color, x + offset + 6 * Math.sin(j / 53), base + j,
          (1.2 - t) * 10, (1.2 - t) * 5, offset > 0 ? 1 : 2);
      }
    }
    if (width < 620) {
      lantern(span * .31, 135, .58);
      lantern(span * .64, 111, .3);
    } else if (width < 1500) {
      lantern(width * .047, 265, .66);
      lantern(width * .086, 194, .4);
    } else {
      lantern(span * .24, 272, .91);
      lantern(span * .51, 195, .55);
    }

    fill("#061426", `M0 802Q${span * .3} 937 ${width / 2} 980V1000H0Z`);
    for (let i = 0; i < 110; i++) {
      const x = rand() * span;
      const y = 860 + 230 * Math.sqrt(x / span) + rand() * 60;
      const length = 35 + rand() * 140;
      const tilt = rand() * 1.8 - .4;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.scale(length / 110, length / 110);
      fill(i < 50 ? "#0b5559" : i < 77 ? "#0a3642" : "#071f31",
        "M0 0Q-30 -42 13 -110Q28 -37 0 0");
      fill("#5fc49736", "M0 0Q-10 -43 13 -110Q-6 -40 0 0");
      ctx.restore();
    }
    for (const [x, y, scale] of [[.34, 851, .77], [.65, 939, 1.1], [.82, 788, .42]] as const) {
      ctx.save();
      ctx.translate(x * span, y + (right ? -40 : 0));
      ctx.scale(scale, scale);
      oval("#178075", 0, 0, 97, 15);
      oval("#0e545d", 5, 3, 96, 14);
      halo("#ff95476b", 0, -18, 92);
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(i * .62);
        fill("#fc9aa5", "M0 0Q-27 -15 0 -61Q27 -15 0 0");
        fill("#ffdfae", "M0 -1Q-16 -20 0 -61Q16 -20 0 -1");
        ctx.restore();
      }
      oval("#ffe588", 0, -3, 19, 6);
      ctx.restore();
    }
    ctx.restore();
  }
  for (let i = 0; i < width / 10; i++) {
    const x = rand() * width;
    const y = 120 + rand() * 850;
    const scale = .35 + rand() * .85;
    halo("#ffb1407a", x, y, 15 * scale);
    oval("#fff19c", x, y, 2.4 * scale);
  }
}

export const MemoryGarden = memo(function MemoryGarden() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(() => paint(canvas));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return <canvas aria-hidden="true" ref={ref} className="absolute inset-0 size-full" />;
});
