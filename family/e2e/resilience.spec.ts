// What happens when things go wrong: a wrong address, a narrow screen, a server that is down, storage that is blocked.
import { expect, test, type Page } from "./test";
import { CUT_OFF, familyTab, finishRound, keepSettings, pairFamily, watchConsole } from "./helpers";

test("an unknown address gets a real 404 page with ways back", async ({ page, request }) => {
  expect((await request.get("/this-page-does-not-exist")).status()).toBe(404);
  await page.goto("/this-page-does-not-exist").catch(() => {});
  await expect(page.getByRole("heading", { level: 1, name: "Nothing grows here." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
  await expect(page.locator("main").getByRole("link", { name: "Start a round" })).toHaveAttribute("href", "/play");
});

test("crawlers are kept out of private views, and the site asks for HTTPS", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const text = await robots.text();
  expect(text).toContain("Disallow: /api/");
  // The private pages say "don't list me" themselves (home.spec.ts). A crawler that's kept out never reads that, and may list them by a link.
  expect(text).not.toMatch(/Disallow: \/(doctor|join|family)/);
  expect((await request.get("/sitemap.xml")).status()).toBe(200);
  expect((await request.get("/")).headers()["strict-transport-security"]).toContain("max-age=31536000");
});

test("nothing spills sideways on a 320 px screen (400% zoom)", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of ["/", "/for-families", "/for-therapists", "/science", "/devices", "/about", "/updates", "/brand", "/results", "/pilot", "/trust", "/partners", "/paper", "/testers", "/guides", "/guides/eating-half-the-plate", "/family", "/family#example", "/play", "/xr", "/doctor", "/doctor#demo", "/doctor#demo/papa", "/docs", "/docs/measures", "/join", "/nowhere"]) {
    await page.goto(path);
    await page.waitForTimeout(600);
    const spill = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(spill, `${path} spills by ${spill}px`).toBeLessThanOrEqual(1);
  }
});

test("a name of forty letters in one word pushes nothing sideways, wherever it stands", async ({ page, request }) => {
  test.setTimeout(90_000);
  const name = "x".repeat(40), key = await pairFamily(request, name);
  const link = async (key: string) => `/doctor#t=${(await (await request.post("/api/v1/me/shares", { headers: { authorization: `Bearer ${key}` }, data: { days: 7 } })).json()).token}`;
  await page.setViewportSize({ width: 320, height: 640 });
  // Measured against the screen, not against innerWidth: on a phone that grows with whatever spills, and the two are always the same.
  const fits = (where: string) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: where }).toBeLessThanOrEqual(320);
  await keepSettings(page, { view: "drawing" });
  await page.goto(`/join#k=${key}`);
  for (const tab of ["Rounds", "Therapist", "Family", "Today"] as const) { await familyTab(page, tab); await fits(tab); }
  await page.goto("/play");
  await expect(page.locator("#play-week")).toContainText(name);
  await fits("the first screen of a round");
  await page.locator("#play-start").click();
  await finishRound(page);
  await expect(page.locator("#save-go")).toContainText(name);
  await fits("Save");
  await page.locator("#save-go").click();
  await expect(page.locator("#save-done")).toContainText(name);
  await fits("saved");
  await page.goto(await link(key));
  await expect(page.locator("#who")).toContainText(name);
  await fits("the therapist's page");
  // On a computer everyone stands in a table, and its last column says who to look at first.
  const other = "Y".repeat(40);
  await page.goto("about:blank");
  await page.goto(await link(await pairFamily(request, other)));
  await expect(page.locator("#who")).toContainText(other);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("about:blank");
  await page.goto("/doctor");
  await expect(page.locator("#everyone").getByRole("button", { name: other })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: "everyone at a glance" }).toBeLessThanOrEqual(1280);
});

