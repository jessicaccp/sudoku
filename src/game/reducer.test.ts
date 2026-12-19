import { describe, expect, it } from "vitest";
import { CELL_COUNT, digitBit, findConflicts, PEERS } from "../domain/board";
import { generate } from "../domain/generator";
import type { CellValue, Digit } from "../domain/types";
import { conflictsOf, createGame, gameReducer } from "./reducer";
import type { GameState } from "./types";

const puzzle = generate("reducer-fixture", "easy");

function start(): GameState {
  return createGame(puzzle);
}

function firstEmpty(
  state: GameState,
  predicate: (solutionDigit: CellValue) => boolean = () => true,
): number {
  const index = state.givens.findIndex(
    (given, cell) => given === 0 && predicate(state.solution[cell] ?? 0),
  );
  if (index < 0) {
    throw new Error("No matching empty cell");
  }
  return index;
}

function emptyCellsForDigit(state: GameState, digit: Digit): number[] {
  return state.givens
    .map((given, cell) => ({ given, cell, solution: state.solution[cell] ?? 0 }))
    .filter(({ given, solution }) => given === 0 && solution === digit)
    .map(({ cell }) => cell);
}

function wrongDigit(state: GameState, index: number): Digit {
  const correct = state.solution[index] ?? 1;
  for (let digit = 1; digit <= 9; digit++) {
    if (digit !== correct) {
      return digit as Digit;
    }
  }
  throw new Error("No wrong digit");
}

describe("createGame", () => {
  it("starts from the givens with empty notes and a running timer", () => {
    const state = start();
    expect(state.status).toBe("playing");
    expect(state.values).toEqual(state.givens);
    expect(state.notes).toHaveLength(CELL_COUNT);
    expect(state.notes.every((mask) => mask === 0)).toBe(true);
    expect(state.elapsedMs).toBe(0);
    expect(state.mistakes).toBe(0);
    expect(state.history).toEqual([]);
    expect(state.future).toEqual([]);
    expect(state.notesMode).toBe(false);
    expect(state.selected).toBeNull();
  });
});

describe("gameReducer: placement", () => {
  it("places a correct digit and records a conflict-free state", () => {
    const state = start();
    const index = firstEmpty(state);
    const digit = state.solution[index] as Digit;
    const next = gameReducer(gameReducer(state, { type: "select", index }), {
      type: "inputDigit",
      digit,
      autoCleanNotes: true,
    });
    expect(next.values[index]).toBe(digit);
    expect(next.mistakes).toBe(0);
    expect(next.history).toHaveLength(1);
    expect(conflictsOf(next).size).toBe(0);
  });

  it("increments mistakes on a wrong digit and flags the conflict when peers share it", () => {
    let state = start();
    const index = firstEmpty(state);
    const wrong = wrongDigit(state, index);
    const peerWithDigit = (PEERS[index] ?? []).find((peer) => state.values[peer] === wrong);
    state = gameReducer(gameReducer(state, { type: "select", index }), {
      type: "inputDigit",
      digit: wrong,
      autoCleanNotes: true,
    });
    expect(state.mistakes).toBe(1);
    if (peerWithDigit !== undefined) {
      expect(state.values[index]).toBe(wrong);
      expect(findConflicts(state.values).has(index)).toBe(true);
      expect(conflictsOf(state).has(peerWithDigit)).toBe(true);
    }
  });

  it("ignores placement on a given cell and when no cell is selected", () => {
    const state = start();
    const givenIndex = state.givens.findIndex((given) => given !== 0);
    expect(givenIndex).toBeGreaterThanOrEqual(0);
    const givenDigit = state.givens[givenIndex] as Digit;
    const selectedGiven = gameReducer(state, { type: "select", index: givenIndex });
    const onGiven = gameReducer(selectedGiven, {
      type: "inputDigit",
      digit: givenDigit,
      autoCleanNotes: true,
    });
    expect(onGiven).toBe(selectedGiven);
    const noSelection = gameReducer(state, { type: "inputDigit", digit: 1, autoCleanNotes: true });
    expect(noSelection).toBe(state);
  });

  it("is a no-op when placing the digit already in the cell", () => {
    let state = start();
    const index = firstEmpty(state);
    const digit = state.solution[index] as Digit;
    state = gameReducer(gameReducer(state, { type: "select", index }), {
      type: "inputDigit",
      digit,
      autoCleanNotes: true,
    });
    const again = gameReducer(state, { type: "inputDigit", digit, autoCleanNotes: true });
    expect(again).toBe(state);
  });

  it("marks the game won when every cell matches the solution", () => {
    let state = start();
    for (let index = 0; index < CELL_COUNT; index++) {
      if ((state.givens[index] ?? 0) !== 0) {
        continue;
      }
      state = gameReducer(gameReducer(state, { type: "select", index }), {
        type: "inputDigit",
        digit: state.solution[index] as Digit,
        autoCleanNotes: true,
      });
      if (index < CELL_COUNT - 1) {
        expect(state.status).toBe("playing");
      }
    }
    expect(state.status).toBe("won");
    expect(state.values).toEqual(state.solution);
    expect(gameReducer(state, { type: "tick", deltaMs: 500 })).toBe(state);
    expect(gameReducer(state, { type: "togglePause" })).toBe(state);
  });
});

