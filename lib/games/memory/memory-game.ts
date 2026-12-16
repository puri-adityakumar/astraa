import { CARD_COUNT, COLUMNS, FACES } from "./types";
import type { Card, GameState } from "./types";

export function shuffleCards(random = Math.random): Card[] {
  const pairs = [...FACES, ...FACES];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j]!, pairs[i]!];
  }
  return pairs.map((value, id) => ({ id, value, isFlipped: false, isMatched: false }));
}

export function newRound(cards = shuffleCards()): GameState {
  return {
    cards,
    flippedCards: [],
    isGameOver: false,
    moves: 0,
    matches: 0,
    lastTurn: null,
  };
}

export function flip(state: GameState, id: number): GameState {
  if (state.isGameOver || state.flippedCards.length === 2) return state;
  const card = state.cards.find((candidate) => candidate.id === id);
  if (!card || card.isFlipped || card.isMatched) return state;

  const flippedCards = [...state.flippedCards, card];
  const [first] = state.flippedCards;
  return {
    ...state,
    cards: state.cards.map((candidate) =>
      candidate.id === id ? { ...candidate, isFlipped: true } : candidate,
    ),
    flippedCards,
    moves: state.moves + (first ? 1 : 0),
    lastTurn: first ? (first.value === card.value ? "match" : "miss") : null,
  };
}

export function resolveTurn(state: GameState, pending: GameState["flippedCards"]): GameState {
  if (state.flippedCards !== pending) return state;
  const [first, second] = pending;
  if (!first || !second) return state;

  const matched = first.value === second.value;
  const matches = state.matches + (matched ? 1 : 0);
  return {
    ...state,
    cards: state.cards.map((card) =>
      card.id === first.id || card.id === second.id
        ? { ...card, isMatched: matched, isFlipped: matched }
        : card,
    ),
    flippedCards: [],
    matches,
    isGameOver: matches === FACES.length,
  };
}

export function arrowDestination(index: number, key: string): number | undefined {
  const column = index % COLUMNS;
  switch (key) {
    case "ArrowLeft": return column > 0 ? index - 1 : index;
    case "ArrowRight": return column < COLUMNS - 1 ? index + 1 : index;
    case "ArrowUp": return index >= COLUMNS ? index - COLUMNS : index;
    case "ArrowDown": return index < CARD_COUNT - COLUMNS ? index + COLUMNS : index;
    default: return undefined;
  }
}
