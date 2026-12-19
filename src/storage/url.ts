import { isValidSeed } from "../domain/seed";
import { type Difficulty, isDifficulty } from "../domain/types";

const MAX_QUERY_LENGTH = 256;

export interface GameQuery {
  readonly seed: string;
  readonly difficulty: Difficulty;
}

export function parseGameQuery(search: string): GameQuery | null {
  if (search.length > MAX_QUERY_LENGTH) {
    return null;
  }
  let parameters: URLSearchParams;
  try {
    parameters = new URLSearchParams(search);
  } catch {
    return null;
  }
  const seed = parameters.get("seed");
  const difficulty = parameters.get("d");
  if (!isValidSeed(seed) || !isDifficulty(difficulty)) {
    return null;
  }
  return { seed, difficulty };
}

export function buildGameQuery(seed: string, difficulty: Difficulty): string {
  const parameters = new URLSearchParams();
  parameters.set("seed", seed);
  parameters.set("d", difficulty);
  return `?${parameters.toString()}`;
}
