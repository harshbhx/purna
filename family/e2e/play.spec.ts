// /play: a round in the browser on the real engine, from the first three lamps to Save; the therapist's next-session plan;
// and the theme switch.
import { expect, test, type Page } from "./test";
import { dark, darkInView, familyTab, finishRound, keepIt, keepSettings, lightSome, openSettings, pairFamily, therapistLink, watchConsole } from "./helpers";

type Saved = { settings: Record<string, unknown>; comfort?: string; soundCheck?: unknown; cues: { waits: number[] }; rest: { pauses: number }; bisection: { lines: { mark: number | null }[]; meanDevPct: number; corrections: number } };
const played = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") || "[]") as Saved[]);
/** Requests to Purna's own server, so a test can say that nothing was sent. */
function watchApi(page: Page): string[] {
  const calls: string[] = [];
  page.on("request", (r) => { const u = new URL(r.url()); if (u.pathname.startsWith("/api/")) calls.push(`${r.method()} ${u.pathname}`); });
  return calls;
}
const table = (page: Page) => page.locator("#play-table");
const says = (page: Page) => page.locator("#play-says");
async function lightAllInView(page: Page) {
  while ((await dark(page).count()) > 0) { await dark(page).first().focus(); await page.keyboard.press("Enter"); }
}

test("a first round: learn the rule on three lamps, search the live table, say how it felt, see the search", async ({ page }) => {
  test.setTimeout(90_000);
  const problems = watchConsole(page), calls = watchApi(page);
  // Everything the page says over the table, in order: some lines are only there for two seconds.
  await page.addInitScript(() => {
    const said: string[] = []; (window as unknown as { said: string[] }).said = said;
    new MutationObserver(() => { const s = document.getElementById("play-says")?.textContent; if (s && s !== said[said.length - 1]) said.push(s); }).observe(document, { subtree: true, childList: true, characterData: true });
  });
  const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said);
  await page.goto("/play");
  await expect(page.getByRole("heading", { level: 1, name: "Find the whole lamps." })).toBeVisible();
  // What a browser paints around the page is as dark as the table: an iPhone, behind its clock and under Safari's own bar.
  expect(await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, document.querySelector('meta[name="theme-color"]')!.getAttribute("content")])).toEqual(["rgb(23, 10, 38)", "#170a26"]);
  await expect(table(page).locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();

  // Three lamps, one broken on each side. Up and Down pick one, Enter lights it; a broken one says why not.
  await expect(says(page)).toHaveText("One of these is whole. Tap it.");
  await expect(table(page)).toBeFocused();
  const learnt = async () => (await said()).some((x) => x.startsWith("That’s it."));          // the round begins two seconds after that, with everything dark again
  for (let i = 0; i < 6 && !(await learnt()); i++) {
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    if (!(await learnt())) await expect(says(page)).toHaveText("That one has a piece missing. Try another one.");
  }
  await expect.poll(said).toContain("That’s it. Now find them all.");

  // The round itself: sixteen lamps, eight of them whole. Nothing on the screen counts them.
  await expect(page.locator("[data-stage=task]")).toBeVisible({ timeout: 10_000 });
  await expect(table(page)).toHaveAttribute("data-items", "16");
  await expect.poll(said).toContain("Light every whole lamp. Drag to look around.");
  await expect(page.locator("main")).not.toContainText(/\d/);
  await lightSome(page, 2);
  await page.getByRole("button", { name: "Look left" }).click();
  await expect(table(page)).toHaveAttribute("data-yaw", /^[1-9]/);

  await finishRound(page);
  await expect(page.locator("#result-h")).toBeFocused();
  await expect(page.locator("#result-h")).toHaveText(/^You found \d (of 4 on the left and \d of 4 on the right|on the (left\. The right|right\. The left) is still waiting)\.$/);
  // The flower first: four petals a side, one for each whole lamp.
  await expect(page.locator("#play-result [role=group] svg").first().locator("> g")).toHaveCount(8);
  await page.locator("#see-h").scrollIntoViewIfNeeded();
  await expect(page.locator("#play-replay svg")).toHaveAttribute("aria-label", /^Table seen from above/);
  await expect(page.locator("#play-replay text").nth(1)).toHaveText("2", { timeout: 15_000 });
  await expect(page.locator("#play-replay .missed").first()).toBeVisible({ timeout: 15_000 });
  await page.getByText("All the numbers").click();
  await expect(page.locator("#play-measures")).toContainText("Left vs right");
  expect(calls).toEqual([]);

  await page.getByRole("link", { name: "Show a therapist" }).click();
  await expect(page.getByRole("heading", { name: "You: Purna practice" })).toBeVisible();
  await expect(page.locator("#demo-banner")).toContainText("Nothing was sent to show this");
  expect(problems).toEqual([]);
});

