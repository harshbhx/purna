// /look: sixteen headsets to look through, and a sitting in each, played with a mouse, a finger or keys. The pretend headset is
// the page's own here (components/look/pretend.ts), and nothing is put in its place. Where the lamps are drawn is read from the
// scene three.js announces to its developer tools; which of them are whole, from the same engine with the same seed. The rounds
// are played in Chrome alone: a phone's Safari and Firefox open it, change the headset, and say what's wrong when something is.
import { expect, test, type Page } from "@playwright/test";
import { LOOK_DEVICES } from "../web/src/lib/look-devices";
import { SEED } from "./headsets/shared";
import { dealt } from "./headsets/table";
import { watchConsole } from "./helpers";

/* eslint-disable @typescript-eslint/no-explicit-any */
const stage = (page: Page) => page.locator("#look-stage");
const at = (page: Page, screen: string) => expect(stage(page)).toHaveAttribute("data-screen", screen, { timeout: 60_000 });
/** Listens to what three.js draws, from before it does. And time goes by at a third of its pace: without a graphics chip there
 *  are only a few pictures a second, and a round has an end. */
const watch = (page: Page) => page.addInitScript(() => {
  const now = performance.now.bind(performance), t0 = now();
  performance.now = () => t0 + (now() - t0) / 3;
  const w = window as unknown as Record<string, unknown>, scenes: unknown[] = [], tools = new EventTarget();
  tools.addEventListener("observe", (ev) => { const o = (ev as CustomEvent).detail; if (o?.isScene) scenes.push(o); });
  w.__THREE_DEVTOOLS__ = tools;
  w.__scenes = scenes;
});
/** A press too soon after something new has come up doesn't count, in a headset neither (0.7 s, here three times as long). */
const SETTLED = 4000;
/** Where a place on the table (cm: right of its middle, up, toward them) is on the screen, and whether it's in the view. */
const where = (page: Page, x: number, y: number, z: number) => page.evaluate(([x, y, z]) => {
  let table: any = null, camera: any = null;
  for (const s of (window as any).__scenes) s.traverse((o: any) => { if (o.geometry?.attributes?.iPlace && o.geometry.attributes.iState) { table = o.parent; camera = s.children.find((c: any) => c.isPerspectiveCamera); } });
  const by = (m: number[], v: number[]) => [0, 1, 2, 3].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3]);
  const p = by(camera.projectionMatrix.elements, by(camera.matrixWorldInverse.elements, by(table.matrixWorld.elements, [x, y, z, 1]))), r = document.querySelector(".look-holder canvas")!.getBoundingClientRect(), a = p[0] / p[3], b = p[1] / p[3];
  return { x: r.left + ((a + 1) / 2) * r.width, y: r.top + ((1 - b) / 2) * r.height, seen: Math.max(Math.abs(a), Math.abs(b)) < 0.94, across: a, down: -b };
}, [x, y, z] as const);
/** Where it is once the head has come to rest. */
async function rested(page: Page, [x, y, z]: [number, number, number]) {
  for (let p = await where(page, x, y, z), n = 0; ; n++) {
    await page.waitForTimeout(150);
    const q = await where(page, x, y, z);
    if (Math.hypot(q.x - p.x, q.y - p.y) < 1.5 || n > 60) return q;
    p = q;
  }
}
/** Finds a thing the way people do: moving out of the view towards it until it comes in, then on to it, and pressing until that
 *  has worked. */
async function press(page: Page, to: [number, number, number], worked: () => Promise<unknown>) {
  let n = 0, last = { x: -1, y: -1 };
  await expect(async () => {
    let p = await rested(page, to);
    if (p.seen && Math.hypot(p.x - last.x, p.y - last.y) < 5) {
      await page.mouse.down();
      await page.mouse.up();
      return worked();
    }
    if (!p.seen) {
      const box = (await stage(page).boundingBox())!, view = (await page.locator(".look-edge").boundingBox())!;
      const past = (off: number, half: number, room: number) => (Math.abs(off) < 0.9 ? off * half : Math.sign(off) * Math.min(half + 50, room - 6)) + (n++ % 2 ? 2 : -2);
      await page.mouse.move(box.x + box.width / 2 + past(p.across, view.width / 2, box.width / 2), box.y + box.height / 2 + past(p.down, view.height / 2, box.height / 2));
      for (let i = 0; i < 90 && !(p.seen && Math.abs(p.across) < 0.6); i++) { await page.waitForTimeout(60); p = await where(page, ...to); }
    }
    last = p;
    await page.mouse.move(p.x, p.y);
    throw new Error("not there yet");
  }).toPass({ timeout: 90_000, intervals: [60] });
}

