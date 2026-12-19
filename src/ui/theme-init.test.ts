import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import script from "../../public/theme-init.js?raw";
import { LOCALES } from "../i18n/locale";
import { SETTINGS_KEY, THEME_PREFERENCES } from "../storage/settings";
import { resolveTheme, THEME_COLORS } from "./theme";

const originalMatchMedia = window.matchMedia;
const originalLanguages = Object.getOwnPropertyDescriptor(window.navigator, "languages");

function setLanguages(languages: readonly string[]): void {
  Object.defineProperty(window.navigator, "languages", {
    configurable: true,
    value: languages,
  });
}

function setSystemDark(matches: boolean): void {
  window.matchMedia = ((query: string) => ({
    media: query,
    matches,
  })) as unknown as typeof window.matchMedia;
}

function themeColor(): HTMLMetaElement {
  const meta = document.createElement("meta");
  meta.setAttribute("name", "theme-color");
  meta.setAttribute("content", THEME_COLORS.light);
  document.head.append(meta);
  return meta;
}

function runThemeInit(): void {
  new Function(script)();
}

beforeEach(() => {
  localStorage.clear();
  setLanguages(["en-US", "en"]);
  setSystemDark(false);
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("lang");
  for (const node of document.head.querySelectorAll('meta[name="theme-color"]')) {
    node.remove();
  }
  themeColor();
});

afterEach(() => {
  vi.restoreAllMocks();
  window.matchMedia = originalMatchMedia;
  if (originalLanguages) {
    Object.defineProperty(window.navigator, "languages", originalLanguages);
  } else {
    delete (window.navigator as unknown as { languages?: unknown }).languages;
  }
  for (const node of document.head.querySelectorAll('meta[name="theme-color"]')) {
    node.remove();
  }
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("lang");
});

describe("pre-paint theme initialization", () => {
  it("applies defaults without saved settings", () => {
    runThemeInit();
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.lang).toBe("en");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_COLORS.light,
    );
  });

  it("uses saved settings and the system color scheme before first paint", () => {
    setSystemDark(true);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ language: "pt-BR", theme: "system" }));
    setLanguages(["en-US"]);
    runThemeInit();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.lang).toBe("pt-BR");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_COLORS.dark,
    );
  });

  it("lets an explicit theme win over the system preference", () => {
    setSystemDark(true);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: "light" }));
    runThemeInit();
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("detects Portuguese and English from browser languages", () => {
    setLanguages(["fr-FR", "pt-PT"]);
    runThemeInit();
    expect(document.documentElement.lang).toBe("pt-BR");
    setLanguages(["fr-FR", "en-GB"]);
    document.documentElement.removeAttribute("lang");
    runThemeInit();
    expect(document.documentElement.lang).toBe("en");
  });

  it("falls back to English for unsupported browser languages", () => {
    setLanguages(["fr-FR", "de-DE"]);
    runThemeInit();
    expect(document.documentElement.lang).toBe("en");
  });

  it("ignores malformed or unreadable stored settings", () => {
    setSystemDark(true);
    setLanguages(["pt-BR"]);
    localStorage.setItem(SETTINGS_KEY, "{");
    runThemeInit();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.lang).toBe("pt-BR");

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("lang");
    runThemeInit();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.lang).toBe("pt-BR");
  });

  it("mirrors every supported locale and theme preference", () => {
    for (const locale of LOCALES) {
      for (const theme of THEME_PREFERENCES) {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ language: locale, theme }));
        runThemeInit();
        expect(document.documentElement.lang).toBe(locale);
        expect(document.documentElement.dataset.theme).toBe(resolveTheme(theme, false));
      }
    }
  });

  it("stays usable when matchMedia is unavailable", () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    runThemeInit();
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
