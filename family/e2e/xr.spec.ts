// /xr: a whole sitting inside an emulated Meta Quest 3 (IWER, Meta's WebXR emulator): the table, choosing, the rule, rounds,
// how it felt and the flower, with a controller, with hands, and with the head alone. The emulator is injected by the test
// only; the page loads nothing extra. Not a real headset: it proves the logic, not the feel. Here time is real and every frame
// is drawn; every other headset is in headsets.spec.ts, where time is stepped by hand.
import { expect, test, type Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { Quaternion, Vector3 } from "three";
import { COST, IWER, savedRounds, SEED } from "./headsets/shared";
import { keepSettings, watchConsole } from "./helpers";

interface Device {
  quaternion: { set: (x: number, y: number, z: number, w: number) => void }; primaryInputMode: "controller" | "hand"; updateVisibilityState: (s: string) => void; activeSession: { end: () => Promise<void> };
  controllers: { right: Input & { updateButtonValue: (id: string, v: number) => void }; left: Input }; hands: { right: Input & { updatePinchValue: (v: number) => void }; left: Input };
}
interface Input { connected: boolean; position: { x: number; y: number; z: number }; quaternion: Device["quaternion"] }
declare global { interface Window { __iwer: Device } }

async function emulateQuest3(page: Page) {
  await page.addInitScript({ path: IWER });
  await page.addInitScript(() => {
    const w = window as unknown as { IWER: { XRDevice: new (c: unknown, o?: { fovy: number }) => { installRuntime: (o: { forceInstall: boolean }) => void }; metaQuest3: unknown }; __iwer: unknown };
    // Seen through a narrower window than a real one, so that a degree has as many pixels as words need: in a coarser picture
    // than any headset has today, the shelf would draw everything bigger (lib/xr-view.ts).
    const d = new w.IWER.XRDevice(w.IWER.metaQuest3, { fovy: 1.05 });
    d.installRuntime({ forceInstall: true }); // Chrome has its own navigator.xr, with no headset behind it
    w.__iwer = d;
  });
}

// The emulator can't find surfaces, so the table goes where it always can: 65 cm ahead of the eyes and 30 cm below them.
const HEAD = new Vector3(0, 1.6, 0), cm = (x: number, y: number, z: number) => HEAD.clone().add(new Vector3(x, y, z).multiplyScalar(0.01));
/** A point on the table: cm to the right of its middle, toward the person, and up. */
const onTable = (x: number, z: number, up = 1) => cm(x, -30 + up, -65 + z);
/** A point on the shelf at its far edge: cm to the right of the middle, and up from its lower edge. */
const onShelf = (x: number, up: number) => cm(x, -28.8 + up, -96.5 - up * 0.15);
const MIDDLE = onShelf(0, 7.8), FINISH = onTable(44, 18.5, 3.2);
/** While choosing, the shelf hangs higher, clear of the chosen thing in front of it; and a little higher over the lesson's lamps.
 *  Over their own table there's a second line of buttons, to move it, so the first stands higher still. */
const START = onShelf(0, 32.7), SIDE = onShelf(20.8, 19), GO_ON = onShelf(0, 21.5), GOT_IT = onShelf(0, 20.7), EVENING_START = onShelf(0, 17);
/** The rule is there to be tried: the whole one on the side they notice, and the broken one across from it. */
const TRY = onTable(17, 0, 4), LEAVE = onTable(-17, 0, 4);
/** One of the five things to choose from: 0 is the lamp in the middle, and 2 the apple, furthest toward the side they notice. */
const THING = (slot: number) => onTable(slot * 18.8, -4 + slot * slot * 2.7, 5);

const turned = (from: Vector3, to: Vector3) => { const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), to.clone().sub(from).normalize()); return [q.x, q.y, q.z, q.w] as const; };
/** Waits for the page to have drawn a few frames in the headset. */
const frames = (page: Page, n = 3) => page.evaluate((k) => new Promise<void>((ok) => { const f = (i: number) => (i ? requestAnimationFrame(() => f(i - 1)) : ok()); f(k); }), n);
/** Points the right controller, or the right hand, at a place in the room. */
async function aim(page: Page, to: Vector3, using: "controllers" | "hands" = "controllers") {
  const at = await page.evaluate((u) => { const p = window.__iwer[u].right.position; return [p.x, p.y, p.z]; }, using);
  await page.evaluate(([u, q]) => window.__iwer[u].right.quaternion.set(q[0], q[1], q[2], q[3]), [using, turned(new Vector3(...at), to)] as const);
  await frames(page);
}
/** Presses and lets go of the trigger. */
async function pull(page: Page) {
  for (const v of [1, 0]) { await page.evaluate((x) => window.__iwer.controllers.right.updateButtonValue("trigger", x), v); await frames(page); }
}
async function pinch(page: Page) {
  for (const v of [1, 0]) { await page.evaluate((x) => window.__iwer.hands.right.updatePinchValue(x), v); await frames(page); }
}
const point = async (page: Page, to: Vector3) => { await aim(page, to); await pull(page); };
const look = (page: Page, to: Vector3) => page.evaluate((q) => window.__iwer.quaternion.set(q[0], q[1], q[2], q[3]), turned(HEAD, to));

