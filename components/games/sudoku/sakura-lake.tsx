import { useEffect, useRef } from "react";

function paint(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext("2d");
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!context || !width || !height) return;
  const ctx = context;
  const ratio = Math.min(2, window.devicePixelRatio);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const w = width / height * 1000;
  const portrait = w < 950;
  const horizon = 660;
  const gateX = portrait ? w * 0.17 : Math.min(w * (width >= 1200 && w < 2000 ? 0.075 : 0.1), 270);
  const sunX = portrait ? w * 0.67 : gateX;
  const sunY = portrait ? 120 : 330;
  const radius = portrait ? 45 : 80;
  let seed = 271;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  ctx.scale(canvas.width / w, canvas.height / 1000);

  function gradient(start: number, end: number, ...colors: string[]): CanvasGradient {
    const fill = ctx.createLinearGradient(0, start, 0, end);
    colors.forEach((color, index) => fill.addColorStop(index / (colors.length - 1), color));
    return fill;
  }
  function shape(d: string, color: string, stroke = 0): void {
    const path = new Path2D(d);
    if (stroke) {
      ctx.strokeStyle = color;
      ctx.lineWidth = stroke;
      ctx.stroke(path);
    } else {
      ctx.fillStyle = color;
      ctx.fill(path);
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, color: string, turn = 0): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, turn, 0, 2 * Math.PI);
    ctx.fill();
  }

  ctx.fillStyle = gradient(0, horizon, "#253155", "#9b7293", "#fc9993", "#ffd5a2", "#ffe1b9");
  ctx.fillRect(0, 0, w, horizon);
  const light = ctx.createRadialGradient(sunX, sunY, radius, sunX, sunY, radius * 3);
  light.addColorStop(0, "#ffbf8ac9");
  light.addColorStop(1, "#ff937900");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, horizon);
  oval(sunX, sunY, radius, radius, "#ffefc5");
  for (let i = 0; i < w / 30; i++) {
    const x = random() * w;
    const y = 120 + random() * 370;
    const wide = random() * 280;
    for (let j = 0; j < 5; j++) {
      oval(x + random() * 160, y + random() * 22, wide * random(), 1 + random() * 3, "#ffddad40");
    }
  }
  for (const [x, y, scale] of [[-52, 1, 1], [5, -19, 0.65], [-20, 28, 0.45]] as const) {
    ctx.save();
    ctx.translate(sunX + x, sunY + y);
    ctx.scale(scale, scale);
    shape("M-26 -11 Q-6 -9 0 0 Q10 -12 24 -8 Q12 -7 0 6 Q-11 -7 -26 -11", "#583344");
    ctx.restore();
  }

  for (const [layer, color] of ["#b07685", "#805779", "#45496b", "#203955"].entries()) {
    const base = 385 + 62 * layer;
    ctx.fillStyle = gradient(base - 70, horizon, color, layer < 2 ? "#ffc3ac" : "#587395");
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    let noise = 0;
    for (let x = 0; x <= w + 4; x += 3) {
      noise = noise * 0.95 + random() * 5 - 2.5;
      const y = base + 63 * Math.sin(x / 150 + layer * 1.6)
        + 22 * Math.sin(x / 72 + layer * 3.7) + 28 * Math.sin(x / 355) + noise;
      ctx.lineTo(x, y);
      if (layer === 3) ctx.lineTo(x, y - random() * 14);
    }
    ctx.lineTo(w, horizon);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(gateX, horizon);
  const scale = Math.min(1.24, gateX / 171);
  ctx.scale(scale, scale);
  for (const direction of [-1, 1]) {
    ctx.save();
    ctx.scale(direction, 1);
    shape("M60 -180 H78 L92 0 H67 Z", "#772132");
    shape("M60 -180 H71 L81 0 H67 Z", "#df5142");
    shape("M60 -180 H64 L71 0 H67 Z", "#ffae62");
    shape("M62 -37 H93 L97 0 H64 Z", "#25233a");
    shape("M61 -37 H94 V-33 H61 Z", "#e09153");
    shape("M54 -181 H86 V-170 H54 Z", "#3b2135");
    ctx.restore();
  }
  shape("M-120 -148 H120 V-133 H-120 Z M-9 -191 H9 V-142 H-9 Z", "#952537");
  shape("M-120 -148 H120 V-139 H-120 Z", "#e1533d");
  shape("M-142 -200 Q0 -177 142 -200 L124 -178 Q0 -165 -124 -178 Z", "#c64339");
  shape("M-156 -218 Q0 -185 156 -218 L142 -196 Q0 -173 -142 -196 Z", "#241e35");
  shape("M-156 -218 Q0 -185 156 -218", "#ffb365", 3);
  shape("M-68 -133 Q0 -91 68 -133", "#ffd072", 2);
  for (const x of [-40, -14, 14, 40]) {
    const y = -112 - x * x / 220;
    shape(`M${x} ${y}l8 5 -5 4 4 6 -5 8 -5 -10 4 -4 -4 -5Z`, "#fff0bb");
  }
  for (const x of [-110, 110]) {
    ctx.save();
    ctx.translate(x, -130);
    shape("M0 -4 V61", "#47273b", 2);
    const glow = ctx.createRadialGradient(0, 27, 6, 0, 27, 43);
    glow.addColorStop(0, "#ffa04c");
    glow.addColorStop(1, "#fe4f1500");
    ctx.fillStyle = glow;
    ctx.fillRect(-43, -16, 86, 86);
    oval(0, 27, 12, 18, "#ff9147");
    oval(0, 27, 8, 17, "#ffe47f");
    shape("M-7 10 H7 M-7 44 H7", "#582437", 5);
    ctx.restore();
  }
  ctx.restore();

  const water = gradient(horizon, 1000, "#ffaa94", "#6f6188", "#254066", "#0c1d38");
  ctx.fillStyle = water;
  ctx.fillRect(0, horizon, w, 340);
  ctx.globalAlpha = 0.41;
  for (let y = 0; y < 245; y += 2) {
    const sourceY = (horizon - y * 1.3 - 3) * canvas.height / 1000;
    const drift = (random() - 0.5) * (y * 0.32 + 4);
    ctx.drawImage(canvas, 0, sourceY, canvas.width, 4, drift, horizon + y, w, 2);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < w; i++) {
    const y = random() * 340;
    const x = random() * w;
    const gold = Math.abs(x - sunX) < random() * (60 + y * 0.4);
    oval(x, horizon + y, random() * 35 + 1, 0.3 + y / 260, gold ? "#ffcf8899" : "#ffcccc44");
  }

  function branch(length: number, depth: number): void {
    const bend = (random() - 0.5) * 0.55;
    ctx.rotate(bend);
    const size = depth * depth;
    shape(`M0 ${size} Q${length * 0.45} 0 ${length} ${size * 0.6}
      L${length} ${-size * 0.6} Q${length * 0.36} ${-size} 0 ${-size}Z`, "#24182d");
    ctx.translate(length, 0);
    if (depth > 1) {
      for (const turn of [-0.66, 0, 0.75]) {
        ctx.save();
        ctx.rotate(turn);
        branch(length * (0.46 + 0.33 * random()), depth - 1);
        ctx.restore();
      }
      return;
    }
    for (const color of ["#8d3456", "#d94f6e", "#ff8994", "#ffbdba"]) {
      for (let j = 0; j < 12; j++) {
        const x = (random() - 0.5) * 43;
        const y = (random() - 0.5) * 37;
        const r = 1 + random() * 4;
        oval(x, y, r, r * 1.6, color, random() * Math.PI);
      }
    }
  }
  seed = 327;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side > 0 ? -75 : w + 80, side > 0 ? 225 : 350);
    ctx.scale(side, 1);
    ctx.rotate(-0.59);
    branch(Math.min(w * 0.23, 180), 5);
    ctx.restore();
    ctx.save();
    ctx.translate(side > 0 ? -80 : w + 65, 1010);
    ctx.scale(side, 1);
    ctx.rotate(-0.48);
    branch(Math.min(w * 0.22, 150), 4);
    ctx.restore();
  }
  for (let i = 0; i < w / 9; i++) {
    const y = random() * 1000;
    const r = 0.8 + random() * 3.8;
    oval(random() * w, y, r * 1.8, r * 0.72, "#ffc2c5bb", y > horizon ? 0 : random() * Math.PI);
  }
}

export function SakuraLake() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(() => paint(canvas));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return <canvas aria-hidden="true" ref={ref} style={{ width: "100%", height: "100%" }} />;
}
