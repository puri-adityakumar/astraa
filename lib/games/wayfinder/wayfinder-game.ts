export const DIRECTIONS = {
  north: { key: "ArrowUp", dx: 0, dy: -1 },
  east: { key: "ArrowRight", dx: 1, dy: 0 },
  south: { key: "ArrowDown", dx: 0, dy: 1 },
  west: { key: "ArrowLeft", dx: -1, dy: 0 },
} as const;

export type Direction = keyof typeof DIRECTIONS;
export type Point = Readonly<{ x: number; y: number }>;

export const BEACONS = ["1", "2", "3"] as const;
type Beacon = (typeof BEACONS)[number];
type Marker = Beacon | "S" | "E";

type FieldMap = {
  name: string;
  par: number;
  heading: Direction;
  rows: readonly string[];
};

export const MAPS = [
  {
    name: "Cutbank",
    par: 46,
    heading: "east",
    rows: [
      "S.E#...#..1",
      ".#.#.#.#.#.",
      ".#...#...#.",
      ".###.###.#.",
      "...#2..#...",
      "##.#.#.###.",
      "3....#.....",
    ],
  },
  {
    name: "Stone Weir",
    par: 63,
    heading: "west",
    rows: [
      "1...#....S#",
      "###.#.##.##",
      "....#...2..",
      ".######.##.",
      "...#....#..",
      "##.#.####.#",
      "E....#3....",
    ],
  },
  {
    name: "High Traverse",
    par: 34,
    heading: "east",
    rows: [
      "...#...#..E",
      ".#.#.#.#.##",
      ".#...#.....",
      ".###2####.#",
      "..1#....#.#",
      "#..###..#.#",
      "S....#3....",
    ],
  },
] as const satisfies readonly FieldMap[];

type Phase = "ready" | "playing" | "complete";
type Notice = "ready" | "moving" | "wall" | "locked" | "lit" | "unlocked" | "complete";

export type Survey = Readonly<{
  mapIndex: number;
  phase: Phase;
  point: Point;
  heading: Direction;
  lit: readonly Beacon[];
  moves: number;
  notice: Notice;
}>;

type Action =
  | { type: "start" | "restart" | "next" }
  | { type: "move"; direction: Direction };

export function getMap(index: number): FieldMap {
  return MAPS[index] ?? MAPS[0];
}

export function findMarker(map: FieldMap, marker: Marker): Point {
  const y = map.rows.findIndex((row) => row.includes(marker));
  return { x: map.rows[y]?.indexOf(marker) ?? -1, y };
}

export function coordinate({ x, y }: Point): string {
  return `${String.fromCharCode(65 + x)}${y + 1}`;
}

export function isExitOpen(survey: Survey): boolean {
  return survey.lit.length === BEACONS.length;
}

function moveTarget(survey: Survey, direction: Direction) {
  const { dx, dy } = DIRECTIONS[direction];
  const point = { x: survey.point.x + dx, y: survey.point.y + dy };
  const cell = getMap(survey.mapIndex).rows[point.y]?.[point.x];
  if (!cell || cell === "#") return { blocked: "wall" } as const;
  if (cell === "E" && !isExitOpen(survey)) return { blocked: "locked" } as const;
  return { point, cell };
}

export function openDirections(survey: Survey): Direction[] {
  return (Object.keys(DIRECTIONS) as Direction[]).filter(
    (direction) => !("blocked" in moveTarget(survey, direction)),
  );
}

export function createSurvey(mapIndex = 0, phase: "ready" | "playing" = "ready"): Survey {
  const map = getMap(mapIndex);
  return {
    mapIndex,
    phase,
    point: findMarker(map, "S"),
    heading: map.heading,
    lit: [],
    moves: 0,
    notice: phase === "ready" ? "ready" : "moving",
  };
}

export function updateSurvey(survey: Survey, action: Action): Survey {
  if (action.type === "start" && survey.phase === "ready") {
    return { ...survey, phase: "playing", notice: "moving" };
  }
  if (action.type === "restart") return createSurvey(survey.mapIndex, "playing");
  if (action.type === "next" && survey.phase === "complete") {
    return createSurvey((survey.mapIndex + 1) % MAPS.length, "playing");
  }
  if (action.type !== "move" || survey.phase !== "playing") return survey;

  const target = moveTarget(survey, action.direction);
  if ("blocked" in target) {
    return survey.notice === target.blocked ? survey : { ...survey, notice: target.blocked };
  }

  const beacon = BEACONS.find((marker) => marker === target.cell);
  const newlyLit = beacon !== undefined && !survey.lit.includes(beacon);
  const lit = newlyLit ? [...survey.lit, beacon] : survey.lit;
  const complete = target.cell === "E";
  let notice: Notice = "moving";
  if (complete) notice = "complete";
  else if (newlyLit) notice = lit.length === BEACONS.length ? "unlocked" : "lit";

  return {
    ...survey,
    phase: complete ? "complete" : "playing",
    point: target.point,
    heading: action.direction,
    lit,
    moves: survey.moves + 1,
    notice,
  };
}
