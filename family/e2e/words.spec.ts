// /words in a real browser: a language is picked by reading it, a line is heard, written better, kept and copied, and it prints.
import { expect, test } from "@playwright/test";
import { watchConsole } from "./helpers";

test("somebody who speaks it at home hears a line, writes it better, and copies what they wrote", async ({ page, context, browserName, isMobile }) => {
  // Only Chrome lets a test read what was copied. Safari and Firefox copy it too, and the button says so.
  const problems = watchConsole(page), sounds: string[] = [], reads = browserName === "chromium";
  page.on("request", (r) => { if (r.url().includes("/voice/")) sounds.push(new URL(r.url()).pathname.split("/")[2]); });
  if (reads) await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/words");
  await page.getByRole("button", { name: "આખા દીવા શોધો." }).click();
  await expect(page).toHaveURL(/\/words\?in=gu$/);
  const cups = page.locator("#line-play-h-cups");
  await cups.scrollIntoViewIfNeeded();
  await expect(cups).toContainText("આખા કપ શોધો.");
  await cups.getByRole("button", { name: "Hear this line" }).click();
  await expect.poll(() => sounds).toContain("gu");
  await expect(cups.getByRole("button", { name: "Hear this line" })).toBeVisible({ timeout: 8000 });    // it's said to its end, and the button is back
  await cups.getByRole("button", { name: "Say it better" }).click();
  const box = cups.getByRole("textbox");
  await expect(box).toBeFocused();
  await box.fill("આખા કપ ગોતો.");
  await cups.getByRole("button", { name: "Keep this one" }).click();
  await expect(cups.getByRole("button", { name: "Say it better" })).toBeFocused();
  await expect(page.locator("#words-send")).toBeInViewport();
  await page.getByRole("button", { name: "Copy it" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  if (reads) expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Better: આખા કપ ગોતો.");
  await page.reload();
  await expect(cups).toContainText("આખા કપ ગોતો.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  // The parts are a line of links on a phone, and stand beside the lines on a wide screen.
  await page.getByRole("navigation", { name: "Parts" }).getByRole("link", { name: /A round in a headset/ }).click();
  await expect(page.locator("#xr-h")).toBeInViewport();
  if (!isMobile) await expect(page.getByRole("navigation", { name: "Parts" })).toBeInViewport();
  expect(problems).toEqual([]);
});

test("it prints as two columns, without the buttons and without the website's own pages", async ({ page, isMobile }) => {
  test.skip(isMobile, "paper is the same from a phone");
  await page.goto("/words?in=hi");
  await expect(page.locator(".word-row").first()).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { level: 1, name: "Every word in Purna, in English and हिन्दी" })).toBeVisible();
  await expect(page.locator("#line-play-h-cups")).toBeVisible();
  await expect(page.locator("#line-play-h-cups button").first()).toBeHidden();
  await expect(page.locator("#site")).toBeHidden();
  const [en, own] = await Promise.all([page.locator("#line-play-h-cups .word-en").boundingBox(), page.locator("#line-play-h-cups .word-own").boundingBox()]);
  expect(own!.x).toBeGreaterThan(en!.x + en!.width);
  expect(Math.abs(own!.y - en!.y)).toBeLessThan(12);
});
