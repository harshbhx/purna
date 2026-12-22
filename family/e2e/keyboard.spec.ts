// Keyboard only: skip link, the line test, the code form, and session dialogs that give focus back.
import { expect, test } from "@playwright/test";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("the first Tab offers Skip to the content, and it lands in main", async ({ page, isMobile }) => {
  test.skip(isMobile, "no hardware keyboard on the phone project");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to the content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("the line test moves with the arrow keys and marks with Enter", async ({ page, isMobile }) => {
  test.skip(isMobile, "no hardware keyboard on the phone project");
  await page.goto("/");
  const line = page.getByRole("slider", { name: "A line. Mark its middle." });
  await line.focus();
  for (let i = 0; i < 15; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator("#line-test")).toContainText("Right in the middle.");
});

test("the code form works from the keyboard and Enter submits", async ({ page, isMobile }) => {
  test.skip(isMobile, "no hardware keyboard on the phone project");
  await page.goto("/family");
  await page.getByLabel("Code", { exact: true }).focus();
  await page.keyboard.type("DIYA-2222");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("What do you call them?")).toBeFocused();
  await page.keyboard.type("Papa");
  await page.keyboard.press("Enter");
  await expect(page.locator("#pair-msg [role=alert]")).toContainText(/code/i);
});

test("a session opens with Enter, closes with Escape, and focus goes back to its card", async ({ page, isMobile }) => {
  test.skip(isMobile, "no hardware keyboard on the phone project");
  await page.goto("/family#example");
  const card = page.locator("#earlier .session-card").first();
  await card.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(card).toBeFocused();
});
