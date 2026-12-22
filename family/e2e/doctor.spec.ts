// The therapist's link from the doctor's side: lifetime, stopping it, printing, bad links.
import { expect, test } from "@playwright/test";
import { pairFamily, watchConsole } from "./helpers";

test("stopping a link ends it at once for the doctor", async ({ page, browser, request }) => {
  const key = await pairFamily(request, "Dada");
  await page.goto(`/join#k=${key}`);
  await page.getByRole("button", { name: /Share with doctor/ }).click();
  await page.getByRole("button", { name: "Make a 7-day link" }).click();
  const link = (await page.locator("#share-new .linkbox").textContent())!;

  const ctx = await browser.newContext();
  const doctor = await ctx.newPage();
  const problems = watchConsole(doctor, [/status of 410/]);
  await doctor.goto(new URL(link).pathname + new URL(link).hash);
  await expect(doctor.getByRole("heading", { name: "Dada: Purna practice" })).toBeVisible();
  // The link is valid for 7 days, and the page says so.
  await expect(doctor.getByText(/This link works until/)).toBeVisible();

  await page.getByRole("button", { name: "Stop sharing" }).click();
  await expect(page.getByText("Stopped. That link no longer works.")).toBeVisible();

  await doctor.reload();
  await expect(doctor.getByRole("alert")).toHaveText("This link has expired. Ask the family for a new one.");
  await expect(doctor.locator("#table")).toHaveCount(0);
  expect(problems).toEqual([]);
  await ctx.close();
});

test("prints a one-page summary: only the sheet shows, with the numbers, how sessions felt and the latest replay", async ({ page, request, isMobile }) => {
  test.skip(isMobile, "printing is a desktop task");
  const key = await pairFamily(request, "Mummy");
  const r = await request.post("/api/v1/me/shares", { headers: { authorization: `Bearer ${key}` }, data: { days: 7 } });
  const { token } = await r.json();
  await page.goto(`/doctor#t=${token}`);
  await expect(page.getByRole("heading", { name: "Mummy: Purna practice" })).toBeVisible();
  // Check the page as it is at the moment it prints: only the sheet shows.
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => {
    window.print = () => {
      const sheet = document.getElementById("summary-sheet")!;
      (window as unknown as { snap: unknown }).snap = {
        sheetShown: getComputedStyle(sheet).display !== "none",
        mainHidden: getComputedStyle(document.getElementById("root")!).display === "none", // the whole app is hidden
        text: sheet.textContent,
        rows: sheet.querySelectorAll(".ss-table tbody tr").length,
        replays: sheet.querySelectorAll("[role=img][aria-label^='Table seen from above']").length,
      };
    };
    (document.getElementById("print-summary") as HTMLButtonElement).click();
  });
  await expect.poll(() => page.evaluate(() => (window as unknown as { snap?: unknown }).snap)).toBeTruthy();
  const snap = await page.evaluate(() => (window as unknown as { snap: { sheetShown: boolean; mainHidden: boolean; text: string; rows: number; replays: number } }).snap);
  expect(snap.sheetShown).toBe(true);
  expect(snap.mainHidden).toBe(true);
  expect(snap.text).toContain("Practice report for spatial neglect");
  expect(snap.text).toContain("Mummy");
  expect(snap.text).toContain("How sessions felt");
  expect(snap.rows).toBe(9);
  expect(snap.replays).toBe(1);
  // Afterwards the sheet is hidden again and the page is back.
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator("#summary-sheet")).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveClass(/printing-summary/);
  await expect(page.locator("#main")).toBeVisible();
});

test("a link with a made-up token says so in plain words", async ({ page }) => {
  const problems = watchConsole(page, [/status of 4\d\d/]);
  await page.goto("/doctor#t=" + "x".repeat(43));
  await expect(page.getByRole("alert")).toContainText(/link/i);
  expect(page.url()).not.toContain("#t=");
  expect(problems).toEqual([]);
});

test("an old invite link leads to the code form with a reason, not an error", async ({ page }) => {
  const problems = watchConsole(page, [/status of 401/]);
  await page.goto("/join#k=" + "y".repeat(43));
  await expect(page.getByText(/isn’t valid any more/)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Open your family page");
  expect(problems).toEqual([]);
});

test("the therapists page links to an example that works without any link from a family", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/for-therapists");
  await page.getByRole("link", { name: "Open an example" }).click();
  await expect(page).toHaveURL(/\/doctor#demo$/);
  await expect(page.getByRole("heading", { name: "Papa: Purna practice" })).toBeVisible();
  await expect(page.locator("#demo-banner")).toContainText("not a real person");
  await expect(page.locator("#table tbody tr")).toHaveCount(9);
  // The page opens with the answer, then the chart, the latest search and the next session.
  await expect(page.locator("#answer")).toHaveText("Finding more on the left: 44% in the first 3 sessions, 94% in the last 3.");
  await expect(page.locator("#latest .one-session [role=img]")).toBeVisible();
  await expect(page.locator("#next-step")).toContainText("Purna suggests:");
  await expect(page.locator("#plan-form")).toHaveCount(0);
  await page.getByRole("button", { name: "Choose it yourself" }).click();
  await expect(page.locator("#plan-form")).toBeVisible();
  // Any session in the table opens from its date.
  await page.locator("#table .open-session").nth(3).click();
  await expect(page.getByRole("dialog").locator(".one-session [role=img]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#reference")).toContainText("0.081");
  // Where they looked: one row per session with a map, oldest first.
  await expect(page.getByRole("heading", { name: "Where they looked, over time" })).toBeVisible();
  await expect(page.locator("#attention-over-time tbody tr").first()).toBeVisible();
  await expect(page.locator("#note-form")).toHaveCount(0);
  expect(problems).toEqual([]);
});
