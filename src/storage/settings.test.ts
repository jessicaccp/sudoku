import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  parseSettings,
  SETTINGS_KEY,
  saveSettings,
  updateSettings,
} from "./settings";

function fakeStorage(initial: string | null = null): Storage {
  let value = initial;
  return {
    getItem: vi.fn((key: string) => (key === SETTINGS_KEY ? value : null)),
    setItem: vi.fn((key: string, next: string) => {
      if (key === SETTINGS_KEY) {
        value = next;
      }
    }),
    removeItem: vi.fn(),
    clear: vi.fn(),
    key: vi.fn(),
    get length() {
      return value === null ? 0 : 1;
    },
  } as unknown as Storage;
}

describe("parseSettings", () => {
  it("returns defaults for missing, malformed or non-object input", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("{")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("null")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("[]")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('"text"')).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps valid fields and replaces invalid ones with defaults", () => {
    const parsed = parseSettings(
      JSON.stringify({
        language: "pt-BR",
        theme: "dark",
        highlightPeers: false,
        highlightSameDigit: "no",
        autoCleanNotes: false,
        pauseOnBlur: 0,
      }),
    );
    expect(parsed).toEqual({
      language: "pt-BR",
      theme: "dark",
      highlightPeers: false,
      highlightSameDigit: true,
      autoCleanNotes: false,
      pauseOnBlur: true,
    });
    expect(parseSettings(JSON.stringify({ language: "es", theme: "neon" }))).toEqual(
      DEFAULT_SETTINGS,
    );
    expect(parseSettings(JSON.stringify({ language: null, theme: "light" }))).toEqual({
      ...DEFAULT_SETTINGS,
      theme: "light",
    });
  });
});

describe("loadSettings / saveSettings", () => {
  it("round-trips through the versioned key", () => {
    const storage = fakeStorage();
    const settings = {
      ...DEFAULT_SETTINGS,
      language: "pt-BR" as const,
      theme: "dark" as const,
      autoCleanNotes: false,
    };
    saveSettings(settings, storage);
    expect(storage.setItem).toHaveBeenCalledWith(SETTINGS_KEY, JSON.stringify(settings));
    expect(loadSettings(storage)).toEqual(settings);
  });

  it("updates one field while preserving the others", () => {
    const storage = fakeStorage();
    saveSettings({ ...DEFAULT_SETTINGS, language: "pt-BR", theme: "light" }, storage);
    const updated = updateSettings({ theme: "dark" }, storage);
    expect(updated).toEqual({ ...DEFAULT_SETTINGS, language: "pt-BR", theme: "dark" });
    expect(loadSettings(storage)).toEqual(updated);
  });

  it("returns defaults when storage fails", () => {
    const failingLoad = {
      getItem: vi.fn(() => {
        throw new Error("denied");
      }),
      setItem: vi.fn(),
    } as unknown as Storage;
    expect(loadSettings(failingLoad)).toEqual(DEFAULT_SETTINGS);
    const failingSave = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(() => {
        throw new Error("quota");
      }),
    } as unknown as Storage;
    expect(() => saveSettings(DEFAULT_SETTINGS, failingSave)).not.toThrow();
  });
});
