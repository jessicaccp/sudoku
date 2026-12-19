import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadSettings, saveSettings } from "../storage/settings";
import { App } from "./App";

beforeEach(() => {
  localStorage.clear();
  saveSettings({ ...loadSettings(), language: "en" });
});

afterEach(() => {
  cleanup();
});

describe("App", () => {
  it("renders the game shell with top bar, board, actions and digit pad", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "Sudoku" })).toBeInTheDocument();
    expect(screen.getByText("Easy")).toBeInTheDocument();
    expect(screen.getByText("Time")).toBeInTheDocument();
    expect(screen.getByText("00:00")).toBeInTheDocument();
    expect(screen.getByRole("grid", { name: "Sudoku board" })).toBeInTheDocument();
    expect(screen.getAllByRole("gridcell")).toHaveLength(81);
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Redo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Erase" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Notes" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Menu" })).toBeDisabled();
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

  it("toggles the paused overlay", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByText("Paused")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Resume" }));
    expect(screen.queryByText("Paused")).not.toBeInTheDocument();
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
    expect(within(dialog).getByText("Place a digit in the selected cell")).toBeInTheDocument();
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
