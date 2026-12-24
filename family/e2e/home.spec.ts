// The public pages in a real browser: the film at the top, every page's one job, links, languages, phones.
import { expect, test, type Page } from "./test";
import { shotAt, SQUARE, type Ends } from "../web/src/lib/story";
import { PAGES as ALL } from "../scripts/pages";
import { sendDemoSessions, watchConsole } from "./helpers";

const PAGES = ALL.filter((p) => !p.hidden && !["/play", "/xr", "/docs", "/install"].includes(p.path)).map((p) => p.path);      // those four have their own tests
const spill = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
/** Goes to a point of the film, from 0 at its start to 1 at its end, and waits for the picture to catch up. */
const film = async (page: Page, p: number) => {
  await page.evaluate((k) => { const s = document.getElementById("story")!; window.scrollTo({ top: s.offsetTop + k * (s.offsetHeight - innerHeight), behavior: "instant" }); }, p);
  await page.waitForTimeout(900);
};
const line = (page: Page, i: number) => page.locator(`[data-line="${i}"]`);

test("home opens on the plate: turn it, he eats the rest, and the whole home is behind it", async ({ page }) => {
  const problems = watchConsole(page);
  const res = await page.goto("/");
  const csp = res!.headers()["content-security-policy"];
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self'");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("He left half his plate.");
  await expect(page.locator("#start")).toHaveAttribute("href", "/play");
  await expect(page.locator("#story")).toHaveAttribute("data-on", "true", { timeout: 20_000 });       // the moving picture has taken over from the still one
  await expect(line(page, 0)).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Turn the plate" }).click();
  await expect(line(page, 1)).toHaveCSS("opacity", "1", { timeout: 15_000 });
  await expect(line(page, 0)).toHaveCSS("opacity", "0");
  await film(page, 0.79);
  await expect(line(page, 2)).toHaveCSS("opacity", "1");
  await film(page, 1);
  await expect(line(page, 3)).toHaveCSS("opacity", "1");
  await expect(page.locator("#honest-label")).toHaveText("A practice tool, not a medical device. First pilot in preparation.");
  await expect(page.locator("#honest-label")).toBeInViewport();
  expect(problems).toEqual([]);
});

/** Dots of the stage that are purple, like the rug under the table: his home has come into the picture. */
const purple = async (page: Page) => {
  const shot = `data:image/png;base64,${(await page.locator(".story-film").screenshot()).toString("base64")}`;
  return page.evaluate(async (src) => {
    const im = new Image(); im.src = src; await im.decode();
    const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = im.width; c.height = im.height; g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4 * 97) if (d[i + 2] > d[i] + 25 && d[i + 2] > d[i + 1] + 40) n++;
    return n;
  }, shot);
};

test("the film is the same with a graphics chip and without one", async ({ page }) => {
  test.setTimeout(120_000);
  // First as this machine does it. Most test machines only play a chip and own up to it, so the page takes the pen; a Mac has a
  // real one. Then the other way: one that keeps quiet about playing it, or one that has none.
  let other: "pen" | "chip" | null = null;
  for (const turn of [1, 2]) {
    if (other === "chip") await page.addInitScript(() => { const get = WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter = function (k: number) { return k === 0x9246 || k === this.RENDERER ? "a chip" : get.call(this, k); }; });
    if (other === "pen") await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, ...a: unknown[]) => unknown; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) { return a[0] === "webgl2" ? null : get.apply(this, a); } as never; });
    await page.goto("/");
    if (turn === 2 && other === "chip" && !(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2")))) break;      // nothing here plays one
    await expect(page.locator("#story")).toHaveAttribute("data-on", "true", { timeout: 20_000 });
    const by = (await page.locator(".story-film").getAttribute("data-by"))!;
    if (other) expect(by).toBe(other);
    other = by === "pen" ? "chip" : "pen";
    const before = await purple(page);                                           // a few of the words' own edges
    expect(before, by).toBeLessThan(40);
    await film(page, 0.5);
    await expect.poll(() => purple(page), { message: by, timeout: 20_000 }).toBeGreaterThan(before + 100);
  }
});

