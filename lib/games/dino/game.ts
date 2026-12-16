import type { GameState, Obstacle } from "./types";

export const COURSE = {
  width: 560,
  height: 244,
  floor: 205,
  dinoX: 48,
  dinoWidth: 40,
  dinoHeight: 60,
  jumpForce: 15,
  gravity: 0.9,
  speed: 6,
  minGap: 300,
  maxGap: 600,
} as const;

function makeObstacle(x: number, type: Obstacle["type"]): Obstacle {
  return type === "cactus"
    ? { x, y: 0, width: 24, height: 50, type }
    : { x, y: 0, width: 34, height: 38, type };
}

export function createDinoGame(highScore = 0): GameState {
  const firstX = 490;
  return {
    phase: "ready",
    score: 0,
    highScore,
    dinoY: 0,
    dinoVelocity: 0,
    obstacles: [makeObstacle(firstX, "cactus")],
    groundX: 0,
    nextObstacleIn: COURSE.minGap - (COURSE.width - firstX),
  };
}

export function startDinoGame(state: GameState): GameState {
  if (state.phase === "running") return state;
  if (state.phase === "paused") return { ...state, phase: "running" };
  return { ...createDinoGame(state.highScore), phase: "running" };
}

export function pauseDinoGame(state: GameState): GameState {
  return state.phase === "running" ? { ...state, phase: "paused" } : state;
}

export function jumpDino(state: GameState): GameState {
  if (state.phase !== "running" || state.dinoY > 0 || state.dinoVelocity > 0) return state;
  return { ...state, dinoVelocity: COURSE.jumpForce };
}

export function checkDinoCollision(dinoY: number, obstacle: Obstacle): boolean {
  return (
    COURSE.dinoX + COURSE.dinoWidth > obstacle.x &&
    COURSE.dinoX < obstacle.x + obstacle.width &&
    dinoY + COURSE.dinoHeight > obstacle.y &&
    dinoY < obstacle.y + obstacle.height
  );
}

export function advanceDinoGame(
  state: GameState,
  spacingRoll: number,
  obstacleRoll: number,
): GameState {
  if (state.phase !== "running") return state;

  const velocity = state.dinoVelocity - COURSE.gravity;
  const dinoY = Math.max(0, state.dinoY + velocity);
  const obstacles = state.obstacles
    .map((obstacle) => ({ ...obstacle, x: obstacle.x - COURSE.speed }))
    .filter((obstacle) => obstacle.x + obstacle.width > 0);
  let nextObstacleIn = state.nextObstacleIn - COURSE.speed;
  if (nextObstacleIn <= 0) {
    const type = obstacleRoll < 0.7 ? "cactus" : "bird";
    obstacles.push(makeObstacle(COURSE.width + nextObstacleIn, type));
    nextObstacleIn += COURSE.minGap + spacingRoll * (COURSE.maxGap - COURSE.minGap);
  }

  const landed = obstacles.some((obstacle) => checkDinoCollision(dinoY, obstacle));
  return {
    ...state,
    phase: landed ? "over" : "running",
    score: state.score + (landed ? 0 : 1),
    highScore: landed ? Math.max(state.highScore, state.score) : state.highScore,
    dinoY,
    dinoVelocity: dinoY > 0 ? velocity : 0,
    groundX: (state.groundX + COURSE.speed) % 40,
    obstacles,
    nextObstacleIn,
  };
}
