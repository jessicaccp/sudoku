export type Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type CellValue = 0 | Digit;

export type Grid = readonly CellValue[];

export type Difficulty = "easy" | "medium" | "hard" | "expert";

export interface Puzzle {
  readonly seed: string;
  readonly difficulty: Difficulty;
  readonly givens: Grid;
  readonly solution: Grid;
}
