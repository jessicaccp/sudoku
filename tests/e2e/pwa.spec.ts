import { expect, type Locator, test } from "@playwright/test";
import { createGame } from "../../src/game/reducer";
import { serializeGame } from "../../src/game/serialize";
import { patternGrid } from "../fixtures/grid";

function savedGame(): string {
  const solution = patternGrid();
  const givens = solution.slice();
  givens[0] = 0;
  givens[1] = 0;
  givens[2] = 0;
  return serializeGame(createGame({ seed: "pwa-check", difficulty: "easy", givens, solution }));
}

async function activate(locator: Locator, touch: boolean): Promise<void> {
  if (touch) {
    await locator.tap();
    return;
  }
  await locator.click();
}

test("serves a web manifest with icons and social metadata", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "./manifest.webmanifest",
  );

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifestUrl = new URL(manifestHref ?? "", page.url()).toString();
  const manifestResponse = await page.request.get(manifestUrl);
  expect(manifestResponse.ok()).toBe(true);
  const manifest = (await manifestResponse.json()) as {
    name: string;
    short_name: string;
    start_url: string;
    display: string;
    theme_color: string;
    background_color: string;
    icons: { src: string; sizes: string; type: string; purpose: string }[];
  };
  expect(manifest).toMatchObject({
    name: "Sudoku",
    short_name: "Sudoku",
    start_url: "./",
    display: "standalone",
    theme_color: "#fcfcf9",
    background_color: "#fcfcf9",
  });
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ src: "icons/icon-192.png", sizes: "192x192", purpose: "any" }),
      expect.objectContaining({ src: "icons/icon-512.png", sizes: "512x512", purpose: "any" }),
      expect.objectContaining({
        src: "icons/icon-maskable-512.png",
        sizes: "512x512",
        purpose: "maskable",
      }),
    ]),
  );
  for (const icon of manifest.icons) {
    const iconResponse = await page.request.get(new URL(icon.src, manifestUrl).toString());
    expect(iconResponse.ok()).toBe(true);
    expect(iconResponse.headers()["content-type"]).toContain("image/png");
    const bytes = await iconResponse.body();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const [width, height] = icon.sizes.split("x").map(Number);
    expect(view.getUint32(16)).toBe(width);
    expect(view.getUint32(20)).toBe(height);
  }

  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "./icons/icon.svg");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    "./icons/apple-touch-icon.png",
  );
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Sudoku");
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    "content",
    "Unlimited Sudoku puzzles with a minimalist interface.",
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    "https://jessicaccp.github.io/sudoku/",
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://jessicaccp.github.io/sudoku/icons/icon-512.png",
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary");
});

test("reloads and plays offline once the service worker controls the page", async ({
  page,
  context,
}, testInfo) => {
  const touch = testInfo.project.name === "mobile";
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });

  await page.addInitScript((saved) => {
    localStorage.setItem("sudoku.save.v1", saved);
  }, savedGame());
  await page.goto("/");
  await expect(page.getByRole("grid", { name: "Sudoku board" })).toBeVisible();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) => {
        navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), {
          once: true,
        });
      });
    }
  });
  expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("grid", { name: "Sudoku board" })).toBeVisible();
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);

  const emptyCell = page.getByRole("gridcell", { name: /empty$/ }).first();
  await activate(emptyCell, touch);
  await activate(page.getByRole("button", { name: "Place 1" }), touch);
  await expect(page.locator('[role="gridcell"][aria-selected="true"]')).toContainText("1");
  expect(errors).toEqual([]);
});