test("on a short phone the plate stands under the words, and the film starts where the still one is", async ({ page, isMobile }) => {
  test.skip(!isMobile, "one kind of screen is enough");
  // The commonest Android phones, an iPhone 15 and an iPhone SE, with the browser's own bars in view; and two held sideways.
  for (const [width, height] of [[360, 680], [393, 659], [375, 553], [740, 330], [932, 380]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("link", { name: "I’m a therapist" })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const now = await page.evaluate(() => {
      const box = (q: string) => document.querySelector(q)!.getBoundingClientRect(), pin = box(".story-pin"), plate = box(".story-plate"), turn = box(".story-turn");
      const ends = [...document.querySelectorAll<HTMLElement>(".story-words")].map((x) => x.offsetTop + x.offsetHeight);
      return { x: plate.left + plate.width / 2, y: plate.top - pin.top + plate.height / 2, wide: plate.width, ends, turn: turn.height, links: [box("#start").bottom, box("#story a[href='/for-therapists']").bottom], h1: box("#hero-h"), bar: box(".site-header").bottom };
    }), size = `${width} x ${height}`, film = shotAt(width, height, 0, height, now.ends as unknown as Ends);
    expect(Math.abs(film.x - now.x) + Math.abs(film.y - now.y) + Math.abs(film.s * SQUARE - now.wide), size).toBeLessThan(1);
    const half = (now.wide * 27) / SQUARE / 2;                                                      // the plate is 27 cm of its picture's 46
    if (height > width) expect(now.y - half, size).toBeGreaterThan(Math.max(...now.links));
    else { expect(now.x - half, size).toBeGreaterThan(now.h1.right - 60); expect(now.y - half, size).toBeGreaterThanOrEqual(now.bar - 1); }
    expect(now.h1.top, `${size}: the first line clears the top bar`).toBeGreaterThanOrEqual(now.bar - 4);
    expect(Math.max(...now.links), `${size}: both links in view`).toBeLessThan(height);
    expect(now.links[1], `${size}: both links side by side`).toBeLessThanOrEqual(now.links[0]);
    expect(now.turn, `${size}: the button's words on one line`).toBeLessThan(60);
  }
});

test("what's further down the page is there before anyone scrolls to it", async ({ page }) => {
  await page.goto("/");
  const missing = () => page.$$eval("main img", (all) => (all as HTMLImageElement[]).filter((x) => !x.complete || !x.naturalWidth).map((x) => x.currentSrc || x.src));
  await expect.poll(missing, { timeout: 60_000 }).toEqual([]);
});

test("a mouse can take the plate by its edge and turn it", async ({ page, isMobile }) => {
  test.skip(isMobile, "on a phone, up and down scrolls");
  await page.goto("/");
  await expect(page.locator("#story")).toHaveAttribute("data-on", "true", { timeout: 20_000 });
  const { width: w, height: h } = page.viewportSize()!, r = 11 * (Math.min(h * 0.86, w * 0.5) / 27), [x, y] = [w * 0.715, h * 0.535];
  await page.mouse.move(x - r, y);
  await page.mouse.down();
  for (let a = 180; a <= 330; a += 10) await page.mouse.move(x + r * Math.cos((a * Math.PI) / 180), y + r * Math.sin((a * Math.PI) / 180));
  await page.mouse.up();
  const at = await page.evaluate(() => scrollY / (document.getElementById("story")!.offsetHeight - innerHeight));
  expect(at).toBeGreaterThan(0.13);
  expect(at).toBeLessThan(0.24);
});

test("one page fades into the next, and the browser may fetch it as soon as somebody reaches for the link", async ({ page, request }) => {
  await page.addInitScript(() => addEventListener("pagereveal", (e) => { (window as { faded?: boolean }).faded = !!(e as Event & { viewTransition?: unknown }).viewTransition; }));
  const faded = () => page.evaluate(() => (window as { faded?: boolean }).faded);
  const res = await page.goto("/for-families");
  expect(res!.headers()["speculation-rules"]).toBe('"/speculation.json"');
  const rules = await request.get("/speculation.json");
  expect(rules.headers()["content-type"]).toContain("application/speculationrules+json");
  expect((await rules.json()).prefetch).toHaveLength(1);
  test.skip(!(await page.evaluate(() => "onpagereveal" in window)), "this browser goes from page to page without a fade");
  await page.getByRole("contentinfo").getByRole("link", { name: "Science" }).click();
  await expect(page).toHaveURL(/\/science$/);
  await expect.poll(faded).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("contentinfo").getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect.poll(faded).toBe(false);
});

test("with reduced motion the same four lines stand still, each with its picture", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const i of [0, 1, 2, 3]) await expect(line(page, i)).toHaveCSS("opacity", "1");
  await expect(page.locator(".story-film")).toBeHidden();
  await expect(page.getByRole("button", { name: "Turn the plate" })).toBeHidden();
  expect(await page.evaluate(() => { const s = document.getElementById("story")!; return s.offsetHeight / innerHeight; })).toBeLessThan(6);
});

test("without scripts, the public pages still say everything", async ({ browser }) => {
  const c = await browser.newContext({ javaScriptEnabled: false }), page = await c.newPage();
  for (const path of ["/", "/for-families", "/science"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("not a medical device");
  }
  await c.close();
});

test("every public page opens cleanly, says what Purna isn't, and never scrolls sideways", async ({ page }) => {
  test.setTimeout(150_000);
  const problems = watchConsole(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("body")).toContainText("not a medical device");
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => spill(page), { message: `${path} at ${width}`, timeout: 10_000 }).toBeLessThanOrEqual(1);      // a new width takes a moment, and /look sets up a whole room at the same time. (Safari's engine may round one pixel up.)
    }
  }
  expect(problems).toEqual([]);
});