test("a check: the rule again, forty lamps, no hint however long it takes, and Done ends it; the next one lies beside it", async ({ page }) => {
  test.setTimeout(90_000);
  const problems = watchConsole(page), calls = watchApi(page);
  await keepSettings(page, { practice: false, view: "drawing", level: "hard", theme: "cups" });
  const once = async (light: number, wait: number) => {
    await page.locator("#play-start").click();
    await expect(says(page)).toHaveText("One of these is whole. Tap it.");
    await dark(page).first().click();
    await expect(page.locator("[data-stage=task]")).toBeVisible({ timeout: 10_000 });
    await expect(table(page).locator("[role=button]")).toHaveCount(40);
    for (let i = 0; i < light; i++) { await dark(page).first().focus(); await page.keyboard.press("Enter"); }
    if (wait) { await page.waitForTimeout(wait); await expect(says(page)).not.toContainText(/bell|light comes/i); }
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await page.getByRole("button", { name: "Fine", exact: true }).click();
    await expect(page.locator("#result-h")).toBeFocused();
  };
  await page.goto("/play?check");
  await expect(page.getByRole("heading", { level: 1, name: "Time for a check." })).toBeVisible();
  await once(5, 14_000);
  await expect(page.locator("#check-before")).toContainText("The next check can be laid beside this one.");
  await page.goto("/play?check");
  await once(7, 0);
  await expect(page.locator("#check-before")).toHaveText(/^The check on .+: \d of 10 on the left, \d of 10 on the right\. A small change can be chance\.$/);
  const [b, a] = (await played(page)) as unknown as { settings: Record<string, unknown>; cues: { hint1: number; hint2: number }; near: { leftHits: number; rightHits: number; endedBy: string } }[];
  expect([a.settings.check, b.settings.check]).toEqual(["A", "B"]);
  for (const s of [a, b]) {
    expect(s.settings).toMatchObject({ preset: "dense", theme: "lamps", hintDelayS: 6 });
    expect(s.cues).toMatchObject({ hint1: 0, hint2: 0 });
    expect(s.near.endedBy).toBe("finish");
  }
  expect([a.near.leftHits + a.near.rightHits, b.near.leftHits + b.near.rightHits]).toEqual([5, 7]);
  await page.getByRole("button", { name: "Play a usual round instead" }).click();
  await expect(page.locator("#play-start")).toBeVisible();
  await expect(page).toHaveURL(/\/play$/);
  expect(calls).toEqual([]);
  expect(problems).toEqual([]);
});

