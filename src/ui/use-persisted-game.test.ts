import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { patternGrid } from "../../tests/fixtures/grid";
import { createGame, gameReducer } from "../game/reducer";
import type { GameAction, GameState } from "../game/types";
import { loadGame } from "../storage/game";
import { useGamePersistence } from "./use-persisted-game";

function emptyCellsState(): GameState {
  const solution = patternGrid();
  const givens = solution.slice();
  givens[0] = 0;
  givens[1] = 0;
  givens[2] = 0;
  return createGame({ seed: "persistence-check", difficulty: "easy", givens, solution });
}

function applyActions(state: GameState, actions: readonly GameAction[]): GameState {
  return actions.reduce(gameReducer, state);
}

describe("useGamePersistence", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("saves when history changes even if the final board stays the same", () => {
    const base = emptyCellsState();
    const first = applyActions(base, [
      { type: "select", index: 0 },
      { type: "inputDigit", digit: 1, autoCleanNotes: true },
      { type: "select", index: 1 },
      { type: "inputDigit", digit: 2, autoCleanNotes: true },
      { type: "select", index: 2 },
    ]);
    const second = applyActions(base, [
      { type: "select", index: 1 },
      { type: "inputDigit", digit: 2, autoCleanNotes: true },
      { type: "select", index: 0 },
      { type: "inputDigit", digit: 1, autoCleanNotes: true },
      { type: "select", index: 2 },
    ]);
    expect(second.values).toEqual(first.values);
    expect(second.history).not.toEqual(first.history);

    const { rerender } = renderHook(
      ({ state }: { state: GameState }) => useGamePersistence(state),
      {
        initialProps: { state: first },
      },
    );
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(loadGame()?.history).toEqual(first.history);

    rerender({ state: second });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(loadGame()?.history).toEqual(second.history);
  });
});
