import { memo } from "react";

import {
  BEACONS, findMarker, getMap, isExitOpen,
} from "@/lib/games/wayfinder/wayfinder-game";
import type { Point, Survey } from "@/lib/games/wayfinder/wayfinder-game";
import styles from "./wayfinder.module.css";

const TILE = 64;
const ANGLES = { north: 0, east: 90, south: 180, west: 270 };

function Materials() {
  return (
    <defs>
      <linearGradient id="wf-gold" x2=".24" y2="1">
        <stop stopColor="#fffac6" />
        <stop offset=".24" stopColor="#ffc95a" />
        <stop offset=".56" stopColor="#b46e23" />
        <stop offset=".82" stopColor="#ffe887" />
        <stop offset="1" stopColor="#a35720" />
      </linearGradient>
      <linearGradient id="wf-jade" x2=".1" y2="1">
        <stop stopColor="#37817d" />
        <stop offset=".18" stopColor="#163c44" />
        <stop offset=".83" stopColor="#092832" />
        <stop offset="1" stopColor="#205552" />
      </linearGradient>
      <linearGradient id="wf-stone" x2=".3" y2="1">
        <stop stopColor="#ffefc0" />
        <stop offset="1" stopColor="#d3a265" />
      </linearGradient>
      <linearGradient id="wf-moss" x2=".5" y2="1">
        <stop stopColor="#8fc850" />
        <stop offset=".48" stopColor="#3c9749" />
        <stop offset="1" stopColor="#15705b" />
      </linearGradient>
      <radialGradient id="wf-blue" cx=".32" cy=".18" r=".88">
        <stop stopColor="#58e7ff" />
        <stop offset=".6" stopColor="#0672de" />
        <stop offset="1" stopColor="#0a2578" />
      </radialGradient>
      <radialGradient id="wf-glow">
        <stop stopColor="#ffffc6" />
        <stop offset=".53" stopColor="#ffcc25" stopOpacity=".68" />
        <stop offset="1" stopColor="#ff8d0e" stopOpacity="0" />
      </radialGradient>
      <pattern id="wf-road" width="64" height="64" patternUnits="userSpaceOnUse">
        <rect width="64" height="64" fill="#936d49" />
        <rect x=".75" y=".75" width="62.5" height="62" rx="6" fill="url(#wf-stone)" />
        <path d="M2 37V8Q2 2 8 2H57Q62 2 62 8" fill="none" stroke="#fff3c3" strokeWidth="2" />
        <path d="M2 56Q2 61 8 61H56Q62 61 62 56" stroke="#be8e57" fill="none" strokeWidth="3" />
        <path d="m0 17 8 3 5 6-6-4H0ZM53 63l1-7-3-4 4 4-1 7Z" fill="#a9744240" />
        <path d="M14 48h7m-4-4h1m22-31h3" stroke="#b77e4433" strokeWidth="2" />
        <circle cx="32" cy="32" r="2.4" fill="#b284505c" />
      </pattern>
      <g id="wf-wall">
        <rect width="64" height="64" rx="8" y="3" fill="#142e30" />
        <rect width="62" x="1" height="62" y="1" rx="7" fill="#245142" />
        <path d="M5 41h54v15l-5 4H18l-4-6-1 6H6Z" fill="#356150" />
        <path d="M1 42h62v10l-21 4-11-3-2 8-3-9-25 4Z" fill="#052e33" />
        <rect y="-9" width="64" height="62" rx="8" fill="#084737" />
        <rect y="-11" x="1" width="62" height="59" rx="8" fill="url(#wf-moss)" />
        <path d="M1 25V-4Q2-11 10-11H54Q63-11 63-3L53-7 27-5 25 0 23-7 4-4Z"
          fill="#b2d950" />
        <path d="M2 21l9 19 9-6 15 10 14-4 11-12 2 15-7 8-29-3-3 6-7-8L2 48Z"
          fill="#0c643d" />
        <path d="M13 5 5 16l12 9-4-11 14-9zM33 37l15-11 7 4-3-12 8-5-10 1Z"
          fill="#b5dd5f" opacity=".27" />
        <path d="M9 57v-9q-2-7 3-10m30 2v12l4 3v6m3-14v9" stroke="#83b742"
          strokeWidth="2" fill="none" />
      </g>
      <g id="wf-frond">
        <path d="M0 3Q-16 0-17-11Q-5-12 0 3M0 3Q-9-16 3-18Q8-9 0 3" fill="#19623d" />
        <path d="M0 0Q-11-3-16-14Q-6-13 0 0M0 0Q-6-15 4-18Q8-8 0 0" fill="#b1d94d" />
        <path d="M0 0Q4-12 14-11Q14-1 0 0M0 0Q-5 7-12 3Q-8-3 0 0" fill="#79c64a" />
      </g>
      <g id="wf-corner">
        <path d="M0 50V15Q0 0 15 0H52L37 8H13L8 14V38Z" fill="url(#wf-gold)" />
        <path d="M17 7 27 17 17 27 7 17Z" fill="url(#wf-gold)" stroke="#7c421d" />
        <path d="M17 11 23 17 17 23 11 17Z" fill="#0a776c" stroke="#06363d" />
        <path d="M17 11 23 17H11Z" fill="#94ffdb" />
      </g>
      <filter id="wf-shadow" x="-40%" y="-50%" width="180%" height="200%">
        <feDropShadow dx="1" dy="4" stdDeviation="3" floodColor="#1b1613" floodOpacity=".55" />
      </filter>
    </defs>
  );
}