test("Back undoes one step at a time, never loses a round, and leaves only from the first screen", async ({ page }) => {
  const problems = watchConsole(page);
  await keepSettings(page, { view: "drawing" });
  await page.goto("/about");
  await page.goto("/play");
  const stage = (s: string) => expect(page.locator(`[data-stage=${s}]`)).toBeVisible();
  await openSettings(page);
  await page.goBack();
  await expect(page.getByRole("dialog", { name: "Settings" })).toHaveCount(0);
  await page.locator("#play-start").click();
  await stage("task");
  await page.goBack();
  await expect(page.getByRole("dialog", { name: "Paused" })).toBeVisible();
  await page.getByRole("button", { name: "Carry on" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Finish here" }).click();
  await expect(page.locator("#feel-h")).toBeVisible();
  await page.goBack();
  await stage("result");
  await page.goBack();
  await stage("intro");
  await page.goBack();
  await expect(page).toHaveURL(/\/about$/);
  expect(problems).toEqual([]);
});

test("the live table answers a drag and a tap, on a phone and with a mouse", async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  await keepSettings(page, {});
  await page.goto("/play");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(table(page).locator("canvas")).toBeVisible();
  await expect(table(page)).toHaveAttribute("data-phase", "near");
  const box = (await table(page).boundingBox())!, y = box.y + box.height * 0.8;
  // Drag right to look left, like moving a map.
  await page.mouse.move(box.x + box.width * 0.35, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.75, y, { steps: 8 });
  await page.mouse.up();
  await expect(table(page)).toHaveAttribute("data-yaw", /^[1-9]/);
  await expect(table(page)).toHaveAttribute("data-lit", "0");                    // a drag lights nothing
  // Tap over the table until a whole lamp catches.
  for (let r = 0; r < 9 && (await table(page).getAttribute("data-lit")) === "0"; r++) {
    for (let c = 0; c < 7 && (await table(page).getAttribute("data-lit")) === "0"; c++) {
      const at = [box.x + box.width * (0.2 + c * 0.1), box.y + box.height * ((isMobile ? 0.32 : 0.2) + r * (isMobile ? 0.045 : 0.075))] as const;
      if (isMobile) await page.touchscreen.tap(...at); else await page.mouse.click(...at);
    }
  }
  await expect(table(page)).toHaveAttribute("data-lit", "1");
  expect(problems).toEqual([]);
});

// What Chrome itself finds under a finger. Every whole one once had an unseen glow around it that took the presses meant for its neighbours.
test("on the simple drawing a press comes to the one that's seen there, also when they're large", async ({ page }) => {
  await keepSettings(page, { view: "drawing", level: "standard", large: true });
  for (const seed of [7, 23, 101]) {
    await page.goto(`/play?seed=${seed}`);
    await page.locator("#play-start").click();
    await expect(page.locator("[data-stage=task]")).toBeVisible();
    const [right, wrong] = await page.evaluate(() => {
      const count = [0, 0];
      for (const one of document.querySelectorAll("#play-table [role=button]")) {
        const b = one.querySelector(".nt-bowl")!.getBoundingClientRect();
        for (const [x, y] of [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5], [0.5, 0.2], [0.5, 0.8]]) {
          const there = document.elementFromPoint(b.left + b.width * x, b.top + b.height * y)?.closest("[role=button]");
          if (there) count[there === one ? 0 : 1]++;                  // none: that part of the table isn't in view
        }
      }
      return count;
    });
    expect(right).toBeGreaterThan(30);
    expect(wrong).toBe(0);
  }
});

test("on a phone a press counts however long it's held, when it slides a little, and beside a hand that rests on the glass", async ({ page, isMobile, browserName }) => {
  test.skip(!isMobile || browserName !== "chromium", "a mouse has none of these, and only Chrome lets a test say how a finger lies");
  const problems = watchConsole(page), hand = await page.context().newCDPSession(page), stage = page.locator("[data-stage]"), start = page.locator("#play-start");
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...touchPoints: { x: number; y: number; id?: number; radiusX?: number; radiusY?: number }[]) => hand.send("Input.dispatchTouchEvent", { type, touchPoints });
  const open = async () => { await page.goto("/play"); await expect(start).toBeEnabled(); await expect(page.locator("#play-table")).toHaveAttribute("data-lit", "3"); const b = (await start.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };

  let at = await open();
  await touch("touchStart", at); await page.waitForTimeout(1200);
  await expect(stage).toHaveAttribute("data-stage", "intro");                     // not before it lifts
  await touch("touchEnd");
  await expect(stage).toHaveAttribute("data-stage", "practice");

  at = await open();
  await touch("touchStart", at); await touch("touchMove", { ...at, x: at.x + 11 }); await touch("touchMove", { ...at, x: at.x + 21 }); await touch("touchEnd");
  await expect(stage).toHaveAttribute("data-stage", "practice");

  at = await open();
  const palm = { x: at.x, y: at.y + 260, id: 1, radiusX: 80, radiusY: 60 };
  await touch("touchStart", palm); await touch("touchStart", palm, { ...at, id: 2 }); await touch("touchEnd", { ...at, id: 2 });      // the finger alone
  await expect(stage).toHaveAttribute("data-stage", "practice");
  await touch("touchEnd");

  // A drag is a drag: the page goes along, and nothing is pressed.
  at = await open();
  await touch("touchStart", at);
  for (let i = 1; i <= 8; i++) await touch("touchMove", { ...at, y: at.y - 12 * i });
  await touch("touchEnd");
  await page.waitForTimeout(600);
  await expect(stage).toHaveAttribute("data-stage", "intro");
  expect(problems).toEqual([]);
});

