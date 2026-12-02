// /play: the diya table in the browser on the real engine, the therapist's next-session plan, and the theme switch.
import { expect, test, type Page } from "@playwright/test";
import { openSettings, pairFamily, watchConsole } from "./helpers";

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
  await openSettings(page);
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

test("feel neglect fades the left of the view and pulls it right; strong also cuts each object's left half", async ({ page }) => {
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Standard" }).check();
  await page.getByRole("radio", { name: "Top-down" }).check();
  await page.getByRole("radio", { name: "Strong" }).check();
  await page.getByRole("button", { name: "Start" }).click();
  const table = page.locator("#play-table");
  await expect(table).toHaveAttribute("data-neglect", "strong");
  await expect(page.locator("#play-table [role=button]")).toHaveCount(24);
  await expect(page.locator('#play-table rect[fill="url(#neglect-fade)"]')).toBeAttached();
  expect(await page.locator('#play-table g[mask="url(#obj-fade)"]').count()).toBe(24);
  // Turn left, then let go: the view drifts back toward the right on its own.
  await table.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#head-yaw")).toContainText("left");
  await expect(page.locator("#head-yaw")).not.toContainText(/1[5-9]° left|2\d° left/, { timeout: 8_000 });
  await page.locator("#play-finish").click();
  await expect(page.locator("#neglect-explained")).toContainText("your view kept sliding back to the right");
  await expect(page.locator("#neglect-explained")).toContainText("the left half of each diya slipped away");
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
  await expect(form).toContainText("Saved. The glasses will load Easy, bell and beam, hint after 4 s adapting to their pace");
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
  await openSettings(page);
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

test("feel neglect in the 3D view shades the whole room softly instead of blacking out the display", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Mild" }).check();
  await page.getByRole("button", { name: "Start" }).click();
  const shade = page.locator("#play-table .feel-shade");
  await expect(shade).toHaveAttribute("data-level", "mild");
  // A gradient over the whole view (not a black box inside the display), light enough to see the room through.
  const bg = await shade.evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).toContain("linear-gradient");
  const alphas = [...bg.matchAll(/rgba?\([^)]*?([\d.]+)\)/g)].map((m) => Number(m[1]));
  expect(Math.max(...alphas)).toBeLessThan(0.5);
  const frame = (await page.locator("#play-table .ar-frame").boundingBox())!;
  const whole = (await shade.boundingBox())!;
  expect(whole.width).toBeGreaterThan(frame.width * 1.5);
  expect(problems).toEqual([]);
});

test("right-side neglect and other objects: the bell comes from the right, apples replace diyas, the session records both", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Right", exact: true }).check();
  await page.getByRole("radio", { name: "Apples" }).check();
  await page.getByRole("radio", { name: "Top-down" }).check();
  await expect(page.getByText(/the bell comes from your right/)).toBeVisible();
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
  await expect(page.locator("#play-measures")).toContainText(/\d+° right|Didn't turn right/);
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") || "[]")[0]);
  expect(saved.settings).toMatchObject({ side: "R", theme: "apples" });
  expect(problems).toEqual([]);
});

test("simple feedback shows one plain line instead of the replay, and the session records it", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Top-down" }).check();
  await page.locator("#opt-simple").check();
  await page.getByRole("button", { name: "Start" }).click();
  const table = page.locator("#play-table");
  const whole = table.locator('[role=button][tabindex="0"][aria-label="Whole diya"]');
  await whole.first().focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Your search" })).toBeVisible();
  await expect(page.locator("#play-simple")).toContainText("You found 1 lamp today. Well done.");
  await expect(page.locator("#play-replay")).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") || "[]")[0]);
  expect(saved.settings).toMatchObject({ feedback: "simple" });
  expect(problems).toEqual([]);
});