// The pages are written before anybody opens them. A date the browser would write in another way makes React throw that away and draw it all again.
test("in Indian English, no public page is drawn twice", async ({ browser }) => {
  test.setTimeout(120_000);
  const c = await browser.newContext({ locale: "en-IN", timezoneId: "Asia/Kolkata", reducedMotion: "reduce" }), page = await c.newPage(), problems = watchConsole(page);
  for (const path of PAGES) { await page.goto(path); await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1); await page.waitForTimeout(150); }
  expect(problems).toEqual([]);
  await c.close();
});

test("every link on the public pages leads somewhere, and every picture loads", async ({ page, request }) => {
  test.setTimeout(120_000);
  const seen = new Set<string>();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const href of await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")!))) seen.add(href);
    await page.$$eval("img", (ims) => ims.forEach((im) => { (im as HTMLImageElement).loading = "eager"; }));
    await expect.poll(() => page.$$eval("img", (ims) => ims.every((im) => (im as HTMLImageElement).complete))).toBe(true);      // not waitForFunction: it needs eval, which the CSP refuses
    expect(await page.$$eval("img", (ims) => ims.filter((im) => !(im as HTMLImageElement).naturalWidth).map((im) => (im as HTMLImageElement).src)), path).toEqual([]);
  }
  for (const href of seen) {
    if (/^(https:|mailto:|#)/.test(href)) continue;
    const r = await request.get(href.split("#")[0] || "/");
    expect(r.status(), href).toBe(200);
  }
});

test("links in emails sent before the new site still land in the right place", async ({ context }) => {
  for (const [old, now] of [["/#families", "/for-families"], ["/#therapists", "/for-therapists"], ["/#code", "/family"], ["/#get", "/devices"], ["/#feedback", "/about#feedback"], ["/#research", "/docs/research"], ["/#try", "/play"]]) {
    const page = await context.newPage();                                      // each opens in a tab of its own
    await page.goto(old);
    await expect(page, old).toHaveURL(new RegExp(now.replace("/", "\\/") + "$"));
    await page.close();
  }
});

test("the breakfast test: count the blueberries, and see what left the table", async ({ page }) => {
  await page.goto("/");
  const it = page.locator("#notice");
  await it.scrollIntoViewIfNeeded();
  await it.getByRole("button", { name: "Start counting" }).click();
  await expect(it.getByText("How many were there?")).toBeVisible({ timeout: 20_000 });
  await it.getByRole("button", { name: "12" }).click();
  await expect(it).toContainText("There were eleven.");
  await expect(it).toContainText("four things left the table");
  for (const x of ["The tea", "The glasses", "The pills", "The phone"]) await expect(it.getByText(x, { exact: true })).toBeVisible();
});

test("the line test: mark the middle, then see where someone with neglect would", async ({ page }) => {
  await page.goto("/science");
  const slider = page.getByRole("slider", { name: "A line. Mark its middle." });
  await slider.scrollIntoViewIfNeeded();
  const box = (await slider.boundingBox())!;
  await slider.click({ position: { x: box.width * 0.4, y: box.height / 2 } });
  await expect(page.getByText("You’re 20% left of the middle.")).toBeVisible();
  await expect(page.getByText(/feels sure it’s the middle/)).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText(/feels sure it’s the middle/)).toHaveCount(0);
});

test("on a clinic's computer the first thing to press is in view before anyone scrolls", async ({ page, isMobile }) => {
  test.skip(isMobile, "a wide screen that isn't tall");
  await page.setViewportSize({ width: 1366, height: 650 });                  // 1366 by 768, and the browser and the taskbar take the rest
  for (const [path, words] of [["/for-therapists", "Open the example"], ["/pilot", "Print it on one page"], ["/partners", "Start a round"], ["/results", "How often is it wrong?"], ["/testers", "Print the page"], ["/along", "Watch"]] as const) {
    await page.goto(path);
    await expect(page.locator("main").getByText(words, { exact: true }).first(), path).toBeInViewport({ ratio: 1 });
  }
});