describe("gameReducer: notes", () => {
  it("toggles note bits in notes mode and refuses notes on filled cells", () => {
    let state = start();
    const index = firstEmpty(state);
    state = gameReducer(state, { type: "select", index });
    state = gameReducer(state, { type: "setNotesMode", enabled: true });
    state = gameReducer(state, { type: "inputDigit", digit: 3, autoCleanNotes: true });
    const first = state.notes[index] ?? 0;
    expect(first & digitBit(3)).toBeTruthy();
    expect(state.values[index]).toBe(0);
    state = gameReducer(state, { type: "inputDigit", digit: 3, autoCleanNotes: true });
    expect((state.notes[index] ?? 0) & digitBit(3)).toBe(0);
    state = gameReducer(state, { type: "inputDigit", digit: 5, autoCleanNotes: true });
    expect((state.notes[index] ?? 0) & digitBit(5)).toBeTruthy();
    const filled = gameReducer(state, { type: "setNotesMode", enabled: false });
    const withDigit = gameReducer(filled, {
      type: "inputDigit",
      digit: state.solution[index] as Digit,
      autoCleanNotes: true,
    });
    const notesOnFilled = gameReducer(
      gameReducer(withDigit, { type: "setNotesMode", enabled: true }),
      {
        type: "inputDigit",
        digit: 7,
        autoCleanNotes: true,
      },
    );
    expect(notesOnFilled.values[index]).toBe(state.solution[index]);
    expect(notesOnFilled.notes[index]).toBe(0);
  });

  it("clears the cell notes when a digit is placed", () => {
    let state = start();
    const index = firstEmpty(state);
    state = gameReducer(state, { type: "select", index });
    state = gameReducer(state, { type: "setNotesMode", enabled: true });
    state = gameReducer(state, { type: "inputDigit", digit: 2, autoCleanNotes: true });
    state = gameReducer(state, { type: "inputDigit", digit: 4, autoCleanNotes: true });
    expect(state.notes[index]).toBe(digitBit(2) | digitBit(4));
    state = gameReducer(gameReducer(state, { type: "setNotesMode", enabled: false }), {
      type: "inputDigit",
      digit: state.solution[index] as Digit,
      autoCleanNotes: true,
    });
    expect(state.notes[index]).toBe(0);
  });

  it("cleans peer notes of the placed digit when auto-clean is enabled", () => {
    let state = start();
    const first = firstEmpty(state);
    const peer = (PEERS[first] ?? []).find((cell) => (state.givens[cell] ?? 0) === 0);
    if (peer === undefined) {
      throw new Error("Fixture has no empty peer");
    }
    state = gameReducer(gameReducer(state, { type: "select", index: peer }), {
      type: "setNotesMode",
      enabled: true,
    });
    state = gameReducer(state, { type: "inputDigit", digit: 4, autoCleanNotes: true });
    expect((state.notes[peer] ?? 0) & digitBit(4)).toBeTruthy();
    state = gameReducer(gameReducer(state, { type: "select", index: first }), {
      type: "setNotesMode",
      enabled: false,
    });
    state = gameReducer(state, { type: "inputDigit", digit: 4, autoCleanNotes: true });
    expect((state.notes[peer] ?? 0) & digitBit(4)).toBe(0);
  });

  it("keeps peer notes when auto-clean is disabled", () => {
    let state = start();
    const cells = emptyCellsForDigit(state, 4);
    const first = cells[0];
    if (first === undefined) {
      throw new Error("Fixture missing digit");
    }
    const peer = (PEERS[first] ?? []).find(
      (cell) => (state.givens[cell] ?? 0) === 0 && (state.values[cell] ?? 0) === 0,
    );
    if (peer === undefined) {
      throw new Error("Fixture has no empty peer");
    }
    state = gameReducer(gameReducer(state, { type: "select", index: peer }), {
      type: "setNotesMode",
      enabled: true,
    });
    state = gameReducer(state, { type: "inputDigit", digit: 4, autoCleanNotes: false });
    state = gameReducer(gameReducer(state, { type: "setNotesMode", enabled: false }), {
      type: "select",
      index: first,
    });
    state = gameReducer(state, { type: "inputDigit", digit: 4, autoCleanNotes: false });
    expect((state.notes[peer] ?? 0) & digitBit(4)).toBeTruthy();
  });
});

