// The pages with an address of their own in Hindi and Gujarati (/hi, /gu/for-families), as the server hands them out: for a search
// engine and a chat, which run no scripts, and for whoever follows a link to one.
import { expect, test } from "@playwright/test";
import { gu } from "../web/src/lib/site-text/gu";
import { hi } from "../web/src/lib/site-text/hi";
import { en } from "../web/src/lib/site-text/en";
import { watchConsole } from "./helpers";

test("their words are in the file itself, with the name and the picture a chat shows", async ({ request }) => {
  for (const [path, lang, words] of [["/hi", "hi", hi.hero.lines[0]], ["/hi/for-families", "hi", hi.families.h], ["/gu", "gu", gu.hero.lines[0]], ["/gu/for-families", "gu", gu.families.h]] as const) {
    const r = await request.get(path), html = await r.text();
    expect(r.status(), path).toBe(200);
    expect(html, path).toContain(`<html lang="${lang}"`);
    expect(html, path).toContain(words);
    const picture = /property="og:image" content="https:\/\/[^/]+([^"]+)"/.exec(html)![1];
    expect((await request.get(picture)).headers()["content-type"], picture).toBe("image/jpeg");
  }
});

test("a link to one opens in that language and keeps it, until English is picked", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/gu/for-families");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(gu.families.h);
  await expect(page.locator("html")).toHaveAttribute("lang", "gu");
  // On to the next page, at its usual address: still Gujarati.
  await page.locator('main a[href="/play"]').first().click();
  await expect(page).toHaveURL(/\/play$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "gu");
  // Back, and English from the menu at the foot: the address isn't the Gujarati one any more.
  await page.goto("/gu/for-families");
  await page.locator("footer button[aria-expanded]").click();
  await page.locator('footer [data-lang="en"]').click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.families.h);
  await expect(page).toHaveURL(/\/for-families$/);
  expect(new URL(page.url()).pathname).toBe("/for-families");
  expect(problems).toEqual([]);
});
