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

  const themeToggle = page.getByRole("button", { name: "Switch to dark theme" });
  await activate(themeToggle, touch);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();

  await activate(page.getByRole("button", { name: "Settings" }), touch);
  const panel = page.getByRole("region", { name: "Settings" });
  await expect(panel).toBeVisible();
  await expect(page.getByRole("button", { name: "Settings" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await activate(panel.getByRole("button", { name: "Português" }), touch);
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");

  const localizedPanel = page.getByRole("region", { name: "Configurações" });
  await expect(localizedPanel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(localizedPanel).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Configurações" })).toBeFocused();

  const difficultyTrigger = page.getByRole("button", { name: "Dificuldade: Fácil" });
  await activate(difficultyTrigger, touch);
  const chooser = page.getByRole("region", { name: "Escolha uma dificuldade" });
  await expect(chooser).toBeVisible();
  await activate(chooser.getByRole("button", { name: "Difícil" }), touch);

  const confirmation = page.getByRole("alertdialog", { name: "Iniciar um novo jogo?" });
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toHaveAccessibleDescription(
    "Iniciar um puzzle no nível Difícil vai encerrar sua partida atual.",
  );
  await expect(confirmation.getByRole("button", { name: "Continuar jogando" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(confirmation).toHaveCount(0);
  await expect(difficultyTrigger).toBeFocused();

  await activate(difficultyTrigger, touch);
  await activate(
    page.getByRole("region", { name: "Escolha uma dificuldade" }).getByRole("button", {
      name: "Difícil",
    }),
    touch,
  );
  await activate(
    page.getByRole("alertdialog").getByRole("button", { name: "Iniciar novo jogo" }),
    touch,
  );
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Dificuldade: Difícil" })).toBeVisible();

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
  await expect(page.getByRole("button", { name: "Dificuldade: Difícil" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  expect(await page.evaluate(() => new URLSearchParams(window.location.search).get("seed"))).toBe(
    newSeed,
  );

  await activate(page.getByRole("button", { name: "Configurações" }), touch);
  const reopened = page.getByRole("region", { name: "Configurações" });
  await expect(reopened).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(reopened).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Configurações" })).toBeFocused();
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
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Settings" })).toBeEnabled();
});
