import {
  areGivensConsistent,
  CELL_COUNT,
  DIGIT_MASK,
  digitBit,
  findConflicts,
  isCellIndex,
  isValidSolution,
  PEERS,
} from "../domain/board";
import type { CellValue, Digit, Puzzle } from "../domain/types";
import type { CellSnapshot, GameAction, GameState } from "./types";

export const MAX_HISTORY = 200;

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

function replaceAt<T>(items: readonly T[], index: number, value: T): T[] {
  return items.map((item, cell) => (cell === index ? value : item));
}

function cleanPeerNotes(notes: readonly number[], index: number, digit: Digit): readonly number[] {
  const bit = digitBit(digit);
  const peers = new Set(PEERS[index] ?? []);
  return notes.map((mask, cell) => (cell === index ? 0 : peers.has(cell) ? mask & ~bit : mask));
}

export function createGame(puzzle: Puzzle): GameState {
  const givens = puzzle.givens.slice();
  const solution = puzzle.solution.slice();
  if (!isValidSolution(solution) || !areGivensConsistent(givens, solution)) {
    throw new Error("Invalid puzzle");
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
  const bit = digitBit(digit);
  if (state.notesMode) {
    if ((state.values[index] ?? 0) !== 0) {
      return state;
    }
    const current = (state.notes[index] ?? 0) & DIGIT_MASK;
    const nextMask = current ^ bit;
    const notes = replaceAt(state.notes, index, nextMask);
    return pushHistory(state, { notes });
  }
  if (state.values[index] === digit) {
    return state;
  }
  const values = replaceAt(state.values, index, digit);
  const notes = autoCleanNotes
    ? cleanPeerNotes(state.notes, index, digit)
    : replaceAt(state.notes, index, 0);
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
    return pushHistory(state, { values: replaceAt(state.values, index, 0) });
  }
  if ((state.notes[index] ?? 0) !== 0) {
    return pushHistory(state, { notes: replaceAt(state.notes, index, 0) });
  }
  return state;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "select": {
      if (action.index === null) {
        return { ...state, selected: null };
      }
      if (!isCellIndex(action.index)) {
        return state;
      }
      return { ...state, selected: action.index };
    }
    case "setNotesMode":
      if (state.status !== "playing") {
        return state;
      }
      return { ...state, notesMode: action.enabled };
    case "inputDigit":
      return inputDigit(state, action.digit, action.autoCleanNotes);
    case "erase":
      return erase(state);
    case "undo": {
      const entry = state.history[state.history.length - 1];
      if (!entry || state.status !== "playing") {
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
      if (!entry || state.status !== "playing") {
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
    case "pause": {
      if (state.status !== "playing") {
        return state;
      }
      return { ...state, status: "paused" };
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
        givens: action.givens,
        solution: action.solution,
      });
    }
    default:
      return state;
  }
}

export function conflictsOf(state: GameState): Set<number> {
  return findConflicts(state.values);
}
