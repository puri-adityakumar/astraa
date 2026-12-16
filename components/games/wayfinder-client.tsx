"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, LockKeyhole, LockKeyholeOpen } from "lucide-react";

import {
  BEACONS, coordinate, createSurvey, DIRECTIONS, findMarker, getMap, isExitOpen, MAPS,
  openDirections, updateSurvey,
} from "@/lib/games/wayfinder/wayfinder-game";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { KeyboardEvent } from "react";
import type { Survey } from "@/lib/games/wayfinder/wayfinder-game";
import styles from "./wayfinder.module.css";

const CONTROLS = [
  { direction: "north", icon: ArrowUp, angle: 0 },
  { direction: "west", icon: ArrowLeft, angle: 270 },
  { direction: "south", icon: ArrowDown, angle: 180 },
  { direction: "east", icon: ArrowRight, angle: 90 },
] as const;

const TILE = 28;

function Surveyor() {
  return (
    <>
      <circle r="10" className={styles.surveyor} />
      <path d="M0-8 5 5 0 2-5 5Z" className={styles.needle} />
    </>
  );
}

function BeaconMark({ lit }: { lit: boolean }) {
  return (
    <>
      <path d="M0-9 9 0 0 9-9 0Z" className={lit ? styles.litBeacon : styles.beacon} />
      {lit
        ? <path d="m-3 0 2 2 4-4" className={styles.check} />
        : <circle r="2" className={styles.beaconCore} />}
    </>
  );
}

function ExitMark({ open }: { open: boolean }) {
  return open ? (
    <path d="M-7 8V-8H7V8 M-3 1l3-3 3 3 M0-2v8" className={styles.openGate} />
  ) : (
    <path d="M-7 8V-8H7V8Z M-7-3H7 M-7 2H7" className={styles.gate} />
  );
}

function Chart({ survey }: { survey: Survey }) {
  const map = getMap(survey.mapIndex);
  const { rows } = map;
  const width = (rows[0]?.length ?? 0) * TILE;
  const height = rows.length * TILE;
  const walls: string[] = [];
  const edges: string[] = [];

  rows.forEach((row, y) => {
    Array.from(row).forEach((cell, x) => {
      if (cell !== "#") return;
      const left = x * TILE;
      const top = y * TILE;
      walls.push(`M${left} ${top}h${TILE}v${TILE}h-${TILE}Z`);
      if (row[x - 1] !== "#") edges.push(`M${left} ${top}v${TILE}`);
      if (row[x + 1] !== "#") edges.push(`M${left + TILE} ${top}v${TILE}`);
      if (rows[y - 1]?.[x] !== "#") edges.push(`M${left} ${top}h${TILE}`);
      if (rows[y + 1]?.[x] !== "#") edges.push(`M${left} ${top + TILE}h${TILE}`);
    });
  });

  const columns = Array.from(rows[0] ?? "", (_, x) => x);
  const grid = [
    ...columns.slice(1).map((x) => `M${x * TILE} 0v${height}`),
    ...rows.slice(1).map((_, y) => `M0 ${(y + 1) * TILE}h${width}`),
  ].join("");
  const angle = CONTROLS.find(({ direction }) => direction === survey.heading)?.angle ?? 0;
  const onBeacon = survey.lit.some((marker) => rows[survey.point.y]?.[survey.point.x] === marker);

  return (
    <svg
      aria-hidden="true"
      className={styles.chart}
      viewBox={`0 0 ${width + 42} ${height + 34}`}
    >
      <defs>
        <pattern id="wayfinder-wall-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M-1 5 5-1 M1 9 9 1" className={styles.hatching} />
        </pattern>
      </defs>
      <g transform="translate(26 23)">
        <path d={grid} className={styles.grid} />
        <path d={walls.join("")} className={styles.wallFill} />
        <path d={walls.join("")} fill="url(#wayfinder-wall-hatch)" />
        <path d={edges.join("")} className={styles.wallEdge} />
        <rect width={width} height={height} className={styles.chartEdge} />
        {columns.map((x) => (
          <text key={x} x={(x + 0.5) * TILE} y="-7" className={styles.coordinate}>
            {String.fromCharCode(65 + x)}
          </text>
        ))}
        {rows.map((_, y) => (
          <text key={y} x="-12" y={(y + 0.5) * TILE + 4} className={styles.coordinate}>
            {y + 1}
          </text>
        ))}
        {(["S", ...BEACONS, "E"] as const).map((marker) => {
          const { x, y } = findMarker(map, marker);
          return (
            <g key={marker} transform={`translate(${(x + 0.5) * TILE} ${(y + 0.5) * TILE})`}>
              {marker === "S"
                ? <path d="M-7-3V-7h4 M3-7h4v4 M7 3v4H3 M-3 7h-4V3" className={styles.gate} />
                : marker === "E"
                  ? <ExitMark open={isExitOpen(survey)} />
                  : <BeaconMark lit={survey.lit.includes(marker)} />}
            </g>
          );
        })}
        <g transform={`translate(${(survey.point.x + 0.5) * TILE} ${(survey.point.y + 0.5) * TILE})`}>
          <g transform={`rotate(${angle})`}><Surveyor /></g>
          {onBeacon && (
            <g transform="translate(8 8) scale(.55)"><BeaconMark lit /></g>
          )}
        </g>
      </g>
    </svg>
  );
}