test("a round nobody has saved yet is still there when Android has closed the browser behind another app", async ({ page }) => {
  test.setTimeout(60_000);
  await keepSettings(page, {});
  await page.goto("/play");
  await page.getByRole("button", { name: "Start" }).click();
  await finishRound(page);
  await expect(page.locator("#play-result")).toBeVisible();
  // What's left of a tab then: its history, and nothing it had kept for itself. The page loads itself again: when the test tool does it,
  // Firefox forgets the history's notes too, which it doesn't for anybody else.
  await Promise.all([page.waitForEvent("load"), page.evaluate(() => { setTimeout(() => { sessionStorage.clear(); location.reload(); }, 0); })]);
  await expect(page.locator("#play-unsaved")).toContainText("One round isn’t saved yet.");
  await page.locator("#play-last").click();
  await expect(page.locator("#result-h")).toBeFocused();
});

test("for people who asked for less motion, the table is drawn only when something changes", async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const w = window as unknown as { draws: number }, gl = WebGL2RenderingContext.prototype, real = gl.drawElementsInstanced;
    w.draws = 0;
    gl.drawElementsInstanced = function (...a) { w.draws += 1; real.apply(this, a); };
  });
  await keepSettings(page, {});
  await page.goto("/play");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(table(page).locator("canvas")).toBeVisible();
  const draws = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
  /** How often it's drawn over the next half second. */
  const soon = async () => { const n = await draws(); await page.waitForTimeout(500); return (await draws()) - n; };
  await expect.poll(soon, { timeout: 15_000 }).toBe(0);
  const before = await draws();
  expect(before).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Look left" }).click();
  await expect.poll(draws).toBeGreaterThan(before);
  await expect.poll(soon, { timeout: 15_000 }).toBe(0);
});

test("find every one and the round ends by itself; two clean rounds and the next has more to find", async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchConsole(page);
  await keepSettings(page, { view: "drawing" });
  await page.goto("/play");
  for (const round of [1, 2]) {
    await page.locator(round === 1 ? "#play-start" : "#play-again").click();
    await expect(table(page)).toHaveAttribute("data-items", "16");
    // Only what's in view can be reached; the rest waits for a turn of the head.
    const near = await table(page).locator('[role=button][tabindex="0"]').count();
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(16);
    for (const key of ["", ...Array(6).fill("ArrowLeft"), ...Array(12).fill("ArrowRight")]) {
      if (await page.locator("#feel-h").count()) break;
      if (key) { await table(page).focus(); await page.keyboard.press(key); }
      await lightAllInView(page);
    }
    if (round === 2) break;
    await page.locator("#comfort-fine").click();
    await expect(page.locator("#result-h")).toHaveText("You found them all, on both sides.");
  }
  // The second one's flower stands over the question, and Fine sets the next table.
  await expect(page.locator("#feel-found")).toHaveText("You found them all, on both sides.");
  await expect(page.getByText("Next time there are more to find.")).toBeVisible();
  await page.locator("#comfort-fine").click();
  await expect(table(page)).toHaveAttribute("data-items", "24");
  expect(problems).toEqual([]);
});

