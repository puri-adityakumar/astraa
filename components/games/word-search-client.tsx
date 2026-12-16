"use client";

import { useRef, useState } from "react";
import { ArrowRight, Check, Minus } from "lucide-react";

import {
  BOARD_SIZE,
  PUZZLES,
  moveCell,
  selectWord,
  traceLine,
} from "@/lib/games/word-search/word-search";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import styles from "./word-search.module.css";
import type { FoundWord } from "@/lib/games/word-search/word-search";
import type { FocusEvent, KeyboardEvent, PointerEvent } from "react";

type BoardAction = "reset" | "next";

interface DragOrigin {
  id: number;
  cell: number;
  x: number;
  y: number;
  moved: boolean;
}

const FIRST_PROMPT = "Choose the first letter of a word.";

function cellAt(grid: HTMLElement, target: EventTarget | null): number | null {
  if (!(target instanceof Element)) return null;
  const button = target.closest<HTMLElement>("[data-cell]");
  return button && grid.contains(button) ? Number(button.dataset.cell) : null;
}

function trace(first: number, last: number) {
  return {
    x1: first % BOARD_SIZE + 0.5,
    y1: Math.floor(first / BOARD_SIZE) + 0.5,
    x2: last % BOARD_SIZE + 0.5,
    y2: Math.floor(last / BOARD_SIZE) + 0.5,
  };
}

