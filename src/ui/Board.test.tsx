import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useReducer } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { emptyGrid, gridWithCells, patternGrid } from "../../tests/fixtures/grid";
import { CELL_COUNT } from "../domain/board";
import { createGame, gameReducer } from "../game/reducer";
import type { GameAction, GameState } from "../game/types";
import { loadSettings, saveSettings } from "../storage/settings";
import { Board } from "./Board";
import { LocaleProvider } from "./i18n/context";

const solution = patternGrid();
const givens = gridWithCells(emptyGrid(), { 0: 1, 9: 4 });

function initialState(): GameState {
  return createGame({ seed: "board-test", difficulty: "easy", givens, solution });
}

function play(state: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce(gameReducer, state);
}

function renderBoard(
  state: GameState,
  options: {
    readonly highlightPeers?: boolean;
    readonly highlightSameDigit?: boolean;
    readonly onSelect?: (index: number) => void;
    readonly inert?: boolean;
  } = {},
) {
  return render(
    <LocaleProvider>
      <Board
        state={state}
        highlightPeers={options.highlightPeers ?? true}
        highlightSameDigit={options.highlightSameDigit ?? true}
        onSelect={options.onSelect ?? (() => {})}
        inert={options.inert}
      />
    </LocaleProvider>,
  );
}

function InteractiveBoard() {
  const [state, dispatch] = useReducer(gameReducer, undefined, initialState);
  return (
    <LocaleProvider>
      <Board
        state={state}
        highlightPeers
        highlightSameDigit
        onSelect={(index) => dispatch({ type: "select", index })}
      />
    </LocaleProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  saveSettings({ ...loadSettings(), language: "en" });
});

afterEach(() => {
  cleanup();
});