test("the sound check suggests beam only when the bells aren't placed; the hint then comes as light, and the session logs it", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Top-down" }).check();
  await expect(page.getByRole("radio", { name: "Bell and beam" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Wait at your pace/ })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Normal" })).toBeChecked();
  await page.getByRole("radio", { name: "Soft" }).check();
  // Practice first: the chipped one explains itself, the whole one confirms.
  await page.getByRole("button", { name: "Chipped diya, gap on the left" }).click();
  await expect(page.locator("#spot-result")).toContainText("a piece is missing on its left");
  await page.locator("#spot").getByRole("button", { name: "Whole diya" }).click();
  await expect(page.locator("#spot-result")).toContainText("Light every whole diya");
  await page.getByRole("radio", { name: "Right hand" }).check();
  await page.getByRole("button", { name: /Sound check/ }).click();
  await expect(page.locator("#check-h")).toBeFocused();
  for (let i = 1; i <= 6; i++) {
    await expect(page.locator("#check-h")).toHaveText(`Sound check: bell ${i} of 6`);
    await page.getByRole("button", { name: "Didn't hear it" }).click();
  }
  const result = page.locator("#check-result");
  await expect(result).toBeFocused();
  await expect(result).toHaveAttribute("data-suggested", "light");
  await expect(result).toContainText("Beam only suggested");
  await expect(page.getByRole("radio", { name: "Beam only" })).toBeChecked();
  await page.getByRole("button", { name: "Start" }).click();
  // Nothing lit and the left still dark: after 6 s the hint is the beam, with no bell.
  await expect(page.locator("#play-table").getByText("The beam pulses on your left.")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("A bell rings from your left.")).toHaveCount(0);
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Your search" })).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") || "[]")[0]);
  expect(saved.settings).toMatchObject({ cueMode: "light", adaptiveDelay: true, bellVolume: "soft", hand: "R" });
  expect(saved.cues.waits[0]).toBe(6);
  expect(saved.soundCheck).toMatchObject({ leftCorrect: 0, rightCorrect: 0, missed: 6, suggested: "light" });
  // The therapist view shows how the hint was given.
  await page.getByRole("link", { name: "See it as a therapist would" }).click();
  await expect(page.getByText("Beam only").first()).toBeAttached();
  expect(problems).toEqual([]);
});

test("line halving first, then the table; pause stops the clock; the comfort check is saved", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Top-down" }).check();
  await page.locator("#opt-bisect").check();
  await page.locator("#opt-large").check();
  await page.getByRole("button", { name: "Start" }).click();
  const table = page.locator("#play-table");
  await expect(table).toHaveAttribute("data-phase", "bisect");
  await expect(table).toHaveAttribute("data-large", "on");
  // Mark each of the five lines: move the marker and press Enter.
  for (let i = 0; i < 5; i++) {
    await table.focus();
    for (let k = 0; k < 14; k++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    if (i === 0) {
      // Changed my mind: take the mark back, nudge it and mark again.
      await expect(page.locator("#bisect-undo")).toBeVisible();
      await page.keyboard.press("Backspace");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
    }
  }
  await expect(table).toHaveAttribute("data-phase", "near");
  // Pause: the overlay shows, nothing can be lit, and Resume carries on.
  await page.locator("#play-pause").click();
  await expect(page.locator("#paused")).toBeVisible();
  await expect(table).toHaveAttribute("data-paused", "true");
  await page.getByRole("button", { name: "Resume" }).first().click();
  await expect(table).toHaveAttribute("data-paused", "false");
  await table.focus();
  await page.keyboard.press("p");
  await expect(page.locator("#paused")).toBeVisible();
  await page.keyboard.press("p");
  await page.locator("#play-finish").click();
  await expect(page.locator("#play-measures")).toContainText("Line halving");
  await expect(page.locator("#play-measures")).toContainText("to the right");
  await expect(page.locator("#play-measures")).toContainText("2 pauses");
  await page.locator("#comfort-dizzy").click();
  await expect(page.locator("#dizzy-advice")).toContainText("call your local emergency number");
  await expect(page.locator("#play-measures")).toContainText("Dizzy");
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") || "[]"));
  expect(saved).toHaveLength(1);
  expect(saved[0].comfort).toBe("dizzy");
  expect(saved[0].bisection.lines.every((l: { mark: number | null }) => l.mark !== null)).toBe(true);
  expect(saved[0].bisection.meanDevPct).toBeGreaterThan(0);
  expect(saved[0].bisection.corrections).toBe(1);
  expect(saved[0].rest.pauses).toBe(2);
  expect(saved[0].settings).toMatchObject({ bisect: true, large: true, input: "pinch" });
  expect(problems).toEqual([]);
});

test("look to light: holding the pointer on a whole item lights it without a click", async ({ page }) => {
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Top-down" }).check();
  await page.locator("#opt-dwell").check();
  await page.getByRole("button", { name: "Start" }).click();
  const table = page.locator("#play-table");
  const target = table.locator('[role=button][tabindex="0"][aria-label="Whole diya"]').first();
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(table).toHaveAttribute("data-lit", "1", { timeout: 6_000 });
  await page.locator("#play-finish").click();
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") || "[]")[0]);
  expect(saved.settings.input).toBe("dwell");
});
