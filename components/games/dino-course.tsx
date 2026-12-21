import type { RefObject } from "react";
import { ArrowUp } from "lucide-react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { COURSE } from "@/lib/games/dino/game";
import { useDinoClock } from "@/lib/games/dino/useDinoGame";
import type { GameState, Obstacle } from "@/lib/games/dino/types";
import { SAGUARO } from "./dino-basin";
import styles from "./dino.module.css";

const artwork = (
  <defs>
    <g id="pip-ridge" fill="#351b38">
      <path d={SAGUARO} transform="translate(156 0) scale(.32)" />
      <path d={SAGUARO} transform="translate(170 0) scale(-.2 .2)" />
      <path d={SAGUARO} transform="translate(386 0) scale(-.39 .39)" />
      <path d={SAGUARO} transform="translate(402 0) scale(.14)" />
      <path d="M128 0l18-6 25 1 24 5ZM247 0l9-5 11-1 7 6ZM359 0l15-7 30 2 28 5Z" />
    </g>
    <radialGradient id="pip-skin" cx=".64" cy=".24" r=".8">
      <stop stopColor="#bbff9e" />
      <stop offset=".5" stopColor="#46e1ad" />
      <stop offset="1" stopColor="#078c89" />
    </radialGradient>
    <linearGradient id="pip-scarf" x2="0" y2="1">
      <stop stopColor="#ffcf46" />
      <stop offset=".44" stopColor="#ff6937" />
      <stop offset="1" stopColor="#c21945" />
    </linearGradient>
    <linearGradient id="pip-steel">
      <stop stopColor="#644968" />
      <stop offset=".25" stopColor="#fff9dc" />
      <stop offset=".7" stopColor="#ad7f83" />
      <stop offset="1" stopColor="#36213c" />
    </linearGradient>
    <radialGradient id="pip-beacon">
      <stop stopColor="#fffffe" />
      <stop offset=".4" stopColor="#ffe164" />
      <stop offset="1" stopColor="#ff401c" />
    </radialGradient>
    <g id="pip-body" strokeLinejoin="round" stroke="#122340" strokeWidth="1.65">
      <path d="M9-17Q-10-9-20-32Q-17-5 12-9" fill="url(#pip-skin)" />
      <path d="M5-28Q-4-30-6-36L4-39Q-4-43-4-49L9-47Q5-55 10-59L20-54
        Q23-62 30-59L29-49" fill="url(#pip-scarf)" />
      <path d="M12-38Q-1-28 1-18C5-3 27-4 31-15Q34-28 27-35Z" fill="url(#pip-skin)" />
      <path d="M19-23C12-20 13-7 24-11Q34-15 28-26Z" fill="#ffefae" stroke="none" />
      <path d="M4-29Q-6-37-19-33L-14-29-20-24Q-10-27 3-24Z" fill="url(#pip-scarf)" />
      <path d="M4-32Q12-29 29-32L32-25Q19-21 3-25Z" fill="url(#pip-scarf)" />
      <path d="M3-34Q0-43 8-50Q14-57 28-54Q35-53 36-45Q46-44 43-35
        Q41-27 24-28L11-29Q5-30 3-34" fill="url(#pip-skin)" />
      <path d="M18-34Q34-32 42-37Q43-28 28-29L21-30Z" fill="#fff0af" stroke="none" />
      <path d="M19-35Q28-31 38-34" fill="none" strokeLinecap="round" />
      <path d="M16-20Q21-15 26-20Q29-20 29-17Q20-9 14-15"
        fill="url(#pip-skin)" strokeLinecap="round" />
      <g stroke="none">
        <ellipse cx="23" cy="-43" rx="5.4" ry="6.7" fill="#fffde0" />
        <ellipse cx="25" cy="-43" rx="3.2" ry="4.8" fill="#122340" />
        <circle cx="26" cy="-45" r="1.3" fill="white" />
        <circle cx="38" cy="-40" r="1.2" fill="#125364" />
        <ellipse cx="12" cy="-36" rx="3" ry="1.6" fill="#fe9466" />
        <path d="M11-50Q18-56 30-52Q23-52 11-50" fill="#e7ffcc" />
      </g>
    </g>
    <path id="pip-foot" d="M8-14Q4-11 6-4L7 0H19Q21-5 14-5L17-10"
      stroke="#122340" strokeWidth="1.65" strokeLinejoin="round" />
  </defs>
);

function SurveyMarker({ obstacle }: { obstacle: Obstacle }) {
  const { x, y, width, height } = obstacle;
  const tall = obstacle.type === "cactus";
  return (
    <g transform={`translate(${x + width / 2} ${COURSE.floor - y})`}>
      <ellipse cx="-5" rx={width * .91} ry="2.4" fill="#77303b99" />
      <g stroke="#2a1734" strokeWidth="1.7" strokeLinejoin="round">
        <rect x="-6" y={-height + 6} width="12" height={height - 7} fill="url(#pip-steel)" />
        <path d="M-12 0-10-6H10L12 0Z" fill="#49304b" />
        <path d={tall
          ? "M-11-10V-36L0-45 11-36V-10Z"
          : "M-16-5-12-25 0-33 12-25 16-5Z"} fill="#361c31" />
        <circle cy={-height + 4} r="4.5" fill="url(#pip-beacon)" />
      </g>
      <g transform={`scale(${tall ? 1 : 1.4} ${tall ? 1 : .72})`}>
        <path d="M-9-12V-35L0-42 9-35V-12Z" fill="url(#pip-scarf)" />
        <path d="M-9-27V-33L0-39 9-33V-27L0-33ZM-9-16V-22L0-28 9-22V-16L0-22Z"
          fill="#fffbdc" />
        <path d="M5-38 9-35V-12H5Z" fill="#5a113c44" />
      </g>
    </g>
  );
}

function Pip({ state, moving }: { state: GameState; moving: boolean }) {
  const { dinoY, dinoVelocity, score } = state;
  const stride = moving ? Math.sin(score * .46) : 0;
  const angle = dinoY ? 32 : stride * 32;
  const bob = dinoY ? 0 : Math.abs(stride) * 2;
  const lift = moving ? -dinoVelocity * .62 : 0;
  return (
    <g transform={`translate(${COURSE.dinoX} ${COURSE.floor})`}>
      <ellipse cx="10" rx={32 - dinoY * .17} ry="3.3" fill="#77303b99" />
      {moving && dinoY === 0 && [0, 4, 8, 12].map((offset) => {
        const t = ((score + offset) % 16) / 16;
        return <circle key={offset} cx={8 - t * 49} cy={-3 - t * 13}
          r={2 + t * 3} fill="#ffe9a0" opacity={1 - t} />;
      })}
      <g transform={`translate(0 ${-dinoY - bob}) rotate(${lift} 20 -25)`}>
        <use href="#pip-foot" transform={`translate(13 0) rotate(${-angle} 10 -13)`}
          fill="#087975" />
        <use href="#pip-body" />
        <use href="#pip-foot" transform={`rotate(${angle} 10 -13)`} fill="url(#pip-skin)" />
      </g>
    </g>
  );
}

type CourseProps = {
  state: GameState;
  trail: RefObject<HTMLSpanElement | null>;
  active: boolean;
  jump: () => void;
  step: (count: number) => void;
};

const ticks = Array.from({ length: 16 }, (_, i) => `M${40 * i} 0v4m7-3v1m7-1v1m7-1v1`).join("");

export function DinoCourse({ state, trail, active, jump, step }: CourseProps) {
  useDinoClock(active, step);
  const reducedMotion = useReducedMotion();
  const { width, floor } = COURSE;
  const drift = reducedMotion ? 0 : state.score * COURSE.speed / 5 % width;
  return (
    <button
      className={styles.field}
      type="button"
      aria-label="Jump on the playfield"
      aria-keyshortcuts="Space ArrowUp Enter"
      onPointerDown={(event) => {
        if (active && event.button === 0) jump();
      }}
      onClick={(event) => {
        if (active && event.detail === 0) jump();
      }}
    >
      <span ref={trail} className={styles.trail} aria-hidden>
        <svg viewBox={`0 0 ${width} ${floor + 12}`} preserveAspectRatio="none"
          className={styles.scene} style={{ height: `${100 * (floor + 12) / floor}%` }}>
          {artwork}
          <g transform={`translate(${-drift} ${floor - 4})`}>
            <use href="#pip-ridge" />
            <use href="#pip-ridge" x={width} />
          </g>
          <path d={ticks} stroke="#8a3418a8" strokeWidth="1.3"
            transform={`translate(${reducedMotion ? 0 : -state.groundX} ${floor + 4})`} />
          {state.obstacles.map((obstacle, index) => (
            <SurveyMarker key={index} obstacle={obstacle} />
          ))}
          <Pip state={state} moving={!reducedMotion && state.phase !== "ready"} />
        </svg>
      </span>
      {active && <span className={styles.jump}><ArrowUp size={19} aria-hidden /> Jump</span>}
    </button>
  );
}
