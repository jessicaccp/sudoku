import { afterEach, describe, expect, it } from "vitest";
import { applyTheme, THEME_COLORS } from "./theme";

function themeMeta(): HTMLMetaElement {
  const meta = document.createElement("meta");
  meta.setAttribute("name", "theme-color");
  document.head.append(meta);
  return meta;
}

afterEach(() => {
  for (const node of document.head.querySelectorAll('meta[name="theme-color"]')) {
    node.remove();
  }
  delete document.documentElement.dataset.theme;
  document.documentElement.removeAttribute("style");
});

describe("applyTheme", () => {
  it("sets the root theme and theme-color meta", () => {
    themeMeta();
    applyTheme("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_COLORS.dark,
    );
    applyTheme("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_COLORS.light,
    );
  });

  it("creates the theme-color meta when it is missing", () => {
    applyTheme("dark");
    const meta = document.querySelector('meta[name="theme-color"]');
    expect(meta).not.toBeNull();
    expect(meta?.getAttribute("content")).toBe(THEME_COLORS.dark);
  });
});
