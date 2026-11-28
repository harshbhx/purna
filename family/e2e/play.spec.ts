// /play: the diya table in the browser on the real engine, the therapist's next-session plan, and the theme switch.
import { expect, test, type Page } from "@playwright/test";
import { pairFamily, watchConsole } from "./helpers";

/** Turns the head with the arrow keys and lights every whole diya that comes into view. */
async function lightWhatYouSee(page: Page, keys: string[]) {
  const table = page.locator("#play-table");
  for (const k of keys) {
    if (!(await table.isVisible())) return true; // every whole diya lit: the table finished itself
    if (!(await table.focus({ timeout: 2000 }).then(() => true, () => false))) return true;
    await page.keyboard.press(k);
    const dark = page.locator('#play-table [role=button][tabindex="0"][aria-label="Whole diya"]');
    while ((await table.isVisible()) && (await dark.count()) > 0) await dark.first().click({ timeout: 2000 }).catch(() => {});
  }
  return false;
}

test("play the table: narrow view, keyboard turns, pinches, report, replay and the therapist view", async ({ page }) => {
  test.setTimeout(90_000);
  const problems = watchConsole(page);
  await page.goto("/play");
  await expect(page.getByRole("heading", { level: 1, name: "Try the table yourself" })).toBeVisible();
  await page.getByRole("radio", { name: "Top-down" }).check();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("#play-table")).toBeFocused();

  // Only the diyas inside the view can be reached; the rest wait for a head turn.
  const all = await page.locator("#play-table [role=button]").count();
  expect(all).toBe(16); // Easy: 8 whole + 8 chipped
  const reachable = await page.locator('#play-table [role=button][tabindex="0"]').count();
  expect(reachable).toBeGreaterThan(0);
  expect(reachable).toBeLessThan(all);

  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#head-yaw")).toContainText("left");

  const lit = page.locator('#play-table [aria-label="Lit diya"]');
  await lightWhatYouSee(page, ["ArrowRight"]);
  expect(await lit.count()).toBeGreaterThan(0);
  // Sweep left then right: every whole diya comes into view and the table completes on its own.
  const completed = await lightWhatYouSee(page, [...Array(14).fill("ArrowLeft"), ...Array(14).fill("ArrowRight")]);
  if (!completed) await page.locator("#play-finish").click();
  await expect(page.getByRole("heading", { name: "Your search" })).toBeFocused();
  await expect(page.locator("#play-measures")).toContainText("Left vs right");
  await expect(page.locator("#play-replay svg")).toHaveAttribute("aria-label", /Warm light on the table shows where the head pointed/);
  await expect(page.locator("#play-replay .attention rect").first()).toBeAttached();

  await page.getByRole("link", { name: "See it as a therapist would" }).click();
  await expect(page.getByRole("heading", { name: "You: Purna practice" })).toBeVisible();
  await expect(page.locator("#demo-banner")).toContainText("Nothing was sent anywhere");
  expect(problems).toEqual([]);
});

test("feel neglect fades the left of the view, and the setup is keyboard-usable", async ({ page }) => {
  await page.goto("/play");
  await page.getByRole("radio", { name: "Standard" }).check();
  await page.getByRole("radio", { name: "Top-down" }).check();
  await page.getByLabel(/Feel neglect/).check();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("#play-table [role=button]")).toHaveCount(24);
  await expect(page.locator('#play-table rect[fill="url(#neglect-fade)"]')).toBeAttached();
  await page.locator("#play-finish").click();
  await expect(page.getByText(/With Feel neglect on/)).toBeVisible();
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
});

test("the therapist sets the next session; the family sees it; the glasses get it once", async ({ page, request, browser }) => {
  const key = await pairFamily(request, "Nana");
  await page.goto(`/join#k=${key}`);
  await page.getByRole("button", { name: /Share with doctor/ }).click();
  await page.getByRole("button", { name: "Make a 7-day link" }).click();
  const link = new URL((await page.locator("#share-new .linkbox").textContent())!);
  await page.keyboard.press("Escape");

  const ctx = await browser.newContext();
  const doctor = await ctx.newPage();
  await doctor.goto(link.pathname + link.hash);
  const form = doctor.locator("#plan-form");
  await form.getByRole("radio", { name: "Easy" }).check();
  await form.getByRole("radio", { name: "4 s" }).check();
  await form.getByRole("button", { name: "Set next session" }).click();
  await expect(form).toContainText("Saved. The glasses will load Easy, hint after 4 s");
  await expect(doctor.locator("#next-step")).toContainText("The glasses will load next: Set by you");
  await ctx.close();

  await page.reload();
  await expect(page.locator("#plan-note")).toContainText("Easy, hint after 4 s");

  // The doctor clears it from the same link.
  const ctx2 = await browser.newContext();
  const d2 = await ctx2.newPage();
  await d2.goto(link.pathname + link.hash);
  await d2.locator("#plan-form").getByRole("button", { name: "Clear" }).click();
  await expect(d2.locator("#plan-form")).toContainText("Cleared");
  await ctx2.close();
  await page.reload();
  await expect(page.locator("#plan-note")).toHaveCount(0);
});