test("every form field has a label", async ({ page }) => {
  for (const path of ["/", "/family", "/devices", "/for-therapists"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const unlabelled = await page.$$eval("input, textarea, select", (els) =>
      els.filter((e) => !e.closest("label") && !(e.id && document.querySelector(`label[for="${e.id}"]`))).map((e) => e.outerHTML));
    expect(unlabelled, path).toEqual([]);
  }
});

test("a bad pairing code gets a plain answer", async ({ page }) => {
  await page.goto("/family");
  await page.getByLabel("Code", { exact: true }).fill("222 222");
  await page.getByLabel("What do you call them?").fill("Papa");
  await page.getByRole("button", { name: "Open the page" }).click();
  await expect(page.getByRole("alert")).toHaveText("We couldn't find that code. Check it on the glasses.");
});

test("a code opens their own page, at the top", async ({ page, request }) => {
  const code = await sendDemoSessions(request);
  await page.goto("/family");
  await page.getByLabel("Code", { exact: true }).fill(code);
  await page.getByLabel("What do you call them?").fill("Papa");
  await page.getByRole("button", { name: "Open the page" }).click();
  await expect(page.getByRole("heading", { name: /Papa/ }).first()).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("on a phone the header folds into a menu", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog");
  await expect(menu.getByRole("link", { name: "Help" })).toHaveAttribute("href", "/docs");
  await menu.getByRole("link", { name: "How it works" }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator("#how-h")).toBeInViewport();
});

test("shares with a preview card and installs like an app: every file the page points to exists", async ({ page, request }) => {
  await page.goto("/");
  const meta = (sel: string) => page.locator(sel).getAttribute("content");
  // A chat shows the name of the site by itself, so the title says what's there.
  expect(await meta('meta[property="og:site_name"]')).toBe("Purna");
  expect(await meta('meta[property="og:title"]')).toBe("Practice for the side they miss after a stroke");
  expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
  const og = new URL((await meta('meta[property="og:image"]'))!);
  const img = await request.get(og.pathname);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toContain("image/jpeg");

  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const man = await (await request.get(href!)).json();
  expect(man).toMatchObject({ name: "Purna", start_url: "/family", display: "standalone" });
  expect(man.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);
  for (const icon of man.icons) expect((await request.get(icon.src)).status()).toBe(200);
  expect((await request.get((await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"))!)).status()).toBe(200);
});

test("the therapist and join pages stay out of search results, and in a chat say what they are but not their address", async ({ page }) => {
  for (const [path, says] of [["/doctor", "A family has shared their rounds with you"], ["/join", "You’re invited to a family’s page"]]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", says);
    // The key stands in the address, so nobody is given a tidier one to share instead.
    await expect(page.locator('meta[property="og:url"]')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  }
});

test("Purna opens in English whatever the browser speaks, and changes when someone asks", async ({ browser }) => {
  const c = await browser.newContext({ locale: "es-ES" }), page = await c.newPage();
  await page.goto("/about");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("contentinfo").getByRole("button", { name: /Language/ }).click();
  await page.getByRole("button", { name: /Español/ }).or(page.getByRole("menuitemradio", { name: /Español/ })).first().click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.goto("/devices");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.goto("/devices?lang=en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await c.close();
});

for (const lang of ["es", "fr", "pt", "hi", "gu"]) {
  test(`in ${lang}, nothing is cut off on a small phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of PAGES) {
      await page.goto(`${path}?lang=${lang}`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect.poll(() => spill(page), { message: path }).toBeLessThanOrEqual(0);
    }
  });
}

test("about lists what people said, with a link to each change", async ({ page }) => {
  await page.goto("/about#feedback");
  const list = page.locator("#feedback-list > li");
  await expect(list).toHaveCount(6);
  await page.getByRole("button", { name: /^Show all/ }).click();
  await expect(list).toHaveCount(23);
  await expect(page.locator("#feedback")).toContainText("29 wrote back");
  await expect(page.locator("#feedback")).toContainText(/isn’t an endorsement|not an endorsement/);
  await expect(list.first().getByRole("link", { name: "#139" })).toHaveAttribute("href", "https://github.com/harshbhx/purna/pull/139");
});

test("tell me when it's ready: join for a headset, spot the typo, undo, and never leave the page", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/#tell-me");
  await expect(page.locator("#tell-me")).toBeInViewport();
  await page.locator("#tell-me").getByText("Samsung Galaxy XR", { exact: false }).click();
  await expect(page.getByRole("radio", { name: /Galaxy/ })).toBeChecked();
  await page.getByLabel("Your email").fill("someone@example.com");
  await page.getByRole("button", { name: "Tell me", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText(/when Purna is ready for Samsung Galaxy\sXR\./);
  await expect(page.locator("#tell-me")).toContainText("someone@example.com");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("status")).toHaveText("Removed. We won’t write.");
  expect(problems).toEqual([]);
});

test("the two pages to print, the logo and the kit are really there", async ({ request }) => {
  for (const [f, type] of [["/print/fridge-card.pdf", "pdf"], ["/print/starting-line.pdf", "pdf"], ["/logos/purna-brand.zip", "zip"], ["/logos/purna-logo.svg", "svg"]] as const) {
    const r = await request.get(f);
    expect(r.status(), f).toBe(200);
    expect(r.headers()["content-type"], f).toContain(type);
  }
});
