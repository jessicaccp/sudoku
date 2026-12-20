import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, test } from "@playwright/test";
import { createGame } from "../../src/game/reducer";
import { serializeGame } from "../../src/game/serialize";
import { patternGrid } from "../fixtures/grid";

const themes = ["light", "dark"] as const;
const languages = ["en", "pt-BR"] as const;
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const labels = {
  en: {
    board: "Sudoku board",
    settings: "Settings",
    difficultyTrigger: "Difficulty: Easy",
    chooser: "Choose a difficulty",
    hard: "Hard",
    confirmation: "Abandon current game?",
    pause: "Pause",
  },
  "pt-BR": {
    board: "Tabuleiro de Sudoku",
    settings: "Configurações",
    difficultyTrigger: "Dificuldade: Fácil",
    chooser: "Escolha uma dificuldade",
    hard: "Difícil",
    confirmation: "Abandonar a partida?",
    pause: "Pausar",
  },
} as const;

function savedGame(): string {
  const solution = patternGrid();
  const givens = solution.slice();
  givens[0] = 0;
  givens[1] = 0;
  givens[2] = 0;
  return serializeGame(createGame({ seed: "a11y-check", difficulty: "easy", givens, solution }));
}

function violationSummary(violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"]) {
  return violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => node.target.join(" ")),
  }));
}

async function openWithSettings(
  page: import("@playwright/test").Page,
  theme: (typeof themes)[number],
  language: (typeof languages)[number],
): Promise<void> {
  await page.addInitScript(
    ({ theme, language, saved }) => {
      localStorage.setItem("sudoku.save.v1", saved);
      localStorage.setItem("sudoku.settings.v1", JSON.stringify({ theme, language }));
    },
    { theme, language, saved: savedGame() },
  );
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect(page.locator("html")).toHaveAttribute("lang", language);
}

async function activate(locator: Locator, touch: boolean): Promise<void> {
  if (touch) {
    await locator.tap();
    return;
  }
  await locator.click();
}

