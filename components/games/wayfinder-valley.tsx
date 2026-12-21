"use client";

import { useEffect, useRef } from "react";

function drawValley(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.clientHeight || !canvas.clientWidth) return;
  const scale = Math.min(devicePixelRatio, 2400 / canvas.clientWidth, 1600 / canvas.clientHeight);
  canvas.width = canvas.clientWidth * scale;
  canvas.height = canvas.clientHeight * scale;
  const w = 1000 * canvas.width / canvas.height;
  ctx.scale(canvas.height / 1000, canvas.height / 1000);

  let seed = 4702;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gradient = (top: number, bottom: number, ...colors: string[]) => {
    const fill = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  };
  const oval = (x: number, y: number, a: number, b: number, color: string, angle = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, angle, 0, Math.PI * 2);
    ctx.fill();
  };
  const glow = (x: number, y: number, radius: number, color: string) => {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, color);
    halo.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = halo;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  ctx.fillStyle = gradient(0, 1000, "#125471", "#8fd6bd", "#ffe5a1", "#32898c", "#03323c");
  ctx.fillRect(0, 0, w, 1000);
  const sun = w * (w < 1000 ? .32 : .104);
  glow(sun, 206, 320, "#ffe490ee");
  oval(sun, 206, 53, 53, "#fff8c6");
  for (let i = 0; i < w / 8; i++) {
    oval(rand() * w, 130 + rand() * 200, 8 + rand() * 130, rand() * 6, "#ffeeb945", -.05);
  }

  for (let layer = 0; layer < 3; layer++) {
    const color = ["#5baaa0", "#317d80", "#155661"][layer]!;
    const base = 680 + layer * 50;
    for (let x = -50; x < w + 50; x += 44 + rand() * 52) {
      const top = 212 + layer * 144 + rand() * 192 - Math.cos(x * .014 + layer) * 73;
      const radius = 28 + rand() * 94;
      ctx.fillStyle = gradient(top, base, color, "#90d2b9");
      ctx.beginPath();
      ctx.moveTo(x - radius * 1.6, base);
      ctx.lineTo(x - radius * .72, top + 114);
      ctx.quadraticCurveTo(x, top - 118, x + radius * .75, top + 114);
      ctx.lineTo(x + radius * 1.25, base);
      ctx.fill();
      for (let j = 0; j < 32; j++) {
        const dx = (rand() - .5) * 1.5;
        oval(x + dx * radius, top + 193 * dx ** 2, rand() * 15, rand() * 19, color);
      }
    }
  }

  ctx.fillStyle = gradient(704, 1000, "#67cbc2", "#196975", "#043446");
  ctx.fillRect(0, 704, w, 296);
  for (let i = 0; i < w; i++) {
    ctx.fillStyle = rand() < .5 ? "#9effeb2f" : "#0c485428";
    ctx.fillRect(rand() * w, 705 + rand() * 290, rand() * 75, rand() * 3);
  }
  for (const side of [1, -1]) {
    ctx.save();
    ctx.translate(side === 1 ? 0 : w, 0);
    ctx.scale(side, 1);
    const bank = Math.min(w * .18, 310);
    const crest = side === 1 ? 425 : 342;
    ctx.fillStyle = gradient(crest, 790, "#113c43", "#287575", "#0e4b52");
    ctx.fillRect(0, crest, bank, 730 - crest);
    for (let i = 0; i < bank; i += 6) {
      ctx.fillStyle = "#10323e48";
      ctx.fillRect(i, crest + rand() * 36, rand() * 18, rand() * 250);
      oval(i, crest + 5, 13, 6 + rand() * 23, "#245655");
    }
    for (const offset of [.25, .63, .8]) {
      const x = offset * bank;
      const start = crest - rand() * 5;
      const width = 6 + rand() * 36;
      ctx.fillStyle = gradient(start, 716, "#beffe6", "#50c5cbaa", "#b2ffec");
      ctx.fillRect(x, start, width, 716 - start);
      for (let i = 0; i < 84; i++) {
        ctx.fillStyle = "#defde943";
        ctx.fillRect(x - 3 + rand() * (width + 5), start + rand() * (670 - start), 2, rand() * 48);
        oval(x + width / 2 + (rand() - .5) * 82, 714 - rand() * 19, 6, rand() * 10, "#b7ffe944");
      }
      glow(x, 705, 147, "#87ead496");
    }

    const tower = bank * .41;
    const summit = crest - 97;
    for (let j = 0; j < 7; j++) {
      const r = 15 + j * 10;
      ctx.fillStyle = "#20525a";
      ctx.fillRect(tower - r, summit + 28 + j * 10, r * 2, 14);
      ctx.fillStyle = "#438077";
      ctx.fillRect(tower - r, summit + 28 + j * 10, r * 2, 2);
    }
    ctx.fillStyle = "#163f4d";
    ctx.fillRect(tower - 16, summit, 32, 34);
    ctx.fillRect(tower - 21, summit - 7, 42, 9);
    ctx.fillStyle = "#ffdd80";
    ctx.fillRect(tower - 4, summit + 13, 8, 19);
    glow(tower, summit + 18, 32, "#ff9d41ad");

    for (let i = 0; i < bank * 2; i += 7) {
      const y = 762 + (i / bank) ** .6 * 175 + rand() * 31;
      ctx.fillStyle = "#062b36";
      ctx.fillRect(i, y, 8, 1000 - y);
      oval(i, y, 11, 22 + rand() * 35, "#082e36");
    }
    ctx.restore();
  }

  ctx.fillStyle = gradient(0, 1000, "#042335a1", "#062d3c08", "#07253132", "#031526ad");
  ctx.fillRect(0, 0, w, 1000);

  const leaf = (
    x: number, y: number, length: number, angle: number, light: string, dark: string,
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(length, length);
    for (const face of [light, dark]) {
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(.22, -.12, .56, -.47, 1, -.19);
      ctx.quadraticCurveTo(.54, -.23, 0, 0);
      ctx.fill();
      ctx.transform(1, 0, 0, -1, 0, 0);
      ctx.rotate(.38);
    }
    ctx.restore();
  };
  for (let x = 5; x < w; x += rand() * 62 + 23) {
    const length = 22 + rand() * 125 + Math.max(0, 140 - Math.min(x, w - x));
    for (let j = 0; j < length; j += 5) {
      const cx = x + Math.sin(j / 48) * 14;
      oval(cx, j, 1.4, 4, "#093c3f");
      if (rand() < .48) {
        leaf(cx, j, 7 + rand() * 22, rand() < .5 ? 1 : 2.64, "#166365", "#083e43");
      }
    }
    for (let i = 0; i < 12; i++) {
      leaf(x, -23, 42 + rand() * 130, rand() * Math.PI, "#083a40", "#052a33");
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    const light = ["#187964", "#095653", "#06333f"][layer]!;
    const dark = ["#094c50", "#063239", "#041f2e"][layer]!;
    for (let x = -25; x < w + 40; x += 46) {
      const y = 1030 + layer * 25 - Math.max(0, 225 - Math.min(x, w - x));
      for (let j = 0; j < 9; j++) {
        leaf(x, y, rand() * 127 + 32, Math.PI + rand() * Math.PI, light, dark);
      }
      if (rand() < .21 && !layer) {
        for (let j = 0; j < 8; j++) {
          leaf(x, y - 78 - j * 10, 47 - j * 3, j % 2 ? -1 : -1.99, "#ff9951", "#ca4652");
        }
      }
    }
  }
  for (let i = 0; i < w * .16; i++) {
    const x = rand() * w;
    const y = rand() * 1000;
    const size = .5 + rand() * 2.3;
    glow(x, y, size * 7, "#ffc94170");
    oval(x, y, size, size, "#fff3a4");
  }
}

export function WayfinderValley() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(() => drawValley(canvas));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return <canvas aria-hidden="true" className="absolute inset-0 size-full" ref={ref} />;
}