test("the example therapist view lets you try setting a plan without saving", async ({ page }) => {
  await page.goto("/doctor#demo");
  const form = page.locator("#plan-form");
  await form.getByRole("radio", { name: "Hard" }).check();
  await form.getByRole("button", { name: "Set next session" }).click();
  await expect(form).toContainText("Example only, not saved");
});

test("the theme switch flips light and dark, and remembers it on every page", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/docs");
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await bg();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await bg()).not.toBe(light);
  await page.goto("/play");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await bg()).toBe(light);
});

test("the 3D glasses view draws the room, and the keyboard picks and lights diyas", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/play");
  await expect(page.getByRole("radio", { name: "Through the glasses (3D)" })).toBeChecked();
  await page.getByRole("button", { name: "Start" }).click();
  const table = page.locator("#play-table");
  await expect(table).toHaveAttribute("data-view", "glasses");
  await expect(table.locator("canvas")).toBeVisible();
  await expect(table).toContainText("What the glasses can draw");
  await expect(table).toBeFocused();
  for (let i = 0; i < 16 && (await table.getAttribute("data-lit")) === "0"; i++) {
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
  }
  expect(Number(await table.getAttribute("data-lit"))).toBeGreaterThan(0);
  // Dragging the room turns the head: drag right to look left.
  const box = (await table.locator("canvas").boundingBox())!;
  const y = box.y + box.height * 0.85;
  await page.mouse.move(box.x + box.width * 0.3, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, y, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator("#head-yaw")).toContainText("left");
  // Switch to the top-down view mid-task; the same session carries on.
  await page.getByRole("radiogroup", { name: "View" }).getByRole("radio", { name: "Top-down" }).check();
  await expect(table).toHaveAttribute("data-view", "top");
  await expect(page.locator('#play-table [aria-label="Lit diya"]').first()).toBeAttached();
  expect(problems).toEqual([]);
});

test("right-side neglect and other objects: the bell comes from the right, apples replace diyas, the session records both", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  await page.goto("/play");
  await page.getByRole("radio", { name: "Right" }).check();
  await page.getByRole("radio", { name: "Apples" }).check();
  await page.getByRole("radio", { name: "Top-down" }).check();
  await expect(page.getByText(/the hint is a bell in your right ear/)).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  const table = page.locator("#play-table");
  await expect(table).toHaveAttribute("data-side", "R");
  await expect(table).toHaveAttribute("data-theme", "apples");
  await expect(table.locator('[aria-label="Whole apple"]').first()).toBeAttached();
  expect(await table.locator('[aria-label^="Bitten apple, bite on the"]').count()).toBe(8);
  // Light only what's on the left: the right stays dark, so after 6 s the bell rings from the right.
  for (const k of ["ArrowLeft", "ArrowLeft", "ArrowLeft", "ArrowLeft", "ArrowLeft"]) {
    await table.focus();
    await page.keyboard.press(k);
  }
  // Light with the keyboard: on a phone a tap on the table also turns the head toward it.
  const dark = table.locator('[role=button][tabindex="0"][aria-label="Whole apple"]');
  while ((await dark.count()) > 0) {
    await dark.first().focus();
    await page.keyboard.press("Enter");
  }
  await expect(table.locator('[aria-label="Picked apple"]').first()).toBeAttached();
  // The bell's caption shows for a moment, then the sweep's: either one says the hint came from the right.
  await expect(table.getByText(/(A bell rings from your|The beam sweeps from the) right\./)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/from (your|the) left/)).toHaveCount(0);
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Your search" })).toBeVisible();
  await expect(page.locator("#play-measures")).toContainText("° right");
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") || "[]")[0]);
  expect(saved.settings).toMatchObject({ side: "R", theme: "apples" });
  expect(problems).toEqual([]);
});
