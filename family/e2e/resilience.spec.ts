// What happens when things go wrong: a wrong address, a narrow screen, a server that is down, storage that is blocked.
import { expect, test } from "@playwright/test";
import { CUT_OFF, keepSettings, watchConsole } from "./helpers";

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
  for (const line of ["Disallow: /api/", "Disallow: /doctor", "Disallow: /join"]) expect(text).toContain(line);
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

test("on a weak line, a part that doesn't arrive never takes the page with it", async ({ page }) => {
  const lose = (name: string) => page.route((u) => u.pathname.startsWith(`/assets/${name}-`), (r) => r.abort());
  // The live table: the round is there all the same, on the simple drawing.
  await keepSettings(page, {});
  await lose("table-view");
  await page.goto("/play");
  await expect(page.getByRole("heading", { level: 1, name: "Find the whole lamps." })).toBeVisible();
  await expect(page.locator("#play-table")).toHaveAttribute("data-view", "drawing");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("[data-stage=task]")).toBeVisible();
  // The family's page: it says so, and opens as soon as the line is back.
  for (const name of ["FamilyApp", "example"]) {
    await lose(name);
    await page.goto("/family#example");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "We can’t reach Purna just now" })).toBeVisible();
    await page.unrouteAll();
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "We can’t reach Purna just now" })).toHaveCount(0);
    await expect(page.locator("#tab-h, h1").first()).toBeVisible();
  }
  // And the help pages can be read without any of their code.
  await page.route("**/*.js", (r) => r.abort());
  await page.goto("/docs/safety");
  await expect(page.locator("#emergency")).toContainText("emergency number");
});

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
