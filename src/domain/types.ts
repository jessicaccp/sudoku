export type Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type CellValue = 0 | Digit;

export type Grid = readonly CellValue[];

export const DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

export function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === "string" && DIFFICULTIES.some((entry) => entry === value);
}

export interface Puzzle {
  readonly seed: string;
  readonly difficulty: Difficulty;
  readonly givens: Grid;
  readonly solution: Grid;
}