export function WordSearchClient() {
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [found, setFound] = useState<readonly FoundWord[]>([]);
  const [start, setStart] = useState<number | null>(null);
  const [focusCell, setFocusCell] = useState(0);
  const [dragPreview, setDragPreview] = useState<{ first: number; last: number | null } | null>(
    null,
  );
  const [feedback, setFeedback] = useState(FIRST_PROMPT);
  const [pendingAction, setPendingAction] = useState<BoardAction | null>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef<DragOrigin | null>(null);
  const suppressClick = useRef(false);
  const actionTrigger = useRef<HTMLButtonElement | null>(null);

  const puzzle = PUZZLES[puzzleIndex] ?? PUZZLES[0];
  const total = puzzle.words.length;
  const complete = found.length === total;
  const wordsFound = new Set(found.map(({ word }) => word));
  const cellsFound = new Set(found.flatMap(({ cells }) => cells));
  const selectedFirst = dragPreview?.first ?? start;
  const selectedLast = dragPreview ? dragPreview.last : focusCell;
  const preview = selectedFirst !== null && selectedLast !== null
    ? traceLine(selectedFirst, selectedLast)
    : null;
  const puzzleNumber = String(puzzleIndex + 1).padStart(2, "0");

  function cancelSelection(message = "Selection cleared. Choose a first letter.") {
    setStart(null);
    setFeedback(message);
  }

  function finishSelection(first: number, last: number) {
    const result = selectWord(puzzle, found, first, last);
    setStart(null);
    switch (result.kind) {
      case "not-straight":
        setFeedback("Not a straight line. Choose a new starting letter.");
        break;
      case "not-a-word":
        setFeedback("Not on the list. Choose a new starting letter.");
        break;
      case "already-found":
        setFeedback("You already found that word. Look for another.");
        break;
      case "found": {
        const next = [...found, result.match];
        setFound(next);
        setFeedback(next.length === total
          ? `${result.match.word} found. Puzzle complete!`
          : `${result.match.word} found. ${total - next.length} left.`);
      }
    }
  }

  function choose(cell: number, fromPointer: boolean) {
    if (complete || (fromPointer && suppressClick.current)) return;
    cells.current[cell]?.focus({ preventScroll: true });
    if (start === null) {
      setStart(cell);
      setFeedback("Start marked. Choose the other end or select this letter again to cancel.");
    } else if (start === cell) {
      cancelSelection();
    } else {
      finishSelection(start, cell);
    }
  }

  function handleKeys(event: KeyboardEvent<HTMLButtonElement>, cell: number) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const destination = moveCell(cell, event.key);
    if (destination !== undefined) {
      event.preventDefault();
      if (destination !== cell) cells.current[destination]?.focus();
    } else if (event.key === "Escape" && (start !== null || drag.current?.moved)) {
      event.preventDefault();
      setDragPreview(null);
      drag.current = null;
      cancelSelection();
    } else if (event.repeat && event.key === "Enter") {
      event.preventDefault();
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    if (complete || event.pointerType === "touch") return;
    const cell = cellAt(event.currentTarget, event.target);
    if (cell === null) return;
    drag.current = { id: event.pointerId, cell, x: event.clientX, y: event.clientY, moved: false };
    cells.current[cell]?.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const origin = drag.current;
    if (!origin || origin.id !== event.pointerId) return;
    if (!origin.moved) {
      if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) < 8) return;
      origin.moved = true;
      suppressClick.current = true;
      setFeedback("Drag in a straight line and release on the last letter.");
    }
    const target = document.elementFromPoint(event.clientX, event.clientY);
    setDragPreview({ first: origin.cell, last: cellAt(event.currentTarget, target) });
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const origin = drag.current;
    if (!origin || origin.id !== event.pointerId) return;
    drag.current = null;
    if (!origin.moved) return;
    setDragPreview(null);
    const last = cellAt(event.currentTarget, document.elementFromPoint(event.clientX, event.clientY));
    if (last === null) {
      cancelSelection("Selection cleared. Finish your drag inside the grid.");
    } else if (last === origin.cell) {
      cancelSelection();
    } else {
      cells.current[last]?.focus({ preventScroll: true });
      finishSelection(origin.cell, last);
    }
  }

  function clearDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    if (drag.current.moved) cancelSelection();
    drag.current = null;
    setDragPreview(null);
  }

  function startBoard(action: BoardAction) {
    const next = action === "next" ? (puzzleIndex + 1) % PUZZLES.length : puzzleIndex;
    setPuzzleIndex(next);
    setFound([]);
    setStart(null);
    setDragPreview(null);
    setFocusCell(0);
    setFeedback(action === "reset" ? `Board reset. ${FIRST_PROMPT}`
      : `${PUZZLES[next]?.theme}. ${FIRST_PROMPT}`);
  }

  function requestBoard(action: BoardAction, trigger: HTMLButtonElement) {
    if (found.length > 0 && !complete) {
      actionTrigger.current = trigger;
      setPendingAction(action);
      return;
    }
    startBoard(action);
    cells.current[0]?.focus();
  }

  function restoreFocus(event: Event) {
    event.preventDefault();
    (actionTrigger.current ?? cells.current[0])?.focus();
    actionTrigger.current = null;
  }

  function leaveGrid(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget) && start !== null) cancelSelection();
  }

  return (
    <section aria-labelledby="word-search-title" className={styles.layout}>
      <header className={styles.heading}>
        <h1 id="word-search-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Word Search
        </h1>
        <span className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground">
          ASTRAA ARCADE
        </span>
      </header>

      <div className={styles.sheet}>
        <div className={styles.score}>
          <span className={styles.puzzleNumber}>Puzzle {puzzleNumber}</span>
          <span>{found.length}/{total} {complete ? "· Complete" : "found"}</span>
        </div>
        <div
          aria-label="Letter grid"
          aria-describedby="word-search-rules word-search-input"
          className={styles.grid}
          role="grid"
          onBlur={leaveGrid}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={clearDrag}
          onLostPointerCapture={clearDrag}
        >
          <svg
            className={styles.traces}
            viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
            aria-hidden="true"
            fill="none"
          >
            {found.map(({ word, cells: path }) => (
              <line key={word} className={styles.foundTrace} {...trace(path[0]!, path.at(-1)!)} />
            ))}
            {preview && selectedFirst !== null && selectedLast !== null && (
              <line className={styles.previewTrace} {...trace(selectedFirst, selectedLast)} />
            )}
          </svg>
          {puzzle.rows.map((row, y) => (
            <div role="row" className={styles.row} key={y}>
              {[...row].map((letter, x) => {
                const cell = y * BOARD_SIZE + x;
                const marked = cellsFound.has(cell);
                const isStart = cell === selectedFirst;
                return (
                  <div role="gridcell" key={x}>
                    <button
                      type="button"
                      aria-label={`${letter}${marked ? ", part of a found word" : ""}`
                        + (isStart ? ", start of selection" : "")}
                      aria-disabled={complete || undefined}
                      className={styles.cell}
                      data-cell={cell}
                      data-found={marked || undefined}
                      data-start={isStart || undefined}
                      tabIndex={cell === focusCell ? 0 : -1}
                      ref={(node) => { cells.current[cell] = node; }}
                      onFocus={() => setFocusCell(cell)}
                      onClick={(event) => choose(cell, event.detail > 0)}
                      onKeyDown={(event) => handleKeys(event, cell)}
                    >
                      <span>{letter}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.notes}>
        <header className={styles.wordHeader}>
          <span className={styles.caption}>Words to find</span>
          <h2>{puzzle.theme}</h2>
        </header>
        <ul className={styles.words} aria-label="Target words">
          {puzzle.words.map((word) => {
            const marked = wordsFound.has(word);
            return (
              <li key={word} data-found={marked || undefined}>
                {marked ? <Check aria-hidden="true" size={13} strokeWidth={2.5} />
                  : <Minus aria-hidden="true" size={13} />}
                <span>{word}</span>
                <span className="sr-only">, {marked ? "found" : "not found"}</span>
              </li>
            );
          })}
        </ul>
        <p className={styles.feedback} role="status">
          {feedback}
        </p>
        <div className={styles.actions}>
          {!complete && (
            <Button
              variant="outline"
              disabled={found.length === 0}
              onClick={(event) => requestBoard("reset", event.currentTarget)}
            >
              Reset
            </Button>
          )}
          <Button
            className={cn(complete && "col-span-full")}
            onClick={(event) => requestBoard("next", event.currentTarget)}
          >
            {complete ? "Play again" : "New puzzle"}
            <ArrowRight aria-hidden="true" size={16} />
          </Button>
        </div>
        <div className={styles.rules}>
          <p id="word-search-rules">
            Find each word in a straight line: horizontally, vertically or diagonally, either way.
          </p>
          <p id="word-search-input">
            Tap both ends or drag with a mouse. <strong>Keyboard:</strong> arrows move;
            Enter or Space marks each end; Esc clears.
          </p>
        </div>
      </div>

      <AlertDialog open={pendingAction !== null} onOpenChange={(open) => {
        if (!open) setPendingAction(null);
      }}>
        <AlertDialogContent
          className={styles.confirmation}
          onCloseAutoFocus={restoreFocus}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction === "reset" ? "Reset this board?" : "Start a new puzzle?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your found words on this board will be cleared.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-touch">Keep playing</AlertDialogCancel>
            <AlertDialogAction className="min-h-touch" onClick={() => {
              if (pendingAction) {
                startBoard(pendingAction);
                actionTrigger.current = null;
              }
            }}>
              {pendingAction === "reset" ? "Reset board" : "New puzzle"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
