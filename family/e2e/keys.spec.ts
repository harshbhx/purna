// A family's key lives in one browser and may be the only one there is. What a tapped link, a second tab and the Back button do to
// it, in a real browser: the page tests stand in for all three.
import { expect, test } from "@playwright/test";
import { familyTab, pairFamily, watchConsole } from "./helpers";

test("a link never takes the page this device has", async ({ page, request }) => {
  const problems = watchConsole(page, [/401/]), papa = await pairFamily(request, "Papa"), nani = await pairFamily(request, "Nani");
  await page.goto(`/join#k=${papa}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Papa");

  // Somebody taps a link for another page: it asks, and keeps his.
  await page.goto(`/join#k=${nani}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This device already has Papa’s page");
  expect(page.url()).not.toContain("#k=");
  await page.getByRole("button", { name: "Keep Papa’s page" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Papa");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Papa");

  // A link that nobody knows changes nothing either.
  await page.goto(`/join#k=${"y".repeat(43)}`);
  await page.getByRole("button", { name: "Open Papa’s page" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Papa");
  expect(problems).toEqual([]);
});

test("signing out closes the page in every tab, and Back brings nothing back", async ({ page, context, request }) => {
  const key = await pairFamily(request, "Papa");
  await page.goto(`/join#k=${key}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Papa");
  const other = await context.newPage();
  await other.goto("/family");
  await expect(other.getByRole("heading", { level: 1 })).toContainText("Papa");

  await familyTab(page, "Family");
  await page.getByRole("button", { name: "Sign out" }).first().click();
  const sure = page.getByRole("dialog").getByRole("button", { name: "Sign out" });
  if (await sure.count()) await sure.click();
  await expect(page.locator("#pair-code")).toBeVisible();
  await expect(other.locator("#pair-code")).toBeVisible();
  await expect(other.locator("body")).not.toContainText("Papa");
  await expect(other).not.toHaveTitle(/Papa/);

  await page.goto("/for-families");
  await page.goBack();
  await expect(page.locator("#pair-code")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Papa");
});