describe("gameReducer: erase, undo and redo", () => {
  it("erases a value first, then notes, and ignores given cells", () => {
    let state = start();
    const index = firstEmpty(state);
    state = gameReducer(gameReducer(state, { type: "select", index }), {
      type: "inputDigit",
      digit: state.solution[index] as Digit,
      autoCleanNotes: true,
    });
    state = gameReducer(
      gameReducer(state, {
        type: "select",
        index: firstEmpty(state, (digit) => digit !== state.solution[index]),
      }),
      { type: "erase" },
    );
    const erased = gameReducer(gameReducer(state, { type: "select", index }), { type: "erase" });
    expect(erased.values[index]).toBe(0);
    state = gameReducer(gameReducer(state, { type: "select", index }), {
      type: "setNotesMode",
      enabled: true,
    });
    state = gameReducer(state, { type: "inputDigit", digit: 6, autoCleanNotes: true });
    state = gameReducer(gameReducer(state, { type: "setNotesMode", enabled: false }), {
      type: "erase",
    });
    expect(state.notes[index]).toBe(0);
    const givenIndex = state.givens.findIndex((given) => given !== 0);
    const onGiven = gameReducer(gameReducer(state, { type: "select", index: givenIndex }), {
      type: "erase",
    });
    expect(onGiven.values[givenIndex]).toBe(state.givens[givenIndex]);
  });

  it("undoes and redoes placements without touching timer or selection", () => {
    let state = start();
    const index = firstEmpty(state);
    const digit = state.solution[index] as Digit;
    state = gameReducer(state, { type: "select", index });
    const before = state;
    state = gameReducer(state, { type: "inputDigit", digit, autoCleanNotes: true });
    state = gameReducer(state, { type: "tick", deltaMs: 750 });
    const selected = firstEmpty(state, (solutionDigit) => solutionDigit !== digit);
    state = gameReducer(state, { type: "select", index: selected });
    const undone = gameReducer(state, { type: "undo" });
    expect(undone.values).toEqual(before.values);
    expect(undone.mistakes).toBe(before.mistakes);
    expect(undone.elapsedMs).toBe(750);
    expect(undone.selected).toBe(selected);
    expect(undone.future).toHaveLength(1);
    const redone = gameReducer(undone, { type: "redo" });
    expect(redone.values[index]).toBe(digit);
    expect(redone.history).toHaveLength(1);
    expect(redone.future).toEqual([]);
  });

  it("clears redo history on a new edit", () => {
    let state = start();
    const index = firstEmpty(state);
    state = gameReducer(gameReducer(state, { type: "select", index }), {
      type: "inputDigit",
      digit: state.solution[index] as Digit,
      autoCleanNotes: true,
    });
    state = gameReducer(state, { type: "undo" });
    expect(state.future).toHaveLength(1);
    const other = firstEmpty(state);
    state = gameReducer(gameReducer(state, { type: "select", index: other }), {
      type: "inputDigit",
      digit: state.solution[other] as Digit,
      autoCleanNotes: true,
    });
    expect(state.future).toEqual([]);
  });

  it("returns the same state when undo or redo has nothing to do", () => {
    const state = start();
    expect(gameReducer(state, { type: "undo" })).toBe(state);
    expect(gameReducer(state, { type: "redo" })).toBe(state);
  });
});

describe("gameReducer: timer and pause", () => {
  it("accumulates positive ticks while playing and ignores ticks while paused", () => {
    let state = start();
    state = gameReducer(state, { type: "tick", deltaMs: 1200 });
    expect(state.elapsedMs).toBe(1200);
    expect(gameReducer(state, { type: "tick", deltaMs: -5 })).toBe(state);
    state = gameReducer(state, { type: "togglePause" });
    expect(state.status).toBe("paused");
    expect(gameReducer(state, { type: "tick", deltaMs: 500 })).toBe(state);
    state = gameReducer(state, { type: "togglePause" });
    expect(state.status).toBe("playing");
    state = gameReducer(state, { type: "pause" });
    expect(state.status).toBe("paused");
    state = gameReducer(state, { type: "pause" });
    expect(state.status).toBe("paused");
    state = gameReducer(state, { type: "togglePause" });
    state = gameReducer(state, { type: "tick", deltaMs: 300 });
    expect(state.elapsedMs).toBe(1500);
  });

  it("blocks edits while paused", () => {
    let state = start();
    const index = firstEmpty(state);
    state = gameReducer(gameReducer(state, { type: "select", index }), { type: "togglePause" });
    const paused = gameReducer(state, {
      type: "inputDigit",
      digit: state.solution[index] as Digit,
      autoCleanNotes: true,
    });
    expect(paused).toBe(state);
    expect(gameReducer(state, { type: "erase" })).toBe(state);
    expect(gameReducer(state, { type: "setNotesMode", enabled: true })).toBe(state);
    expect(gameReducer(state, { type: "undo" })).toBe(state);
    expect(gameReducer(state, { type: "redo" })).toBe(state);
  });

  it("starts a fresh game through newGame", () => {
    let state = start();
    state = gameReducer(state, { type: "tick", deltaMs: 500 });
    const next = gameReducer(state, {
      type: "newGame",
      seed: puzzle.seed,
      difficulty: puzzle.difficulty,
      givens: puzzle.givens,
      solution: puzzle.solution,
    });
    expect(next.elapsedMs).toBe(0);
    expect(next.status).toBe("playing");
    expect(next.values).toEqual(puzzle.givens);
  });
});