test("nor does it on the therapist's side, from somebody new to the code their family scans", async ({ page }) => {
  test.setTimeout(90_000);
  const name = "x".repeat(40), fits = (where: string) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: where }).toBeLessThanOrEqual(320);
  await page.setViewportSize({ width: 320, height: 640 });
  await keepSettings(page, { view: "drawing" });
  await page.goto("/doctor");
  await page.getByRole("button", { name: "Start with someone new" }).click();
  await page.getByLabel("Their name").fill(name);
  await page.locator("#new-agreed").check();
  await page.getByRole("button", { name: "Play the first round" }).click();
  await page.locator("#play-start").click();
  await finishRound(page);
  await expect(page.locator("#back-h")).toContainText(name);
  await fits("the way back to the list");
  await page.getByRole("link", { name: "To your list" }).click();
  await expect(page.locator("#keep-them")).toContainText(`Was this ${name}?`);
  await fits("their page is made");
  await page.locator("#keep-go").click();
  await expect(page.locator("#hand-over-h")).toContainText(name);
  await fits("their page is handed over");
  await page.locator("#hand-over-done").click();
  await expect(page.locator("#handed-over-h")).toContainText(name);
  await fits("the family has it");
});

test("a server that is down gives a plain message, never a raw error", async ({ page }) => {
  await page.route("**/api/**", (r) => r.abort());
  await page.goto("/doctor#t=" + "x".repeat(43));
  await expect(page.getByText("Couldn't reach Purna. Check your connection and try again.")).toBeVisible();
  await page.unroute("**/api/**");
  await page.route("**/api/**", (r) => r.fulfill({ status: 500, body: "boom" }));
  await page.goto("/join#k=" + "y".repeat(43));
  await expect(page.locator("body")).not.toContainText("boom");
  await expect(page.locator("body")).not.toContainText("undefined");
});

const lose = (page: Page, name: string) => page.route((u) => u.pathname.startsWith(`/assets/${name}-`), (r) => r.abort());

test("on a weak line, a part that doesn't arrive never takes the page with it", async ({ page }) => {
  // The live table: the round is there all the same, on the simple drawing.
  await keepSettings(page, {});
  await lose(page, "table-view");
  await page.goto("/play");
  await expect(page.getByRole("heading", { level: 1, name: "Find the whole lamps." })).toBeVisible();
  await expect(page.locator("#play-table")).toHaveAttribute("data-view", "drawing");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("[data-stage=task]")).toBeVisible();
  // And the help pages can be read without any of their code.
  await page.route("**/*.js", (r) => r.abort());
  await page.goto("/docs/safety");
  await expect(page.locator("#emergency")).toContainText("emergency number");
});

// Each part in a browser of its own: Safari takes what it can from the page before, and then nothing is missing.
for (const name of ["FamilyApp", "example"]) {
  test(`when ${name} doesn't arrive, the family's page says so, stays while there's no line, and opens at the first press after`, async ({ page, context }) => {
    await context.route((u) => u.pathname.startsWith(`/assets/${name}-`), (r) => r.abort());
    await page.goto("/about");
    const opens = page.waitForEvent("popup");
    await page.evaluate(() => { (window as unknown as { family: Window | null }).family = open("/family#example"); });
    const family = await opens, away = family.getByRole("heading", { level: 1, name: "We can’t reach Purna just now" }), again = family.getByRole("button", { name: "Try again" });
    await expect(away).toBeVisible();
    // Safari holds on to a page that was left until it tidies up, and with it to the memory of what failed there. When that is,
    // nobody can say. So here somebody holds on to it for certain.
    await page.evaluate(() => { const w = window as unknown as { family: Window; left: Document }; w.left = w.family.document; });
    await again.click();
    await expect(again).toBeVisible();
    await expect(away).toBeVisible();
    await context.unrouteAll();
    await again.click();
    await expect(away).toHaveCount(0);
    await expect(family.locator("#tab-h, h1").first()).toBeVisible();
  });
}

test("with browser storage blocked, every page still opens", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => { if (!CUT_OFF.test(String(e))) errors.push(String(e)); });
  await page.addInitScript(() => {
    const blocked = () => { throw new DOMException("blocked", "SecurityError"); };
    Object.defineProperty(window, "localStorage", { get: blocked });
    Object.defineProperty(window, "sessionStorage", { get: blocked });
  });
  for (const path of ["/", "/for-families", "/science", "/devices", "/family", "/family#example", "/play", "/doctor#demo", "/docs", "/guides"]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
  }
  expect(errors).toEqual([]);
  await ctx.close();
});

test("double-clicking Start still gives one table, and a reload goes back to setup", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/play");
  await page.getByRole("button", { name: "Start" }).dblclick();
  await expect(page.locator("#play-table")).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  expect(problems).toEqual([]);
});
