import { isLocale, type Locale } from "../i18n/locale";

export const SETTINGS_KEY = "sudoku.settings.v1";

export const THEME_PREFERENCES = ["system", "light", "dark"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export interface Settings {
  language: Locale | null;
  theme: ThemePreference;
  highlightPeers: boolean;
  highlightSameDigit: boolean;
  autoCleanNotes: boolean;
  pauseOnBlur: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  language: null,
  theme: "system",
  highlightPeers: true,
  highlightSameDigit: true,
  autoCleanNotes: true,
  pauseOnBlur: true,
};

function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && THEME_PREFERENCES.some((entry) => entry === value);
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function defaultSettings(): Settings {
  return { ...DEFAULT_SETTINGS };
}

export function parseSettings(raw: string | null): Settings {
  if (!raw) {
    return defaultSettings();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return defaultSettings();
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return defaultSettings();
  }
  const record = parsed as Record<string, unknown>;
  return {
    language: isLocale(record.language) ? record.language : null,
    theme: isThemePreference(record.theme) ? record.theme : DEFAULT_SETTINGS.theme,
    highlightPeers: booleanOr(record.highlightPeers, DEFAULT_SETTINGS.highlightPeers),
    highlightSameDigit: booleanOr(record.highlightSameDigit, DEFAULT_SETTINGS.highlightSameDigit),
    autoCleanNotes: booleanOr(record.autoCleanNotes, DEFAULT_SETTINGS.autoCleanNotes),
    pauseOnBlur: booleanOr(record.pauseOnBlur, DEFAULT_SETTINGS.pauseOnBlur),
  };
}

function resolveStorage(storage?: Storage): Storage | null {
  try {
    return storage ?? globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadSettings(storage?: Storage): Settings {
  const store = resolveStorage(storage);
  if (!store) {
    return defaultSettings();
  }
  try {
    return parseSettings(store.getItem(SETTINGS_KEY));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: Settings, storage?: Storage): void {
  const store = resolveStorage(storage);
  if (!store) {
    return;
  }
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable or full; settings stay in memory for the session.
  }
}

export function updateSettings(changes: Partial<Settings>, storage?: Storage): Settings {
  const next = { ...loadSettings(storage), ...changes };
  saveSettings(next, storage);
  return next;
}
