// The help centre (/docs) and the guides (/guides) in a real browser: every page opens by itself, old addresses still work,
// the search, the menus, print, and the words that are there without JavaScript.
import { expect, test } from "@playwright/test";
import { watchConsole } from "./helpers";

const HELP = ["overview", "safety", "carers", "trouble", "report", "clinicians", "therapists", "measures", "glossary", "privacy", "security", "terms", "accessibility", "evidence", "research", "results", "architecture", "setup", "headsets"];
const GUIDES = ["what-is-spatial-neglect", "eating-half-the-plate", "neglect-or-visual-field-loss", "when-they-dont-know", "how-to-help-at-home", "meals-pills-and-reading", "a-safer-home", "practising-at-home", "how-therapists-test-for-neglect", "questions-for-the-therapist",
  "how-long-does-neglect-last", "forgetting-one-side-of-the-body", "exercises-for-left-neglect", "doorways-and-wheelchairs", "driving-with-neglect", "prism-glasses-and-eye-patches", "looking-after-yourself"];

test("the footer's Safety link opens the safety page, with the emergency line on top", async ({ page }) => {
  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: "Safety", exact: true }).click();
  await expect(page).toHaveURL(/\/docs\/safety$/);
  await expect(page.getByRole("heading", { level: 1, name: "Safety" })).toBeVisible();
  await expect(page.locator("#emergency")).toContainText("emergency number");
});

