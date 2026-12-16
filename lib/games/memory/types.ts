export const FACES = [
  "Diamond", "Kite", "Orbit", "Peak", "Wave", "Spark", "Flag", "Steps",
] as const;
export const CARD_COUNT = FACES.length * 2;
export const COLUMNS = 4;

export interface Card {
  id: number;
  value: (typeof FACES)[number];
  isFlipped: boolean;
  isMatched: boolean;
}

export interface GameState {
  cards: Card[];
  flippedCards: readonly Card[];
  isGameOver: boolean;
  moves: number;
  matches: number;
  lastTurn: "match" | "miss" | null;
}
