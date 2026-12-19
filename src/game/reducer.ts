import { CELL_COUNT, findConflicts, isValidSolution, PEERS } from "../domain/board";
import type { CellValue, Digit, Puzzle } from "../domain/types";
import type { CellSnapshot, GameAction, GameState } from "./types";

export const MAX_HISTORY = 200;
const NOTE_MASK = 0x3fe;

function snapshot(state: GameState): CellSnapshot {
  return { values: state.values, notes: state.notes, mistakes: state.mistakes };
}

function pushHistory(state: GameState, next: Partial<GameState>): GameState {
  return {
    ...state,
    ...next,
    history: [...state.history, snapshot(state)].slice(-MAX_HISTORY),
    future: [],
  };
}

function isWon(values: readonly CellValue[], solution: readonly CellValue[]): boolean {
  return values.every((value, index) => value === solution[index]);
}

function cleanPeerNotes(notes: readonly number[], index: number, digit: Digit): readonly number[] {
  const bit = 1 << digit;
  const peers = new Set(PEERS[index] ?? []);
  return notes.map((mask, cell) => (cell === index ? 0 : peers.has(cell) ? mask & ~bit : mask));
}

export function createGame(puzzle: Puzzle): GameState {
  const givens = puzzle.givens.slice();
  const solution = puzzle.solution.slice();
  const solved = isValidSolution(solution);
  if (givens.length !== CELL_COUNT || solution.length !== CELL_COUNT || !solved) {
    throw new Error("Invalid puzzle");
  }
  for (let index = 0; index < CELL_COUNT; index++) {
    const given = givens[index] ?? 0;
    if (given !== 0 && given !== solution[index]) {
      throw new Error("Invalid puzzle");
    }
  }
  return {
    seed: puzzle.seed,
    difficulty: puzzle.difficulty,
    givens,
    solution,
    values: givens.slice(),
    notes: new Array<number>(CELL_COUNT).fill(0),
    selected: null,
    notesMode: false,
    status: "playing",
    elapsedMs: 0,
    mistakes: 0,
    history: [],
    future: [],
  };
}

function inputDigit(state: GameState, digit: Digit, autoCleanNotes: boolean): GameState {
  const index = state.selected;
  if (index === null || state.status !== "playing") {
    return state;
  }
  if ((state.givens[index] ?? 0) !== 0) {
    return state;
  }
  const bit = 1 << digit;
  if (state.notesMode) {
    if ((state.values[index] ?? 0) !== 0) {
      return state;
    }
    const current = (state.notes[index] ?? 0) & NOTE_MASK;
    const nextMask = current ^ bit;
    const notes = state.notes.map((mask, cell) => (cell === index ? nextMask : mask));
    return pushHistory(state, { notes });
  }
  if (state.values[index] === digit) {
    return state;
  }
  const values = state.values.map((value, cell) => (cell === index ? digit : value));
  const notes = autoCleanNotes
    ? cleanPeerNotes(state.notes, index, digit)
    : state.notes.map((mask, cell) => (cell === index ? 0 : mask));
  const mistakes = digit === state.solution[index] ? state.mistakes : state.mistakes + 1;
  const status = isWon(values, state.solution) ? "won" : state.status;
  return pushHistory(state, { values, notes, mistakes, status });
}

function erase(state: GameState): GameState {
  const index = state.selected;
  if (index === null || state.status !== "playing" || (state.givens[index] ?? 0) !== 0) {
    return state;
  }
  if ((state.values[index] ?? 0) !== 0) {
    const values = state.values.map((value, cell) => (cell === index ? 0 : value));
    return pushHistory(state, { values });
  }
  if ((state.notes[index] ?? 0) !== 0) {
    const notes = state.notes.map((mask, cell) => (cell === index ? 0 : mask));
    return pushHistory(state, { notes });
  }
  return state;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "select": {
      if (action.index === null) {
        return { ...state, selected: null };
      }
      if (!Number.isInteger(action.index) || action.index < 0 || action.index >= CELL_COUNT) {
        return state;
      }
      return { ...state, selected: action.index };
    }
    case "setNotesMode":
      return { ...state, notesMode: action.enabled };
    case "inputDigit":
      return inputDigit(state, action.digit, action.autoCleanNotes);
    case "erase":
      return erase(state);
    case "undo": {
      const entry = state.history[state.history.length - 1];
      if (!entry || state.status === "won") {
        return state;
      }
      return {
        ...state,
        values: entry.values,
        notes: entry.notes,
        mistakes: entry.mistakes,
        history: state.history.slice(0, -1),
        future: [snapshot(state), ...state.future].slice(0, MAX_HISTORY),
      };
    }
    case "redo": {
      const entry = state.future[0];
      if (!entry || state.status === "won") {
        return state;
      }
      return {
        ...state,
        values: entry.values,
        notes: entry.notes,
        mistakes: entry.mistakes,
        history: [...state.history, snapshot(state)].slice(-MAX_HISTORY),
        future: state.future.slice(1),
      };
    }
    case "tick": {
      if (state.status !== "playing" || !Number.isFinite(action.deltaMs) || action.deltaMs <= 0) {
        return state;
      }
      return { ...state, elapsedMs: state.elapsedMs + action.deltaMs };
    }
    case "togglePause": {
      if (state.status === "won") {
        return state;
      }
      return { ...state, status: state.status === "paused" ? "playing" : "paused" };
    }
    case "newGame": {
      return createGame({
        seed: action.seed,
        difficulty: action.difficulty,
        givens: action.givens as CellValue[],
        solution: action.solution as CellValue[],
      });
    }
    default:
      return state;
  }
}

export function conflictsOf(state: GameState): Set<number> {
  return findConflicts(state.values);
}

export { NOTE_MASK };
