import { COURSE } from "@/lib/games/dino/game";
import type { GameState, Obstacle } from "@/lib/games/dino/types";

const ticks = Array.from({ length: 16 }, (_, i) => i * 40 - 20);

function SurveyMarker({ obstacle }: { obstacle: Obstacle }) {
  const { x, y, height, type } = obstacle;
  return (
    <g transform={`translate(${x} ${COURSE.floor - y - height})`}>
      {type === "cactus" ? (
        <>
          <path d="M0 50 4 12 14 0 24 12 24 50Z" className="fill-foreground" />
          <path d="M5 19 14 7 20 14 9 27ZM4 34l16-14v9L3 44Z" className="fill-card" />
        </>
      ) : (
        <>
          <path d="M0 38 4 21 13 20 17 2 26 0 34 38Z" className="fill-foreground" />
          <path d="m8 27 10-1 5-17 6 21-20 3Z" className="fill-card" />
        </>
      )}
    </g>
  );
}

export function DinoCourse({ state }: { state: GameState }) {
  const { floor, width, height, dinoX } = COURSE;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="block h-auto w-full bg-secondary
        [@media(orientation:landscape)_and_(max-height:450px)]:max-h-[calc(100svh-11rem)]"
    >
      <path
        d="M0 167 74 128 114 132 148 95 201 110 255 96 307 121 383 155 454 148 560 126V206H0Z"
        className="fill-primary/5 stroke-foreground/25"
      />
      <path
        d="M0 183 79 146l44 4 31-35 47 14 52-17 54 26 72 35 79-6 102-22
          M0 194l88-30 47 4 26-33 42 13 51-18 53 28 67 32 88-6 98-21
          M104 205l41-20 23-30 37 12 49-18 47 27 40 29"
        fill="none"
        className="stroke-foreground/20"
      />
      <g fill="none" className="stroke-primary/45">
        <circle cx="419" cy="101" r="26" />
        <circle cx="419" cy="101" r="18" strokeDasharray="1 3" />
        <path d="M419 69v18m0 28v18m-32-32h18m28 0h18m-32-4v8m-4-4h8" />
      </g>
      <path d={`M0 ${floor}H${width}V${height}H0Z`} className="fill-card" />
      <path
        d={`M0 ${floor}H${width}M0 ${floor + 17}H${width}`}
        fill="none"
        className="stroke-foreground/45"
      />
      <path
        d={ticks.map((x) => `M${x - state.groundX} ${floor + 5}v6m8-4v2m8-2v2m8-2v2`).join(" ")}
        className="stroke-foreground/55"
        fill="none"
      />
      <path
        d="M0 237h18l8-4h31l8 4h47l9-3h21l8 4h63m41-2h25l12-4h47l5 4h24m33 0h41l8-3h51"
        fill="none"
        className="stroke-foreground/25"
      />
      {state.obstacles.map((obstacle, index) => (
        <SurveyMarker key={index} obstacle={obstacle} />
      ))}
      <ellipse
        cx={dinoX + 16}
        cy={floor + 2}
        rx={24 - Math.min(state.dinoY / 10, 10)}
        ry="3"
        className="fill-foreground/25"
      />
      <g transform={`translate(${dinoX} ${floor - state.dinoY})`}>
        <path d="m14-28-24 4-9-11 5 21 30 1Z" className="fill-primary stroke-foreground" />
        <path
          d="M12-21 7-2h9l4-16m2-3 3 19h12l-9-6-1-14"
          strokeWidth="2"
          className="fill-primary stroke-foreground"
        />
        <path
          d="M3-29 8-45 15-42 18-53 23-49 29-60 36-56 39-48 40-35
            30-31 28-19 15-14 4-19Z"
          strokeWidth="1.5"
          strokeLinejoin="round"
          className="fill-primary stroke-foreground"
        />
        <path d="m17-34 8-12 10 1 3 9-9 5-3 11-9 3-6-4Z" className="fill-card" />
        <path d="M31-42h3v4h-3Z" className="fill-foreground" />
        <path d="m16-29 15-3-2 6-13 1-12 6 3-8Z" className="fill-foreground" />
        <path d="m5-30 5-9 4 4-4 6Z" className="fill-primary-foreground" />
      </g>
    </svg>
  );
}
