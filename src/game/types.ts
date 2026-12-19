import type { CellValue, Difficulty, Digit } from "../domain/types";

export type GameStatus = "playing" | "paused" | "won";

export interface CellSnapshot {
  readonly values: readonly CellValue[];
  readonly notes: readonly number[];
  readonly mistakes: number;
}

export interface GameState {
  readonly seed: string;
  readonly difficulty: Difficulty;
  readonly givens: readonly CellValue[];
  readonly solution: readonly CellValue[];
  readonly values: readonly CellValue[];
  readonly notes: readonly number[];
  readonly selected: number | null;
  readonly notesMode: boolean;
  readonly status: GameStatus;
  readonly elapsedMs: number;
  readonly mistakes: number;
  readonly history: readonly CellSnapshot[];
  readonly future: readonly CellSnapshot[];
}

export type GameAction =
  | { type: "select"; index: number | null }
  | { type: "setNotesMode"; enabled: boolean }
  | { type: "inputDigit"; digit: Digit; autoCleanNotes: boolean }
  | { type: "erase" }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "tick"; deltaMs: number }
  | { type: "togglePause" }
  | {
      type: "newGame";
      seed: string;
      difficulty: Difficulty;
      givens: readonly CellValue[];
      solution: readonly CellValue[];
    };
