import { expect, type Locator, test } from "@playwright/test";

async function activate(locator: Locator, touch: boolean): Promise<void> {
  if (touch) {
    await locator.tap();
    return;
  }
  await locator.click();
}

test("handles pointer, touch, keyboard, notes and digit pad interactions", async ({
  page,
}, testInfo) => {
  const touch = testInfo.project.name === "mobile";
  await page.goto("/");

  const selected = page.locator('[role="gridcell"][aria-selected="true"]');
  const emptyCell = page.getByRole("gridcell", { name: /empty$/ }).first();
  await activate(emptyCell, touch);
  await expect(selected).toHaveCount(1);
  await expect(selected).toHaveAccessibleName(/empty$/);

  const pad = page.getByRole("group", { name: "Digits" });
  await activate(pad.getByRole("button", { name: "Place 1" }), touch);
  await expect(selected).not.toHaveAccessibleName(/empty$/);

  await activate(page.getByRole("button", { name: "Undo" }), touch);
  await expect(selected).toHaveAccessibleName(/empty$/);

  await activate(page.getByRole("button", { name: "Notes" }), touch);
  await activate(pad.getByRole("button", { name: "Toggle note 2" }), touch);
  await expect(selected).toHaveAccessibleName(/notes 2$/);

  await page.keyboard.press("n");
  await expect(page.getByRole("button", { name: "Notes" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.keyboard.press("4");
  await expect(selected).not.toHaveAccessibleName(/notes/);
  await expect(selected).not.toHaveAccessibleName(/empty$/);

  await page.keyboard.press("Backspace");
  await expect(selected).toHaveAccessibleName(/empty$/);
  await page.keyboard.press("Control+z");
  await expect(selected).not.toHaveAccessibleName(/empty$/);
  await page.keyboard.press("Control+Shift+z");
  await expect(selected).toHaveAccessibleName(/empty$/);

  await activate(selected, touch);
  const beforeMove = await selected.getAttribute("aria-label");
  await page.keyboard.press("ArrowDown");
  if ((await selected.getAttribute("aria-label")) === beforeMove) {
    await page.keyboard.press("ArrowUp");
  }
  await expect(selected).not.toHaveAttribute("aria-label", beforeMove ?? "");

  await page.keyboard.press("p");
  await expect(page.getByText("Paused")).toBeVisible();
  await page.keyboard.press("p");
  await expect(page.getByText("Paused")).toHaveCount(0);

  await activate(selected, touch);
  await page.keyboard.press("Shift+Slash");
  const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Place digit")).toBeVisible();
  const actionLefts = await dialog
    .locator("dd")
    .evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().left)));
  expect(new Set(actionLefts).size).toBe(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(selected).toBeFocused();
});

test("pauses when clicking outside the game and resumes when clicking the game", async ({
  page,
}, testInfo) => {
  const touch = testInfo.project.name === "mobile";
  await page.goto("/");
  const board = page.getByRole("grid", { name: "Sudoku board" });
  const boardBox = await board.boundingBox();
  const viewport = page.viewportSize();
  if (!boardBox || !viewport) {
    throw new Error("Missing board box or viewport");
  }
  const click = async (x: number, y: number) => {
    if (touch) {
      await page.touchscreen.tap(x, y);
    } else {
      await page.mouse.click(x, y);
    }
  };

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Paused")).toBeVisible();
  await click(boardBox.x + boardBox.width / 2, boardBox.y + boardBox.height / 2);
  await expect(page.getByText("Paused")).toHaveCount(0);

  if (!touch) {
    await click(1, viewport.height / 2);
    await expect(page.getByText("Paused")).toBeVisible();
    await click(boardBox.x + boardBox.width / 2, boardBox.y + boardBox.height / 2);
    await expect(page.getByText("Paused")).toHaveCount(0);
  }
});

test("keeps a tooltip visible while the pointer moves over it", async ({ page }) => {
  await page.goto("/");
  const pause = page.getByRole("button", { name: "Pause" });
  await pause.hover();
  const tooltip = page.getByText("Pause", { exact: true });
  await expect(tooltip).toBeVisible();
  const tooltipBox = await tooltip.boundingBox();
  expect(tooltipBox).not.toBeNull();
  if (tooltipBox) {
    await page.mouse.move(
      tooltipBox.x + tooltipBox.width / 2,
      tooltipBox.y + tooltipBox.height / 2,
      { steps: 5 },
    );
  }
  await expect(tooltip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tooltip).toHaveCount(0);
});
