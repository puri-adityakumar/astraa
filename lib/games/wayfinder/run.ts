import { MAX_MOVES } from "../leaderboard";
import { createSurvey, getMap, MAPS, updateSurvey } from "./wayfinder-game";
import type { Direction, Survey } from "./wayfinder-game";

export const STEPS = {
  N: "north",
  E: "east",
  S: "south",
  W: "west",
} as const satisfies Record<string, Direction>;

export function surveyScore(survey: Survey): number {
  const { par } = getMap(survey.mapIndex);
  const goals = survey.lit.length + Number(survey.phase === "complete");
  if (!goals) return 0;
  return Math.max(1, Math.round(250 * goals * par / Math.max(par, survey.moves)));
}

export function verifyRun(_seed: number, moves: string, elapsed: number): number | null {
  if (!Number.isFinite(elapsed) || elapsed < 0 || moves.length > MAX_MOVES) return null;
  const index = MAPS.findIndex((_, i) => String(i) === moves[0]);
  if (index === -1) return null;
  let survey = createSurvey(index, "playing");
  for (let i = 1; i < moves.length; i++) {
    const direction = STEPS[moves[i] as keyof typeof STEPS];
    if (!direction) return null;
    const next = updateSurvey(survey, { type: "move", direction });
    if (next.moves === survey.moves) return null;
    survey = next;
  }
  return survey.phase === "complete" ? surveyScore(survey) : null;
}
