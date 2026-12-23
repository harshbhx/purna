// Keyboard only: the skip link, the plate, the line test and the code form. (Rounds and tabs: family.spec.ts.)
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
  await page.goto("/science");
  const line = page.getByRole("slider", { name: "A line. Mark its middle." });
  await line.focus();
  for (let i = 0; i < 15; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator("#line-test")).toContainText("That’s the middle.");
});

test("the code form works from the keyboard and Enter submits", async ({ page, isMobile }) => {
  test.skip(isMobile, "no hardware keyboard on the phone project");
  await page.goto("/family");
  await page.getByLabel("Code", { exact: true }).focus();
  await page.keyboard.type("PETAL-2222");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("What do you call them?")).toBeFocused();
  await page.keyboard.type("Papa");
  await page.keyboard.press("Enter");
  await expect(page.locator("#pair-msg [role=alert]")).toContainText(/code/i);
});
