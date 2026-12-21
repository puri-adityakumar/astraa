"use client";

import { useEffect, useRef } from "react";

type Paint = string | CanvasGradient;

function drawLibrary(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.clientWidth || !canvas.clientHeight) return;
  const ratio = Math.min(devicePixelRatio, 2, 3000 / canvas.clientWidth);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  const scale = Math.min(canvas.height / 800, canvas.width / 560);
  const w = canvas.width / scale;
  const h = canvas.height / scale;
  ctx.scale(scale, scale);
  let seed = 113;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  function gradient(y: number, height: number, ...colors: string[]) {
    const paint = ctx!.createLinearGradient(0, y, 0, y + height);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    return paint;
  }
  function rect(x: number, y: number, width: number, height: number, paint: Paint) {
    ctx!.fillStyle = paint;
    ctx!.fillRect(x, y, width, height);
  }
  function circle(x: number, y: number, r: number, paint: Paint) {
    ctx!.beginPath();
    ctx!.arc(x, y, r, 0, Math.PI * 2);
    ctx!.fillStyle = paint;
    ctx!.fill();
  }
  function path(d: string, paint: Paint) {
    ctx!.fillStyle = paint;
    ctx!.fill(new Path2D(d));
  }
  function glow(x: number, y: number, r: number, color: string) {
    const light = ctx!.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, "transparent");
    circle(x, y, r, light);
  }
  function star(x: number, y: number, size: number) {
    ctx!.save();
    ctx!.translate(x, y);
    ctx!.scale(size, size);
    path("M0 -1Q.08 -.09 .68 0Q.08 .09 0 1Q-.08 .09 -.68 0Q-.08 -.09 0 -1", "#ffedbf");
    ctx!.restore();
  }

  const spines = ["#9b4139", "#854858", "#3b7970", "#c77b41", "#4c4b80", "#386383", "#813646"];
  const leather = () => spines[Math.floor(rand() * spines.length)]!;
  for (let y = h - 74; y > -110; y -= 132) {
    rect(0, y - 132, w, 133, gradient(y - 132, 132, "#130e29", "#532331", "#24132a"));
    for (let x = 0; x < w;) {
      const width = 13 + Math.floor(rand() * 18);
      const height = 65 + Math.floor(rand() * 41);
      ctx.save();
      ctx.translate(x, y);
      if (rand() < .13) {
        ctx.rotate(.25);
        x += height * .26;
      }
      rect(0, -height, width, height, leather());
      rect(1, 1 - height, width - 2, 2, "#ffbd6459");
      rect(2, 1 - height, 2, height - 2, "#ffc36c47");
      rect(width - 5, -height, 5, height, "#220e2777");
      for (const line of [-height + 9, -height + 13, -13, -9]) {
        rect(1, line, width - 3, 1.5, "#ffc6689c");
      }
      if (rand() < .6) {
        rect(3, -height + 20, width - 7, 23, "#30142e82");
        rect(5, -height + 25, width - 11, 2, "#ffc668a8");
        rect(5, -height + 30, width - 11, 1, "#ffc668a8");
      }
      ctx.restore();
      x += width + 1;
    }
    rect(0, y - 110, w, 110, gradient(y - 110, 110, "#180f2a99", "#1a0f2908", "#180e2980"));
    rect(0, y, w, 19, gradient(y, 19, "#e0925b", "#7d3736", "#421e30", "#180c23"));
    rect(0, y + 11, w, 2, "#b56a51");
    rect(0, y + 17, w, 39, gradient(y + 17, 39, "#120920e3", "transparent"));
  }
  for (let x = 235; x < w; x += 327) {
    rect(x, 0, 32, h, "#341328");
    rect(x + 3, 0, 24, h, "#723333");
    rect(x + 4, 0, 3, h, "#c16a43");
    rect(x + 12, 0, 9, h, "#481e2b");
  }

  const arch = new Path2D("M-133 510V136a133 133 0 1 1 266 0V510Z");
  const windowX = Math.min(w * .069, 149);
  ctx.save();
  ctx.translate(windowX, 52);
  for (const [color, width] of [
    ["#1d0d20", 68], ["#b26242", 58], ["#542335", 53],
    ["#2a1029", 35], ["#bc6946", 21], ["#2b192f", 16],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(arch);
  }
  ctx.clip(arch);
  rect(-135, 0, 270, 510, gradient(0, 510,
    "#171855", "#353597", "#716bcb", "#ee9b9d", "#74376b"));
  for (let i = 0; i < 110; i++) {
    const x = rand() * 264 - 132;
    const y = rand() * 300;
    if (i % 12 === 0) star(x, y, 4 + rand() * 4);
    else circle(x, y, rand() * 1.5, "#fff5ecae");
  }
  glow(-25, 144, 101, "#ffd57f96");
  path("M-13 107A38 38 0 1 0 10 160A34 34 0 0 1-13 107", "#fff6bd");
  for (let i = 0; i < 18; i++) {
    rect(rand() * 260 - 165, 248 + rand() * 104, 42 + rand() * 80, 2 + rand() * 4, "#ffd3b333");
  }
  for (let i = 0; i < 3; i++) {
    const color = ["#825797", "#423973", "#221f4b"][i]!;
    for (let x = -140; x < 140; x += 34) {
      const y = 342 + i * 47 - rand() * 50;
      rect(x, y, 36, 210, color);
      path(`M${x - 4} ${y}l21 ${-25 - rand() * 60}L${x + 40} ${y}Z`, color);
      for (let j = 0; j < 5; j++) {
        rect(x + 6 + j % 2 * 15, y + 5 + Math.floor(j / 2) * 18, 5, 10, "#ffe1a0a3");
      }
    }
  }
  for (const x of [-75, 45]) rect(x, 0, 10, 520, "#2a1836");
  for (const y of [79, 227, 382]) rect(-140, y, 280, 9, "#2a1836");
  ctx.restore();
  rect(0, 555, windowX + 182, 29, gradient(555, 29, "#d4854e", "#72322b", "#260e25"));
  rect(0, 0, w, h, "#180b294a");
  glow(windowX - 32, 196, 68, "#fff2c449");
  rect(0, h - 107, w, 108, gradient(h - 107, 107, "#aa5040", "#5e2732", "#250f25"));
  for (let i = 0; i < 170; i++) {
    rect(rand() * w, h - rand() * 105, 8 + rand() * 115, 1, "#ffc28724");
  }
  for (const side of [0, 1]) {
    ctx.save();
    if (side) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.save();
    ctx.translate(32, h - 72);
    ctx.scale(1, .1);
    glow(0, 0, 295, "#13051dd9");
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(-42 + rand() * 40, h - 75 - 37 * i);
      ctx.rotate(rand() * .09 - .045);
      const width = 168 + rand() * 91;
      const cover = leather();
      rect(0, -38, width, 38, "#230f24");
      rect(0, -37, width - 4, 34, cover);
      rect(0, -37, width - 6, 2, "#f0b06b");
      if (i % 2 === 0) {
        rect(0, -31, width - 14, 22, gradient(-31, 22, "#8f5143", "#de9d68", "#734034"));
        for (let j = 0; j < 5; j++) rect(0, -28 + j * 4, width - 14, 1, "#46122a6b");
      } else {
        for (const x of [14, 20, width - 20, width - 26]) rect(x, -36, 2, 32, "#ffc374");
        rect(73, -24, 52, 6, "#edb771");
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(72, h - 225);
    const height = side ? 82 : 102;
    rect(-22, -height, 44, height, gradient(-height, height, "#ffe8ac", "#e38442", "#883631"));
    rect(-22, -height, 5, height, "#ffdb927a");
    rect(-1, -height - 11, 3, 12, "#58182c");
    ctx.translate(0, -height);
    path("M-22 0H22V13Q18 24 16 12V8Q8 3 6 11V30Q0 40-3 30V15Q-11 8-14 17Q-21 21-22 16Z",
      "#ffdf9f");
    glow(0, -12, 178, "#ff6a00bb");
    glow(0, -12, 62, "#ffa001d9");
    path("M0 -56Q-1 -39-11 -25C-23 5 15 0 11 -21Q10 -34 0 -56", "#fff598");
    circle(0, -17, 8, "#fffff3");
    ctx.restore();
    ctx.restore();
  }

  for (const [x, y] of [[w * .265, 87], [w * .74, 120], [w - 48, 183]] as const) {
    ctx.save();
    ctx.translate(x, y);
    rect(-2, -y, 4, y, "#230d20");
    for (let j = 0; j < y; j += 17) circle(0, -j, 3, "#dd8850");
    glow(0, 30, 182, "#ff6611ae");
    path("M-34 6L0-24 34 6 24 71 0 89-24 71Z", "#412032");
    path("M-27 9H27L19 64H-19Z", gradient(9, 55, "#ff983d", "#fff9ab", "#fe952b"));
    path("M-17 9H-12L-9 66H-14ZM17 9H12L9 66H14Z", "#b65227");
    path("M-35 7L0-18 35 7ZM-22 71H22L0 84Z", "#ac5129");
    rect(-35, 5, 70, 3, "#ffd977");
    circle(0, 89, 5, "#f59940");
    glow(0, 35, 62, "#ffb225a8");
    ctx.restore();
  }
  for (let x = 0; x < w; x += 29) {
    const y = 25 + 52 * Math.sin(Math.PI * x / (w * .5)) ** 2;
    glow(x, y, 34, "#ffa22485");
    circle(x, y, 3, "#ffdf8c");
  }
  for (let x = 0; x < w; x += 38 + rand() * 64) {
    const length = 2 + Math.floor(rand() * 5) + (x < 38 || x > w - 55 ? 10 : 0);
    ctx.save();
    ctx.translate(x, -25);
    for (let i = 0; i < length; i++) {
      ctx.translate(Math.cos(i * .6) * 6, 16);
      ctx.save();
      ctx.rotate((i % 2 === 0 ? 1 : -1) * (.4 + rand()));
      const shade = rand();
      path("M0 0Q-25 6 0 38Q26 4 0 0", shade > .5 ? "#255152" : "#15343c");
      path("M0 0Q-25 6 0 38L-3 19Z", shade > .5 ? "#50805d" : "#316054");
      ctx.restore();
    }
    ctx.restore();
  }
  for (let i = 0; i < 130; i++) {
    const x = rand() * w;
    const y = rand() * h;
    glow(x, y, 12, "#ffad3d4f");
    if (i % 8 === 0) star(x, y, 4 + rand() * 6);
    else circle(x, y, rand() * 2, "#ffdb9dbe");
  }
}

export function WordSearchLibrary() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current!;
    const observer = new ResizeObserver(() => drawLibrary(element));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />;
}