test("Save makes a family page from a name; the next rounds follow each other, and go to the same page by themselves", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page), calls = watchApi(page);
  await keepSettings(page, { view: "drawing" });
  await page.goto("/play");
  await page.getByRole("button", { name: "Start" }).click();
  await finishRound(page);
  await keepIt(page);
  expect(calls).toEqual([]);
  await page.getByLabel("Who played?").fill("Nani");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator("#save")).toContainText("It’s on Nani’s page.");
  expect(calls).toEqual(["POST /api/v1/sessions", "POST /api/v1/pair"]);
  await expect(page.locator("#save-next")).toHaveText("If you go on, the next rounds are saved there too.");
  await page.locator("#play-again").click();
  await finishRound(page);                                       // one press, and the next table stands there
  await expect(page.locator("[data-stage=task]")).toBeVisible();
  await expect(table(page)).toHaveAttribute("data-lit", "0");
  await expect(table(page)).toBeFocused();
  await finishRound(page, "enough");
  await expect(page.locator("#save-done")).toHaveText("It’s on Nani’s page.");
  await expect(page.locator("#save-go")).toHaveCount(0);         // it went by itself: there's nothing to press
  await expect(page.locator("#next-h")).toBeVisible();
  expect(calls.filter((c) => c === "POST /api/v1/me/import")).toHaveLength(2);
  await page.getByRole("link", { name: "Open the page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nani’s practice" })).toBeVisible();
  await expect(page.locator("#latest .latest-round")).toHaveCount(1);
  await familyTab(page, "Rounds");
  await expect(page.locator("#garden .session-card")).toHaveCount(3);
  expect(problems).toEqual([]);
});

test("feel neglect: the left fades and the view slides right; strong takes each one's left half too", async ({ page }) => {
  await keepSettings(page, { level: "standard", view: "drawing" });
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Strong" }).check();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(table(page)).toHaveAttribute("data-neglect", "strong");
  await expect(table(page).locator("[role=button]")).toHaveCount(24);
  await expect(table(page).locator('rect[fill="url(#neglect-fade)"]')).toBeAttached();
  await expect(table(page).locator('g[mask="url(#obj-fade)"]')).toHaveCount(24);
  // Look left, then let go: the view slides back toward the right on its own.
  await table(page).focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  await expect(table(page)).toHaveAttribute("data-yaw", "17");
  await expect.poll(async () => Number(await table(page).getAttribute("data-yaw")), { timeout: 8000 }).toBeLessThan(14);
  await finishRound(page);
  await expect(page.locator("#neglect-explained")).toContainText("your view kept sliding back to the right");
  await expect(page.locator("#neglect-explained")).toContainText("the left half of each lamp slipped away");
});

test("feel neglect on the live table shades the whole room softly, never a black wall", async ({ page }) => {
  const problems = watchConsole(page);
  await keepSettings(page, {});
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Mild" }).check();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  const shade = table(page).locator(".feel-shade");
  await expect(shade).toHaveAttribute("data-level", "mild");
  const bg = await shade.evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).toContain("linear-gradient");
  const alphas = [...bg.matchAll(/rgba?\([^)]*?([\d.]+)\)/g)].map((m) => Number(m[1]));
  expect(Math.max(...alphas)).toBeLessThan(0.5);
  expect((await shade.boundingBox())!.width).toBeCloseTo((await table(page).boundingBox())!.width, 0);
  expect(problems).toEqual([]);
});

test("Done closes the settings and changes nothing, whatever lies behind it", async ({ page }) => {
  await page.goto("/play");
  await openSettings(page);
  const sheet = page.getByRole("dialog", { name: "Settings" }), done = page.locator("#settings-done"), daisies = page.getByRole("radio", { name: "Daisies" });
  await daisies.check();
  // Every way the sheet can be scrolled, a hand's width at a time: Done is always what's under Done.
  const covered = await sheet.evaluate((el) => {
    const button = document.getElementById("settings-done")!, wrong: string[] = [];
    for (let y = 0; y <= el.scrollHeight - el.clientHeight; y += 20) {
      el.scrollTop = y;
      const b = button.getBoundingClientRect(), hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
      if (!hit || !button.contains(hit)) wrong.push(`${y}: ${hit?.getAttribute("aria-label") ?? hit?.tagName}`);
    }
    return wrong;
  });
  expect(covered).toEqual([]);
  await done.click();
  await expect(sheet).toHaveCount(0);
  await openSettings(page);
  await expect(daisies).toBeChecked();
});

