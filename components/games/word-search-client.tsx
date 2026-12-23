"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, Check, CloudSun, Hammer, Leaf, MoonStar, Mountain, RotateCcw, Shell,
} from "lucide-react";

import {
  FULL_REWARD, MIN_REWARD, MISS_COST, attempt, beginRun, type Run,
} from "@/lib/games/word-search/run";
import {
  BOARD_SIZE,
  PUZZLES,
  moveCell,
  traceLine,
} from "@/lib/games/word-search/word-search";
import { Arcade } from "@/components/games/arcade";
import { paintWordSearchLibrary } from "./word-search-library";
import { WordSearchOwl } from "./word-search-owl";
import styles from "./word-search.module.css";
import type { KeyboardEvent, PointerEvent } from "react";

type BoardAction = "reset" | "next";

interface DragOrigin {
  id: number;
  cell: number;
  x: number;
  y: number;
  moved: boolean;
}

const THEMES = [Leaf, MoonStar, Shell, Mountain, Hammer, CloudSun];
const MARKERS = ["#7ce6b2", "#ffa88a", "#c6acff", "#82d6ff", "#ffdb61"];
const GUIDE = "Drag or tap both ends in any straight line, even backwards. "
  + `Use arrows and Enter or Space. Each find earns ${FULL_REWARD}, `
  + `minus ${MISS_COST} per miss (minimum ${MIN_REWARD}).`;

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
  const [run, setRun] = useState(() => beginRun(0));
  const [playing, setPlaying] = useState(false);
  const next = useRef(0);
  const puzzle = PUZZLES[run.board]!;
  const complete = run.found.length === puzzle.words.length;

  function play(index: number) {
    setRun(beginRun(index));
    setPlaying(true);
  }

  return (
    <Arcade
      game="word-search"
      title="Word Search"
      guide={GUIDE}
      score={run.score}
      moves={run.moves}
      playing={playing && !complete}
      finished={complete}
      paintBackdrop={paintWordSearchLibrary}
      onStart={() => play(complete ? (run.board + 1) % PUZZLES.length : next.current)}
      onPause={() => setPlaying(false)}
      onResume={() => setPlaying(true)}
      onRestart={() => play(run.board)}
      endTitle={run.score === FULL_REWARD * puzzle.words.length ? "Perfect puzzle!" :
        "Puzzle complete!"}
      result={`${puzzle.theme} · ${run.score} points`}
      replay="Replay puzzle"
      again="Next puzzle"
    >
      {({ active, start }) => (
        <WordBoard
          key={`${run.board}-${active}`}
          run={run}
          active={active}
          onChange={setRun}
          onBoard={(action) => {
            next.current = action === "next" ? (run.board + 1) % PUZZLES.length : run.board;
            void start();
          }}
        />
      )}
    </Arcade>
  );
}

