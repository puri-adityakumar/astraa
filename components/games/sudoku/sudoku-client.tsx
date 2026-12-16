"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check } from "lucide-react";

import {
  BOX_SIZE,
  DIGITS,
  PUZZLES,
  SIZE,
  boxOf,
  columnOf,
  editCell,
  findConflicts,
  isSolved,
  navigationTarget,
  rowOf,
  startRound,
  undoEdit,
} from "@/lib/games/sudoku/sudoku-game";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import styles from "./sudoku.module.css";
import type { KeyboardEvent, MouseEvent } from "react";

const STEPS = [
  ["Left", ArrowLeft],
  ["Up", ArrowUp],
  ["Down", ArrowDown],
  ["Right", ArrowRight],
] as const;

type RoundAction = "restart" | "next";

function twoDigits(number: number): string {
  return String(number).padStart(2, "0");
}

export function SudokuClient() {
  const [round, setRound] = useState(startRound);
  const [active, setActive] = useState(() => round.clues.indexOf(0));
  const [zoom, setZoom] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState<RoundAction | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const focusAfterChange = useRef(false);

  const conflicts = findConflicts(round.cells);
  const empty = round.cells.filter((cell) => cell === 0).length;
  const solved = empty === 0 && isSolved(round.cells, round.clues);
  const hasProgress = round.cells.some((cell, index) => cell !== round.clues[index]);
  const box = boxOf(active);
  const row = rowOf(active);
  const column = columnOf(active);
  const visibleSize = zoom ? BOX_SIZE : SIZE;
  const startRow = zoom ? row - row % BOX_SIZE : 0;
  const startColumn = zoom ? column - column % BOX_SIZE : 0;
  const value = round.cells[active];
  const clue = Boolean(round.clues[active]);
  const cellState = clue ? `${value} · Clue` : value ? `${value} · Entered` : "Empty";
  const cellSummary = feedback || (conflicts.has(active) ? `${value} · Duplicate` : cellState);

  useEffect(() => {
    if (solved) replayRef.current?.focus();
  }, [solved]);

  useEffect(() => {
    if (focusAfterChange.current) {
      focusAfterChange.current = false;
      gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
    }
  }, [active, round]);

  function selectCell(index: number, moveFocus: boolean) {
    setActive(index);
    setFeedback("");
    if (!moveFocus) return;
    const cell = gridRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    if (cell) {
      cell.focus();
    } else {
      focusAfterChange.current = true;
    }
  }

  function enterDigit(digit: number) {
    if (solved) return;
    if (clue) {
      setFeedback("Clues are fixed.");
      return;
    }
    setRound((current) => editCell(current, active, digit));
    setFeedback("");
  }

  function undo(moveFocus: boolean) {
    const change = round.history.at(-1);
    if (!change || solved) return;
    setRound(undoEdit(round));
    selectCell(change.index, moveFocus);
    setFeedback("Edit undone.");
  }

  function onGridKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.shiftKey) return;
    const modified = event.ctrlKey || event.metaKey;
    if (modified && event.key.toLowerCase() === "z" && !solved) {
      event.preventDefault();
      undo(true);
      return;
    }
    if (modified && event.key !== "Home" && event.key !== "End") return;
    const destination = navigationTarget(active, event.key, modified);
    if (destination !== undefined) {
      event.preventDefault();
      selectCell(destination, true);
    } else if (/^[1-9]$/.test(event.key) || event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      enterDigit(Number(event.key) || 0);
    }
  }

  function begin(action: RoundAction) {
    const nextIndex = action === "next"
      ? (round.puzzleIndex + 1) % PUZZLES.length
      : round.puzzleIndex;
    const next = startRound(nextIndex);
    focusAfterChange.current = true;
    setRound(next);
    setActive(next.clues.indexOf(0));
    setFeedback(action === "next" ? "Fresh puzzle." : "Puzzle restarted.");
  }

  function requestRound(action: RoundAction, event: MouseEvent<HTMLButtonElement>) {
    if (hasProgress && !solved) {
      openerRef.current = event.currentTarget;
      setPending(action);
    } else {
      begin(action);
    }
  }

  return (
    <section
      className={cn(styles.arcade, zoom && styles.zoomed, "mx-auto max-w-2xl")}
      aria-labelledby="sudoku-title"
    >
      <header className={styles.heading}>
        <h1 id="sudoku-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Sudoku
        </h1>
        <span className={styles.label}>ASTRAA ARCADE</span>
      </header>

      <div className={styles.sheet}>
        <div className={styles.strip}>
          <span>
            PUZZLE <b>{twoDigits(round.puzzleIndex + 1)}</b> / {twoDigits(PUZZLES.length)}
          </span>
          <span className={styles.progress}>
            {solved ? <><Check aria-hidden="true" /> Solved</> : `${empty} open`}
          </span>
        </div>
        {zoom && (
          <div className={styles.zoomBar}>
            <p className={styles.label}>Box {box + 1} / 9</p>
            <div className={styles.steps} role="group" aria-label="Step between cells">
              {STEPS.map(([direction, Icon]) => {
                const destination = navigationTarget(active, `Arrow${direction}`) ?? active;
                return (
                  <Button
                    key={direction}
                    type="button"
                    variant="outline"
                    className={styles.control}
                    aria-label={`Move ${direction.toLowerCase()}`}
                    aria-disabled={destination === active}
                    onClick={() => {
                      if (destination !== active) selectCell(destination, false);
                    }}
                  >
                    <Icon aria-hidden="true" />
                  </Button>
                );
              })}
            </div>
          </div>
        )}
        <div
          ref={gridRef}
          className={cn(styles.grid, zoom && styles.zoomGrid)}
          role="grid"
          aria-label={zoom ? `Sudoku, zoomed box ${box + 1} of 9` : "Sudoku board"}
          aria-describedby="sudoku-rules"
          aria-rowcount={SIZE}
          aria-colcount={SIZE}
          aria-readonly={solved}
          onKeyDown={onGridKey}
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
                  const selected = index === active;
                  return (
                    <div
                      key={c}
                      role="gridcell"
                      aria-colindex={c + 1}
                      aria-readonly={fixed || solved}
                      aria-selected={selected}
                      aria-invalid={invalid || undefined}
                      aria-label={`Row ${r + 1}, column ${c + 1}, ${digit || "empty"}`
                        + (fixed ? ", clue" : "") + (invalid ? ", duplicate" : "")}
                      tabIndex={selected ? 0 : -1}
                      data-index={index}
                      data-clue={fixed || undefined}
                      data-context={r === row || c === column || undefined}
                      data-conflict={invalid || undefined}
                      className={styles.cell}
                      onFocus={() => {
                        if (!selected) selectCell(index, false);
                      }}
                      onClick={(event) => {
                        selectCell(index, false);
                        event.currentTarget.focus({ preventScroll: true });
                      }}
                    >
                      <span aria-hidden="true">{digit || ""}</span>
                      {invalid && <span className={styles.marker} aria-hidden="true">!</span>}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.desk}>
        <div className={styles.selection} role="status" aria-atomic="true">
          {solved ? (
            <strong>Puzzle solved.</strong>
          ) : (
            <div>
              <span className={styles.label} title={`Row ${row + 1}, column ${column + 1}`}>
                <span className="sr-only">{`Row ${row + 1}, column ${column + 1}. `}</span>
                <span aria-hidden="true">R{row + 1} / C{column + 1}</span>
              </span>
              <strong>{cellSummary}</strong>
            </div>
          )}
          {conflicts.size > 0 && (
            <span className={styles.warning}>{conflicts.size} flagged</span>
          )}
        </div>

        {solved ? (
          <Button
            ref={replayRef}
            className={cn(styles.control, styles.replay)}
            type="button"
            onClick={() => begin("next")}
          >
            Play again
          </Button>
        ) : (
          <div className={styles.pad} role="group" aria-label="Sudoku digit pad">
            {DIGITS.map((digit) => (
              <Button
                key={digit}
                type="button"
                variant="outline"
                className={cn(styles.control, styles.digit)}
                aria-label={`Enter ${digit}`}
                onClick={() => enterDigit(digit)}
              >
                {digit}
              </Button>
            ))}
            <Button
              type="button"
              variant="outline"
              className={styles.control}
              aria-label="Erase digit"
              onClick={() => enterDigit(0)}
            >
              Erase
            </Button>
          </div>
        )}

        <div className={styles.actions} role="group" aria-label="Puzzle actions">
          {!solved && (
            <Button
              type="button"
              variant="ghost"
              className={styles.control}
              aria-disabled={round.history.length === 0}
              title="Undo (Ctrl+Z or Command+Z on the board)"
              onClick={() => undo(false)}
            >
              Undo
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            className={styles.control}
            aria-label={zoom ? "Show full grid" : "Zoom into selected box"}
            onClick={() => {
              setZoom(!zoom);
              setFeedback("");
            }}
          >
            {zoom ? "Full grid" : "Zoom"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className={styles.control}
            onClick={(event) => requestRound("restart", event)}
          >
            Restart
          </Button>
          {!solved && (
            <Button
              type="button"
              variant="ghost"
              className={styles.control}
              aria-label="Next puzzle"
              onClick={(event) => requestRound("next", event)}
            >
              Next
            </Button>
          )}
        </div>
        <p id="sudoku-rules" className={styles.rules}>
          Use 1–9 once in each row, column and box. Bold clues stay fixed;{" "}
          <b>!</b> marks repeats. Tap or use arrows, digits and Delete. Zoom for larger cells.
        </p>
      </div>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent
          className={styles.dialog}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            openerRef.current?.focus();
          }}
        >
          <AlertDialogTitle>
            {pending === "next" ? "Move to the next puzzle?" : "Restart this puzzle?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Your entries and undo history for this puzzle will be cleared.
          </AlertDialogDescription>
          <div className={styles.confirmActions}>
            <AlertDialogCancel className={styles.control}>Keep playing</AlertDialogCancel>
            <AlertDialogAction
              className={styles.control}
              onClick={() => {
                if (!pending) return;
                openerRef.current = null;
                begin(pending);
              }}
            >
              {pending === "next" ? "Next puzzle" : "Restart puzzle"}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
