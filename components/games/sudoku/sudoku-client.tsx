"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronLast, Eraser, Flower2,
  RotateCcw, Undo2, ZoomIn, ZoomOut,
} from "lucide-react";

import { encodeEdit, scoreRound } from "@/lib/games/sudoku/run";
import {
  BOX_SIZE, DIGITS, PUZZLES, SIZE, boxOf, columnOf, editCell, findConflicts,
  isSolved, navigationTarget, rowOf, startRound, undoEdit,
} from "@/lib/games/sudoku/sudoku-game";
import { Arcade } from "@/components/games/arcade";
import { paintSakuraLake } from "./sakura-lake";
import styles from "./sudoku.module.css";
import type { KeyboardEvent } from "react";

const STEPS = [
  ["Left", ArrowLeft],
  ["Up", ArrowUp],
  ["Down", ArrowDown],
  ["Right", ArrowRight],
] as const;

const GUIDE = "Use 1–9 once per row, column and box. Tap or use arrows and digits. "
  + "Zoom for larger cells. Fewer corrections earn more points. No timer.";

type Action = "restart" | "next";

export function SudokuClient() {
  const [round, setRound] = useState(startRound);
  const [selected, setSelected] = useState(() => round.clues.indexOf(0));
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState<Action>("restart");
  const [moves, setMoves] = useState("0");
  const [entries, setEntries] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const advance = useRef(false);
  const focusAfterChange = useRef(false);

  const conflicts = findConflicts(round.cells);
  const empty = round.cells.filter((cell) => !cell).length;
  const solved = !empty && isSolved(round.cells, round.clues);
  const score = scoreRound(round, entries, conflicts);
  const box = boxOf(selected);
  const row = rowOf(selected);
  const column = columnOf(selected);
  const visibleSize = zoom ? BOX_SIZE : SIZE;
  const startRow = zoom ? row - row % BOX_SIZE : 0;
  const startColumn = zoom ? column - column % BOX_SIZE : 0;
  const value = round.cells[selected];
  const clue = Boolean(round.clues[selected]);
  const cellState = clue ? `${value} · Clue` : value ? `${value} · Entered` : "Empty";
  const summary = feedback || (conflicts.has(selected) ? `${value} · Duplicate` : cellState);

  useEffect(() => {
    if (focusAfterChange.current) {
      focusAfterChange.current = false;
      grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
    }
  }, [playing, selected, round]);

  function resume() {
    focusAfterChange.current = true;
    setPlaying(true);
  }

  function begin(next: boolean) {
    const puzzle = startRound((round.puzzleIndex + Number(next)) % PUZZLES.length);
    advance.current = false;
    setRound(puzzle);
    setMoves(String(puzzle.puzzleIndex));
    setEntries(0);
    setSelected(puzzle.clues.indexOf(0));
    setFeedback("");
    resume();
  }

  function select(index: number, focus = false) {
    setSelected(index);
    setFeedback("");
    focusAfterChange.current = focus && selected !== index;
    if (focus && selected === index) {
      grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
    }
  }

  function enterDigit(digit: number) {
    if (clue) {
      setFeedback("Fixed clue");
      return;
    }
    const next = editCell(round, selected, digit);
    if (next === round) return;
    setRound(next);
    setMoves(moves + encodeEdit(selected, digit));
    if (digit) setEntries(entries + 1);
    setFeedback("");
  }

  function undo(focus = false) {
    const change = round.history.at(-1);
    if (!change) return;
    setRound(undoEdit(round));
    setMoves(moves + "-");
    select(change.index, focus);
    setFeedback("Undone");
  }

  function onKey(event: KeyboardEvent) {
    if (event.altKey || event.shiftKey || dialog.current?.open) return;
    const modified = event.ctrlKey || event.metaKey;
    if (modified && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undo(true);
      return;
    }
    if (modified && event.key !== "Home" && event.key !== "End") return;
    const destination = navigationTarget(selected, event.key, modified);
    if (destination !== undefined) {
      event.preventDefault();
      select(destination, true);
    } else if (/^[1-9]$/.test(event.key) || event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      enterDigit(Number(event.key) || 0);
    }
  }

  function requestRound(action: Action, start: () => Promise<void>) {
    if (round.history.length) {
      setPending(action);
      dialog.current?.showModal();
    } else {
      advance.current = action === "next";
      void start();
    }
  }

  return (
    <Arcade
      game="sudoku"
      title="Sudoku"
      paintBackdrop={paintSakuraLake}
      score={score}
      playing={playing && !solved}
      finished={solved}
      moves={moves}
      guide={GUIDE}
      onStart={() => begin(solved || advance.current)}
      onRestart={() => begin(false)}
      onPause={() => {
        dialog.current?.close();
        setPlaying(false);
      }}
      onResume={resume}
      endTitle="Puzzle solved"
      result={`${score} points${score === 1000 ? " · Perfect accuracy" : ""}`}
      again="Next puzzle"
      replay="Replay puzzle"
    >
      {({ active, start }) => (
        <div className={styles.game} data-zoom={zoom} onKeyDown={active ? onKey : undefined}>
          <div className={styles.sheet}>
            <div
              ref={grid}
              className={styles.grid}
              role="grid"
              aria-label={zoom ? `Sudoku, zoomed box ${box + 1} of 9` : "Sudoku board"}
              aria-describedby="sudoku-rules"
              aria-rowcount={SIZE}
              aria-colcount={SIZE}
              aria-readonly={solved}
            >
              {Array.from({ length: visibleSize }, (_, offsetRow) => {
                const r = startRow + offsetRow;
                return (
                  <div key={r} className={styles.row} role="row" aria-rowindex={r + 1}>
                    {Array.from({ length: visibleSize }, (_, offsetColumn) => {
                      const c = startColumn + offsetColumn;
                      const index = r * SIZE + c;
                      const digit = round.cells[index];
                      const fixed = Boolean(round.clues[index]);
                      const invalid = conflicts.has(index);
                      const current = index === selected;
                      return (
                        <div
                          key={c}
                          role="gridcell"
                          aria-colindex={c + 1}
                          aria-readonly={fixed || solved}
                          aria-selected={current}
                          aria-invalid={invalid || undefined}
                          aria-label={`Row ${r + 1}, column ${c + 1}, ${digit || "empty"}`
                            + (fixed ? ", clue" : "") + (invalid ? ", duplicate" : "")}
                          tabIndex={current ? 0 : -1}
                          data-index={index}
                          data-clue={fixed || undefined}
                          data-context={r === row || c === column || undefined}
                          data-match={!!digit && digit === value || undefined}
                          className={styles.cell}
                          onFocus={() => { if (!current) select(index); }}
                          onClick={(event) => {
                            select(index);
                            event.currentTarget.focus({ preventScroll: true });
                          }}
                        >
                          <span key={digit} aria-hidden="true">{digit || ""}</span>
                          {invalid && <span className={styles.marker} aria-hidden="true">!</span>}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {zoom && (
            <div className={styles.steps} role="group" aria-label="Step between cells">
              <span>Box {box + 1} / 9</span>
              {STEPS.map(([direction, Icon]) => {
                const target = navigationTarget(selected, `Arrow${direction}`) ?? selected;
                return (
                  <button
                    key={direction}
                    aria-label={`Move ${direction.toLowerCase()}`}
                    aria-disabled={target === selected}
                    onClick={() => select(target)}
                  >
                    <Icon aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}

          <div className={styles.desk}>
            <div className={styles.strip}>
              <Flower2 aria-hidden="true" />
              <span>
                Puzzle {round.puzzleIndex + 1} / {PUZZLES.length}
                {zoom && <span className={styles.smallBox}> · Box {box + 1}</span>}
              </span>
              <strong>{empty} open</strong>
            </div>
            <div className={styles.selection} role="status" aria-atomic="true">
              <span aria-label={`Row ${row + 1}, column ${column + 1}`}>
                R{row + 1} · C{column + 1}
              </span>
              <span>{summary}</span>
              {conflicts.size > 0 && <b>{conflicts.size} flagged</b>}
            </div>
            <div className={styles.pad} role="group" aria-label="Sudoku digit pad">
              {DIGITS.map((digit) => (
                <button
                  key={digit}
                  className={styles.digit}
                  aria-label={`Enter ${digit}`}
                  onClick={() => enterDigit(digit)}
                >
                  {digit}
                </button>
              ))}
            </div>
            <button
              className={styles.erase}
              aria-label="Erase digit"
              title="Erase digit (Delete)"
              onClick={() => enterDigit(0)}
            >
              <Eraser aria-hidden="true" /><span>Erase</span>
            </button>
            <div className={styles.actions} role="group" aria-label="Puzzle actions">
              <button
                aria-label="Undo"
                aria-disabled={!round.history.length}
                title="Undo (Ctrl+Z or Command+Z)"
                onClick={() => undo()}
              >
                <Undo2 aria-hidden="true" /><span>Undo</span>
              </button>
              <button
                aria-label={zoom ? "Show full grid" : "Zoom into selected box"}
                title={zoom ? "Show full grid" : "Zoom into selected box"}
                onClick={() => {
                  setZoom(!zoom);
                  setFeedback("");
                }}
              >
                {zoom ? <ZoomOut aria-hidden="true" /> : <ZoomIn aria-hidden="true" />}
                <span>{zoom ? "Full grid" : "Zoom"}</span>
              </button>
              <button
                aria-label="Restart"
                title="Restart"
                onClick={() => requestRound("restart", start)}
              >
                <RotateCcw aria-hidden="true" /><span>Restart</span>
              </button>
              <button
                aria-label="Next puzzle"
                title="Next puzzle"
                onClick={() => requestRound("next", start)}
              >
                <ChevronLast aria-hidden="true" /><span>Next</span>
              </button>
            </div>
            <p id="sudoku-rules" className={styles.rules}>
              Bold clues stay fixed. <b>!</b> marks repeats. Use arrows, digits and Delete.
            </p>
          </div>
          <dialog className={styles.dialog} ref={dialog} aria-labelledby="sudoku-question">
            <h2 id="sudoku-question">
              {pending === "next" ? "Move to the next puzzle?" : "Restart this puzzle?"}
            </h2>
            <p>Your entries and undo history for this puzzle will be cleared.</p>
            <div>
              <button onClick={() => dialog.current?.close()}>Keep playing</button>
              <button onClick={() => {
                dialog.current?.close();
                advance.current = pending === "next";
                void start();
              }}>
                {pending === "next" ? "Next puzzle" : "Restart puzzle"}
              </button>
            </div>
          </dialog>
        </div>
      )}
    </Arcade>
  );
}
