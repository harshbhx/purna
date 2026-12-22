// The hackathon version, saved for good at /hackathon: every page opens, its links stay inside it, and one click goes back.
import { expect, test } from "@playwright/test";

test("the hackathon version opens in one click, plays, and one click goes back", async ({ page }) => {
  const missing: string[] = [];
  page.on("response", (r) => { if (r.status() >= 400) missing.push(`${r.status()} ${r.url()}`); });
  await page.goto("/hackathon");
  await expect(page).toHaveURL(/\/hackathon\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Saved version" })).toContainText("hackathon, 7 December 2026");

  // Its own links lead to its own pages.
  const links = await page.locator("a[href^='/']").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))]);
  expect(links.length).toBeGreaterThan(8);
  expect(links.filter((h) => h !== "/" && !h.startsWith("/hackathon/"))).toEqual([]);

  for (const p of ["play", "docs", "doctor#demo", "install"]) {
    await page.goto(`/hackathon/${p}`);
    await expect(page.locator("#root > *").first()).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeAttached();
  }
  expect(missing).toEqual([]);

  await page.getByRole("link", { name: "Back to Purna today" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  await expect(page.getByRole("region", { name: "Saved version" })).toHaveCount(0);
});
