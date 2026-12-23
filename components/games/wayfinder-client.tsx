"use client";

import { useCallback, useRef, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Compass, Diamond, Footprints, LockKeyhole,
  LockKeyholeOpen,
} from "lucide-react";

import { MAX_MOVES } from "@/lib/games/leaderboard";
import { STEPS, surveyScore } from "@/lib/games/wayfinder/run";
import {
  BEACONS, coordinate, createSurvey, DIRECTIONS, findMarker, getMap, isExitOpen, MAPS,
  openDirections, updateSurvey,
} from "@/lib/games/wayfinder/wayfinder-game";
import { Arcade } from "@/components/games/arcade";
import { WayfinderMap } from "./wayfinder-map";
import { paintWayfinderValley } from "./wayfinder-valley";
import type { Point, Survey } from "@/lib/games/wayfinder/wayfinder-game";
import styles from "./wayfinder.module.css";

const CONTROLS = [
  { step: "W", key: "a", icon: ArrowLeft },
  { step: "N", key: "w", icon: ArrowUp },
  { step: "S", key: "s", icon: ArrowDown },
  { step: "E", key: "d", icon: ArrowRight },
] as const;

function fieldNote(survey: Survey): string {
  switch (survey.notice) {
    case "ready": return "Ready to survey";
    case "wall": return "Wall · try another way";
    case "locked": return "Light all 3 beacons";
    case "lit": return `Beacon ${survey.lit.at(-1)} lit!`;
    case "unlocked": return "All lit · exit open!";
    case "complete": return `Finished in ${survey.moves} moves`;
    case "moving": return `Position ${coordinate(survey.point)}`;
  }
}

export function WayfinderClient() {
  const [{ survey, moves, trail }, setRun] = useState(() => ({
    survey: createSurvey(), moves: "", trail: new Map<string, Point>(),
  }));
  const [paused, setPaused] = useState(false);
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const finished = survey.phase === "complete";
  const map = getMap(survey.mapIndex);
  const exitOpen = isExitOpen(survey);
  const exitLabel = exitOpen ? "Exit open" : "Exit locked";
  const ExitIcon = exitOpen ? LockKeyholeOpen : LockKeyhole;
  const note = fieldNote(survey);
  const score = surveyScore(survey);

  const pause = useCallback(() => {
    pointer.current = null;
    setPaused(true);
  }, []);

  function start(index: number) {
    setRun({ survey: createSurvey(index, "playing"), moves: String(index), trail: new Map() });
    setPaused(false);
  }

  function move(step: keyof typeof STEPS) {
    setRun((prev) => {
      const next = updateSurvey(prev.survey, { type: "move", direction: STEPS[step] });
      if (next === prev.survey) return prev;
      if (next.moves === prev.survey.moves) return { ...prev, survey: next };
      const replay = prev.moves.length > MAX_MOVES ? prev.moves : prev.moves + step;
      const point = prev.survey.point;
      const trail = new Map(prev.trail).set(coordinate(point), point);
      return { survey: next, moves: replay, trail };
    });
  }

  return (
    <Arcade
      game="wayfinder"
      title="Wayfinder"
      paintBackdrop={paintWayfinderValley}
      score={score}
      playing={survey.phase === "playing" && !paused}
      finished={finished}
      onStart={() => start(finished ? (survey.mapIndex + 1) % MAPS.length : survey.mapIndex)}
      onRestart={() => start(survey.mapIndex)}
      onPause={pause}
      onResume={() => setPaused(false)}
      moves={moves}
      guide={"Guide the blue arrow to 3 beacons, then the exit. Use arrows, WASD or swipe. "
        + "Fewer moves score more. No timer."}
      endTitle="Survey complete"
      result={`${map.name} · ${survey.moves} moves · ${score} points`}
      again="Next map"
      replay="Replay map"
      onKeyDown={(event) => {
        if (event.shiftKey) return;
        const control = CONTROLS.find(({ step, key }) =>
          DIRECTIONS[STEPS[step]].key === event.key || key === event.key.toLowerCase(),
        );
        if (!control) return;
        event.preventDefault();
        if (!event.repeat) move(control.step);
      }}
    >
      {({ active }) => (
        <div className={styles.expedition} data-active={active}>
          <div className={styles.status}>
            <h2>
              <span>Map {survey.mapIndex + 1}/{MAPS.length}</span>
              {map.name}
            </h2>
            <p>
              <Diamond aria-hidden fill="#ffae1c" stroke="#ffeb8c" />
              <span>Beacons</span> {survey.lit.length}/{BEACONS.length}
            </p>
            <p>
              <Footprints aria-hidden />
              <span>Moves</span> {survey.moves}
            </p>
            <p data-open={exitOpen} className={styles.exit}>
              <ExitIcon aria-hidden /> {exitLabel}
            </p>
          </div>
          <div
            className={styles.plot}
            role="group"
            tabIndex={active ? 0 : -1}
            aria-label="Survey map"
            aria-describedby="arcade-guide wayfinder-marker-guide"
            onPointerDown={(event) => {
              if (!active || !event.isPrimary || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              pointer.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
            }}
            onPointerCancel={() => { pointer.current = null; }}
            onPointerUp={(event) => {
              const origin = pointer.current;
              if (!active || origin?.id !== event.pointerId) return;
              pointer.current = null;
              const dx = event.clientX - origin.x;
              const dy = event.clientY - origin.y;
              if (Math.hypot(dx, dy) < 12) return;
              if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "E" : "W");
              else move(dy > 0 ? "S" : "N");
            }}
          >
            <WayfinderMap survey={survey} trail={trail} />
          </div>
          <p id="wayfinder-marker-guide" className="sr-only">
            {map.name}. Start at {coordinate(findMarker(map, "S"))}.
            {" "}Beacons: {BEACONS.map((mark) => coordinate(findMarker(map, mark))).join(", ")}.
            {" "}Exit at {coordinate(findMarker(map, "E"))}.
          </p>
          <div className={styles.log} aria-hidden="true">
            <Compass />
            <div>
              <strong>{note}</strong>
              <span>{exitOpen ? "Reach the exit" : "Light all 3 beacons"} · Par {map.par}</span>
            </div>
          </div>
          <div className={styles.pad} role="group" aria-label="Movement">
            {CONTROLS.map(({ step, icon: Icon }) => (
              <button
                key={step}
                type="button"
                aria-label={`Move ${STEPS[step]}`}
                disabled={!active}
                data-step={step}
                onClick={() => move(step)}
                onTouchEnd={(event) => {
                  event.preventDefault();
                  if (active && !event.touches.length) move(step);
                }}
              >
                <Icon aria-hidden strokeWidth={3} />
              </button>
            ))}
          </div>
          <p role="status" aria-atomic="true" className="sr-only">
            {note}. {survey.notice !== "moving" && `Position ${coordinate(survey.point)}.`}
            {" "}{survey.lit.length} of {BEACONS.length} beacons lit. {exitLabel}.
            {active && ` Open directions: ${openDirections(survey).join(", ")}.`}
          </p>
        </div>
      )}
    </Arcade>
  );
}