function WordBoard({ run, onChange, active, onBoard }: {
  run: Run;
  onChange: (run: Run) => void;
  active: boolean;
  onBoard: (action: BoardAction) => void;
}) {
  const { board, found } = run;
  const [start, setStart] = useState<number | null>(null);
  const [focusCell, setFocusCell] = useState(0);
  const [dragPreview, setDragPreview] = useState<{ first: number; last: number | null } | null>(
    null,
  );
  const [feedback, setFeedback] = useState("");
  const [pendingAction, setPendingAction] = useState<BoardAction>("next");
  const dialog = useRef<HTMLDialogElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef<DragOrigin | null>(null);
  const suppressClick = useRef(false);
  useEffect(() => {
    if (active) cells.current[0]?.focus({ preventScroll: true });
  }, [active]);

  const puzzle = PUZZLES[board]!;
  const Theme = THEMES[board]!;
  const total = puzzle.words.length;
  const wordsFound = new Set(found.map(({ word }) => word));
  const cellsFound = new Set(found.flatMap(({ cells }) => cells));
  const selectedFirst = dragPreview?.first ?? start;
  const selectedLast = dragPreview ? dragPreview.last : focusCell;
  const preview = selectedFirst !== null && selectedLast !== null
    ? traceLine(selectedFirst, selectedLast)
    : null;
  const puzzleNumber = String(board + 1).padStart(2, "0");

  function cancelSelection(message = "Selection cleared") {
    setStart(null);
    setFeedback(message);
  }

  function finishSelection(first: number, last: number) {
    const result = attempt(run, first, last);
    setStart(null);
    setFeedback(result.feedback);
    onChange(result.run);
  }

  function choose(cell: number, fromPointer: boolean) {
    if (!active || (fromPointer && suppressClick.current)) return;
    cells.current[cell]?.focus({ preventScroll: true });
    if (start === null) {
      setStart(cell);
      setFeedback(`Pick the other end · ${run.reward}`);
    } else if (start === cell) {
      cancelSelection();
    } else {
      finishSelection(start, cell);
    }
  }

  function handleKeys(event: KeyboardEvent<HTMLButtonElement>, cell: number) {
    if (!active || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const destination = moveCell(cell, event.key);
    if (destination !== undefined) {
      event.preventDefault();
      if (destination !== cell) cells.current[destination]?.focus();
    } else if (event.key === "Escape" && (start !== null || drag.current?.moved)) {
      event.preventDefault();
      event.stopPropagation();
      setDragPreview(null);
      drag.current = null;
      suppressClick.current = true;
      cancelSelection();
    } else if (event.repeat && event.key === "Enter") {
      event.preventDefault();
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!active || !event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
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
      setFeedback("Trace a straight line");
    }
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const last = cellAt(event.currentTarget, target);
    if (last !== dragPreview?.last) setDragPreview({ first: origin.cell, last });
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const origin = drag.current;
    if (!origin || origin.id !== event.pointerId) return;
    drag.current = null;
    if (!origin.moved) {
      if (event.pointerType === "touch") {
        suppressClick.current = true;
        choose(origin.cell, false);
      }
      return;
    }
    setDragPreview(null);
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const last = cellAt(event.currentTarget, target);
    if (last === null) {
      cancelSelection("Stay inside the grid");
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

  function requestBoard(action: BoardAction) {
    if (!active) return;
    if (found.length > 0) {
      setPendingAction(action);
      dialog.current?.showModal();
    } else {
      onBoard(action);
    }
  }

  return (
    <div className={styles.layout}>
      <div className={styles.sheet}>
        <i /><i /><i /><i />
        <div
          aria-label="Letter grid"
          aria-describedby="arcade-guide word-search-input"
          className={styles.grid}
          role="grid"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget) && start !== null) {
              cancelSelection();
            }
          }}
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
            {found.map(({ word, cells: path }) => {
              const index = puzzle.words.findIndex((target) => target === word);
              return (
                <line key={word} stroke={MARKERS[index]} className={styles.foundTrace}
                  {...trace(path[0]!, path.at(-1)!)} />
              );
            })}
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
                      aria-disabled={!active || undefined}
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
        <WordSearchOwl key={found.length} watching={selectedFirst !== null ? selectedLast : null} />
        <header className={styles.wordHeader}>
          <span className={styles.caption}>Puzzle {puzzleNumber}</span>
          <h2><Theme aria-hidden />{puzzle.theme}</h2>
          <span>{found.length}/{total} found</span>
        </header>
        <ul className={styles.words} aria-label="Target words">
          {puzzle.words.map((word, i) => {
            const marked = wordsFound.has(word);
            return (
              <li key={word} data-found={marked || undefined}>
                <b style={{ backgroundColor: MARKERS[i] }}>
                  {marked && <Check aria-hidden size="85%" strokeWidth={4} />}
                </b>
                <span>{word}</span>
                <span className="sr-only">, {marked ? "found" : "not found"}</span>
              </li>
            );
          })}
        </ul>
        <p id="word-search-input" className="sr-only">
          Press Escape or select the same letter again to clear your selection.
        </p>
        <div className={styles.actions}>
          <p className={styles.feedback} role="status">
            {found.length === total ? "All words found!" : feedback || "Find all five words"}
          </p>
          <button type="button" aria-label="Reset" title="Reset this puzzle"
            disabled={!found.length && run.reward === FULL_REWARD}
            onClick={() => requestBoard("reset")}>
            <RotateCcw aria-hidden size={18} />
          </button>
          <button type="button" aria-label="New puzzle" title="New puzzle"
            onClick={() => requestBoard("next")}>
            <span>New puzzle</span><ArrowRight aria-hidden size={18} />
          </button>
        </div>
      </div>

      <dialog ref={dialog} className={styles.confirmation} aria-labelledby="word-confirm">
        <h2 id="word-confirm">
          {pendingAction === "reset" ? "Reset this board?" : "Start a new puzzle?"}
        </h2>
        <p>Your found words on this board will be cleared.</p>
        <div>
          <button type="button" onClick={() => dialog.current?.close()}>Keep playing</button>
          <button type="button" onClick={() => {
            dialog.current?.close();
            onBoard(pendingAction);
          }}>
            {pendingAction === "reset" ? "Reset board" : "New puzzle"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
