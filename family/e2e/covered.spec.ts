// Nothing on a page lies over its words, and none of them run off the screen: on the commonest phone (sold as 360 x 800, with
// the browser's own bars it shows 360 x 680), and on a phone held sideways, which has hardly any height. What the page's own
// top and bottom bars cover while it scrolls doesn't count. The film on the home page has a test of its own (home.spec.ts).
import { expect, test } from "@playwright/test";
import { covered } from "./helpers";

const PAGES = ["/", "/play", "/for-families", "/for-therapists", "/devices", "/look", "/along", "/words?in=gu", "/science", "/results", "/pilot", "/trust", "/partners", "/about", "/guides", "/docs", "/docs/safety", "/guides/eating-half-the-plate", "/family", "/family#example", "/family#example/rounds", "/family#example/therapist", "/doctor#demo", "/doctor#demo/papa"];

for (const [how, width, height] of [["upright", 360, 680], ["held sideways", 740, 330]] as const) test(`no word is covered or cut off on a phone ${how}`, async ({ page, isMobile }) => {
  test.skip(!isMobile, "a wide screen has room");
  test.setTimeout(180_000);
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of PAGES) {
    await page.goto("about:blank");
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const all = await page.evaluate(() => document.documentElement.scrollHeight), bad = new Set<string>();
    for (let y = 0; y < Math.min(all, 14_000); y += Math.round(height * 0.7)) {
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
      for (const x of await page.evaluate(covered)) bad.add(x);
    }
    // The family's page has another small thing for every day of the week, each with a picture of its own.
    const another = page.locator("#tip").getByRole("button");
    if (await another.count()) for (let day = 0; day < 6; day++) { await another.click(); await page.locator("#tip").evaluate((e) => e.scrollIntoView({ block: "center" })); for (const x of await page.evaluate(covered)) bad.add(x); }
    expect([...bad], path).toEqual([]);
  }
});