test("the right side and apples: hints come from the right, Pause moves to the left, and the session records both", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  await page.goto("/play");
  await openSettings(page);
  await page.getByRole("radio", { name: "Right", exact: true }).check();
  await page.getByRole("radio", { name: "Apples" }).check();
  await page.getByRole("radio", { name: "Simple drawing" }).check();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("a bell rings from the right")).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(table(page)).toHaveAttribute("data-side", "R");
  await expect(table(page)).toHaveAttribute("data-theme", "apples");
  await expect(table(page).locator('[aria-label^="Broken on the"]')).toHaveCount(8);
  expect((await page.locator("#play-pause").boundingBox())!.x).toBeLessThan(60);
  // Light only what's on the left: the right stays dark, so after a quiet wait the hint comes from the right.
  await table(page).focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  await lightAllInView(page);
  await expect(says(page)).toHaveText(/^(A bell rings|Light comes) from the right\.$/, { timeout: 20_000 });
  await finishRound(page);
  await page.getByText("All the numbers").click();
  await expect(page.locator("#play-measures")).toContainText(/\d+° right|Didn't turn right/);
  expect((await played(page))[0].settings).toMatchObject({ side: "R", theme: "apples" });
  // The choices are still there next time.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Find the whole apples." })).toBeVisible();
  expect(problems).toEqual([]);
});

test("one tap changes what's on the table, lamps first, and the round uses it", async ({ page }) => {
  const problems = watchConsole(page);
  await keepSettings(page, { view: "drawing" });
  await page.goto("/play");
  const things = page.locator("#play-things").getByRole("radio");
  await expect(things).toHaveCount(5);
  await expect(things.first()).toBeChecked();
  await expect(things.first()).toHaveAccessibleName("Clay lamps");
  for (const [name, title] of [["Daisies", "Find the whole daisies."], ["Teacups", "Find the whole cups."], ["Biscuits", "Find the whole biscuits."]] as const) {
    await page.locator("#play-things").getByRole("radio", { name }).check();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  }
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Skip" }).click();                       // a new thing brings its three to learn on
  await expect(table(page)).toHaveAttribute("data-theme", "biscuits");
  await finishRound(page);
  expect((await played(page))[0].settings).toMatchObject({ theme: "biscuits" });
  expect(problems).toEqual([]);
});

test("one plain line at the end, when the therapist asks for it", async ({ page }) => {
  const problems = watchConsole(page);
  await keepSettings(page, { view: "drawing", simple: true });
  await page.goto("/play");
  await page.getByRole("button", { name: "Start" }).click();
  await dark(page).first().focus();
  await page.keyboard.press("Enter");
  await finishRound(page);
  await expect(page.locator("#play-simple")).toHaveText("You found 1 today. Well done.");
  await expect(page.locator("#play-replay")).toHaveCount(0);
  expect((await played(page))[0].settings).toMatchObject({ feedback: "simple" });
  expect(problems).toEqual([]);
});

