import { describe, expect, it } from "vitest";
import { CELL_COUNT } from "../domain/board";
import { generate } from "../domain/generator";
import type { Digit } from "../domain/types";
import { createGame, gameReducer, MAX_HISTORY } from "./reducer";
import { deserializeGame, serializeGame } from "./serialize";

const puzzle = generate("serialize-fixture", "medium");

function playingState() {
  let state = createGame(puzzle);
  const first = state.givens.indexOf(0);
  const second = state.givens.findIndex((given, cell) => given === 0 && cell !== first);
  state = gameReducer(gameReducer(state, { type: "select", index: first }), {
    type: "inputDigit",
    digit: state.solution[first] as Digit,
    autoCleanNotes: true,
  });
  state = gameReducer(gameReducer(state, { type: "select", index: second }), {
    type: "setNotesMode",
    enabled: true,
  });
  state = gameReducer(state, { type: "inputDigit", digit: 3, autoCleanNotes: true });
  state = gameReducer(state, { type: "tick", deltaMs: 4200 });
  return gameReducer(state, { type: "select", index: second });
}

describe("serializeGame / deserializeGame", () => {
  it("round-trips the full game state including history and selection", () => {
    const state = playingState();
    const restored = deserializeGame(serializeGame(state));
    expect(restored).toEqual(state);
  });

  it("round-trips paused and won states and an empty selection", () => {
    const state = playingState();
    const paused = gameReducer(state, { type: "togglePause" });
    expect(deserializeGame(serializeGame(paused))).toEqual(paused);
    const cleared = gameReducer(paused, { type: "select", index: null });
    expect(deserializeGame(serializeGame(cleared))).toEqual(cleared);
    let won = createGame(puzzle);
    for (let index = 0; index < CELL_COUNT; index++) {
      if ((won.givens[index] ?? 0) === 0) {
        won = gameReducer(gameReducer(won, { type: "select", index }), {
          type: "inputDigit",
          digit: won.solution[index] as Digit,
          autoCleanNotes: true,
        });
      }
    }
    expect(won.status).toBe("won");
    expect(deserializeGame(serializeGame(won))).toEqual(won);
  });

  it("returns null for missing or malformed payloads", () => {
    expect(deserializeGame(null)).toBeNull();
    expect(deserializeGame("")).toBeNull();
    expect(deserializeGame("{")).toBeNull();
    expect(deserializeGame("null")).toBeNull();
    expect(deserializeGame("[]")).toBeNull();
    expect(deserializeGame(JSON.stringify({ v: 2 }))).toBeNull();
  });

  it("rejects tampered fields at the trust boundary", () => {
    const valid = JSON.parse(serializeGame(playingState())) as Record<string, unknown>;
    const clone = () => JSON.parse(JSON.stringify(valid)) as Record<string, unknown>;
    const badSeed = clone();
    badSeed.seed = 42;
    expect(deserializeGame(JSON.stringify(badSeed))).toBeNull();
    const invalidSeedText = clone();
    invalidSeedText.seed = "UPPER";
    expect(deserializeGame(JSON.stringify(invalidSeedText))).toBeNull();
    const oversizedSeed = clone();
    oversizedSeed.seed = "a".repeat(40);
    expect(deserializeGame(JSON.stringify(oversizedSeed))).toBeNull();
    const badDifficulty = clone();
    badDifficulty.difficulty = "impossible";
    expect(deserializeGame(JSON.stringify(badDifficulty))).toBeNull();
    const badSolution = clone();
    (badSolution.solution as number[])[0] = 9;
    const solution = badSolution.solution as number[];
    if (solution[1] === 9) {
      solution[1] = 8;
    }
    expect(deserializeGame(JSON.stringify(badSolution))).toBeNull();
    const badGivens = clone();
    (badGivens.givens as number[])[0] = 1;
    (badGivens.givens as number[])[1] = 0;
    expect(deserializeGame(JSON.stringify(badGivens))).toBeNull();
    const badValues = clone();
    (badValues.values as number[])[0] = 0;
    expect(deserializeGame(JSON.stringify(badValues))).toBeNull();
    const badNotes = clone();
    (badNotes.notes as number[])[0] = 1 << 12;
    expect(deserializeGame(JSON.stringify(badNotes))).toBeNull();
    const badSelected = clone();
    badSelected.selected = CELL_COUNT;
    expect(deserializeGame(JSON.stringify(badSelected))).toBeNull();
    const badStatus = clone();
    badStatus.status = "finished";
    expect(deserializeGame(JSON.stringify(badStatus))).toBeNull();
    const badElapsed = clone();
    badElapsed.elapsedMs = -1;
    expect(deserializeGame(JSON.stringify(badElapsed))).toBeNull();
    const badMistakes = clone();
    badMistakes.mistakes = 1.5;
    expect(deserializeGame(JSON.stringify(badMistakes))).toBeNull();
    const badNotesMode = clone();
    badNotesMode.notesMode = "yes";
    expect(deserializeGame(JSON.stringify(badNotesMode))).toBeNull();
    const badHistory = clone();
    badHistory.history = [{ values: [], notes: [], mistakes: 0 }];
    expect(deserializeGame(JSON.stringify(badHistory))).toBeNull();
    const badFuture = clone();
    badFuture.future = "nope";
    expect(deserializeGame(JSON.stringify(badFuture))).toBeNull();
    const hugeElapsed = clone();
    hugeElapsed.elapsedMs = Number.MAX_SAFE_INTEGER + 1;
    expect(deserializeGame(JSON.stringify(hugeElapsed))).toBeNull();
  });

  it("rejects oversized or inconsistent history snapshots", () => {
    const valid = JSON.parse(serializeGame(playingState())) as Record<string, unknown>;
    const clone = () => JSON.parse(JSON.stringify(valid)) as Record<string, unknown>;
    const snapshot = {
      values: (valid.values as number[]).slice(),
      notes: new Array(CELL_COUNT).fill(0),
      mistakes: 0,
    };

    const tooLong = clone();
    tooLong.history = new Array(MAX_HISTORY + 1).fill(snapshot);
    expect(deserializeGame(JSON.stringify(tooLong))).toBeNull();

    const tamperedGiven = clone();
    const givenCell = (valid.givens as number[]).findIndex((given) => given !== 0);
    const tamperedValues = snapshot.values.slice();
    tamperedValues[givenCell] = 0;
    tamperedGiven.history = [{ ...snapshot, values: tamperedValues }];
    expect(deserializeGame(JSON.stringify(tamperedGiven))).toBeNull();

    const filledWithNotes = clone();
    const freeCell = (valid.givens as number[]).indexOf(0);
    const withNotes = snapshot.values.slice();
    withNotes[freeCell] = 1;
    const tamperedNotes = snapshot.notes.slice();
    tamperedNotes[freeCell] = 1;
    filledWithNotes.history = [{ ...snapshot, values: withNotes, notes: tamperedNotes }];
    expect(deserializeGame(JSON.stringify(filledWithNotes))).toBeNull();
  });
});