/** What the dearest frame so far has cost: draws and triangles, for both eyes, with the light on the table. */
const cost = async (page: Page) => (await page.locator("#xr-live").getAttribute("data-drawn"))!.split(" ").map(Number);

/** What the headset says, as the page shows it too. A pinch can land while the last screen is still leaving, so it's tried again. */
const says = (page: Page, words: string | RegExp) => expect(page.locator("#xr-caption")).toHaveText(words, { timeout: 20_000 });
async function until(page: Page, words: string | RegExp, act: () => Promise<unknown>) {
  await expect(async () => { await act(); await expect(page.locator("#xr-caption")).toHaveText(words, { timeout: 2500 }); }).toPass({ timeout: 45_000 });
}
/** They look down at their table, because it's only set where one can be, press, and look up again. */
async function setTable(page: Page, words: string, act: () => Promise<unknown>) {
  await look(page, onTable(0, 0, 0));
  await until(page, words, act);
  await look(page, cm(0, 0, -100));
}
async function enter(page: Page, words: string) {
  await page.locator("#xr-start").click();
  await expect(page.locator("#xr-live")).toBeVisible();
  await says(page, words);
}
/** Picks the whole one in the lesson, until it's lit and the button that goes on has come. */
const tried = (page: Page, act: () => Promise<unknown>) => expect(async () => { await act(); await expect(page.locator("#xr-ok")).toBeVisible({ timeout: 2500 }); }).toPass({ timeout: 45_000 });
const once = (project: string) => test.skip(project === "phone", "the headset emulator runs once, at desktop size");

