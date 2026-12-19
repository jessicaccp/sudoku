import {
  areGivensConsistent,
  CELL_COUNT,
  DIGIT_MASK,
  isCellIndex,
  isGrid,
  isValidSolution,
} from "../domain/board";
import { isValidSeed } from "../domain/seed";
import { type CellValue, type Difficulty, isDifficulty } from "../domain/types";
import { createGame, MAX_HISTORY } from "./reducer";
import { type CellSnapshot, type GameState, type GameStatus, isGameStatus } from "./types";

const SAVE_VERSION = 1;

interface SavedSnapshot {
  values: CellValue[];
  notes: number[];
  mistakes: number;
}

interface SavedGame {
  v: number;
  seed: string;
  difficulty: Difficulty;
  givens: CellValue[];
  solution: CellValue[];
  values: CellValue[];
  notes: number[];
  selected: number | null;
  notesMode: boolean;
  status: GameStatus;
  elapsedMs: number;
  mistakes: number;
  history: SavedSnapshot[];
  future: SavedSnapshot[];
}

function isNotesArray(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === CELL_COUNT &&
    value.every(
      (mask) =>
        typeof mask === "number" &&
        Number.isInteger(mask) &&
        mask >= 0 &&
        (mask & ~DIGIT_MASK) === 0,
    )
  );
}

function isValidBoardState(
  values: readonly CellValue[],
  notes: readonly number[],
  givens: readonly CellValue[],
): boolean {
  for (let index = 0; index < CELL_COUNT; index++) {
    const given = givens[index] ?? 0;
    const value = values[index] ?? 0;
    if (given !== 0 && value !== given) {
      return false;
    }
    if (value !== 0 && (notes[index] ?? 0) !== 0) {
      return false;
    }
  }
  return true;
}

function parseSnapshot(raw: unknown, givens: readonly CellValue[]): CellSnapshot | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const entry = raw as Record<string, unknown>;
  const values = entry.values;
  const notes = entry.notes;
  if (!isGrid(values) || !isNotesArray(notes)) {
    return null;
  }
  if (!isValidBoardState(values, notes, givens)) {
    return null;
  }
  if (
    typeof entry.mistakes !== "number" ||
    !Number.isInteger(entry.mistakes) ||
    entry.mistakes < 0
  ) {
    return null;
  }
  return {
    values,
    notes,
    mistakes: entry.mistakes,
  };
}

function parseHistory(raw: unknown, givens: readonly CellValue[]): CellSnapshot[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_HISTORY) {
    return null;
  }
  const snapshots: CellSnapshot[] = [];
  for (const item of raw) {
    const snapshot = parseSnapshot(item, givens);
    if (!snapshot) {
      return null;
    }
    snapshots.push(snapshot);
  }
  return snapshots;
}

function serializeSnapshot(entry: CellSnapshot): SavedSnapshot {
  return {
    values: entry.values.slice(),
    notes: entry.notes.slice(),
    mistakes: entry.mistakes,
  };
}

export function serializeGame(state: GameState): string {
  const saved: SavedGame = {
    v: SAVE_VERSION,
    seed: state.seed,
    difficulty: state.difficulty,
    givens: state.givens.slice(),
    solution: state.solution.slice(),
    values: state.values.slice(),
    notes: state.notes.slice(),
    selected: state.selected,
    notesMode: state.notesMode,
    status: state.status,
    elapsedMs: state.elapsedMs,
    mistakes: state.mistakes,
    history: state.history.map(serializeSnapshot),
    future: state.future.map(serializeSnapshot),
  };
  return JSON.stringify(saved);
}

export function deserializeGame(raw: string | null): GameState | null {
  if (!raw) {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) {
    return null;
  }
  const saved = parsed as Record<string, unknown>;
  if (saved.v !== SAVE_VERSION) {
    return null;
  }
  const seed = saved.seed;
  const difficulty = saved.difficulty;
  if (!isValidSeed(seed) || !isDifficulty(difficulty)) {
    return null;
  }
  const solution = saved.solution;
  const givens = saved.givens;
  const values = saved.values;
  if (!isGrid(solution) || !isValidSolution(solution)) {
    return null;
  }
  if (!isGrid(givens) || !isGrid(values)) {
    return null;
  }
  if (!areGivensConsistent(givens, solution)) {
    return null;
  }
  const notes = saved.notes;
  if (!isNotesArray(notes)) {
    return null;
  }
  if (!isValidBoardState(values, notes, givens)) {
    return null;
  }
  let selected: number | null = null;
  if (saved.selected !== null) {
    if (!isCellIndex(saved.selected)) {
      return null;
    }
    selected = saved.selected;
  }
  const notesMode = saved.notesMode;
  if (typeof notesMode !== "boolean") {
    return null;
  }
  const status = saved.status;
  if (!isGameStatus(status)) {
    return null;
  }
  const elapsedMs = saved.elapsedMs;
  if (
    typeof elapsedMs !== "number" ||
    !Number.isFinite(elapsedMs) ||
    elapsedMs < 0 ||
    elapsedMs > Number.MAX_SAFE_INTEGER
  ) {
    return null;
  }
  const mistakes = saved.mistakes;
  if (typeof mistakes !== "number" || !Number.isInteger(mistakes) || mistakes < 0) {
    return null;
  }
  const history = parseHistory(saved.history, givens);
  const future = parseHistory(saved.future, givens);
  if (!history || !future) {
    return null;
  }
  const base = createGame({ seed, difficulty, givens, solution });
  return {
    ...base,
    values,
    notes,
    selected,
    notesMode,
    status,
    elapsedMs,
    mistakes,
    history,
    future,
  };
}
