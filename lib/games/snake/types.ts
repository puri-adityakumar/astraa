export type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
export type Position = { x: number; y: number };
export type Snake = Position[];
export type Food = Position;
export type GamePhase = "ready" | "playing" | "paused" | "wall" | "self" | "won";

export interface GameState {
  snake: Snake;
  food: Food | null;
  direction: Direction;
  pendingTurn: Direction | null;
  phase: GamePhase;
  score: number;
  timerVersion: number;
}
