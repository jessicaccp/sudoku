import type { ThemePreference } from "../storage/settings";
import { setMetaContent } from "./document-meta";

export type ResolvedTheme = "light" | "dark";

export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: "#fcfcf9",
  dark: "#101214",
};

export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme {
  if (preference === "system") {
    return prefersDark ? "dark" : "light";
  }
  return preference;
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyTheme(resolved: ResolvedTheme, doc: Document = document): void {
  doc.documentElement.dataset.theme = resolved;
  setMetaContent("theme-color", THEME_COLORS[resolved], doc);
}