const Terrain = memo(function Terrain({ index }: { index: number }) {
  const { rows } = getMap(index);
  const start = findMarker(getMap(index), "S");
  const walls = rows.flatMap((row, y) => Array.from(row, (cell, x) => {
    if (cell !== "#") return null;
    const variant = (x * 13 + y * 17) % 7;
    return (
      <g key={`${x},${y}`} transform={`translate(${x * TILE} ${y * TILE + (y ? 0 : 4)})`}>
        <use href="#wf-wall" />
        <use href="#wf-frond" transform={`translate(${13 + variant * 5} ${11 + variant * 3})
          rotate(${variant * 67})`} />
        {variant % 3 === 1 && (
          <g fill="#ffc347">
            <circle cx="20" cy="33" r="3" />
            <circle cx="26" cy="27" r="2" />
            <circle cx="15" cy="24" r="1.8" />
          </g>
        )}
      </g>
    );
  }));

  return (
    <>
      <Materials />
      <rect x="-31" y="-35" width="766" height="510" rx="22" fill="#071a25" />
      <rect x="-30" y="-32" width="764" height="500" rx="20" fill="#553421" />
      <rect x="-29" y="-34" width="762" height="496" rx="19" fill="url(#wf-jade)"
        stroke="url(#wf-gold)" strokeWidth="4" />
      <rect x="-3" y="-3" width="710" height="454" rx="8" fill="url(#wf-road)"
        stroke="#062a2e" strokeWidth="6" />
      <g className={styles.coordinates}>
        {Array.from(rows[0] ?? "", (_, x) => (
          <text key={x} x={x * TILE + 32} y="-14">{String.fromCharCode(65 + x)}</text>
        ))}
        {rows.map((_, y) => (
          <text key={y} x="-16" y={y * TILE + 38}>{y + 1}</text>
        ))}
      </g>
      <path d="M718 38V410M29 456H675" stroke="#d49244" strokeWidth="2" />
      <use href="#wf-corner" x="-31" y="-36" />
      <use href="#wf-corner" transform="translate(735 -36) scale(-1 1)" />
      <use href="#wf-corner" transform="translate(-31 465) scale(1 -1)" />
      <use href="#wf-corner" transform="translate(735 465) scale(-1)" />
      <g filter="url(#wf-shadow)">{walls}</g>
      <path transform={`translate(${start.x * TILE + 32} ${start.y * TILE + 32})`}
        d="M-17-9v-8h8M9-17h8v8M17 9v8H9M-9 17h-8V9"
        fill="none" stroke="#935627" strokeWidth="3" />
    </>
  );
});

