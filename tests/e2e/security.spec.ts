import { expect, test } from "@playwright/test";

test("serves a strict CSP without inline scripts and renders the app", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Sudoku" })).toBeVisible();
  await expect(page).toHaveTitle("Sudoku");
  await expect(page.locator("html")).toHaveAttribute("data-theme", /^(light|dark)$/);
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute(
    "content",
    /default-src 'self'/,
  );
  await expect(page.locator("script:not([src])")).toHaveCount(0);
  expect(
    await page.locator("body").evaluate((node) => getComputedStyle(node).backgroundColor),
  ).not.toBe("rgba(0, 0, 0, 0)");
  expect(errors).toEqual([]);
});

test("applies the saved theme and language on a fresh load", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "sudoku.settings.v1",
      JSON.stringify({ theme: "dark", language: "pt-BR" }),
    );
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Puzzles de Sudoku ilimitados com uma interface minimalista.",
  );
  await expect(page.getByRole("heading", { level: 1, name: "Sudoku" })).toBeVisible();
});
