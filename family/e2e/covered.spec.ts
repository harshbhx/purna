// Nothing on a page lies over its words, and none of them run off the screen: on the commonest phone (sold as 360 x 800, with
// the browser's own bars it shows 360 x 680), and on a phone held sideways, which has hardly any height. What the page's own
// top and bottom bars cover while it scrolls doesn't count. The film on the home page has a test of its own (home.spec.ts).
import { expect, test } from "./test";
import { covered, keepSettings } from "./helpers";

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

// Made twice as large, a phone shows 180 x 340 of a page, and in a round nothing can be scrolled out of the way.
test("a round on a phone zoomed to 200 percent: the words leave the lamps clear, and no button is cut off", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a wide screen has room");
  await page.setViewportSize({ width: 180, height: 340 });
  await keepSettings(page, { practice: true });
  await page.goto("/play");
  const box = async (of: string) => (await page.locator(of).boundingBox())!, press = (id: string) => page.locator(id).dispatchEvent("click");
  await press("#play-start");
  await expect(page.locator("#play-says")).toHaveText("One of these is whole. Tap it.");
  const lesson = await box("#play-says > span");
  expect(lesson.y + lesson.height).toBeLessThan(150);              // the three lamps begin right under it
  await press("#play-skip");
  await expect(page.locator("#play-says")).toHaveText("Light every whole lamp. Drag to look around.");
  expect((await box("#play-says > span")).height).toBeLessThan(100);
  for (const id of ["#play-pause", "#look-left", "#look-right"]) {
    const b = await box(id);
    expect([b.x >= 0, b.x + b.width <= 180, b.y >= 0, b.y + b.height <= 340, b.height >= 48], id).toEqual([true, true, true, true, true]);
  }
});

test("the link for therapists on the home page stands clear of its picture, however long it is in a language", async ({ page }) => {
  for (const [width, lang] of [[360, "en"], [360, "fr"], [820, "hi"], [1280, "fr"]] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`/?lang=${lang}`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    const door = page.locator("section > a[href='/for-therapists']"), at = async (what: string) => (await door.locator(what).boundingBox())!;
    const words = await at("> span"), picture = await at("> svg");
    const apart = words.x + words.width <= picture.x + 12 || picture.y + picture.height <= words.y + 24;      // the panel in the picture begins 10 of 440 in from its edge
    expect(apart, `${lang} at ${width}: ${JSON.stringify({ words, picture })}`).toBe(true);
  }
});

// The commonest laptops, with and without the browser's own bars. Hindi and Gujarati need more room between lines.
test("on a laptop the home page's first line stays under the top bar, with Start on the screen, in every language", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have a layout of their own");
  test.setTimeout(120_000);
  for (const lang of ["en", "es", "fr", "pt", "hi", "gu"]) {
    await page.goto(`/?lang=${lang}`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of [[1366, 768], [1366, 650], [1280, 720], [1536, 730]]) {
      await page.setViewportSize({ width, height });
      const at = async (what: string) => (await page.locator(what).first().boundingBox())!, bar = await at("header"), line = await at("#hero-h"), start = await at("#start"), where = `${lang} at ${width} x ${height}`;
      expect(line.y - (bar.y + bar.height), where).toBeGreaterThan(-2);
      expect(start.y + start.height, where).toBeLessThanOrEqual(height);
    }
  }
});

// A laptop's page made four times as large, as somebody has it who sees poorly, shows as little as a phone held sideways, and it's no
// wider than one held upright.
for (const [width, height] of [[320, 256], [360, 225]] as const) test(`a laptop zoomed to 400 percent (${width} x ${height}): the words of a round stand clear, and Settings can be gone through by keyboard`, async ({ page, isMobile }) => {
  test.skip(isMobile, "nobody zooms a phone that far");
  test.setTimeout(60_000);
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await keepSettings(page, { view: "drawing", level: "easy", large: true });
  await page.goto("/play");
  await page.locator("#play-start").click();
  const words = () => page.evaluate(() => {
    const box = (q: string) => document.querySelector(q)?.getBoundingClientRect(), w = box("#play-says > span")!;
    return { whole: w.left >= 0 && w.top >= 0 && w.right <= innerWidth && w.bottom <= innerHeight, lines: Math.round(w.height / 24), under: ["#play-pause", "#play-enough", "#look-left", "#look-right"].filter((q) => { const b = box(q); return b && b.left < w.right && b.right > w.left && b.top < w.bottom && b.bottom > w.top; }) };
  });
  await expect(page.locator("#play-says")).toHaveText("Light every whole lamp. Drag to look around.");
  expect(await words()).toMatchObject({ whole: true, under: [] });
  await page.clock.runFor(30_000);
  await expect(page.locator("#play-says")).toHaveText("Light every whole lamp. Press Done when you’ve finished.");
  expect(await words()).toMatchObject({ whole: true, under: [] });

  await page.goto("/play");
  await page.locator("#play-settings").click();
  await page.clock.runFor(500);
  const hidden: string[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const at = await page.evaluate(() => {
      const e = document.activeElement!, bar = document.querySelector("#settings-done")!.parentElement!, b = (e.closest("label") ?? e).getBoundingClientRect(), top = bar.getBoundingClientRect().top;
      return { last: e.id === "settings-done", bar: innerHeight - top, under: !bar.contains(e) && b.bottom > top + 1 && b.top > 60 ? (e.id || e.getAttribute("name") || e.tagName) : "" };
    });
    if (at.under) hidden.push(at.under);
    if (!i) expect(at.bar).toBeLessThan(height * 0.35);
    if (at.last) break;
  }
  expect(hidden).toEqual([]);
});

test("on a phone held sideways the lamps beside Done can be pressed: only the button lies over the table", async ({ page, isMobile }) => {
  test.skip(!isMobile, "it's about a phone");
  await page.setViewportSize({ width: 653, height: 280 });            // a folded one: the lowest there is
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await keepSettings(page, { view: "drawing", level: "easy" });
  await page.goto("/play");
  await page.locator("#play-start").click();
  await page.clock.runFor(30_000);
  const done = (await page.locator("#play-enough").boundingBox())!;
  const under = (x: number) => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e?.closest("#play-table") ? "the table" : e?.closest("button")?.id ?? e?.tagName; }, [x, done.y + done.height / 2]);
  expect([await under(done.x - 20), await under(done.x + done.width / 2), await under(done.x + done.width + 20)]).toEqual(["the table", "play-enough", "the table"]);
});
