import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, test } from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function activate(locator: Locator, touch: boolean): Promise<void> {
  if (touch) {
    await locator.tap();
    return;
  }
  await locator.click();
}

test("prompts installation when the browser offers it", async ({ page }, testInfo) => {
  const touch = testInfo.project.name === "mobile";
  await page.goto("/");
  await expect(page.getByRole("grid", { name: "Sudoku board" })).toBeVisible();

  await page.evaluate(() => {
    const store = window as unknown as { installPromptCalls?: number };
    store.installPromptCalls = 0;
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.defineProperties(event, {
      prompt: {
        value: () => {
          store.installPromptCalls = (store.installPromptCalls ?? 0) + 1;
          return Promise.resolve();
        },
      },
      userChoice: {
        value: Promise.resolve({ outcome: "accepted", platform: "web" }),
      },
    });
    window.dispatchEvent(event);
  });

  await activate(page.getByRole("button", { name: "Settings", exact: true }), touch);
  const panel = page.getByRole("region", { name: "Settings" });
  const install = panel.getByRole("button", { name: "Install app" });
  await expect(install).toBeVisible();

  await activate(install, touch);
  await expect(install).toHaveCount(0);
  await expect(panel).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { installPromptCalls?: number }).installPromptCalls ?? 0,
      ),
    )
    .toBe(1);
});

test.describe("iOS install instructions", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  });

  test("explains how to add the app to the home screen", async ({ page }, testInfo) => {
    const touch = testInfo.project.name === "mobile";
    await page.goto("/");
    await expect(page.getByRole("grid", { name: "Sudoku board" })).toBeVisible();

    await activate(page.getByRole("button", { name: "Settings", exact: true }), touch);
    const panel = page.getByRole("region", { name: "Settings" });
    const install = panel.getByRole("button", { name: "Install app" });
    await activate(install, touch);

    const dialog = page.getByRole("dialog", { name: "Add to Home Screen" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleDescription("Open Share, then choose Add to Home Screen.");
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(panel).toBeVisible();
    await expect(install).toBeFocused();

    await activate(install, touch);
    const reopened = page.getByRole("dialog", { name: "Add to Home Screen" });
    await activate(reopened.getByRole("button", { name: "Close" }), touch);
    await expect(reopened).toHaveCount(0);
    await expect(install).toBeFocused();
  });
});
