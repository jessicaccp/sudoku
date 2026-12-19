import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { patternGrid } from "../../tests/fixtures/grid";
import { createGame, gameReducer } from "../game/reducer";
import type { GameState } from "../game/types";
import { loadSettings, saveSettings } from "../storage/settings";
import { LocaleProvider } from "./i18n/context";
import { useConflictAnnouncement } from "./use-conflict-announcement";

function Harness({ state }: { readonly state: GameState }) {
  useConflictAnnouncement(state);
  return null;
}

function baseState(): GameState {
  const solution = patternGrid();
  const givens = solution.slice();
  givens[1] = 0;
  givens[2] = 0;
  const game = createGame({ seed: "conflict-test", difficulty: "easy", givens, solution });
  return gameReducer(game, { type: "select", index: 1 });
}

function conflictAt(state: GameState, index: number, digit: 1 | 4): GameState {
  return gameReducer(gameReducer(state, { type: "select", index }), {
    type: "inputDigit",
    digit,
    autoCleanNotes: true,
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  saveSettings({ ...loadSettings(), language: "en" });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useConflictAnnouncement", () => {
  it("debounces conflict announcements and clears them when resolved", () => {
    const selected = baseState();
    const firstConflict = conflictAt(selected, 1, 1);
    const secondConflict = conflictAt(selected, 2, 4);
    const { rerender } = render(
      <LocaleProvider>
        <Harness state={selected} />
      </LocaleProvider>,
    );
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();

    rerender(
      <LocaleProvider>
        <Harness state={firstConflict} />
      </LocaleProvider>,
    );
    act(() => vi.advanceTimersByTime(200));
    rerender(
      <LocaleProvider>
        <Harness state={secondConflict} />
      </LocaleProvider>,
    );
    act(() => vi.advanceTimersByTime(200));
    expect(status).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(100));
    expect(status).toHaveTextContent("Conflict in row 1, column 3.");

    rerender(
      <LocaleProvider>
        <Harness state={selected} />
      </LocaleProvider>,
    );
    expect(status).toBeEmptyDOMElement();

    rerender(
      <LocaleProvider>
        <Harness state={firstConflict} />
      </LocaleProvider>,
    );
    act(() => vi.advanceTimersByTime(300));
    expect(status).toHaveTextContent("Conflict in row 1, column 2.");
  });
});