for (const theme of themes) {
  for (const language of languages) {
    test(`has no axe violations in ${theme} ${language}`, async ({ page }, testInfo) => {
      const touch = testInfo.project.name === "mobile";
      const localized = labels[language];
      await openWithSettings(page, theme, language);
      await expect(page.getByRole("grid", { name: localized.board })).toBeVisible();

      const boardViolations = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(violationSummary(boardViolations.violations)).toEqual([]);

      await page.keyboard.press("Shift+Slash");
      const shortcuts = page.getByRole("dialog");
      await expect(shortcuts).toBeVisible();
      const shortcutsViolations = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(violationSummary(shortcutsViolations.violations)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(shortcuts).toHaveCount(0);

      const settingsTrigger = page.getByRole("button", { name: localized.settings });
      await activate(settingsTrigger, touch);
      const settings = page.getByRole("region", { name: localized.settings });
      await expect(settings).toBeVisible();
      const settingsViolations = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(violationSummary(settingsViolations.violations)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(settings).toHaveCount(0);
      await expect(settingsTrigger).toBeFocused();

      const difficultyTrigger = page.getByRole("button", { name: localized.difficultyTrigger });
      await activate(difficultyTrigger, touch);
      const chooser = page.getByRole("region", { name: localized.chooser });
      await expect(chooser).toBeVisible();
      const chooserViolations = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(violationSummary(chooserViolations.violations)).toEqual([]);
      await activate(chooser.getByRole("button", { name: localized.hard }), touch);
      const confirmation = page.getByRole("alertdialog", { name: localized.confirmation });
      await expect(confirmation).toBeVisible();
      const confirmationViolations = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(violationSummary(confirmationViolations.violations)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(confirmation).toHaveCount(0);
      await expect(difficultyTrigger).toBeFocused();

      const pause = page.getByRole("button", { name: localized.pause });
      await pause.focus();
      const tooltip = page.getByText(localized.pause, { exact: true });
      await expect(tooltip).toBeVisible();
      const tooltipViolations = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(violationSummary(tooltipViolations.violations)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(tooltip).toHaveCount(0);
    });
  }
}

test("completes a keyboard-only run-through", async ({ page }) => {
  await openWithSettings(page, "light", "en");
  const board = page.getByRole("grid", { name: "Sudoku board" });
  await expect(board).toBeVisible();

  await page.keyboard.press("Tab");
  const difficultyTrigger = page.getByRole("button", { name: "Difficulty: Easy" });
  await expect(difficultyTrigger).toBeFocused();
  await page.keyboard.press("Enter");
  const chooser = page.getByRole("region", { name: "Choose a difficulty" });
  await expect(chooser).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(chooser.getByRole("button", { name: "Easy" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(chooser.getByRole("button", { name: "Medium" })).toBeFocused();
  await page.keyboard.press("Enter");
  const confirmation = page.getByRole("alertdialog", { name: "Abandon current game?" });
  await expect(confirmation).toBeVisible();
  await expect(confirmation.getByRole("button", { name: "Keep playing" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(confirmation).toHaveCount(0);
  await expect(difficultyTrigger).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Pause" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeFocused();
  await page.keyboard.press("Tab");
  const settingsTrigger = page.getByRole("button", { name: "Settings" });
  await expect(settingsTrigger).toBeFocused();
  await page.keyboard.press("Tab");

  const focusedCell = page.locator('[role="gridcell"]:focus');
  await expect(focusedCell).toHaveCount(1);
  await expect(focusedCell).toHaveAccessibleName(/Row 1, column 1, empty$/);
  const firstLabel = await focusedCell.getAttribute("aria-label");

  await page.keyboard.press("ArrowRight");
  await expect(focusedCell).not.toHaveAttribute("aria-label", firstLabel ?? "");
  await page.keyboard.press("ArrowLeft");
  await expect(focusedCell).toHaveAttribute("aria-label", firstLabel ?? "");

  await page.keyboard.press("1");
  await expect(focusedCell).toHaveAccessibleName(/Row 1, column 1, 1$/);
  await page.keyboard.press("Backspace");
  await expect(focusedCell).toHaveAccessibleName(/empty$/);
  await page.keyboard.press("Control+z");
  await expect(focusedCell).toHaveAccessibleName(/Row 1, column 1, 1$/);
  await page.keyboard.press("Control+Shift+z");
  await expect(focusedCell).toHaveAccessibleName(/empty$/);

  await page.keyboard.press("n");
  await expect(page.getByRole("button", { name: "Notes" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("4");
  await expect(focusedCell).toHaveAccessibleName(/notes 4$/);
  await page.keyboard.press("n");
  await page.keyboard.press("Backspace");
  await expect(focusedCell).toHaveAccessibleName(/empty$/);

  await page.keyboard.press("p");
  await expect(page.getByText("Paused")).toBeVisible();
  await page.keyboard.press("p");
  await expect(page.getByText("Paused")).toHaveCount(0);

  await page.keyboard.press("Shift+Slash");
  const shortcuts = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await expect(shortcuts).toBeVisible();
  await expect(shortcuts).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(shortcuts.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(shortcuts).toHaveCount(0);
  await expect(focusedCell).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(settingsTrigger).toBeFocused();
  await page.keyboard.press("Enter");
  const settings = page.getByRole("region", { name: "Settings" });
  await expect(settings).toBeVisible();

  await page.keyboard.press("Tab");
  await expect(settings.getByRole("button", { name: "English" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(settings.getByRole("button", { name: "Português" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  const localized = page.getByRole("region", { name: "Configurações" });
  await expect(localized).toBeVisible();

  await page.keyboard.press("Tab");
  const highlightPeers = localized.getByRole("checkbox", { name: "Destacar pares" });
  await expect(highlightPeers).toBeFocused();
  await page.keyboard.press("Space");
  await expect(highlightPeers).not.toBeChecked();

  await page.keyboard.press("Tab");
  await expect(localized.getByRole("checkbox", { name: "Destacar mesmo dígito" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    localized.getByRole("checkbox", { name: "Limpar notas dos pares automaticamente" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    localized.getByRole("checkbox", { name: "Pausar ao perder foco da aba" }),
  ).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(localized.getByRole("link", { name: "Projeto no GitHub" })).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(localized).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Configurações" })).toBeFocused();

  const themeToggle = page.getByRole("button", { name: "Mudar para tema escuro" });
  await themeToggle.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Mudar para tema claro" })).toBeFocused();
});

test("keeps borders and focus visible in forced-colors mode", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await openWithSettings(page, "light", "en");
  await expect(page.getByRole("grid", { name: "Sudoku board" })).toBeVisible();

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  const focusedCell = page.locator('[role="gridcell"]:focus');
  await expect(focusedCell).toHaveCount(1);

  const styles = await page.evaluate(() => {
    const board = document.querySelector(".sudoku-board");
    const cell = document.querySelector(".sudoku-cell");
    const selected = document.querySelector(".cell-selected");
    const peer = document.querySelector(".cell-peer");
    const same = document.querySelector(".cell-same");
    const active = document.activeElement;
    if (!board || !cell || !selected || !peer || !same || !active) {
      return null;
    }
    const boardStyle = getComputedStyle(board);
    const cellStyle = getComputedStyle(cell);
    const selectedStyle = getComputedStyle(selected);
    const peerStyle = getComputedStyle(peer);
    const sameStyle = getComputedStyle(same);
    const activeStyle = getComputedStyle(active);
    return {
      forcedColors: window.matchMedia("(forced-colors: active)").matches,
      boardBorderStyle: boardStyle.borderTopStyle,
      boardBorderWidth: boardStyle.borderTopWidth,
      cellBorderStyle: cellStyle.borderRightStyle,
      cellBorderWidth: cellStyle.borderRightWidth,
      selectedOutlineStyle: selectedStyle.outlineStyle,
      selectedOutlineWidth: selectedStyle.outlineWidth,
      peerOutlineStyle: peerStyle.outlineStyle,
      peerOutlineWidth: peerStyle.outlineWidth,
      sameOutlineStyle: sameStyle.outlineStyle,
      sameOutlineWidth: sameStyle.outlineWidth,
      activeOutlineStyle: activeStyle.outlineStyle,
      activeOutlineWidth: activeStyle.outlineWidth,
    };
  });
  expect(styles).not.toBeNull();
  expect(styles?.forcedColors).toBe(true);
  expect(styles?.boardBorderStyle).not.toBe("none");
  expect(Number.parseFloat(styles?.boardBorderWidth ?? "0")).toBeGreaterThanOrEqual(1);
  expect(styles?.cellBorderStyle).not.toBe("none");
  expect(Number.parseFloat(styles?.cellBorderWidth ?? "0")).toBeGreaterThanOrEqual(1);
  expect(styles?.selectedOutlineStyle).not.toBe("none");
  expect(Number.parseFloat(styles?.selectedOutlineWidth ?? "0")).toBeGreaterThanOrEqual(2);
  expect(styles?.peerOutlineStyle).not.toBe("none");
  expect(Number.parseFloat(styles?.peerOutlineWidth ?? "0")).toBeGreaterThanOrEqual(1);
  expect(styles?.sameOutlineStyle).not.toBe("none");
  expect(Number.parseFloat(styles?.sameOutlineWidth ?? "0")).toBeGreaterThanOrEqual(1);
  expect(styles?.activeOutlineStyle).not.toBe("none");
  expect(Number.parseFloat(styles?.activeOutlineWidth ?? "0")).toBeGreaterThanOrEqual(2);

  await page.getByRole("button", { name: "Settings" }).click();
  const panel = page.getByRole("region", { name: "Settings" });
  await expect(panel).toBeVisible();
  const panelBorder = await panel.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.borderTopStyle, width: style.borderTopWidth };
  });
  expect(panelBorder.style).not.toBe("none");
  expect(Number.parseFloat(panelBorder.width)).toBeGreaterThanOrEqual(1);
});