describe("Board", () => {
  it("exposes a grid with rows and labelled cells", () => {
    renderBoard(initialState());
    expect(screen.getByRole("grid", { name: "Sudoku board" })).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(9);
    expect(screen.getAllByRole("gridcell")).toHaveLength(CELL_COUNT);
    expect(screen.getByRole("gridcell", { name: "Row 1, column 1, 1, given" })).toHaveClass(
      "cell-given",
    );
    expect(screen.getByRole("gridcell", { name: "Row 2, column 1, 4, given" })).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: "Row 1, column 2, empty" })).toHaveClass(
      "sudoku-cell",
    );
  });

  it("uses roving tabindex and exposes the selected cell", () => {
    const initial = initialState();
    const { unmount } = renderBoard(initial);
    const cells = screen.getAllByRole("gridcell");
    expect(cells[0]).toHaveAttribute("tabindex", "0");
    expect(cells[1]).toHaveAttribute("tabindex", "-1");
    expect(cells[0]).toHaveAttribute("aria-selected", "false");
    unmount();

    renderBoard(play(initial, { type: "select", index: 10 }));
    const selected = screen.getByRole("gridcell", { name: "Row 2, column 2, empty" });
    expect(selected).toHaveAttribute("aria-selected", "true");
    expect(selected).toHaveAttribute("tabindex", "0");
    expect(selected).toHaveClass("cell-selected");
    expect(screen.getByRole("gridcell", { name: "Row 1, column 1, 1, given" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });

  it("distinguishes user values from givens and flags conflicts", () => {
    const placed = play(
      initialState(),
      { type: "select", index: 2 },
      { type: "inputDigit", digit: 3, autoCleanNotes: true },
    );
    const { unmount } = renderBoard(placed);
    const userCell = screen.getByRole("gridcell", { name: "Row 1, column 3, 3" });
    expect(userCell).toHaveClass("cell-user");
    expect(userCell).not.toHaveClass("cell-given");
    unmount();

    const conflicting = play(
      initialState(),
      { type: "select", index: 1 },
      { type: "inputDigit", digit: 1, autoCleanNotes: true },
    );
    renderBoard(conflicting);
    const conflictCell = screen.getByRole("gridcell", { name: "Row 1, column 2, 1, conflict" });
    expect(conflictCell).toHaveClass("cell-user", "cell-conflict");
    const conflictingGiven = screen.getByRole("gridcell", {
      name: "Row 1, column 1, 1, given, conflict",
    });
    expect(conflictingGiven).toHaveClass("cell-given", "cell-conflict");
  });

  it("renders notes in a 3x3 layout and lists them in the label", () => {
    const noted = play(
      initialState(),
      { type: "select", index: 1 },
      { type: "setNotesMode", enabled: true },
      { type: "inputDigit", digit: 1, autoCleanNotes: true },
      { type: "inputDigit", digit: 3, autoCleanNotes: true },
    );
    renderBoard(noted);
    const cell = screen.getByRole("gridcell", { name: "Row 1, column 2, notes 1 3" });
    expect(cell.querySelectorAll(".note-digit")).toHaveLength(9);
    expect(cell.querySelector(".cell-notes")?.textContent).toBe("13");
  });

  it("highlights peers and same digits when enabled", () => {
    const state = play(
      initialState(),
      { type: "select", index: 21 },
      { type: "inputDigit", digit: 1, autoCleanNotes: true },
    );
    const { unmount } = renderBoard(state);
    expect(screen.getByRole("gridcell", { name: "Row 1, column 1, 1, given" })).toHaveClass(
      "cell-same",
    );
    expect(screen.getByRole("gridcell", { name: "Row 1, column 4, empty" })).toHaveClass(
      "cell-peer",
    );
    unmount();

    renderBoard(state, { highlightPeers: false, highlightSameDigit: false });
    expect(screen.getByRole("gridcell", { name: "Row 1, column 1, 1, given" })).not.toHaveClass(
      "cell-same",
    );
    expect(screen.getByRole("gridcell", { name: "Row 1, column 4, empty" })).not.toHaveClass(
      "cell-peer",
    );
  });

  it("selects the focused cell and moves selection with arrow keys", async () => {
    const user = userEvent.setup();
    render(<InteractiveBoard />);
    const cells = screen.getAllByRole("gridcell");

    await user.tab();
    expect(cells[0]).toHaveFocus();
    expect(screen.getByRole("gridcell", { selected: true })).toBe(cells[0]);

    await user.keyboard("{ArrowRight}");
    const firstMove = screen.getByRole("gridcell", { selected: true });
    expect(firstMove).toHaveAccessibleName("Row 1, column 2, empty");
    expect(firstMove).toHaveFocus();
    expect(firstMove).toHaveAttribute("tabindex", "0");
    expect(cells[0]).toHaveAttribute("tabindex", "-1");

    await user.keyboard("{ArrowDown}");
    const secondMove = screen.getByRole("gridcell", { selected: true });
    expect(secondMove).toHaveAccessibleName("Row 2, column 2, empty");
    expect(secondMove).toHaveFocus();
    expect(secondMove).toHaveAttribute("tabindex", "0");

    await user.keyboard("{ArrowUp}{ArrowLeft}{ArrowUp}{ArrowLeft}");
    const clamped = screen.getByRole("gridcell", { selected: true });
    expect(clamped).toHaveAccessibleName("Row 1, column 1, 1, given");
    expect(clamped).toHaveFocus();
    expect(clamped).toHaveAttribute("tabindex", "0");
  });

  it("returns focus to the selected cell when the board stops being inert", () => {
    const state = play(initialState(), { type: "select", index: 10 });
    const view = (inert: boolean) => (
      <LocaleProvider>
        <Board state={state} highlightPeers highlightSameDigit onSelect={() => {}} inert={inert} />
      </LocaleProvider>
    );
    const { rerender } = render(view(true));
    const cell = screen.getByRole("gridcell", { name: "Row 2, column 2, empty" });
    expect(document.activeElement).toBe(document.body);
    rerender(view(false));
    expect(cell).toHaveFocus();
  });

  it("covers the board while paused", () => {
    const paused = play(initialState(), { type: "togglePause" });
    renderBoard(paused);
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(screen.getByRole("grid", { name: "Sudoku board" })).toHaveAttribute("inert");
  });
});
