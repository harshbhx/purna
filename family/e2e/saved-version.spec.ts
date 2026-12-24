// A link to a saved version of the site (/hackathon) opens old code, which put the key of any link over the one that was there. In a
// real browser: it can't touch this family's key any more, or ask the server for anything, and it still opens.
import { expect, test } from "@playwright/test";
import { pairFamily } from "./helpers";

test("no link to the old version takes a family's page away", async ({ page, request }) => {
  const papa = await pairFamily(request, "Papa"), nani = await pairFamily(request, "Nani");
  await page.goto(`/join#k=${papa}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Papa");

  const asked: string[] = [];
  page.on("request", (r) => { if (new URL(r.url()).pathname.startsWith("/api/")) asked.push(r.url()); });
  for (const bad of [`/hackathon/join#k=${nani}`, `/hackathon/#k=${nani}`, `/hackathon/join#k=${"y".repeat(43)}`, `/hackathon/doctor#t=${nani}`]) {
    await page.goto(bad);
    await expect(page.locator("#root > *").first()).toBeVisible();
  }
  expect(asked).toEqual([]);

  await page.goto("/family");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Papa");
  expect(await page.evaluate(() => localStorage.getItem("purna.familyKey"))).toBe(papa);
});