function fieldNote(survey: Survey): string {
  switch (survey.notice) {
    case "ready": return "Ready to survey.";
    case "wall": return "Wall — try another way.";
    case "locked": return "Light every beacon first.";
    case "lit": return `Beacon ${survey.lit.at(-1)} lit.`;
    case "unlocked": return "All lit. Exit open!";
    case "complete": return `Survey complete in ${survey.moves} moves.`;
    case "moving": return `Position ${coordinate(survey.point)}.`;
  }
}

export function WayfinderClient() {
  const [survey, dispatch] = useReducer(updateSurvey, undefined, () => createSurvey());
  const [confirmRestart, setConfirmRestart] = useState(false);
  const area = useRef<HTMLElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const restart = useRef<HTMLButtonElement>(null);
  const restarting = useRef(false);
  const playing = survey.phase === "playing";
  const complete = survey.phase === "complete";
  const map = getMap(survey.mapIndex);
  const exitOpen = isExitOpen(survey);
  const exitLabel = complete ? "Survey complete" : exitOpen ? "Exit open" : "Exit locked";
  const ExitIcon = exitOpen ? LockKeyholeOpen : LockKeyhole;
  const note = fieldNote(survey);

  useEffect(() => {
    if (complete && area.current?.contains(document.activeElement)) {
      primary.current?.focus({ preventScroll: true });
    }
  }, [complete]);

  function act(type: "start" | "restart" | "next"): void {
    dispatch({ type });
    chart.current?.focus({ preventScroll: true });
  }

  function handleArrows(event: KeyboardEvent<HTMLElement>): void {
    if (!playing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const control = CONTROLS.find(({ direction }) => DIRECTIONS[direction].key === event.key);
    if (!control) return;
    event.preventDefault();
    if (!event.repeat) dispatch({ type: "move", direction: control.direction });
  }

  return (
    <section ref={area} className={styles.game} aria-labelledby="wayfinder-title">
      <header className={styles.heading}>
        <h1 id="wayfinder-title" className="text-3xl leading-tight font-semibold sm:text-4xl">
          Wayfinder
        </h1>
        <p className={styles.label}>Astraa Arcade</p>
      </header>

      <div className={styles.map}>
        <div className={styles.mapHeader}>
          <h2 className={styles.folio}>
            <span>{String(survey.mapIndex + 1).padStart(2, "0")} /</span> {map.name}
          </h2>
          <p className={styles.exit} data-open={exitOpen}>
            {!complete && <ExitIcon aria-hidden="true" size={13} />}
            {exitLabel}
          </p>
        </div>

        <div
          ref={chart}
          role="group"
          aria-label="Survey map"
          aria-describedby="wayfinder-instructions wayfinder-marker-guide"
          tabIndex={playing ? 0 : -1}
          className={styles.plot}
          onKeyDown={handleArrows}
        >
          <Chart survey={survey} />
        </div>
        <p id="wayfinder-marker-guide" className="sr-only">
          {map.name}. Start at {coordinate(findMarker(map, "S"))}.
          {" "}Beacons: {BEACONS.map((mark) => coordinate(findMarker(map, mark))).join(", ")}.
          {" "}Exit at {coordinate(findMarker(map, "E"))}.
        </p>

        <div className={styles.legend} aria-hidden="true">
          <span>
            <svg viewBox="-12 -12 24 24"><Surveyor /></svg> You
          </span>
          <span>
            <svg viewBox="-12 -12 24 24"><BeaconMark lit={false} /></svg> Beacon
          </span>
          <span>
            <svg viewBox="-12 -12 24 24"><ExitMark open={exitOpen} /></svg> Exit
          </span>
        </div>
      </div>

      <div className={styles.notes}>
        <div className={styles.noteHeader}>
          <p className={styles.label}>Field notes</p>
          <p className={styles.label}>Map {survey.mapIndex + 1}/{MAPS.length}</p>
        </div>
        <p className={styles.goal}>Light 3 beacons, then reach the exit.</p>
        <dl className={styles.stats}>
          <div>
            <dt>Beacons</dt>
            <dd>{survey.lit.length}/{BEACONS.length}</dd>
          </div>
          <div>
            <dt>Moves</dt>
            <dd>{survey.moves}</dd>
          </div>
        </dl>
        <div className={styles.deck} data-complete={complete}>
          <div className={styles.actions}>
            {!playing && (
              <Button
                ref={primary}
                type="button"
                className={styles.action}
                onClick={() => act(complete ? "next" : "start")}
              >
                {complete ? "Next map" : "Start survey"}
              </Button>
            )}
            {survey.phase !== "ready" && (
              <Button
                ref={restart}
                type="button"
                variant="outline"
                className={styles.action}
                onClick={() => {
                  if (playing && survey.moves > 0) setConfirmRestart(true);
                  else act("restart");
                }}
              >
                {complete ? "Replay map" : "Restart"}
              </Button>
            )}
            <p className={styles.feedback} aria-hidden="true">{note}</p>
          </div>
          <div
            className={styles.pad}
            onKeyDown={handleArrows}
            role="group"
            aria-label="Movement"
          >
            {CONTROLS.map(({ direction, icon: Icon }) => (
              <Button
                key={direction}
                type="button"
                variant="outline"
                className={styles.direction}
                data-direction={direction}
                aria-label={`Move ${direction}`}
                aria-disabled={!playing || undefined}
                tabIndex={playing ? 0 : -1}
                onClick={() => {
                  if (playing) dispatch({ type: "move", direction });
                }}
              >
                <Icon aria-hidden="true" />
              </Button>
            ))}
          </div>
        </div>
        <p className={styles.instructions} id="wayfinder-instructions">
          Use arrows on the map or the direction buttons. One step per press. No timer.
        </p>
      </div>

      <p role="status" aria-atomic="true" className="sr-only">
        {note} {survey.notice !== "moving" && `Position ${coordinate(survey.point)}.`}
        {" "}{survey.lit.length} of {BEACONS.length} beacons lit. {exitLabel}.
        {playing && ` Open directions: ${openDirections(survey).join(", ")}.`}
      </p>

      <AlertDialog open={confirmRestart} onOpenChange={setConfirmRestart}>
        <AlertDialogContent
          className={styles.dialog}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (restarting.current) {
              restarting.current = false;
              chart.current?.focus({ preventScroll: true });
            } else {
              restart.current?.focus({ preventScroll: true });
            }
          }}
        >
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle>Restart this map?</AlertDialogTitle>
            <AlertDialogDescription>
              You’ll return to the starting point and clear your lit beacons and move count.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row flex-wrap gap-2 sm:space-x-0">
            <AlertDialogCancel className="mt-0 min-h-11">Keep exploring</AlertDialogCancel>
            <AlertDialogAction
              className="min-h-11"
              onClick={() => {
                restarting.current = true;
                dispatch({ type: "restart" });
              }}
            >
              Restart map
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
