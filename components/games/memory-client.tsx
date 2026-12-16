"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

import { arrowDestination } from "@/lib/games/memory/memory-game";
import { CARD_COUNT, FACES } from "@/lib/games/memory/types";
import { useMemoryGame } from "@/lib/games/memory/useMemoryGame";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import styles from "./memory.module.css";
import type { KeyboardEvent } from "react";
import type { Card, GameState } from "@/lib/games/memory/types";

const SLOTS = Array.from({ length: CARD_COUNT }, (_, index) => index);
const CARD_BACK = "M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M9 12h6 M12 9v6";
const FACE_PATHS: Record<Card["value"], string> = {
  Diamond: "M12 2 22 12 12 22 2 12Z M2 12h20 M12 2v20",
  Kite: "M12 2 20 8 12 16 4 8Z M12 2v14l4 3-4 3",
  Orbit: "M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0Z M7 6l-4 2 2 3 M17 18l4-2-2-3",
  Peak: "M2 20 9 7l4 6 3-9 6 16Z M13 13l4 7",
  Wave: "M2 9c3 0 3-4 6-4s3 4 6 4 3-4 8-4 M2 15c3 0 3-4 6-4s3 4 6 4 3-4 8-4 "
    + "M2 21c3 0 3-4 6-4s3 4 6 4 3-4 8-4",
  Spark: "m12 2 2 8 8 2-8 2-2 8-2-8-8-2 8-2Z",
  Flag: "M5 22V3h14l-4 5 4 5H5",
  Steps: "M3 20v-5h6v-5h6V5h6v15Z",
};

function turnMessage(game: GameState | null): string {
  if (!game) return "A fresh deck of eight pairs.";
  if (game.isGameOver) return `All eight pairs found in ${game.moves} moves.`;
  const [first, second] = game.flippedCards;
  if (game.lastTurn === "miss") {
    return first && second
      ? `${first.value} and ${second.value}. No match.`
      : "No match. Flip another pair.";
  }
  if (game.lastTurn === "match") {
    if (first) return `${first.value} pair found.`;
    return `Pair ${game.matches} of ${FACES.length} found.`;
  }
  return first ? `${first.value} revealed. Find its pair.` : "Flip any card to begin.";
}

function cardLabel(index: number, card: Card | undefined): string {
  const prefix = `Card ${index + 1}`;
  if (!card?.isFlipped) return `${prefix}, face down`;
  return `${prefix}, ${card.value}, ${card.isMatched ? "matched" : "revealed"}`;
}

export function MemoryClient() {
  const { gameState, flipCard, resetGame } = useMemoryGame();
  const [activeIndex, setActiveIndex] = useState(0);
  const launchFocus = useRef(false);
  const cardsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const actionRef = useRef<HTMLButtonElement>(null);
  const isPlaying = gameState !== null && !gameState.isGameOver;
  const isChecking = gameState?.flippedCards.length === 2;

  useEffect(() => {
    if (!gameState) return;
    if (launchFocus.current) {
      launchFocus.current = false;
      cardsRef.current[0]?.focus();
      return;
    }
    if (gameState.lastTurn !== "match" || gameState.flippedCards.length !== 0) return;

    const focused = cardsRef.current.findIndex((card) => card === document.activeElement);
    if (focused === -1) return;
    if (gameState.isGameOver) {
      actionRef.current?.focus();
    } else if (gameState.cards[focused]?.isMatched) {
      const next = gameState.cards.findIndex((card, index) => index > focused && !card.isMatched);
      const first = next === -1 ? gameState.cards.findIndex((card) => !card.isMatched) : next;
      cardsRef.current[first]?.focus();
    }
  }, [gameState]);

  function handleCardKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!isPlaying || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const next = arrowDestination(index, event.key);
    if (next !== undefined) {
      event.preventDefault();
      if (next !== index) cardsRef.current[next]?.focus();
    } else if (event.repeat && event.key === "Enter") {
      event.preventDefault();
    }
  }

  return (
    <section className={cn(styles.layout, "mx-auto max-w-2xl")} aria-labelledby="memory-title">
      <header className={cn(styles.heading, "flex items-baseline justify-between gap-2")}>
        <h1 id="memory-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Memory
        </h1>
        <span className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground">
          ASTRAA ARCADE
        </span>
      </header>

      <div
        className={cn(
          styles.score,
          "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-1.5",
          "bg-card font-mono text-xs",
        )}
      >
        <span className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          {isPlaying ? "In play" : gameState?.isGameOver ? "Complete" : "Ready"}
        </span>
        <dl className="flex gap-3 tabular-nums">
          <div className="flex gap-1.5">
            <dt className="text-muted-foreground">Moves</dt>
            <dd className="font-semibold">{gameState?.moves ?? 0}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="text-muted-foreground">Pairs</dt>
            <dd className="font-semibold">{gameState?.matches ?? 0}/{FACES.length}</dd>
          </div>
        </dl>
      </div>

      <div
        className={cn(styles.board, isPlaying && styles.playing)}
        role="group"
        aria-label="Memory cards"
        aria-describedby="memory-instructions"
        aria-hidden={!gameState || undefined}
      >
        {SLOTS.map((index) => {
          const card = gameState?.cards[index];
          const unavailable = !isPlaying || isChecking || card?.isFlipped;
          const face = card?.isFlipped ? card.value : undefined;
          return (
            <button
              key={index}
              ref={(node) => { cardsRef.current[index] = node; }}
              type="button"
              disabled={!gameState}
              aria-disabled={unavailable || undefined}
              aria-label={cardLabel(index, card)}
              tabIndex={isPlaying && index === activeIndex ? 0 : -1}
              onFocus={() => setActiveIndex(index)}
              onKeyDown={(event) => handleCardKey(event, index)}
              onClick={() => { if (!unavailable) flipCard(index); }}
              className={cn(
                styles.card,
                "relative grid aspect-square min-h-touch min-w-touch place-items-center",
                "rounded-md border text-muted-foreground",
                card?.isMatched
                  ? "border-primary/30 bg-card text-primary"
                  : face
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-primary/20 bg-muted",
                !unavailable && "hover:border-primary hover:text-primary",
              )}
            >
              <span
                className="absolute left-1 top-1 font-mono text-[9px] leading-none tabular-nums"
                aria-hidden="true"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <svg
                aria-hidden="true"
                className={cn("w-[47%] max-w-12", !face && "opacity-60")}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={face ? 1.65 : 1}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={face ? FACE_PATHS[face] : CARD_BACK} />
              </svg>
              {card?.isMatched && (
                <Check
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 size-2.5 sm:size-3.5"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className={cn(styles.controls, "min-w-0 rounded-lg border bg-card p-2.5 sm:p-3")}>
        <Button
          ref={actionRef}
          type="button"
          variant={isPlaying ? "outline" : "default"}
          className={cn(styles.action, "w-full min-h-touch touch-manipulation")}
          aria-describedby={!isPlaying ? "memory-instructions" : undefined}
          onClick={() => {
            launchFocus.current = true;
            resetGame();
          }}
        >
          {!gameState ? "Start" : isPlaying ? "Restart" : "Play Again"}
        </Button>
        <p className="mt-2 text-sm font-medium leading-snug" role="status" aria-atomic="true">
          {turnMessage(gameState)}
        </p>
        <p
          id="memory-instructions"
          className="mt-2 border-t pt-2 text-xs leading-snug text-muted-foreground"
        >
          Flip two cards per move. Find all eight pairs in as few moves as you can.
          Tap a card, or use arrow keys to move and Enter or Space to flip.
        </p>
      </div>
    </section>
  );
}