test("the sound check: bells that aren't placed mean light alone, and the session logs it", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  await keepSettings(page, { view: "drawing" });
  await page.goto("/play");
  await openSettings(page);
  await expect(page.getByRole("radio", { name: "Bell and beam" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Wait at their pace/ })).toBeChecked();
  await page.getByRole("radio", { name: "Soft" }).check();
  await page.getByRole("radio", { name: "Right hand" }).check();
  await page.getByRole("button", { name: /Sound check/ }).click();
  await expect(page.locator("#check-h")).toBeFocused();
  for (let i = 1; i <= 6; i++) {
    await expect(page.locator("#check-h")).toHaveText(`Sound check: bell ${i} of 6`);
    await page.getByRole("button", { name: "Didn't hear it" }).click();
  }
  await expect(page.locator("#check-result")).toBeFocused();
  await expect(page.locator("#check-result")).toHaveAttribute("data-suggested", "light");
  await expect(page.getByRole("radio", { name: "Beam only" })).toBeChecked();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  // Nothing lit and the left still dark: after six quiet seconds the hint is light, with no bell.
  await expect(says(page)).toHaveText("Light comes from the left.", { timeout: 15_000 });
  await finishRound(page);
  const saved = (await played(page))[0];
  expect(saved.settings).toMatchObject({ cueMode: "light", adaptiveDelay: true, bellVolume: "soft", hand: "R" });
  expect(saved.cues.waits[0]).toBe(6);
  expect(saved.soundCheck).toMatchObject({ leftCorrect: 0, rightCorrect: 0, missed: 6, suggested: "light" });
  await page.getByRole("link", { name: "Show a therapist" }).click();
  await page.locator("#search-numbers").click();
  await expect(page.locator("#search").getByRole("row", { name: /^Hint given by/ })).toContainText("Beam only");
  expect(problems).toEqual([]);
});

