import { setMetaContent } from "./document-meta";

export type ResolvedTheme = "light" | "dark";

export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: "#fcfcf9",
  dark: "#101214",
};

export function applyTheme(resolved: ResolvedTheme, doc: Document = document): void {
  doc.documentElement.dataset.theme = resolved;
  setMetaContent("theme-color", THEME_COLORS[resolved], doc);
}
