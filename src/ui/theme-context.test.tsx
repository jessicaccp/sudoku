import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadSettings, saveSettings } from "../storage/settings";
import { ThemeProvider, useTheme } from "./theme-context";

const originalMatchMedia = window.matchMedia;
let prefersDark = false;
let listeners: ((event: MediaQueryListEvent) => void)[] = [];

function installMatchMedia(initialDark: boolean): void {
  prefersDark = initialDark;
  listeners = [];
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    media: query,
    get matches() {
      return prefersDark;
    },
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.push(listener);
    },
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners = listeners.filter((entry) => entry !== listener);
    },
  })) as unknown as typeof window.matchMedia;
}

function changeSystemDark(value: boolean): void {
  prefersDark = value;
  for (const listener of listeners) {
    listener({ matches: value } as MediaQueryListEvent);
  }
}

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
      <button type="button" onClick={() => setPreference("system")}>
        system
      </button>
    </div>
  );
}

beforeEach(() => {
  localStorage.clear();
  installMatchMedia(false);
  for (const node of document.head.querySelectorAll('meta[name="theme-color"]')) {
    node.remove();
  }
});

afterEach(() => {
  cleanup();
});

afterAll(() => {
  window.matchMedia = originalMatchMedia;
});

describe("ThemeProvider", () => {
  it("resolves the system preference and reacts to live changes", async () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("resolved")).toHaveTextContent("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    changeSystemDark(true);
    expect(await screen.findByTestId("resolved")).toHaveTextContent("dark");
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("dark");
    });
    changeSystemDark(false);
    expect(await screen.findByTestId("resolved")).toHaveTextContent("light");
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("light");
    });
  });

  it("lets an explicit choice win and persists it", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole("button", { name: "dark" }));
    expect(screen.getByTestId("preference")).toHaveTextContent("dark");
    expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(loadSettings().theme).toBe("dark");
    changeSystemDark(false);
    expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
    await user.click(screen.getByRole("button", { name: "system" }));
    expect(screen.getByTestId("preference")).toHaveTextContent("system");
    expect(loadSettings().theme).toBe("system");
    changeSystemDark(true);
    expect(await screen.findByTestId("resolved")).toHaveTextContent("dark");
  });

  it("restores the saved theme on mount", () => {
    saveSettings({ ...loadSettings(), theme: "light" });
    installMatchMedia(true);
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("preference")).toHaveTextContent("light");
    expect(screen.getByTestId("resolved")).toHaveTextContent("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