test("line halving first, then the table; pause stops the clock; feeling dizzy puts safety first", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  await keepSettings(page, { view: "drawing", bisect: true, large: true });
  await page.goto("/play");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(table(page)).toHaveAttribute("data-phase", "bisect");
  await expect(table(page)).toHaveAttribute("data-large", "on");
  await expect(says(page)).toHaveText("Line 1 of 5. Tap its middle.");
  for (let i = 0; i < 5; i++) {
    await table(page).focus();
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
  await expect(table(page)).toHaveAttribute("data-phase", "near");
  await table(page).focus();
  await page.keyboard.press("p");
  await expect(page.getByRole("dialog", { name: "Paused" })).toBeVisible();
  await expect(page.locator("#play-resume")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(table(page)).toHaveAttribute("data-paused", "false");
  await finishRound(page, "dizzy");
  await expect(page.locator("#dizzy-advice")).toContainText("call your local emergency number");
  await page.getByRole("button", { name: "See how it went" }).click();
  await expect(page.locator("#play-again")).toHaveCount(0);
  await page.getByText("All the numbers").click();
  for (const words of ["Line halving", "to the right", "2 pauses", "Dizzy"]) await expect(page.locator("#play-measures")).toContainText(words);
  const saved = await played(page);
  expect(saved).toHaveLength(1);
  expect(saved[0].comfort).toBe("dizzy");
  expect(saved[0].bisection.lines.every((l) => l.mark !== null)).toBe(true);
  expect(saved[0].bisection.meanDevPct).toBeGreaterThan(0);
  expect(saved[0].bisection.corrections).toBe(1);
  expect(saved[0].rest.pauses).toBe(2);
  expect(saved[0].settings).toMatchObject({ bisect: true, large: true, input: "pinch" });
  expect(problems).toEqual([]);
});

test("look to light: resting the pointer on a whole one lights it without a tap", async ({ page }) => {
  await keepSettings(page, { view: "drawing", dwell: true });
  await page.goto("/play");
  await page.getByRole("button", { name: "Start" }).click();
  const box = (await (await darkInView(page)).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(table(page)).toHaveAttribute("data-lit", "1", { timeout: 6_000 });
  await finishRound(page);
  expect((await played(page))[0].settings.input).toBe("dwell");
});

// With one found, it says where, and that the other side is still waiting.
for (const [lang, seen] of [["es", / 1 a la (izquierda|derecha)\. \S/], ["fr", / 1 à (gauche|droite)\. \S/], ["pt", / 1 à (esquerda|direita)\. \S/], ["hi", / 1 मिला। \S/], ["gu", / 1 મળ્યું\. \S/]] as const) {
  test(`a whole round in ${lang}, once someone has asked for it`, async ({ page }) => {
    const problems = watchConsole(page), words: string[] = [];
    page.on("request", (r) => { const m = /\/assets\/(es|fr|pt|hi|gu)-[\w-]+\.js$/.exec(r.url()); if (m) words.push(m[1]); });
    await keepSettings(page, { view: "drawing" });
    await page.goto(`/play?lang=${lang}`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("Find the whole lamps.");
    await page.locator("#play-start").click();
    await table(page).locator('[role=button][tabindex="0"][aria-pressed="false"]').first().focus();
    await page.keyboard.press("Enter");
    await finishRound(page);
    await expect(page.locator("#result-h")).toHaveText(seen);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // The page's own words and the round's come in two files, and no other language's do.
    expect(words).toEqual([lang, lang]);
    // And the device remembers.
    await page.goto("/play");
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    expect(problems).toEqual([]);
  });
}

test("the therapist chooses the next round; the family sees it and plays it, and saving it uses it up", async ({ page, request, browser }) => {
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  const key = await pairFamily(request, "Nana");
  await keepSettings(page, { view: "drawing" });
  await page.goto(`/join#k=${key}`);
  const link = await therapistLink(page);

  const ctx = await browser.newContext();
  const doctor = await ctx.newPage(), form = doctor.locator("#plan-form");
  await doctor.goto(link.pathname + link.hash);
  await doctor.getByRole("button", { name: "Choose it yourself" }).click();
  await form.getByRole("radio", { name: "Easy" }).check();
  await form.getByRole("radio", { name: "4 s" }).check();
  await form.getByRole("radio", { name: "Right" }).check();
  await form.getByRole("button", { name: "Set the next round" }).click();
  await expect(form).toContainText("Saved. The next round will be Easy, bell and beam, hint after 4 s adapting to their pace, right side.");
  await expect(doctor.locator("#next-step")).toContainText("Set on ");

  await familyTab(page, "Today");
  await page.reload();
  await expect(page.locator("#plan-note")).toContainText("Easy, a hint after 4 s");
  await page.locator("#start-round").click();
  await expect(page.locator("#play-chosen")).toContainText("Your therapist chose this round: Easy, with a hint after 4 seconds.");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(table(page)).toHaveAttribute("data-side", "R");
  await finishRound(page);
  expect((await played(page))[0].settings).toMatchObject({ preset: "easy", hintDelayS: 4, side: "R" });
  await page.getByRole("button", { name: "Save it on Nana’s page" }).click();
  await page.getByRole("link", { name: "Open the page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nana’s practice" })).toBeVisible();
  await expect(page.locator("#plan-note")).toHaveCount(0);

  // Used once: the therapist sees Purna's own suggestion again. A choice can also be taken back.
  await doctor.reload();
  await expect(doctor.locator("#next-step")).toContainText("Purna suggests:");
  await doctor.getByRole("button", { name: "Choose it yourself" }).click();
  await form.getByRole("button", { name: "Set the next round" }).click();
  await form.getByRole("button", { name: "Clear" }).click();
  await expect(form).toContainText("Cleared. Purna will suggest the next round itself.");
  await ctx.close();
  await page.reload();
  await expect(page.locator("#latest .latest-round")).toBeVisible();
  await expect(page.locator("#plan-note")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("the example therapist view lets you try setting a plan without saving", async ({ page }) => {
  await page.goto("/doctor#demo/papa");
  await page.getByRole("button", { name: "Choose it yourself" }).click();
  const form = page.locator("#plan-form");
  await form.getByRole("radio", { name: "Hard" }).check();
  await form.getByRole("button", { name: "Set the next round" }).click();
  await expect(form).toContainText("Example only, not saved");
});

test("the footer's Light and Dark are remembered on every page", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/docs");
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await bg();
  await page.getByRole("contentinfo").getByText("Dark", { exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await bg()).not.toBe(light);
  await page.goto("/play");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/about");
  await page.getByRole("contentinfo").getByText("Light", { exact: true }).click();
  await page.goto("/for-families");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await bg()).toBe(light);
});
