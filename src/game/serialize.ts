import { CELL_COUNT, DIGIT_MASK, isValidSolution } from "../domain/board";
import { DIFFICULTIES } from "../domain/generator";
import type { CellValue, Difficulty } from "../domain/types";
import { createGame, MAX_HISTORY } from "./reducer";
import type { CellSnapshot, GameState, GameStatus } from "./types";

const SAVE_VERSION = 1;
const STATUSES: readonly GameStatus[] = ["playing", "paused", "won"];

interface SavedSnapshot {
  values: number[];
  notes: number[];
  mistakes: number;
}

interface SavedGame {
  v: number;
  seed: string;
  difficulty: Difficulty;
  givens: number[];
  solution: number[];
  values: number[];
  notes: number[];
  selected: number | null;
  notesMode: boolean;
  status: GameStatus;
  elapsedMs: number;
  mistakes: number;
  history: SavedSnapshot[];
  future: SavedSnapshot[];
}

function isDigit(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 9;
}

function isCellArray(value: unknown, length = CELL_COUNT): value is number[] {
  return Array.isArray(value) && value.length === length && value.every(isDigit);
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
  values: readonly number[],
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
  if (!isCellArray(entry.values) || !isNotesArray(entry.notes)) {
    return null;
  }
  if (!isValidBoardState(entry.values, entry.notes, givens)) {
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
    values: entry.values as CellValue[],
    notes: entry.notes,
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
    history: state.history.map((entry) => ({
      values: entry.values.slice(),
      notes: entry.notes.slice(),
      mistakes: entry.mistakes,
    })),
    future: state.future.map((entry) => ({
      values: entry.values.slice(),
      notes: entry.notes.slice(),
      mistakes: entry.mistakes,
    })),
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
  if (typeof saved.seed !== "string" || !DIFFICULTIES.includes(saved.difficulty as Difficulty)) {
    return null;
  }
  const difficulty = saved.difficulty as Difficulty;
  if (!isCellArray(saved.solution) || !isValidSolution(saved.solution as CellValue[])) {
    return null;
  }
  if (!isCellArray(saved.givens) || !isCellArray(saved.values)) {
    return null;
  }
  const givens = saved.givens as CellValue[];
  const values = saved.values as CellValue[];
  const solution = saved.solution as CellValue[];
  for (let index = 0; index < CELL_COUNT; index++) {
    const given = givens[index] ?? 0;
    if (given !== 0 && given !== solution[index]) {
      return null;
    }
  }
  if (!isNotesArray(saved.notes)) {
    return null;
  }
  const notes = saved.notes;
  if (!isValidBoardState(values, notes, givens)) {
    return null;
  }
  if (
    saved.selected !== null &&
    (typeof saved.selected !== "number" ||
      !Number.isInteger(saved.selected) ||
      saved.selected < 0 ||
      saved.selected >= CELL_COUNT)
  ) {
    return null;
  }
  if (typeof saved.notesMode !== "boolean") {
    return null;
  }
  if (!STATUSES.includes(saved.status as GameStatus)) {
    return null;
  }
  if (
    typeof saved.elapsedMs !== "number" ||
    !Number.isFinite(saved.elapsedMs) ||
    saved.elapsedMs < 0 ||
    saved.elapsedMs > Number.MAX_SAFE_INTEGER
  ) {
    return null;
  }
  if (
    typeof saved.mistakes !== "number" ||
    !Number.isInteger(saved.mistakes) ||
    saved.mistakes < 0
  ) {
    return null;
  }
  const history = parseHistory(saved.history, givens);
  const future = parseHistory(saved.future, givens);
  if (!history || !future) {
    return null;
  }
  const base = createGame({ seed: saved.seed, difficulty, givens, solution });
  return {
    ...base,
    values,
    notes,
    selected: saved.selected as number | null,
    notesMode: saved.notesMode,
    status: saved.status as GameStatus,
    elapsedMs: saved.elapsedMs,
    mistakes: saved.mistakes,
    history,
    future,
  };
}