test("without a headset, /xr says where to open it and offers the round on this screen", async ({ page, isMobile }) => {
  const problems = watchConsole(page);
  await page.goto("/xr");
  if (isMobile) {
    // Whoever opens it on a phone that can't show the lamps on a table came for a round, and not to read about headsets.
    await expect(page.getByRole("heading", { level: 1, name: "Find the whole lamps." })).toBeVisible();
    await expect(page.locator("#xr-setup")).toContainText("This phone can’t put the lamps on your own table. The same round works on its screen.");
    await expect(page.locator("#xr-honest")).toHaveCount(0);
  } else {
    await expect(page.getByRole("heading", { level: 1, name: "Purna for headsets" })).toBeVisible();
    await expect(page.locator("#xr-setup")).toContainText("purna.byharsh.cv/xr");
    await expect(page.locator("#xr-honest")).toContainText("waiting for its first test on a real one");
  }
  await expect(page.locator("#xr-start")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Which headsets, and when?" })).toHaveAttribute("href", "/devices");
  // From a laptop or a phone it can be sent into a Quest, and so can the test of one.
  const quest = page.getByRole("link", { name: "Send it to a Meta Quest" });
  await expect(quest).toHaveAttribute("href", "https://www.oculus.com/open_url/?url=https%3A%2F%2Fpurna.byharsh.cv%2Fxr");
  await page.goto("/xr?test");
  await expect(quest).toHaveAttribute("href", "https://www.oculus.com/open_url/?url=https%3A%2F%2Fpurna.byharsh.cv%2Fxr%3Ftest");
  await page.getByRole("link", { name: "Play on this screen" }).click();
  await expect(page.locator("#play-start")).toBeVisible();
  expect(problems).toEqual([]);
});

test("when what runs in the headset didn't arrive, Start says so, and the page can be opened anew", async ({ page }) => {
  // The headset's part, and the pretend headset's on /look, which this page doesn't ask for.
  const parts = readdirSync("dist/assets").filter((f) => f.endsWith(".js") && readFileSync(`dist/assets/${f}`, "utf8").includes("requestSession"));
  await emulateQuest3(page);
  for (const f of parts) await page.route(`**/assets/${f}`, (r) => r.abort());
  await page.goto("/xr");
  await page.locator("#xr-start").click();
  await expect(page.locator("#xr-note")).toHaveText("No internet just now.");
  await page.unrouteAll();
  await page.locator("#xr-anew").click();
  await expect(page.locator("#xr-start")).toBeEnabled();
  await expect(page.locator("#xr-note")).toHaveCount(0);
});

test("a sitting of two rounds with a controller, never leaving the headset, then the flower and Save on the page", async ({ page }, info) => {
  once(info.project.name);
  test.setTimeout(240_000);
  const problems = watchConsole(page);
  await emulateQuest3(page);
  await page.goto(`/xr?seed=${SEED}`);
  await enter(page, "Where’s your table?");
  // Nobody has played here before: they go straight on to trying it, and choose what's on the table after their first round.
  await setTable(page, "Leave the broken ones. Find the whole ones.", () => pull(page));
  // It says how, and waits for them to do it. The broken one only ticks.
  await expect(page.locator("#xr-detail")).toHaveText("Try it. Point at the whole one and pull the trigger.");
  await page.waitForTimeout(800);
  await point(page, LEAVE);
  await page.waitForTimeout(1500);
  await expect(page.locator("#xr-ok")).toHaveCount(0);
  await tried(page, () => point(page, TRY));
  await until(page, "Find the whole lamps.", () => point(page, GOT_IT));
  await expect(page.locator("#xr-detail")).toHaveText("Point at each one and pull the trigger.");
  await expect(page.locator("#xr-count")).toHaveText("0 of 8 found");

  // Finish at once: the round is kept, and nothing is asked twice.
  await until(page, "How did that feel?", () => point(page, FINISH));
  expect(await savedRounds(page)).toHaveLength(1);
  const items = (await savedRounds(page))[0].near.items;
  expect(items).toHaveLength(16);
  await until(page, "Thank you for practising.", () => point(page, onShelf(-20.8, 12.6)));
  expect((await savedRounds(page))[0].comfort).toBe("fine");

  // Another round, in the same session. Lamps stand in the middle, chosen already, right under Start. ?seed= deals the same table
  // again, so they're where they were.
  await until(page, "What’s on the table today?", () => point(page, MIDDLE));
  await until(page, "Find the whole lamps.", () => point(page, START));
  const whole = items.filter((it) => it.kind === "whole").sort((a, b) => b.u - a.u)[0], broken = items.filter((it) => it.kind === "chipped").sort((a, b) => b.u - a.u)[0]; // the nearest of each
  await point(page, onTable(whole.x, whole.u));
  await expect(page.locator("#xr-count")).toHaveText("1 of 8 found");
  await point(page, onTable(broken.x, broken.u));
  await expect(page.locator("#xr-count")).toHaveText("1 of 8 found"); // a broken one is left dark

  // The headset's own menu pauses it, and only a press goes on.
  await page.evaluate(() => window.__iwer.updateVisibilityState("visible-blurred"));
  await says(page, "Paused");
  await page.evaluate(() => window.__iwer.updateVisibilityState("visible"));
  await frames(page, 6);
  await says(page, "Paused");
  await until(page, "", () => point(page, GO_ON));
  await until(page, "How did that feel?", () => point(page, FINISH));
  await until(page, whole.x < 0 ? /You found 1 on the left/ : /You found 1 on the right/, () => point(page, onShelf(0, 12.6))); // Tired

  // Someone who's tired gets Done in the middle, and the page has nothing left to ask.
  await expect(page.locator("#xr-detail")).toHaveText("Thanks for saying. Rest now.");
  await until(page, "Stay sitting for two minutes.", () => point(page, onShelf(0, 17.8))); // "Another round" is too long to stand beside it, so it stands under it
  await expect(page.locator("#xr-detail")).toHaveText("Then get up slowly.");
  await expect(page.locator("#result-h")).toHaveText(whole.x < 0 ? "You found 1 on the left. The right is still waiting." : "You found 1 on the right. The left is still waiting.", { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "How did that feel?" })).toHaveCount(0);
  await expect(page.locator("#xr-replay canvas")).toBeVisible();
  await page.getByRole("button", { name: "Keep this flower" }).click();
  await expect(page.locator("#save-h")).toBeVisible();
  await expect(page.locator("#save-also")).toHaveCount(0);        // the round before it was finished at once, with nothing found: there's nothing to keep of it

  // Both are kept like rounds from /play, marked as ones from a headset.
  const saved = await savedRounds(page);
  expect(saved.map((s) => s.comfort)).toEqual(["tired", "fine"]);
  expect(saved[0].sessionId).not.toBe(saved[1].sessionId);
  for (const s of saved) {
    expect(s).toMatchObject({ schema: "purna.session.v1", settings: { seed: SEED, theme: "lamps", preset: "easy", side: "L" } });
    expect(s.lensVersion).toMatch(/-webxr$/);
    expect(s.near.items).toEqual(items);
  }
  expect(saved[0].near.events.map((ev) => [ev.r, ev.hand])).toEqual([["lit", "R"], ["chipped", "R"]]);
  expect(saved[0].rest?.pauses).toBe(1);
  expect(problems).toEqual([]);
});

