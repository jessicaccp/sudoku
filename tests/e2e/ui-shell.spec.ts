import { expect, test } from "@playwright/test";

const viewports = [
  { width: 320, height: 480, name: "320x480", verticalScroll: false },
  { width: 320, height: 568, name: "320x568", verticalScroll: false },
  { width: 640, height: 400, name: "640x400 (200% zoom at 1280x800)", verticalScroll: true },
  { width: 768, height: 1024, name: "768x1024", verticalScroll: false, headerMatches: true },
  { width: 1024, height: 600, name: "1024x600", verticalScroll: false, headerMatches: true },
  { width: 1280, height: 620, name: "1280x620", verticalScroll: false, headerMatches: true },
  { width: 1280, height: 800, name: "1280x800", verticalScroll: false, headerMatches: true },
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
        expect(box?.y ?? 0).toBeGreaterThanOrEqual(0);
        expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(viewport.height);

        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          scrollHeight: document.documentElement.scrollHeight,
          innerHeight: window.innerHeight,
        }));
        expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
        if (!viewport.verticalScroll) {
          expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.innerHeight);
        }

        const alignment = await page.evaluate(() => {
          const rect = (selector: string) => {
            const element = document.querySelector(selector);
            if (!element) {
              throw new Error(`Missing ${selector}`);
            }
            const bounds = element.getBoundingClientRect();
            return { left: bounds.left, width: bounds.width };
          };
          return {
            board: rect(".sudoku-board-frame"),
            action: rect(".game-main > .grid"),
            pad: rect(".digit-pad"),
            header: rect("header"),
          };
        });
        expect(alignment.action.width).toBeCloseTo(alignment.board.width, 0);
        expect(alignment.action.left).toBeCloseTo(alignment.board.left, 0);
        expect(alignment.pad.width).toBeCloseTo(alignment.board.width, 0);
        expect(alignment.pad.left).toBeCloseTo(alignment.board.left, 0);
        if (viewport.headerMatches) {
          expect(alignment.header.width).toBeCloseTo(alignment.board.width, 0);
          expect(alignment.header.left).toBeCloseTo(alignment.board.left, 0);
        }

        const headerStyle = await page.evaluate(() => {
          const timer = document.querySelector(".game-header p");
          const icon = document.querySelector(".game-header button svg");
          const shell = document.querySelector(".game-shell");
          const header = document.querySelector(".game-header");
          const action = document.querySelector(".game-main > .grid");
          if (!timer || !icon || !shell || !header || !action) {
            throw new Error("Missing header or shell elements");
          }
          return {
            timerFontSize: Number.parseFloat(getComputedStyle(timer).fontSize),
            iconSize: icon.getBoundingClientRect().width,
            topInset: Number.parseFloat(getComputedStyle(shell).paddingTop),
            bottomInset: Number.parseFloat(getComputedStyle(shell).paddingBottom),
            headerHeight: header.getBoundingClientRect().height,
            actionHeight: action.getBoundingClientRect().height,
          };
        });
        expect(headerStyle.timerFontSize).toBe(headerStyle.iconSize);
        expect(headerStyle.topInset).toBe(headerStyle.bottomInset);
        expect(headerStyle.headerHeight).toBe(headerStyle.actionHeight);

        const buttonProblems = await page.evaluate(() => {
          const problems: string[] = [];
          for (const button of Array.from(document.querySelectorAll("button"))) {
            if (button.closest("[hidden]")) {
              continue;
            }
            const rect = button.getBoundingClientRect();
            const name = button.getAttribute("aria-label") ?? button.textContent ?? "";
            const minTarget = button.closest(".game-header") ? 28 : 44;
            if (rect.width < minTarget || rect.height < minTarget) {
              problems.push(`small target: ${name}`);
            }
            if (button.scrollWidth > button.clientWidth + 1) {
              problems.push(`overflow: ${name}`);
            }
            if (
              rect.top + window.scrollY < -0.5 ||
              rect.bottom + window.scrollY > document.documentElement.scrollHeight + 0.5 ||
              rect.left < -0.5 ||
              rect.right > window.innerWidth + 0.5
            ) {
              problems.push(`outside page: ${name}`);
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

test("keeps the minimum display floor when the viewport is smaller", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("sudoku.settings.v1", JSON.stringify({ theme: "light", language: "en" }));
  });
  await page.setViewportSize({ width: 280, height: 380 });
  await page.goto("/");

  const boardBox = await page.getByRole("grid", { name: "Sudoku board" }).boundingBox();
  expect(boardBox).not.toBeNull();

  const actionBoxes = [];
  for (const name of ["Undo", "Redo", "Erase", "Notes"]) {
    const box = await page.getByRole("button", { name, exact: true }).boundingBox();
    expect(box).not.toBeNull();
    if (box) actionBoxes.push(box);
  }
  expect(actionBoxes).toHaveLength(4);

  const padBoxes = [];
  for (let digit = 1; digit <= 9; digit += 1) {
    const box = await page
      .getByRole("button", { name: `Place ${digit}`, exact: true })
      .boundingBox();
    expect(box).not.toBeNull();
    if (box) padBoxes.push(box);
  }
  expect(padBoxes).toHaveLength(9);

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }));
  expect(metrics.scrollWidth).toBeGreaterThanOrEqual(320);
  expect(metrics.scrollHeight).toBeGreaterThanOrEqual(400);

  const boardBottom = (boardBox?.y ?? 0) + (boardBox?.height ?? 0);
  const actionTop = Math.min(...actionBoxes.map((box) => box.y));
  const actionBottom = Math.max(...actionBoxes.map((box) => box.y + box.height));
  const padTop = Math.min(...padBoxes.map((box) => box.y));
  const lastButtonBottom = Math.max(...padBoxes.map((box) => box.y + box.height));
  expect(boardBottom).toBeLessThanOrEqual(actionTop);
  expect(actionBottom).toBeLessThanOrEqual(padTop);
  expect(lastButtonBottom).toBeLessThanOrEqual(metrics.scrollHeight + 0.5);

  await page.setViewportSize({ width: 1024, height: 300 });
  const shortHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(shortHeight).toBeGreaterThanOrEqual(400);
});

test("keeps a continuous 1px border around the rounded board", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("grid", { name: "Sudoku board" })).toBeVisible();
  const border = await page.locator(".sudoku-board").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      top: style.borderTopWidth,
      right: style.borderRightWidth,
      bottom: style.borderBottomWidth,
      left: style.borderLeftWidth,
      style: style.borderTopStyle,
      radius: style.borderTopLeftRadius,
      shadow: style.boxShadow,
    };
  });
  expect(border).toEqual({
    top: "1px",
    right: "1px",
    bottom: "1px",
    left: "1px",
    style: "solid",
    radius: "8px",
    shadow: "none",
  });
});