const NAME = (id: string) => LOOK_DEVICES.find((d) => d.id === id)!.name;
/** Presses the page's own copy of a button that's in the view. */
const button = (page: Page, id: string) => page.locator(`#look-${id}`).evaluate((b: HTMLElement) => b.click());
/** How far to the right the whole one of the lesson lies (cm): on the side they notice, nearer to the middle in a narrow view. */
const wholeOne = (page: Page) => page.evaluate(() => {
  const xs: number[] = [];
  for (const s of (window as any).__scenes) s.traverse((o: any) => { const a = o.geometry?.attributes; if (o.visible && a?.iPlace && a.iState && a.iMove) for (let i = 0; i < o.geometry.instanceCount; i++) if (a.iPlace.array[i * 4 + 2] > 1) xs.push(a.iPlace.array[i * 4]); });
  return Math.max(...xs);
});
/** As far as the round: choosing, and the rule. */
async function begin(page: Page, id: string) {
  await watch(page);
  await page.goto(`/look?on=${id}&seed=${SEED}`);
  await at(page, "choose");
  await expect(page.locator("#look-start")).toHaveText("Start", { timeout: 30_000 });
  await page.waitForTimeout(SETTLED);
  await button(page, "start");
  await at(page, "learn");
  await page.waitForTimeout(SETTLED);
  const right = await wholeOne(page);
  await press(page, [right, 3, 0], () => expect(page.locator("#look-ok")).toHaveCount(1, { timeout: 9000 }));
  await button(page, "ok");
  await at(page, "round");
}

test("a whole sitting through a headset, with the mouse alone, and nothing of it is kept", async ({ page, isMobile, browserName }) => {
  test.skip(isMobile || browserName !== "chromium", "with a mouse");
  test.setTimeout(300_000);
  const problems = watchConsole(page), whole = dealt(SEED).filter((i) => i.kind === "whole");
  await begin(page, "quest-3");
  await expect(stage(page)).toHaveAttribute("data-whole", String(whole.length));
  for (const [n, i] of whole.entries()) await press(page, [i.x, 2, i.u], () => (n < whole.length - 1 ? expect(stage(page)).toHaveAttribute("data-found", String(n + 1), { timeout: 3000 }) : at(page, "feel")));
  // The last one ends it. How did that feel, then the flower, and what it came to.
  await expect(page.locator("#look-says")).toHaveText("How did that feel?", { timeout: 40_000 });
  await button(page, "fine");
  await expect(page.locator("#look-done")).toHaveCount(1, { timeout: 60_000 });
  await expect(page.locator("#look-says")).toContainText("all");
  await button(page, "done");
  await expect(page.getByText("That was a whole sitting.")).toBeVisible({ timeout: 60_000 });
  expect(await page.evaluate(() => [sessionStorage.getItem("purna.played"), localStorage.getItem("purna.settings")])).toEqual([null, null]);
  expect(problems).toEqual([]);
});

for (const id of ["spectacles", "vision-pro", "pc-headset"]) test(`${NAME(id)}: the head turns to both ends of the table, and a click there finds a lamp`, async ({ page, isMobile, browserName }) => {
  test.skip(isMobile || browserName !== "chromium", "with a mouse");
  test.setTimeout(240_000);
  const problems = watchConsole(page), whole = dealt(SEED).filter((i) => i.kind === "whole").sort((a, b) => a.x - b.x);
  await begin(page, id);
  for (const [n, i] of [whole[0], whole[whole.length - 1]].entries()) await press(page, [i.x, 2, i.u], () => expect(stage(page)).toHaveAttribute("data-found", String(n + 1), { timeout: 3000 }));
  await button(page, "finish");
  await at(page, "feel");
  expect(problems).toEqual([]);
});

test("with a finger: a drag turns the head, a tap presses, and the words are large enough under the picture", async ({ page, isMobile, browserName }) => {
  test.skip(!isMobile || browserName !== "chromium", "with a finger, which only Chrome's tools can drag");
  test.setTimeout(240_000);
  const problems = watchConsole(page);
  await watch(page);
  await page.goto(`/look?seed=${SEED}`);
  await at(page, "choose");
  await expect(page.locator("#look-says")).toHaveText("What’s on the table today?", { timeout: 30_000 });
  await expect(page.locator("#look-says")).toBeInViewport();
  await page.waitForTimeout(SETTLED);
  await page.locator("#look-start").tap();
  await at(page, "learn");
  // What was pressed down there happens in the picture, so that comes back into view.
  await expect(async () => { const r = (await stage(page).boundingBox())!, bar = (await page.getByRole("banner").boundingBox())!; expect(r.y).toBeGreaterThanOrEqual(bar.y + bar.height); expect(r.y + r.height).toBeLessThanOrEqual(page.viewportSize()!.height); }).toPass({ timeout: 10_000 });
  await expect(page.locator("#look-says")).toContainText("Leave the broken ones. Find the whole ones.");
  await page.waitForTimeout(SETTLED);
  // Dragged to the left, the picture shows more of the right.
  const box = (await stage(page).boundingBox())!, y = box.y + box.height * 0.35, was = await rested(page, [0, 0, 0]), hand = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) => hand.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y }] });
  await touch("touchStart", box.x + box.width * 0.7);
  for (let k = 1; k <= 10; k++) await touch("touchMove", box.x + box.width * (0.7 - 0.03 * k));
  await touch("touchEnd");
  await expect(async () => expect((await rested(page, [0, 0, 0])).x).toBeLessThan(was.x - 40)).toPass({ timeout: 20_000 });
  await expect(stage(page)).toHaveAttribute("data-screen", "learn");                              // and a drag presses nothing
  await expect(page.locator("#look-ok")).toHaveCount(0);
  const right = await wholeOne(page);
  await expect(async () => {
    const p = await rested(page, [right, 3, 0]);
    await page.touchscreen.tap(p.x, p.y);
    await expect(page.locator("#look-ok")).toHaveCount(1, { timeout: 9000 });
  }).toPass({ timeout: 60_000 });
  expect(problems).toEqual([]);
});

