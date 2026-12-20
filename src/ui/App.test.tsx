import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { patternGrid } from "../../tests/fixtures/grid";
import { createGame } from "../game/reducer";
import { loadGame, saveGame } from "../storage/game";
import { loadSettings, saveSettings } from "../storage/settings";
import { App } from "./App";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  saveSettings({ ...loadSettings(), language: "en" });
});

afterEach(() => {
  cleanup();
});

describe("App", () => {
  it("renders the game shell with top bar, board, actions and digit pad", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "Sudoku" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Difficulty: Easy" })).toBeInTheDocument();
    expect(screen.getByText("Time")).toBeInTheDocument();
    expect(screen.getByText("00:00")).toBeInTheDocument();
    expect(screen.getByRole("grid", { name: "Sudoku board" })).toBeInTheDocument();
    expect(screen.getAllByRole("gridcell")).toHaveLength(81);
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Redo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Erase" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Notes" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Settings" })).toBeEnabled();
    const pad = screen.getByRole("group", { name: "Digits" });
    expect(within(pad).getAllByRole("button")).toHaveLength(9);
  });

  it("places notes through pointer controls and supports undo and redo", async () => {
    const user = userEvent.setup();
    render(<App />);
    const emptyCell = screen
      .getAllByRole("gridcell")
      .find((cell) => cell.getAttribute("aria-label")?.endsWith("empty"));
    if (!emptyCell) {
      throw new Error("No empty cell rendered");
    }
    await user.click(emptyCell);
    await user.click(screen.getByRole("button", { name: "Notes" }));
    expect(screen.getByRole("button", { name: "Notes" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Toggle note 2" }));
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/notes 2$/);
    expect(screen.getByRole("button", { name: "Undo" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/empty$/);
    expect(screen.getByRole("button", { name: "Redo" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Redo" }));
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/notes 2$/);
  });

  it("toggles the paused overlay and blocks controls while paused", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Erase" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Notes" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Place 1" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Resume" }));
    expect(screen.queryByText("Paused")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Erase" })).toBeEnabled();
  });

  it("pauses on clicks outside the game and resumes on clicks inside", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByText("Paused")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Resume" }));
    expect(screen.queryByText("Paused")).not.toBeInTheDocument();

    await user.click(screen.getByRole("main"));
    expect(screen.queryByText("Paused")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByText("Paused")).toBeInTheDocument();
    await user.click(screen.getByRole("main"));
    expect(screen.queryByText("Paused")).not.toBeInTheDocument();

    await user.click(document.body);
    expect(screen.getByText("Paused")).toBeInTheDocument();
  });

  it("supports keyboard placement, notes, erase, undo, redo and pause", async () => {
    const user = userEvent.setup();
    render(<App />);
    const emptyCell = screen
      .getAllByRole("gridcell")
      .find((cell) => cell.getAttribute("aria-label")?.endsWith("empty"));
    if (!emptyCell) {
      throw new Error("No empty cell rendered");
    }
    await user.click(emptyCell);
    await user.keyboard("5");
    expect(screen.getByRole("gridcell", { selected: true })).not.toHaveAccessibleName(/empty$/);

    await user.keyboard("{Backspace}");
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/empty$/);

    await user.keyboard("6");
    await user.keyboard("{Delete}");
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/empty$/);

    await user.keyboard("n");
    expect(screen.getByRole("button", { name: "Notes" })).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("3");
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/notes 3$/);
    await user.keyboard("n");
    expect(screen.getByRole("button", { name: "Notes" })).toHaveAttribute("aria-pressed", "false");

    const modifier = /mac/i.test(navigator.userAgent) ? "Meta" : "Control";
    await user.keyboard(`{${modifier}>}z{/${modifier}}`);
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/empty$/);
    await user.keyboard(`{${modifier}>}{Shift>}z{/Shift}{/${modifier}}`);
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/notes 3$/);

    await user.keyboard("p");
    expect(screen.getByText("Paused")).toBeInTheDocument();
    await user.keyboard("{Backspace}");
    await user.keyboard(`{${modifier}>}z{/${modifier}}`);
    await user.keyboard("p");
    expect(screen.queryByText("Paused")).not.toBeInTheDocument();
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/notes 3$/);
  });

  it("opens keyboard shortcuts on ? and closes on Escape", async () => {
    const user = userEvent.setup();
    render(<App />);
    const firstCell = screen.getAllByRole("gridcell")[0];
    if (!firstCell) {
      throw new Error("No grid cell rendered");
    }
    await user.click(firstCell);
    const selectedLabel = firstCell.getAttribute("aria-label") ?? "";
    await user.keyboard("?");

    const dialog = screen.getByRole("dialog", { name: "Keyboard shortcuts" });
    expect(within(dialog).getByText("Place digit")).toBeInTheDocument();
    expect(dialog).toHaveFocus();
    const closeButton = within(dialog).getByRole("button", { name: "Close" });
    await user.tab();
    expect(closeButton).toHaveFocus();

    await user.keyboard("5");
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAttribute(
      "aria-label",
      selectedLabel,
    );
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Keyboard shortcuts" })).not.toBeInTheDocument();
    expect(firstCell).toHaveFocus();

    await user.keyboard("?");
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog", { name: "Keyboard shortcuts" })).not.toBeInTheDocument();
    expect(firstCell).toHaveFocus();
  });

  it("toggles the theme and saves settings while switching language", async () => {
    const user = userEvent.setup();
    render(<App />);
    const themeToggle = screen.getByRole("button", { name: "Switch to dark theme" });
    await user.click(themeToggle);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(loadSettings().theme).toBe("dark");
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeInTheDocument();

    const trigger = screen.getByRole("button", { name: "Settings" });
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const panel = screen.getByRole("region", { name: "Settings" });
    expect(panel).toBeVisible();

    expect(within(panel).getByText("Made by jessicaccp")).toBeInTheDocument();
    const creditLink = within(panel).getByRole("link", { name: "Project on GitHub" });
    expect(creditLink).toHaveAttribute("href", "https://github.com/jessicaccp/sudoku");
    expect(creditLink).toHaveAttribute("target", "_blank");
    expect(creditLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(panel.lastElementChild).toContainElement(creditLink);

    const highlightPeers = within(panel).getByRole("checkbox", { name: "Highlight peers" });
    expect(highlightPeers).toBeChecked();
    await user.click(highlightPeers);
    expect(highlightPeers).not.toBeChecked();
    expect(loadSettings().highlightPeers).toBe(false);

    await user.click(within(panel).getByRole("button", { name: "Português" }));
    expect(loadSettings().language).toBe("pt-BR");
    const localizedPanel = screen.getByRole("region", { name: "Configurações" });
    expect(within(localizedPanel).getByText("Feito por jessicaccp")).toBeInTheDocument();
    expect(within(localizedPanel).getByRole("link", { name: "Projeto no GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/jessicaccp/sudoku",
    );
    expect(screen.getByRole("button", { name: "Configurações" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(
      within(screen.getByRole("banner")).getByRole("button", { name: "Dificuldade: Fácil" }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: "Configurações" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Configurações" })).toHaveFocus();
  });

  it("shows an install action when the browser offers installation", async () => {
    const user = userEvent.setup();
    render(<App />);
    const trigger = screen.getByRole("button", { name: "Settings" });
    await user.click(trigger);
    expect(screen.queryByRole("button", { name: "Install app" })).not.toBeInTheDocument();

    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, {
      prompt,
      userChoice: Promise.resolve({ outcome: "accepted", platform: "web" }),
    });
    act(() => {
      window.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);

    const install = screen.getByRole("button", { name: "Install app" });
    await user.click(install);
    expect(prompt).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Install app" })).not.toBeInTheDocument();
    });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("closes the settings panel on an outside press and when focus leaves", async () => {
    const user = userEvent.setup();
    render(<App />);
    const trigger = screen.getByRole("button", { name: "Settings" });
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("heading", { level: 1, name: "Sudoku" }));
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    const panel = screen.getByRole("region", { name: "Settings" });
    await user.tab();
    expect(within(panel).getByRole("button", { name: "English" })).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    for (let step = 0; step < 7; step += 1) {
      await user.tab();
    }
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("asks before starting a new game while playing and restores focus on cancel", async () => {
    const user = userEvent.setup();
    render(<App />);
    const trigger = screen.getByRole("button", { name: "Difficulty: Easy" });
    await user.click(trigger);
    const chooser = screen.getByRole("region", { name: "Choose a difficulty" });
    expect(within(chooser).getByRole("button", { name: "Easy" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await user.click(within(chooser).getByRole("button", { name: "Hard" }));

    const dialog = screen.getByRole("alertdialog", { name: "Abandon current game?" });
    expect(dialog).toHaveAccessibleDescription("A new Hard puzzle erases it.");
    expect(
      within(dialog)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Abandon", "Keep playing"]);
    const cancel = within(dialog).getByRole("button", { name: "Keep playing" });
    expect(cancel).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(screen.getByRole("button", { name: "Difficulty: Easy" })).toBeInTheDocument();
  });

  it("starts the selected difficulty after confirmation", async () => {
    const user = userEvent.setup();
    render(<App />);
    const trigger = screen.getByRole("button", { name: "Difficulty: Easy" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Hard" }));
    const dialog = screen.getByRole("alertdialog", { name: "Abandon current game?" });
    await user.click(within(dialog).getByRole("button", { name: "Abandon" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Difficulty: Hard" })).toBeInTheDocument();
    expect(new URLSearchParams(window.location.search).get("level")).toBe("hard");
  });

  it("asks before replacing a paused game", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Pause" }));
    await user.click(screen.getByRole("button", { name: "Difficulty: Easy" }));
    await user.click(screen.getByRole("button", { name: "Medium" }));
    expect(screen.getByRole("alertdialog", { name: "Abandon current game?" })).toBeVisible();
  });

  it("persists the game and restores it on reload", async () => {
    const user = userEvent.setup();
    render(<App />);
    const emptyCell = screen
      .getAllByRole("gridcell")
      .find((cell) => cell.getAttribute("aria-label")?.endsWith("empty"));
    if (!emptyCell) {
      throw new Error("No empty cell rendered");
    }
    await user.click(emptyCell);
    await user.keyboard("5");
    const selectedLabel = screen
      .getByRole("gridcell", { selected: true })
      .getAttribute("aria-label");
    expect(selectedLabel).not.toMatch(/empty$/);

    window.dispatchEvent(new Event("pagehide"));
    const saved = loadGame();
    expect(saved).not.toBeNull();
    expect(saved?.seed).toBe(new URLSearchParams(window.location.search).get("game"));

    cleanup();
    render(<App />);
    expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(
      selectedLabel ?? "",
    );
  });

  it("restores a seed and difficulty from the URL", async () => {
    window.history.replaceState(null, "", "/?game=known-seed&level=easy");
    render(<App />);
    expect(screen.getByRole("button", { name: "Difficulty: Easy" })).toBeInTheDocument();
    window.dispatchEvent(new Event("pagehide"));
    expect(loadGame()?.seed).toBe("known-seed");
  });

  it("pauses when the window loses focus if the option is enabled", async () => {
    render(<App />);
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });
    expect(screen.getByText("Paused")).toBeInTheDocument();
  });

  it("keeps playing on blur when pause on blur is disabled", async () => {
    saveSettings({ ...loadSettings(), pauseOnBlur: false });
    render(<App />);
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });
    expect(screen.queryByText("Paused")).not.toBeInTheDocument();
  });

  it("shows the win panel after solving a puzzle and starts another game", async () => {
    const user = userEvent.setup();
    const solution = patternGrid();
    const givens = solution.slice();
    givens[0] = 0;
    saveGame(createGame({ seed: "solved-game", difficulty: "easy", givens, solution }));
    render(<App />);

    const firstCell = screen.getAllByRole("gridcell")[0];
    if (!firstCell) {
      throw new Error("No grid cell rendered");
    }
    await user.click(firstCell);
    await user.click(screen.getByRole("button", { name: `Place ${solution[0]}` }));
    expect(screen.getByRole("heading", { name: "Puzzle solved" })).toBeInTheDocument();
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();
    expect(screen.getByText("0 mistakes")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Puzzle solved");
    const playAgain = screen.getByRole("button", { name: "Play again" });
    expect(playAgain).toHaveFocus();

    await user.click(playAgain);
    expect(screen.queryByRole("heading", { name: "Puzzle solved" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Settings" })).toBeEnabled();
  });

  it("announces conflicts through the polite live region and clears the message when resolved", async () => {
    const user = userEvent.setup();
    const solution = patternGrid();
    const givens = solution.slice();
    givens[1] = 0;
    saveGame(createGame({ seed: "conflict-game", difficulty: "easy", givens, solution }));
    render(<App />);

    const cell = screen.getAllByRole("gridcell")[1];
    if (!cell) {
      throw new Error("No grid cell rendered");
    }
    await user.click(cell);
    await user.click(screen.getByRole("button", { name: "Place 1" }));
    const message = await screen.findByText("Conflict in row 1, column 2.");
    expect(message.closest("[role='status']")).toHaveAttribute("aria-live", "polite");

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.queryByText("Conflict in row 1, column 2.")).not.toBeInTheDocument();
  });

  it("announces generation failures politely and offers a retry action", async () => {
    window.history.replaceState(null, "", "/?game=known-seed&level=easy");
    const originalWorker = globalThis.Worker;
    globalThis.Worker = class {
      constructor() {
        throw new Error("Worker unavailable");
      }
    } as unknown as typeof Worker;
    try {
      render(<App />);
      const message = await screen.findByText("Could not generate the puzzle.");
      expect(message.closest("[role='status']")).toHaveAttribute("aria-live", "polite");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    } finally {
      globalThis.Worker = originalWorker;
    }
  });

  it("ignores shortcuts while typing in a form field", async () => {
    const user = userEvent.setup();
    render(<App />);
    const emptyCell = screen
      .getAllByRole("gridcell")
      .find((cell) => cell.getAttribute("aria-label")?.endsWith("empty"));
    if (!emptyCell) {
      throw new Error("No empty cell rendered");
    }
    await user.click(emptyCell);
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    try {
      await user.keyboard("5n");
      expect(screen.getByRole("gridcell", { selected: true })).toHaveAccessibleName(/empty$/);
      expect(screen.getByRole("button", { name: "Notes" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
    } finally {
      input.remove();
    }
  });
});