function Beacon({ lit }: { lit: boolean }) {
  return (
    <g filter="url(#wf-shadow)">
      <ellipse cy="15" rx="22" ry="10" fill="#273538" stroke="#743e22" strokeWidth="3" />
      <ellipse cy="12" rx="21" ry="9" fill="#742e1e" stroke="url(#wf-gold)" strokeWidth="4" />
      {lit ? (
        <>
          <circle cy="-1" r="20" fill="#006054" stroke="#fff3a7" strokeWidth="4" />
          <path d="m-10 0 7 7L11-9" fill="none" stroke="#b0ffdc" strokeWidth="6"
            strokeLinejoin="round" strokeLinecap="round" />
        </>
      ) : (
        <g className={styles.crystal}>
          <circle r="39" cy="-6" fill="url(#wf-glow)" />
          <path d="M0-30 19-8 0 15-19-8Z" fill="#ff8100" stroke="#92360d" strokeWidth="4" />
          <path d="M0-30 19-8H-19Z" fill="#ffdf32" />
          <path d="M0-30 8-8 0 15-9-8Z" fill="#fff7a4" />
          <path d="M0-30-9-8H-19Z" fill="white" />
          <path d="M19-8 0 15 8-8Z" fill="#ff4810" />
        </g>
      )}
    </g>
  );
}

function Gate({ open }: { open: boolean }) {
  return (
    <g filter="url(#wf-shadow)">
      <path d="M-23 20V-7a23 23 0 0 1 46 0v27Z" fill="#272232" stroke="#562e28"
        strokeWidth="5" />
      <path d="M-21 19V-8a21 21 0 0 1 42 0v27" fill={open ? "#0a846e" : "#782f37"}
        stroke={open ? "#8affde" : "url(#wf-gold)"} strokeWidth="5" />
      <path d="M-27 21H27" stroke="#472331" strokeWidth="8" />
      <path d="M-27 18H27" stroke="url(#wf-gold)" strokeWidth="5" />
      {open ? (
        <path d="M0 11V-12M-10-3 0-13 10-3" fill="none" stroke="white" strokeWidth="5" />
      ) : (
        <>
          <path d="M-7-1V-8a7 7 0 0 1 14 0v7" stroke="#fff7c7" fill="none" strokeWidth="4" />
          <rect x="-11" y="-4" width="22" height="16" rx="3" fill="#fff7c7" />
          <circle cy="3" r="3" fill="#772837" />
        </>
      )}
    </g>
  );
}

export function WayfinderMap({ survey, trail }: {
  survey: Survey;
  trail: ReadonlyMap<string, Point>;
}) {
  const map = getMap(survey.mapIndex);
  const exit = findMarker(map, "E");
  const { x, y } = survey.point;
  return (
    <svg aria-hidden="true" className={styles.chart} viewBox="-32 -36 768 512">
      <Terrain index={survey.mapIndex} />
      <g fill="#277175" stroke="#fff0bc" strokeWidth="2">
        {Array.from(trail, ([key, p]) => (
          <circle key={key} cx={p.x * TILE + 32} cy={p.y * TILE + 32} r="6" />
        ))}
      </g>
      <g transform={`translate(${exit.x * TILE + 32} ${exit.y * TILE + 32})`}>
        <Gate open={isExitOpen(survey)} />
      </g>
      {BEACONS.map((marker) => {
        const point = findMarker(map, marker);
        return (
          <g key={marker} transform={`translate(${point.x * TILE + 32} ${point.y * TILE + 32})`}>
            <Beacon lit={survey.lit.includes(marker)} />
          </g>
        );
      })}
      <g className={styles.player} filter="url(#wf-shadow)"
        style={{ transform: `translate(${x * TILE + 32}px, ${y * TILE + 32}px)` }}>
        <circle r="27" fill="#082c57" />
        <circle r="23" fill="url(#wf-blue)" stroke="#e5ffff" strokeWidth="4" />
        <path d="M0-18 13 12 0 6-13 12Z" fill="white" stroke="#002564" strokeWidth="2"
          strokeLinejoin="round" transform={`rotate(${ANGLES[survey.heading]})`} />
        {survey.lit.some((mark) => map.rows[y]?.[x] === mark) && (
          <g transform="translate(18 14)">
            <circle r="12" fill="#006054" stroke="white" strokeWidth="2" />
            <path d="m-6 0 4 4 8-9" stroke="#aaffdd" strokeWidth="3" fill="none" />
          </g>
        )}
      </g>
    </svg>
  );
}
