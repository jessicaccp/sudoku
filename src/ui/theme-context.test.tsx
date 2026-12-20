import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadSettings, saveSettings } from "../storage/settings";
import { ThemeProvider, useTheme } from "./theme-context";

function Probe() {
  const { preference, resolved, setPreference } = useTheme();
  return (
    <div>
      <span data-testid="preference">{preference}</span>
      <span data-testid="resolved">{resolved}</span>
      <button type="button" onClick={() => setPreference("dark")}>
        dark
      </button>
      <button type="button" onClick={() => setPreference("light")}>
        light
      </button>
    </div>
  );
}

beforeEach(() => {
  localStorage.clear();
  for (const node of document.head.querySelectorAll('meta[name="theme-color"]')) {
    node.remove();
  }
});

afterEach(() => {
  cleanup();
});

describe("ThemeProvider", () => {
  it("defaults to light and persists an explicit choice", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("preference")).toHaveTextContent("light");
    expect(screen.getByTestId("resolved")).toHaveTextContent("light");
    await user.click(screen.getByRole("button", { name: "dark" }));
    expect(screen.getByTestId("preference")).toHaveTextContent("dark");
    expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(loadSettings().theme).toBe("dark");
    await user.click(screen.getByRole("button", { name: "light" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(loadSettings().theme).toBe("light");
  });

  it("restores the saved theme on mount", () => {
    saveSettings({ ...loadSettings(), theme: "dark" });
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("preference")).toHaveTextContent("dark");
    expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("keeps the applied theme when a legacy system preference is stored", async () => {
    saveSettings({ ...loadSettings(), language: "en" });
    localStorage.setItem("sudoku.settings.v1", JSON.stringify({ language: "en", theme: "system" }));
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("preference")).toHaveTextContent("light");
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("light");
    });
  });
});