test("a check: what it is, the rule again, forty lamps and no hint however long it takes; Done ends it, and usual rounds follow", async ({ page }, info) => {
  once(info.project.name);
  test.setTimeout(240_000);
  const problems = watchConsole(page);
  await emulateQuest3(page);
  await keepSettings(page, { practice: false, theme: "cups" });
  await page.goto("/xr?check");
  await expect(page.getByRole("heading", { level: 1, name: "Time for a check." })).toBeVisible();
  await enter(page, "Where’s your table?");
  await setTable(page, "Time for a check.", () => pull(page));
  await expect(page.locator("#xr-detail")).toHaveText("This time no bell rings. Press Done when you think you’ve found them all.");
  await until(page, "Leave the broken ones. Find the whole ones.", () => point(page, START));
  await tried(page, () => point(page, TRY));
  await until(page, "Find the whole lamps.", () => point(page, GOT_IT));
  await expect(page.locator("#xr-count")).toHaveText("0 of 20 found");
  await expect(page.locator("#xr-finish")).toHaveText("Done");
  await page.waitForTimeout(12_000);                                           // in practice, two hints would have come by now
  await expect(page.locator("#xr-caption")).toHaveText("");
  const [draws, triangles] = await cost(page);
  expect(draws).toBeLessThan(COST.draws);
  expect(triangles).toBeLessThan(COST.triangles * 1.6);                        // twice the lamps of any other round, and still inside Meta's advice for a Quest 2
  await until(page, "How did that feel?", () => point(page, FINISH));
  await until(page, "Thank you for practising.", () => point(page, onShelf(-20.8, 12.6)));
  const [s] = (await savedRounds(page)) as unknown as { settings: Record<string, unknown>; cues: { hint1: number }; near: { items: unknown[] } }[];
  expect(s.settings).toMatchObject({ check: "A", theme: "lamps", preset: "dense" });
  expect([s.cues.hint1, s.near.items.length]).toEqual([0, 40]);
  await until(page, "What’s on the table today?", () => point(page, MIDDLE));    // "Another round" is a usual one, with their cups back
  await page.evaluate(() => window.__iwer.activeSession.end());
  await expect(page.locator("#check-before")).toBeVisible();
  expect(problems).toEqual([]);
});

