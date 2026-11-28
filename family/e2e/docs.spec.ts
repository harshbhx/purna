// /docs in a real browser: reachable from the site, every page loads, prints cleanly, never scrolls sideways.
import { expect, test } from "@playwright/test";
import { watchConsole } from "./helpers";

const PAGES = ["overview", "judges", "clinicians", "safety", "setup", "carers", "therapists", "measures", "results", "evidence", "research", "architecture", "glossary", "privacy", "terms", "accessibility", "report"];

test("the footer's Safety link opens the safety page", async ({ page }) => {
  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: "Safety", exact: true }).click();
  await expect(page).toHaveURL(/\/docs#safety$/);
  await expect(page.getByRole("heading", { level: 1, name: "Safety" })).toBeVisible();
  await expect(page.locator("#emergency")).toContainText("emergency number");
});

test("every page loads without errors and without sideways scroll on a small phone", async ({ page }) => {
  const problems = watchConsole(page);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of PAGES) {
    await page.goto(`/docs#${id}`);
    await expect(page.locator("#doc-title")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), id).toBeLessThanOrEqual(0);
  }
  expect(problems).toEqual([]);
});

test("moving between pages updates the menu, the title and the page", async ({ page, isMobile }) => {
  await page.goto("/docs");
  await expect(page.getByRole("heading", { level: 1, name: "Purna documentation" })).toBeVisible();
  const menu = page.getByRole("navigation", { name: "Documentation" });
  if (isMobile) {
    // On a phone the pages fold into one button that says where you are.
    await expect(menu).toBeHidden();
    await page.getByRole("button", { name: /All pages/ }).click();
  }
  await menu.getByRole("link", { name: "Guide for therapists" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Guide for therapists" })).toBeVisible();
  await expect(page).toHaveTitle("Guide for therapists: Purna docs");
  if (isMobile) {
    await expect(menu).toBeHidden();
    await expect(page.getByRole("button", { name: /Guide for therapists/ })).toHaveAttribute("aria-expanded", "false");
  } else await expect(menu.getByRole("link", { name: "Guide for therapists" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("navigation", { name: "Previous and next page" }).getByRole("link", { name: /What the numbers mean/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "What the numbers mean" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Guide for therapists" })).toBeVisible();
});

test("the / key jumps to search, and clinicians find their briefing and the research", async ({ page }) => {
  await page.goto("/docs#overview");
  await page.locator("#doc-body").focus();
  await page.keyboard.press("/");
  await expect(page.locator("#doc-search")).toBeFocused();
  await page.keyboard.type("pilot");
  const results = page.getByRole("list", { name: "Search results" });
  await expect(results.getByRole("link", { name: /Research/ })).toBeVisible();
  await results.getByRole("link", { name: /For clinicians/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "For clinicians" })).toBeVisible();
  await expect(page.locator("#doc-body")).toContainText("not a medical device");
  await page.getByRole("link", { name: "Example therapist view" }).first().isVisible();
});

test("printing keeps the page and drops the menus", async ({ page, isMobile }) => {
  test.skip(isMobile, "printing is a desktop task");
  await page.goto("/docs#carers");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#doc-title")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Documentation" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Copy link" })).toBeHidden();
});

test("hard words explain themselves and lead to the glossary", async ({ page }) => {
  await page.goto("/docs#therapists");
  const term = page.locator('#doc-body a.term[href="/docs#glossary/hemianopia"]');
  await term.focus();
  const card = page.getByRole("tooltip");
  await expect(card).toContainText("Hemianopia");
  await expect(card).toContainText("half the field of vision");
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await term.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#glossary\/hemianopia$/);
  await expect(page.getByRole("heading", { level: 1, name: "Glossary" })).toBeVisible();
  await expect(page.locator("#term-hemianopia")).toBeInViewport();
});
