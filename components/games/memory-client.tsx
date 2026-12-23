"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { arrowDestination } from "@/lib/games/memory/memory-game";
import { points } from "@/lib/games/memory/run";
import { CARD_COUNT, FACES } from "@/lib/games/memory/types";
import { useMemoryGame } from "@/lib/games/memory/useMemoryGame";
import { cn } from "@/lib/utils";
import { Arcade } from "@/components/games/arcade";
import { Illustration, moon } from "./memory-art";
import { paintMemoryGarden } from "./memory-garden";
import styles from "./memory.module.css";
import type { KeyboardEvent } from "react";
import type { Card, GameState } from "@/lib/games/memory/types";

const SLOTS = Array.from({ length: CARD_COUNT }, (_, index) => index);
const PREVIEW: Partial<Record<number, Card["value"]>> = {
  0: "Kite", 2: "Orbit", 13: "Wave", 15: "Diamond",
};

function turnMessage(game: GameState | undefined): string {
  if (!game) return "Find all eight pairs";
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

type BoardProps = {
  game: GameState | undefined;
  active: boolean;
  flipCard: (id: number) => void;
};

function MemoryBoard({ game, active, flipCard }: BoardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const cardsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const reduceMotion = useReducedMotion();
  const checking = game?.flippedCards.length === 2;

  useEffect(() => {
    if (active) cardsRef.current[activeIndex]?.focus({ preventScroll: true });
  }, [active, activeIndex]);

  useEffect(() => {
    if (!active || game?.lastTurn !== "match" || checking) return;
    const focused = cardsRef.current.findIndex((card) => card === document.activeElement);
    if (!game.cards[focused]?.isMatched) return;
    const next = game.cards.findIndex((card, index) => index > focused && !card.isMatched);
    const first = next === -1 ? game.cards.findIndex((card) => !card.isMatched) : next;
    cardsRef.current[first]?.focus({ preventScroll: true });
  }, [active, game, checking]);

  function handleCardKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!active || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const next = arrowDestination(index, event.key);
    if (next !== undefined) {
      event.preventDefault();
      if (next !== index) cardsRef.current[next]?.focus({ preventScroll: true });
    } else if (event.repeat && event.key === "Enter") {
      event.preventDefault();
    }
  }

  return (
    <div className={cn(styles.layout, !reduceMotion && styles.motion)}>
      <div className={styles.progress}>
        <span>Moves <b>{game?.moves ?? 0}</b></span>
        <p role="status" aria-atomic="true">{turnMessage(game)}</p>
        <span>Pairs <b>{game?.matches ?? 0}/{FACES.length}</b></span>
      </div>
      <div className={styles.board} role="group" aria-label="Memory cards"
        aria-describedby="arcade-guide">
        {SLOTS.map((index) => {
          const card = game?.cards[index];
          const unavailable = !active || checking || card?.isFlipped;
          const face = card ? (card.isFlipped ? card.value : undefined) : PREVIEW[index];
          const label = String(index + 1).padStart(2, "0");
          const number = <span className={styles.number}>{label}</span>;
          return (
            <button
              key={index}
              ref={(node) => { cardsRef.current[index] = node; }}
              type="button"
              disabled={!active}
              aria-disabled={unavailable || undefined}
              aria-label={cardLabel(index, card)}
              tabIndex={active && index === activeIndex ? 0 : -1}
              onFocus={() => setActiveIndex(index)}
              onKeyDown={(event) => handleCardKey(event, index)}
              onClick={() => { if (!unavailable) flipCard(index); }}
              className={cn(styles.card, face && styles.up, card?.isMatched && styles.matched)}
            >
              <span className={styles.tile} aria-hidden="true">
                <span className={styles.back}>{moon}{number}</span>
                <span className={styles.front}>
                  {face && <Illustration face={face} />}
                  {number}
                  {card?.isMatched && <Check className={styles.check} strokeWidth={4} />}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MemoryClient() {
  const { game, playing, replay, roundId, flipCard, startGame, setPaused } = useMemoryGame();
  const score = game ? points(game) : 0;
  return (
    <Arcade
      game="memory"
      title="Memory"
      paintBackdrop={paintMemoryGarden}
      score={score}
      playing={playing}
      finished={!!game?.isGameOver}
      onStart={startGame}
      onPause={() => setPaused(true)}
      onResume={() => setPaused(false)}
      moves={replay}
      guide="Match 8 pairs. Fewer moves score more. Tap or use arrows + Enter or Space."
      endTitle="All pairs found!"
      result={`${score} points in ${game?.moves} moves`}
    >
      {({ active }) => (
        <MemoryBoard key={roundId} game={game} active={active} flipCard={flipCard} />
      )}
    </Arcade>
  );
}