test("with the keys alone: the arrows move the hand, and Enter presses", async ({ page, isMobile, browserName }) => {
  test.skip(isMobile || browserName !== "chromium", "with a keyboard");
  test.setTimeout(240_000);
  const problems = watchConsole(page);
  await watch(page);
  await page.goto(`/look?seed=${SEED}`);
  await at(page, "choose");
  await expect(page.locator("#look-start")).toHaveText("Start", { timeout: 30_000 });
  await page.waitForTimeout(SETTLED);
  // The page's own copies of the buttons come right after the picture, and show themselves when they have the focus.
  await stage(page).focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("#look-start")).toBeFocused();
  await expect(page.locator("#look-start")).toBeInViewport();
  await page.keyboard.press("Enter");
  await at(page, "learn");
  await page.waitForTimeout(SETTLED);
  const right = await wholeOne(page);
  await stage(page).focus();
  await expect(async () => {
    for (let k = 0; k < 60; k++) {
      const p = await rested(page, [right, 3, 0]), r = (await page.locator(".look-ring").boundingBox())!, dx = p.x - (r.x + r.width / 2), dy = p.y - (r.y + r.height / 2), seen = await page.locator(".look-ring[data-there]").count();
      if (seen && Math.abs(dx) < 16 && Math.abs(dy) < 14) break;
      await page.keyboard.press(!seen || Math.abs(dx) >= 16 ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : dy > 0 ? "ArrowDown" : "ArrowUp");
    }
    await page.keyboard.press("Enter");
    await expect(page.locator("#look-ok")).toHaveCount(1, { timeout: 9000 });
  }).toPass({ timeout: 120_000 });
  expect(problems).toEqual([]);
});

test("the list: another headset goes on where the last one was, and its address can be shared", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  const problems = watchConsole(page);
  await watch(page);
  await page.goto("/look?on=magic-leap-2");
  await expect(page.getByRole("heading", { level: 2, name: "Magic Leap 2" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Magic Leap 2" })).toBeChecked();
  await expect(stage(page)).toHaveAttribute("data-room", "clear", { timeout: 60_000 });
  await at(page, "choose");
  await expect(page.locator("#look-side")).toHaveText("They miss: Left", { timeout: 30_000 });
  await page.waitForTimeout(SETTLED);
  await button(page, "side");
  await expect(page.locator("#look-side")).toHaveText("They miss: Right");
  await page.getByRole("radio", { name: "Steam Frame" }).check({ force: true });
  await expect(page).toHaveURL(/\?on=steam-frame$/);
  await expect(page.locator("#look-facts")).toContainText("Whether the round keeps up in its browser.");
  if (isMobile) await expect(stage(page)).toBeInViewport({ ratio: 0.6 });                        // the list is further down than the picture there
  await expect(stage(page)).toHaveAttribute("data-room", "evening", { timeout: 30_000 });
  await expect(page.locator("#look-side")).toHaveText("They miss: Right", { timeout: 60_000 });  // what was chosen stays
  expect(problems).toEqual([]);
});

test("a browser that can't draw it says so, and fetches nothing for it", async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  const fetched: string[] = [];
  page.on("request", (r) => { if (/\/media\/look\/room/.test(r.url())) fetched.push(r.url()); });
  await page.goto("/look");
  await expect(page.getByText("This browser can’t draw it.")).toBeVisible({ timeout: 30_000 });
  await expect(stage(page).getByRole("link", { name: "Play on this screen" })).toHaveAttribute("href", "/play");
  await page.waitForTimeout(1500);
  expect(fetched).toEqual([]);
});

test("where its parts don't arrive, it says so and the round on this screen is one press away", async ({ page }) => {
  await page.route(/\/media\/look\/room/, (r) => r.abort());
  await page.goto("/look");
  await expect(page.getByText("The picture didn’t arrive.")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(stage(page).getByRole("link", { name: "Play on this screen" })).toHaveAttribute("href", "/play");
});
