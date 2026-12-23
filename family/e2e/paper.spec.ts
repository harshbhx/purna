// Practice on paper: what really comes out of the printer. A sheet a hair taller than the paper pushes an empty page out after
// every one, and only a real browser shows that.
import { expect, test, type Page } from "@playwright/test";
import { watchConsole } from "./helpers";

/** The pages the browser would print, and the size of the paper in millimetres. */
async function printed(page: Page) {
  if (page.context().browser()!.browserType().name() !== "chromium") return test.skip(true, "only Chrome prints to a file for a test");
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1"), [, w, h] = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf)!;
  return { pages: pdf.match(/\/Type\s*\/Page\b/g)!.length, paper: [w, h].map((v) => Math.round((Number(v) * 25.4) / 72)) };
}

test("the printer gets every sheet and one page with the key, on the paper that was picked", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/paper");
  await expect(page.getByRole("img", { name: /^Sheet D2-\d{4}\./ }).first()).toBeVisible();
  expect(await printed(page)).toEqual({ pages: 2, paper: [297, 210] });
  for (const name of ["10", /^Many and small/, "Letter"]) await page.getByRole("radio", { name }).check();
  expect(await printed(page)).toEqual({ pages: 11, paper: [279, 216] });
  await expect(page).toHaveURL(/\/paper#D3&10-sheets$/);
  expect(problems).toEqual([]);
});

test("a sheet's number opens that sheet, and it's a new one every other time", async ({ page }) => {
  await page.goto("/paper#C1-1234&right");
  const desk = page.getByRole("img", { name: /^Sheet / }).first();
  await expect(desk).toHaveAccessibleName(/^Sheet C1-1234\. .*4 whole cups and 4 broken cups.*right edge/);
  await page.goto("/");
  await page.goto("/paper");
  const first = await desk.getAttribute("aria-label");
  await page.getByRole("button", { name: "Another one" }).locator("visible=true").click();
  await expect(desk).not.toHaveAccessibleName(first!);
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });
  test("there's a sheet on the page, and it prints", async ({ page }) => {
    await page.goto("/paper");
    await expect(page.getByRole("img", { name: /^Sheet D2-4827\./ }).first()).toBeVisible();
    expect(await page.locator("[data-things]").first().evaluate((e) => getComputedStyle(e).opacity).catch(() => "1")).toBe("1");
    expect(await printed(page)).toEqual({ pages: 2, paper: [297, 210] });
  });
});
