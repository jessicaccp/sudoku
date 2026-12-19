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
});
