import { describe, expect, it } from "vitest";
import {
  BEACONS, coordinate, createSurvey, findMarker, isExitOpen, MAPS, openDirections, updateSurvey,
} from "./wayfinder-game";
import type { Direction, Survey } from "./wayfinder-game";

const STEPS: Record<string, Direction> = {
  N: "north", E: "east", S: "south", W: "west",
};
const SOLUTIONS = [
  "SSSSEESSWWEEEENNNNNNEESSEENNEEWWSSWWNNWWSSWWNN",
  "WSSEESSWSSWWWEEENNENNWWWSSWWWSSWWNNWWNNEEENNWWWEEESSWWWSSEESSWW",
  "ENNEWWNNNNEESSEESSEESSEEENNNNWNNEE",
] as const;

function walk(survey: Survey, path: string): Survey {
  for (const step of path) {
    const direction = STEPS[step];
    if (!direction) throw new Error(`Unknown step: ${step}`);
    survey = updateSurvey(survey, { type: "move", direction });
  }
  return survey;
}

describe("Wayfinder survey", () => {
  it("starts only on request and moves one cardinal cell per legal step", () => {
    const ready = createSurvey();
    expect(walk(ready, "E")).toBe(ready);

    const playing = updateSurvey(ready, { type: "start" });
    expect(openDirections(playing)).toEqual(["east", "south"]);
    expect(walk(playing, "E")).toMatchObject({
      point: { x: 1, y: 0 }, heading: "east", phase: "playing", moves: 1,
    });
    expect(ready).toMatchObject({ point: { x: 0, y: 0 }, phase: "ready", moves: 0 });
  });

  it("leaves position, heading and moves unchanged on a boundary or wall", () => {
    const start = createSurvey(0, "playing");
    expect(walk(start, "N")).toEqual({ ...start, notice: "wall" });
    expect(walk(start, "W")).toEqual({ ...start, notice: "wall" });
    const east = walk(start, "E");
    expect(walk(east, "S")).toEqual({ ...east, notice: "wall" });
    expect(openDirections(east)).toEqual(["west"]);
  });

  it("checks the exit with zero and two beacons and opens it on the third", () => {
    const start = createSurvey(0, "playing");
    const firstApproach = walk(start, "E");
    expect(walk(firstApproach, "E")).toEqual({ ...firstApproach, notice: "locked" });

    const two = walk(start, "SSSSEESSWWEEEENN");
    expect(two.lit).toEqual(["3", "2"]);
    const secondApproach = walk(two, "NNWWN");
    expect(secondApproach.point).toEqual({ x: 2, y: 1 });
    expect(walk(secondApproach, "N")).toEqual({ ...secondApproach, notice: "locked" });
    expect(isExitOpen(two)).toBe(false);

    const third = walk(start, "SSSSEESSWWEEEENNNNNNEESSEENNEE");
    expect(third.lit).toEqual(["3", "2", "1"]);
    expect(third.notice).toBe("unlocked");
    expect(third.phase).toBe("playing");
    expect(isExitOpen(third)).toBe(true);
  });

  it("counts a beacon only once, and restores the selected map on restart", () => {
    const start = createSurvey(0, "playing");
    const lit = walk(start, "SSSSEESSWW");
    expect(lit).toMatchObject({ lit: ["3"], moves: 10, notice: "lit" });
    const revisited = walk(lit, "EW");
    expect(revisited).toMatchObject({ lit: ["3"], moves: 12, notice: "moving" });
    expect(updateSurvey(revisited, { type: "restart" })).toEqual(start);
    expect(updateSurvey(revisited, { type: "next" })).toBe(revisited);
  });

  it.each(MAPS.map((map, index) => [map, index] as const))(
    "connects all necessary points and finishes the known solution for $name",
    (map, index) => {
      const cells = map.rows.join("");
      expect(map.rows).toHaveLength(7);
      expect(map.rows.every((row) => /^[.#SE123]{11}$/.test(row))).toBe(true);
      for (const marker of ["S", ...BEACONS, "E"]) {
        expect(cells.split(marker)).toHaveLength(2);
      }

      const initial = findMarker(map, "S");
      const visited = new Set<string>();
      const pending = [initial];
      const exit = findMarker(map, "E");
      while (pending.length > 0) {
        const point = pending.pop();
        if (!point || visited.has(coordinate(point))) continue;
        const cell = map.rows[point.y]?.[point.x];
        if (!cell || cell === "#" || cell === "E") continue;
        visited.add(coordinate(point));
        const { x, y } = point;
        pending.push({ x: x - 1, y }, { x: x + 1, y }, { x, y: y - 1 }, { x, y: y + 1 });
      }
      expect(visited.size).toBe(cells.replaceAll("#", "").length - 1);
      expect(BEACONS.every((marker) => visited.has(coordinate(findMarker(map, marker))))).toBe(true);
      expect([
        { x: exit.x - 1, y: exit.y },
        { x: exit.x + 1, y: exit.y },
        { x: exit.x, y: exit.y - 1 },
        { x: exit.x, y: exit.y + 1 },
      ].some((point) => visited.has(coordinate(point)))).toBe(true);

      const start = createSurvey(index, "playing");
      const path = SOLUTIONS[index] ?? "";
      const finished = walk(start, path);
      expect(finished).toMatchObject({
        phase: "complete", moves: path.length, point: exit, notice: "complete",
      });
      expect(walk(finished, "EWNS")).toBe(finished);
      expect(updateSurvey(finished, { type: "restart" })).toEqual(start);
      expect(updateSurvey(finished, { type: "next" })).toEqual(
        createSurvey((index + 1) % MAPS.length, "playing"),
      );
    },
  );
});
