export type GamePhase = "ready" | "running" | "paused" | "over";

export interface GameState {
  phase: GamePhase;
  score: number;
  highScore: number;
  dinoY: number;
  dinoVelocity: number;
  obstacles: Obstacle[];
  groundX: number;
  nextObstacleIn: number;
}

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: "cactus" | "bird";
}
