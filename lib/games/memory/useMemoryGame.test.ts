import { describe, expect, it } from "vitest";
import { arrowDestination, flip, newRound, resolveTurn, shuffleCards } from "./memory-game";
import { FACES } from "./types";

describe("memory cards", () => {
  it("creates eight distinct pairs", () => {
    const cards = shuffleCards();
    expect(cards).toHaveLength(16);
    const counts = new Map<string, number>();
    for (const card of cards) counts.set(card.value, (counts.get(card.value) ?? 0) + 1);
    expect(counts.size).toBe(8);
    expect([...counts.values()]).toEqual(Array<number>(8).fill(2));
  });

  it("starts every card hidden, unmatched, and with a unique id", () => {
    const cards = shuffleCards();
    expect(new Set(cards.map((card) => card.id)).size).toBe(cards.length);
    expect(cards.every((card) => !card.isFlipped && !card.isMatched)).toBe(true);
  });

  it("handles shuffles at both ends of the random range", () => {
    const a = shuffleCards(() => 0).map((card) => card.value);
    const b = shuffleCards(() => 1 - Number.EPSILON).map((card) => card.value);
    expect(b).toEqual([...FACES, ...FACES]);
    expect(a).not.toEqual(b);
    expect([...a].sort()).toEqual([...b].sort());
  });
});

function fixedRound() {
  return newRound(shuffleCards(() => 1 - Number.EPSILON));
}

describe("Memory turns", () => {
  it("rejects invalid or repeat flips and counts a move on the second card", () => {
    const ready = fixedRound();
    expect(flip(ready, -1)).toBe(ready);
    expect(flip(ready, 16)).toBe(ready);
    const first = flip(ready, 0);
    expect(first.moves).toBe(0);
    expect(flip(first, 0)).toBe(first);
    expect(resolveTurn(first, first.flippedCards)).toBe(first);
    const second = flip(first, 1);
    expect(second.moves).toBe(1);
    expect(flip(second, 2)).toBe(second);
    expect(second.cards.filter((card) => card.isFlipped).map((card) => card.id)).toEqual([0, 1]);
  });

  it("hides a mismatch without subtracting the move and allows either card again", () => {
    const miss = flip(flip(fixedRound(), 0), 1);
    expect(miss.lastTurn).toBe("miss");
    const result = resolveTurn(miss, miss.flippedCards);
    expect(result.cards.every((card) => !card.isFlipped && !card.isMatched)).toBe(true);
    expect(result).toMatchObject({ flippedCards: [], moves: 1, matches: 0, isGameOver: false });
    expect(flip(result, 1).cards[1]?.isFlipped).toBe(true);
  });

  it("keeps a match revealed and rejects flipping a completed card", () => {
    const hit = flip(flip(fixedRound(), 0), 8);
    expect(hit.lastTurn).toBe("match");
    const result = resolveTurn(hit, hit.flippedCards);
    expect(result.cards.filter((card) => card.isMatched).map((card) => card.id)).toEqual([0, 8]);
    expect(result.cards[8]?.isFlipped).toBe(true);
    expect(result).toMatchObject({ flippedCards: [], moves: 1, matches: 1, isGameOver: false });
    expect(flip(result, 8)).toBe(result);
  });

  it("rejects an old resolution after restart, even with the same pending positions", () => {
    const oldTurn = flip(flip(fixedRound(), 0), 1);
    const reset = fixedRound();
    expect(resolveTurn(reset, oldTurn.flippedCards)).toBe(reset);
    const newTurn = flip(flip(reset, 0), 1);
    expect(resolveTurn(newTurn, oldTurn.flippedCards)).toBe(newTurn);
    expect(resolveTurn(newTurn, newTurn.flippedCards).flippedCards).toHaveLength(0);
  });

  it("wins only on pair eight and returns to a hidden zero-count deck on replay", () => {
    let state = fixedRound();
    for (let i = 0; i < 8; i++) {
      const pending = flip(flip(state, i), i + 8);
      expect(pending.isGameOver).toBe(false);
      state = resolveTurn(pending, pending.flippedCards);
      expect(state.moves).toBe(i + 1);
      expect(state.matches).toBe(i + 1);
      expect(state.isGameOver).toBe(i === 7);
    }
    expect(state.cards.every((card) => card.isFlipped && card.isMatched)).toBe(true);
    expect(flip(state, 0)).toBe(state);
    const replay = newRound(shuffleCards(() => 0));
    expect(replay.cards.map((card) => card.value)).not.toEqual(
      state.cards.map((card) => card.value),
    );
    expect(replay.cards.every((card) => !card.isFlipped && !card.isMatched)).toBe(true);
    expect(replay).toMatchObject({ moves: 0, matches: 0, isGameOver: false });
  });
});

it("moves by board geometry and stops at edges without consuming unrelated keys", () => {
  expect(arrowDestination(0, "ArrowLeft")).toBe(0);
  expect(arrowDestination(3, "ArrowRight")).toBe(3);
  expect(arrowDestination(1, "ArrowUp")).toBe(1);
  expect(arrowDestination(12, "ArrowDown")).toBe(12);
  expect(arrowDestination(3, "ArrowDown")).toBe(7);
  expect(arrowDestination(7, "ArrowUp")).toBe(3);
  expect(arrowDestination(4, "ArrowRight")).toBe(5);
  expect(arrowDestination(5, "ArrowLeft")).toBe(4);
  expect(arrowDestination(5, "Tab")).toBeUndefined();
});
