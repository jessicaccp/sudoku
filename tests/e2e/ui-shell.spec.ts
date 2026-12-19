import { expect, test } from "@playwright/test";

const viewports = [
  { width: 320, height: 568, name: "320px" },
  { width: 640, height: 400, name: "640px (200% zoom at 1280px)" },
  { width: 768, height: 1024, name: "768px" },
  { width: 1280, height: 800, name: "1280px" },
];

const themes = ["light", "dark"] as const;
const languages = ["en", "pt-BR"] as const;

for (const viewport of viewports) {
  for (const theme of themes) {
    for (const language of languages) {
      test(`fits the shell at ${viewport.name} in ${theme} ${language}`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.addInitScript(
          ({ theme, language }) => {
            localStorage.setItem("sudoku.settings.v1", JSON.stringify({ theme, language }));
          },
          { theme, language },
        );
        await page.goto("/");

        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        const boardName = language === "pt-BR" ? "Tabuleiro de Sudoku" : "Sudoku board";
        const board = page.getByRole("grid", { name: boardName });
        await expect(board).toBeVisible();

        const box = await board.boundingBox();
        expect(box).not.toBeNull();
        expect(box?.width).toBeCloseTo(box?.height ?? 0, 0);
        expect(box?.width ?? 0).toBeLessThanOrEqual(Math.min(viewport.width, 560));

        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          scrollHeight: document.documentElement.scrollHeight,
          innerHeight: window.innerHeight,
        }));
        expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
        if (viewport.width === 320) {
          expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.innerHeight);
        }

        const buttonProblems = await page.evaluate(() => {
          const problems: string[] = [];
          for (const button of Array.from(document.querySelectorAll("button"))) {
            const rect = button.getBoundingClientRect();
            const name = button.getAttribute("aria-label") ?? button.textContent ?? "";
            if (rect.width < 44 || rect.height < 44) {
              problems.push(`small target: ${name}`);
            }
            if (button.scrollWidth > button.clientWidth + 1) {
              problems.push(`overflow: ${name}`);
            }
            for (const child of Array.from(button.querySelectorAll("span, svg"))) {
              const childRect = child.getBoundingClientRect();
              const isOutside =
                childRect.width < 1 ||
                childRect.left < rect.left - 0.5 ||
                childRect.right > rect.right + 0.5 ||
                childRect.top < rect.top - 0.5 ||
                childRect.bottom > rect.bottom + 0.5;
              if (isOutside) {
                problems.push(`clipped child: ${name}`);
              }
            }
          }
          return problems;
        });
        expect(buttonProblems).toEqual([]);

        const cellWidth = await page
          .locator('[role="gridcell"]')
          .first()
          .evaluate((element) => element.getBoundingClientRect().width);
        expect(cellWidth).toBeGreaterThanOrEqual(24);
      });
    }
  }
}
