import { expect, type Locator, test } from "@playwright/test";
import { createGame } from "../../src/game/reducer";
import { serializeGame } from "../../src/game/serialize";
import { patternGrid } from "../fixtures/grid";

async function activate(locator: Locator, touch: boolean): Promise<void> {
  if (touch) {
    await locator.tap();
    return;
  }
  await locator.click();
}

test("persists notes across reload", async ({ page }, testInfo) => {
  const touch = testInfo.project.name === "mobile";
  await page.goto("/");
  const emptyCell = page.getByRole("gridcell", { name: /empty$/ }).first();
  await activate(emptyCell, touch);
  await activate(page.getByRole("button", { name: "Notes" }), touch);
  await activate(
    page.getByRole("group", { name: "Digits" }).getByRole("button", { name: "Toggle note 2" }),
    touch,
  );

  const selected = page.locator('[role="gridcell"][aria-selected="true"]');
  await expect(selected).toHaveAccessibleName(/notes 2$/);
  const seed = await page.evaluate(() => new URLSearchParams(window.location.search).get("seed"));
  expect(seed).toBeTruthy();

  await page.reload();
  await expect(page.getByRole("grid", { name: "Sudoku board" })).toBeVisible();
  await expect(page.locator('[role="gridcell"][aria-selected="true"]')).toHaveAccessibleName(
    /notes 2$/,
  );
  const restoredSeed = await page.evaluate(() =>
    new URLSearchParams(window.location.search).get("seed"),
  );
  expect(restoredSeed).toBe(seed);
});

test("opens settings, switches language and theme, and starts a new game", async ({
  page,
}, testInfo) => {
  const touch = testInfo.project.name === "mobile";
  await page.goto("/");
  await expect(page.getByRole("grid", { name: "Sudoku board" })).toBeVisible();
  const initialSeed = await page.evaluate(() =>
    new URLSearchParams(window.location.search).get("seed"),
  );

  await activate(page.getByRole("button", { name: "Menu" }), touch);
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();

  await dialog.getByRole("radio", { name: "Dark" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await dialog.getByRole("radio", { name: "Português" }).check();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");

  const localizedDialog = page.getByRole("dialog", { name: "Configurações" });
  await localizedDialog.getByLabel("Dificuldade").selectOption("hard");
  await activate(localizedDialog.getByRole("button", { name: "Iniciar novo jogo" }), touch);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Difícil", { exact: true })).toBeVisible();

  const newSeed = await page.evaluate(() =>
    new URLSearchParams(window.location.search).get("seed"),
  );
  expect(newSeed).toBeTruthy();
  expect(newSeed).not.toBe(initialSeed);
  expect(new URL(page.url()).searchParams.get("d")).toBe("hard");
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem("sudoku.save.v1");
        return raw ? (JSON.parse(raw) as { seed?: string }).seed : null;
      }),
    )
    .toBe(newSeed);

  await page.reload();
  await expect(page.getByText("Difícil", { exact: true })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  expect(await page.evaluate(() => new URLSearchParams(window.location.search).get("seed"))).toBe(
    newSeed,
  );

  await activate(page.getByRole("button", { name: "Menu" }), touch);
  const reopened = page.getByRole("dialog", { name: "Configurações" });
  await expect(reopened).toBeVisible();
  await expect(reopened).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(reopened).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});

test("shows the win panel after solving a puzzle and starts another game", async ({
  page,
}, testInfo) => {
  const touch = testInfo.project.name === "mobile";
  const solution = patternGrid();
  const givens = solution.slice();
  givens[0] = 0;
  const saved = serializeGame(
    createGame({ seed: "e2e-win", difficulty: "easy", givens, solution }),
  );
  await page.addInitScript((raw) => {
    localStorage.setItem("sudoku.save.v1", raw);
    localStorage.setItem("sudoku.settings.v1", JSON.stringify({ theme: "light", language: "en" }));
  }, saved);
  await page.goto("/");

  const emptyCell = page.getByRole("gridcell", { name: /empty$/ }).first();
  await activate(emptyCell, touch);
  const firstDigit = solution[0] ?? 1;
  await activate(
    page
      .getByRole("group", { name: "Digits" })
      .getByRole("button", { name: `Place ${firstDigit}` }),
    touch,
  );

  const winHeading = page.getByRole("heading", { name: "Puzzle solved" });
  await expect(winHeading).toBeVisible();
  await expect(page.getByText("0 mistakes")).toBeVisible();
  await expect(page.getByText(/Time: \d\d:\d\d/)).toBeVisible();
  const playAgain = page.getByRole("button", { name: "Play again" });
  await expect(playAgain).toBeFocused();

  await activate(playAgain, touch);
  await expect(winHeading).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Menu" })).toBeEnabled();
});