test("with hands: a pinch from afar chooses apples and the other side, and closing the headset mid-round still keeps it", async ({ page }, info) => {
  once(info.project.name);
  test.setTimeout(200_000);
  const problems = watchConsole(page);
  await emulateQuest3(page);
  await keepSettings(page, {});
  await page.goto(`/xr?seed=${SEED}`);
  await page.evaluate(() => { window.__iwer.primaryInputMode = "hand"; });
  await enter(page, "Where’s your table?");
  await setTable(page, "What’s on the table today?", () => pinch(page));
  await page.evaluate(() => { window.__iwer.hands.right.position.y += 0.06; });  // they lift it: a hand that only lies there presses nothing
  await expect(page.locator("#xr-side")).toHaveText("They miss: Left");
  await expect(async () => { await aim(page, SIDE, "hands"); await pinch(page); await expect(page.locator("#xr-side")).toHaveText("They miss: Right", { timeout: 1500 }); }).toPass({ timeout: 40_000 });
  // The page's own copy of a button does the same thing: on a phone it's the one people press.
  await page.evaluate(() => document.getElementById("xr-side")!.click());
  await expect(page.locator("#xr-side")).toHaveText("They miss: Left");
  await expect(async () => { await aim(page, THING(2), "hands"); await pinch(page); expect(await page.evaluate(() => JSON.parse(localStorage.getItem("purna.settings")!).theme)).toBe("apples"); }).toPass({ timeout: 40_000 });
  await until(page, "Leave the broken ones. Find the whole ones.", async () => { await aim(page, START, "hands"); await pinch(page); }); // a new thing, so the rule again
  await tried(page, async () => { await aim(page, TRY, "hands"); await pinch(page); });
  await until(page, "Find the whole apples.", async () => { await aim(page, onShelf(0, 25.3), "hands"); await pinch(page); }); // apples are tall
  await page.evaluate(() => void window.__iwer.activeSession.end());
  await expect(page.getByRole("heading", { name: "How did that feel?" })).toBeFocused({ timeout: 20_000 });
  await page.locator("#comfort-fine").click();
  await expect(page.locator("#result-h")).toBeFocused();
  const saved = await savedRounds(page);
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({ comfort: "fine", settings: { theme: "apples", side: "L" } });
  expect(problems).toEqual([]);
});

test("in the evening room with the head alone: look and hold does everything, and Dizzy ends it", async ({ page }, info) => {
  once(info.project.name);
  test.setTimeout(240_000);
  const problems = watchConsole(page);
  await emulateQuest3(page);
  await keepSettings(page, { dwell: true });
  await page.goto(`/xr?seed=${SEED}`);
  await page.evaluate(() => { for (const s of ["left", "right"] as const) window.__iwer.controllers[s].connected = false; });
  await page.locator("#xr-settings").click();
  await page.getByRole("radio", { name: "A virtual room" }).check({ force: true });
  await page.keyboard.press("Escape");
  await enter(page, "What’s on the table today?"); // the evening table is there already
  const rest = onTable(0, -60);                     // somewhere with nothing to press
  await look(page, rest);
  await frames(page);
  await look(page, EVENING_START);
  await says(page, "Find the whole lamps.");
  await expect(page.locator("#xr-detail")).toHaveText("Look at each one and hold still.");
  await look(page, rest);
  await frames(page);
  await look(page, FINISH);
  await says(page, "How did that feel?");
  const [round] = await savedRounds(page), [draws] = await cost(page);
  expect(round.settings).toMatchObject({ theme: "lamps" });
  expect(draws, "with the evening room round it").toBeLessThanOrEqual(COST.draws);
  await look(page, onShelf(20.8, 12.6));
  await says(page, "Take them off and sit back.");
  await expect(page.locator("#xr-detail")).toHaveText("Rest first.");
  await expect(page.locator("#xr-pills button")).toHaveCount(0);
  // Then when to call for help, a sentence at a time. It closes by itself once that can have been read, and the page says it all again.
  await expect(page.locator("#xr-detail")).toContainText("call your local emergency number now", { timeout: 40_000 });
  await expect(page.locator("#dizzy-advice")).toBeVisible({ timeout: 90_000 });
  await page.locator("#play-see").click();
  await expect(page.locator("#result-h")).toBeFocused();
  await expect(page.locator("#play-again")).toHaveCount(0);
  expect((await savedRounds(page))[0].comfort).toBe("dizzy");
  expect(problems).toEqual([]);
});

test("the fullest table stays light enough for a headset: few draws, few triangles", async ({ page }, info) => {
  once(info.project.name);
  test.setTimeout(120_000);
  await emulateQuest3(page);
  await keepSettings(page, { level: "dense" });
  await page.goto(`/xr?seed=${SEED}`);
  await enter(page, "Where’s your table?");
  await setTable(page, "What’s on the table today?", () => pull(page));
  await until(page, "Find the whole lamps.", () => point(page, START));
  await expect(page.locator("#xr-count")).toHaveText("0 of 20 found");
  await frames(page, 6);
  const [draws, triangles] = await cost(page);
  expect(draws).toBeLessThanOrEqual(COST.draws);
  expect(triangles).toBeLessThanOrEqual(COST.triangles);
  info.annotations.push({ type: "cost", description: `${draws} draws, ${triangles} triangles` });
  console.log(`the fullest table: ${draws} draws, ${triangles} triangles`);
});