test("addresses from older emails lead to the same page", async ({ page: first, context }) => {
  let page = first;
  for (const [old, now, title] of [["/docs#privacy", "/docs/privacy", "Privacy"], ["/docs#carers", "/docs/carers", "Guide for carers"], ["/docs#glossary/hemianopia", "/docs/glossary#hemianopia", "Glossary"]]) {
    page = await context.newPage();                                            // a link in an email opens in a tab of its own
    await page.goto(old);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe(now);
  }
  await expect(page.locator("#hemianopia")).toBeInViewport();
  expect((await page.goto("/docs/nope"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("every help page and guide opens without errors, and nothing sticks out on a small phone", async ({ page }) => {
  test.setTimeout(150_000);
  const problems = watchConsole(page);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const path of ["/docs", "/guides", ...HELP.map((id) => `/docs/${id}`), ...GUIDES.map((id) => `/guides/${id}`)]) {
    expect((await page.goto(path))?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // The page hides what sticks out, so look for it. Pictures may hang over the edge of their panel; code and nothing else scrolls by itself.
    const out = await page.evaluate(() => [...document.querySelectorAll("main :is(h1, h2, h3, p, li, th, td, a, button, summary, input)")]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && !e.closest("pre, thead, [aria-hidden=true]") && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.textContent!.slice(0, 40)));
    expect(out, path).toEqual([]);
  }
  expect(problems).toEqual([]);
});

test("from the front page to a page, to the next, and back", async ({ page, isMobile }) => {
  await page.goto("/docs");
  await expect(page.getByRole("heading", { level: 1, name: "How can we help?" })).toBeVisible();
  await page.getByRole("region", { name: "Therapists" }).getByRole("link", { name: "Guide for therapists" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Guide for therapists" })).toBeVisible();
  await expect(page).toHaveTitle("Guide for therapists | Purna help");
  if (isMobile) await page.getByText("All help").click();         // on a phone every page folds into one line that says where you are
  const menu = page.getByRole("navigation", { name: "Help pages" });
  await expect(menu.getByRole("link", { name: "Guide for therapists" })).toHaveAttribute("aria-current", "page");
  await menu.getByRole("link", { name: "What the numbers mean" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "What the numbers mean" })).toBeVisible();
  await page.getByRole("navigation", { name: "Previous and next page" }).getByRole("link", { name: /Glossary/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Glossary" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "What the numbers mean" })).toBeVisible();
});

test("the / key opens the search, and the arrows and Enter are all it needs", async ({ page }) => {
  await page.goto("/docs/safety");
  await expect(async () => { await page.keyboard.press("/"); await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible({ timeout: 500 }); }).toPass();
  await expect(page.getByRole("searchbox")).toBeFocused();
  await page.keyboard.type("delete");
  const results = page.getByRole("list", { name: "Search results" });
  await expect(results.getByRole("link").first()).toHaveAttribute("href", "/docs/privacy#delete-everything");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/docs\/privacy#delete-everything$/);
  await expect(page.locator("#delete-everything")).toBeInViewport();
});

test("the front page answers in the words people use", async ({ page }) => {
  await page.goto("/docs");
  await page.getByRole("searchbox", { name: "Search help and guides" }).fill("only eats half his plate");
  const results = page.getByRole("list", { name: "Search results" });
  await expect(results.getByRole("link").first()).toContainText("half his plate");
  await page.keyboard.press("Escape");
  await expect(results).toHaveCount(0);
  await page.getByRole("searchbox").fill("pilot");
  await expect(results).toBeVisible();
  await page.locator("#main").focus();                                         // what Safari does when a link is pressed: the answers have to stay for the press to land
  await results.getByRole("link", { name: /For clinicians/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "For clinicians" })).toBeVisible();
  await expect(page.locator("#doc-body")).toContainText("not a medical device");
});

test("hard words explain themselves and lead to the glossary", async ({ page }) => {
  await page.goto("/docs/therapists");
  const term = page.locator('#doc-body a.term[href="/docs/glossary#hemianopia"]'), card = page.getByRole("tooltip");
  await expect(async () => { await term.blur(); await term.focus(); await expect(card).toContainText("half the field of vision", { timeout: 500 }); }).toPass();
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await term.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/docs\/glossary#hemianopia$/);
  await expect(page.locator("#hemianopia")).toBeInViewport();
});

test("a guide leads to the next one, and once to a round", async ({ page }) => {
  await page.goto("/guides");
  await page.getByRole("link", { name: /Why does he only eat half his plate/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Why does he only eat half his plate after a stroke?");
  await expect(page.getByRole("complementary", { name: "Practice with Purna" }).getByRole("link")).toHaveAttribute("href", "/play");
  await page.getByRole("region", { name: "People also ask" }).getByRole("link").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("What is spatial neglect?");
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Guides" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Plain answers for the people at home." })).toBeVisible();
});

test("the line in the guide on testing can be marked by hand or by keyboard", async ({ page }) => {
  await page.goto("/guides/how-therapists-test-for-neglect");
  const line = page.locator("#line-test");
  await line.scrollIntoViewIfNeeded();
  await expect(async () => { await line.getByRole("slider").press("Enter"); await expect(line).toContainText("Someone who misses the left side", { timeout: 500 }); }).toPass();
  await line.getByRole("button", { name: "Try again" }).click();
  await expect(line).toContainText("On a keyboard");
});

test("printing keeps the words and drops everything round them", async ({ page, isMobile }) => {
  test.skip(isMobile, "printing is a desktop task");
  for (const path of ["/docs/carers", "/guides/questions-for-the-therapist"]) {
    await page.goto(path);
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const gone of [page.getByRole("banner"), page.getByRole("contentinfo"), page.getByRole("button", { name: "Print" }), page.getByRole("navigation", { name: "On this page" })]) await expect(gone).toBeHidden();
  }
});

test("without JavaScript the words are all there, and the menu still opens", async ({ browser, isMobile }) => {
  // Without scripts, a test can't see the fade from page to page through in Safari's engine, so it asks for less motion.
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: "reduce", ...(isMobile ? { viewport: { width: 390, height: 844 } } : {}) }), page = await context.newPage();
  await page.goto("/guides/eating-half-the-plate");
  await expect(page.getByText("It follows about 4 in 10 strokes on the right side of the brain")).toBeVisible();
  await expect(page).toHaveTitle("Why does he only eat half his plate after a stroke? | Purna");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://purna.byharsh.cv/guides/eating-half-the-plate");
  await page.goto("/docs/safety");
  await expect(page.getByRole("heading", { name: "Emergencies" })).toBeVisible();
  if (isMobile) await page.getByText("All help").click();
  await page.getByRole("navigation", { name: "Help pages" }).getByRole("link", { name: "Guide for carers" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Guide for carers" })).toBeVisible();
  await context.close();
});

test("the short addresses for privacy and terms lead to their pages", async ({ request }) => {
  for (const page of ["privacy", "terms"]) {
    const r = await request.get(`/${page}`, { maxRedirects: 0 });
    expect([r.status(), r.headers().location], page).toEqual([302, `/docs/${page}`]);
  }
});
