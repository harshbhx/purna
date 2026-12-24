// Watching along: one page plays, on a screen or in an emulated headset, and another one watches, through the real Worker and
// its room. What the room does with everything it isn't meant to get is in test/along.test.ts.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { Quaternion, Vector3 } from "three";
import { IWER, SEED } from "./headsets/shared";
import { dealt } from "./headsets/table";
import { covered, keepSettings, shareAlong, watchConsole } from "./helpers";

const table = (page: Page) => page.locator("#play-table"), live = (page: Page) => page.locator("[data-line]");
const lit = async (page: Page) => Number(await table(page).getAttribute("data-lit"));
/** Everything a page asked this server for, but for its own parts. */
function watchApi(page: Page): string[] {
  const calls: string[] = [];
  page.on("request", (r) => { const u = new URL(r.url()); if (u.pathname.startsWith("/api/")) calls.push(`${r.method()} ${u.pathname}`); });
  page.on("websocket", (w) => calls.push(`WS ${new URL(w.url()).pathname}`));
  return calls;
}
/** Somebody else, on a device of their own: a phone, whatever the other one is. */
async function somebody(browser: Browser): Promise<Page> {
  return (await browser.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: "reduce" })).newPage();
}
const strips = async (page: Page) => Number(await page.locator("#along-picture").getAttribute("data-strips"));

test("a round on a screen, watched on another: what they find, where they look, a pause from there, and the flower", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const problems = watchConsole(page), calls = watchApi(page), other = await somebody(browser), theirs = watchConsole(other), asked = watchApi(other);
  await keepSettings(page, { view: "drawing", hintDelayS: 60 });
  await page.goto("/play");
  const letters = await shareAlong(page);
  // Typed on a phone: small letters and a space are fine, and the sixth one is enough.
  await other.goto("/along");
  await expect(other.getByRole("heading", { level: 1, name: "Watch a round as it happens" })).toBeVisible();
  await other.getByLabel("The six letters").pressSequentially(`${letters.slice(0, 3)} ${letters.slice(3)}`.toLowerCase());
  await expect(live(other)).toHaveAttribute("data-line", "live");
  await expect(other.locator("#along-state")).toHaveText("Getting ready");
  await expect(page.locator("#along-card")).toContainText("1 person is watching.");
  await page.keyboard.press("Escape");
  await expect(page.locator("#along-open")).toContainText("1 person is watching.");

  await page.locator("#play-start").click();
  await expect(other.locator("#along-found")).toHaveText("0 of 8 found");
  await expect(page.locator("#along-sign")).toHaveText("1 watching");                              // nobody is watched without a sign of it
  await expect(other.locator("#along-where")).toHaveText("Neither end has been looked at yet.");
  const whole = table(page).locator('[role=button][tabindex="0"][aria-label="Whole"]');
  for (let n = 1; n <= 2; n++) { await whole.first().focus(); await page.keyboard.press("Enter"); await expect(other.locator("#along-found")).toHaveText(`${n} of 8 found`); }
  await table(page).locator('[role=button][tabindex="0"][aria-label^="Broken"]').first().focus();
  await page.keyboard.press("Enter");
  await expect(other.locator("#along-news")).toHaveText("A broken one was pressed.");
  // To the left end, and a moment there.
  for (let i = 0; i < 3; i++) await page.locator("#look-left").click();
  await expect(other.locator("#along-where")).toHaveText("The right end hasn’t been looked at yet.");
  await expect.poll(async () => Number(await other.locator("#along-picture").getAttribute("data-look"))).toBe(-20);
  expect((await strips(other)) & 0b11).toBe(0b11);
  expect((await strips(other)) & (1 << 13)).toBe(0);

  // Somebody who comes later sees the same table.
  const late = await somebody(browser);
  await late.goto(`/along#${letters}`);
  await expect(late.locator("#along-found")).toHaveText("2 of 8 found");
  await expect(late.locator("#along-where")).toHaveText("The right end hasn’t been looked at yet.");
  await expect(page.locator("#along-sign")).toHaveText("2 watching");
  await late.context().close();
  await expect(page.locator("#along-sign")).toHaveText("1 watching");

  // Paused from there, and it's said who did it. A round can be finished only from its pause.
  await expect(other.locator("#along-finish")).toHaveCount(0);
  await other.locator("#along-pause").click();
  await expect(page.locator("#paused-h")).toBeVisible();
  await expect(page.getByText("Whoever is watching pressed Pause.")).toBeVisible();
  await expect(other.locator("#along-state")).toContainText("Paused");
  await other.locator("#along-go").click();
  await expect(page.locator("#play-says")).toHaveText("Whoever is watching pressed Carry on.");
  await expect(other.locator("#along-state")).toContainText("Searching");
  await other.locator("#along-pause").click();
  await other.locator("#along-finish").click();
  await expect(page.locator("#play-says")).toHaveText("Whoever is watching finished the round.");
  await expect(page.locator("#feel-h")).toBeFocused({ timeout: 10_000 });
  await expect(other.locator("#along-state")).toHaveText("Saying how it felt");
  await expect(other.locator("#along-where")).toHaveText(/^Found \d of 4 on the left and \d of 4 on the right\.$/);
  await page.locator("#comfort-fine").click();
  await expect(other.locator("#along-flower svg")).toBeVisible();

  // The page that plays is closed: that's the end, and nothing was kept, on either side or in between.
  expect(await other.evaluate(() => [Object.keys(localStorage).filter((k) => k !== "purna.lang"), sessionStorage.length])).toEqual([[], 0]);
  expect(calls).toEqual(["POST /api/v1/along", `WS /api/v1/along/${letters}/own`]);
  expect(asked).toEqual([`WS /api/v1/along/${letters}`]);
  expect(problems).toEqual([]);
  await page.close();
  await expect(other.locator("#along-state")).toHaveText("That’s the end of it. Nothing was kept.");
  await other.locator("#along-another").click();
  await expect(other.getByLabel("The six letters")).toHaveValue("");
  expect(theirs).toEqual([]);
  await other.context().close();
});

// Wifi out of reach, a phone in a lift: nobody is told that the line is gone, on either end.
test("a line that goes silent is noticed, and once it's back so is everything that happened meanwhile", async ({ page, browser }) => {
  test.setTimeout(150_000);
  let cut = false;
  await page.routeWebSocket(/\/along\/[A-Z]{6}\/own$/, (ws) => {
    ws.onClose(() => {});
    if (cut) { ws.onMessage(() => {}); return; }
    const room = ws.connectToServer();
    ws.onMessage((m) => { if (!cut) room.send(m); });
    room.onMessage((m) => { if (!cut) ws.send(m); });
    room.onClose(() => {});
  });
  const other = await somebody(browser);
  await keepSettings(page, { view: "drawing", hintDelayS: 60 });
  await page.goto("/play");
  await other.goto(`/along#${await shareAlong(page)}`);
  await page.keyboard.press("Escape");
  await page.locator("#play-start").click();
  await expect(other.locator("#along-found")).toHaveText("0 of 8 found");
  await other.waitForTimeout(14_000);                                                             // sitting still isn't being gone
  await expect(live(other)).toHaveAttribute("data-line", "live");
  cut = true;
  await expect(live(other)).toHaveAttribute("data-line", "away", { timeout: 25_000 });
  await expect(other.locator("#along-state")).toHaveText("Their connection dropped. The round goes on without it.");
  await expect(other.locator("#along-pause")).toHaveCount(0);
  await table(page).locator('[role=button][tabindex="0"][aria-label="Whole"]').first().focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => lit(page)).toBe(1);
  await expect(page.locator("#along-sign"), "whoever plays isn't told that somebody watches while nobody can").toHaveCount(0, { timeout: 20_000 });
  cut = false;
  await expect(live(other)).toHaveAttribute("data-line", "live", { timeout: 45_000 });
  await expect(other.locator("#along-found")).toHaveText("1 of 8 found");
  await other.locator("#along-pause").click();
  await expect(page.getByText("Whoever is watching pressed Pause.")).toBeVisible();
  await other.context().close();
});

test("letters nobody has say so, and sharing can be stopped", async ({ page, browser }) => {
  const other = await somebody(browser);
  await other.goto("/along#AAAAAA");
  await expect(other.getByRole("alert")).toHaveText("Nobody is sharing a round with these letters. Check them, or ask for new ones.");
  await expect(other.getByLabel("The six letters")).toHaveValue("AAAAAA");
  await page.goto("/play");
  const letters = await shareAlong(page);
  await other.getByLabel("The six letters").fill(letters);
  await expect(live(other)).toHaveAttribute("data-line", "live");
  await page.locator("#along-stop").click();
  await expect(other.locator("#along-another")).toBeVisible();
  await expect(page.locator("#along-open")).toHaveText("Let someone watch along");
  await other.context().close();
});

test("the whole table, the count and Pause are in view at once, on a small phone and on one held sideways", async ({ page, browser }, info) => {
  test.skip(info.project.name === "desktop", "a wide screen has room");
  test.setTimeout(90_000);
  const other = await somebody(browser);
  await keepSettings(page, { view: "drawing", hintDelayS: 60 });
  await page.goto("/play");
  await other.goto(`/along#${await shareAlong(page)}`);
  await page.keyboard.press("Escape");
  await page.locator("#play-start").click();
  await expect(other.locator("#along-found")).toHaveText("0 of 8 found");
  const fits = async (pressed: string) => {
    for (const [width, height] of [[360, 680], [390, 664], [740, 330], [667, 320]]) {
      await other.setViewportSize({ width, height });
      // Safari's engine lays the page out for the new size a few frames later.
      await expect(async () => {
        expect(await other.evaluate(covered), `${width} x ${height}`).toEqual([]);
        for (const id of ["#along-picture", "#along-found", "#along-where", pressed]) {
          const b = (await other.locator(id).boundingBox())!;
          expect([b.x >= 0, b.y >= 0, b.x + b.width <= width, b.y + b.height <= height], `${id} at ${width} x ${height}: ${JSON.stringify(b)}`).toEqual([true, true, true, true]);
        }
      }).toPass({ timeout: 5000 });
    }
  };
  await fits("#along-pause");
  await other.locator("#along-pause").click();
  await fits("#along-finish");
  await other.context().close();
});

/* eslint-disable @typescript-eslint/no-explicit-any */
test("a round in a headset, watched from the chair beside it", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop", "one headset is enough");
  test.setTimeout(180_000);
  const problems = watchConsole(page), other = await somebody(browser), items = dealt(SEED), whole = items.filter((i) => i.kind === "whole");
  await page.addInitScript({ path: IWER });
  await page.addInitScript(() => { const w = window as any, d = new w.IWER.XRDevice(w.IWER.metaQuest3, { fovy: 1.05 }); d.installRuntime({ forceInstall: true }); w.__iwer = d; });
  await keepSettings(page, { aloud: false });
  // The table stands 65 cm ahead of the eyes and 30 cm below them, where an emulator that finds no surface has it.
  const head = new Vector3(0, 1.6, 0), at = (x: number, y: number, z: number) => head.clone().add(new Vector3(x, y, z).multiplyScalar(0.01));
  const turned = (from: Vector3, to: Vector3) => { const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), to.clone().sub(from).normalize()); return [q.x, q.y, q.z, q.w]; };
  const frames = () => page.evaluate(() => new Promise<void>((ok) => { const f = (i: number) => (i ? requestAnimationFrame(() => f(i - 1)) : ok()); f(3); }));
  const look = async (to: Vector3) => { await page.evaluate((q) => (window as any).__iwer.quaternion.set(...q), turned(head, to)); await frames(); };
  const press = async (to: Vector3) => {
    const p = await page.evaluate(() => { const v = (window as any).__iwer.controllers.right.position; return [v.x, v.y, v.z]; });
    await page.evaluate((q) => (window as any).__iwer.controllers.right.quaternion.set(...q), turned(new Vector3(...(p as [number, number, number])), to));
    await frames();
    for (const v of [1, 0]) { await page.evaluate((x) => (window as any).__iwer.controllers.right.updateButtonValue("trigger", x), v); await frames(); }
  };
  await page.goto(`/xr?seed=${SEED}`);
  const letters = await shareAlong(page);
  await other.goto(`/along#${letters}`);
  await expect(page.locator("#along-card")).toContainText("1 person is watching.");
  await page.keyboard.press("Escape");
  await page.locator("#xr-start").click();
  const says = page.locator("#xr-caption"), detail = page.locator("#xr-detail");
  await expect(says).toHaveText("Where’s your table?", { timeout: 20_000 });
  await look(at(0, -30, -65));                                                                      // it's only set where they look down at one
  await expect(async () => { await press(at(0, -29, -65)); await expect(says).toHaveText("What’s on the table today?", { timeout: 2500 }); }).toPass({ timeout: 45_000 });
  await expect(detail).toHaveText("1 person is watching.");                                         // said inside as well
  // The emulator's picture lies over the page, so the page's own button is pressed underneath it.
  await expect(async () => { await page.locator("#xr-pills #xr-start").evaluate((b: HTMLElement) => b.click()); await expect(says).toHaveText("Find the whole lamps.", { timeout: 2500 }); }).toPass({ timeout: 45_000 });
  await expect(other.locator("#along-found")).toHaveText(`0 of ${whole.length} found`);
  // They light one, and turn to the left end.
  await expect(async () => { await press(at(whole[0].x, -29, -65 + whole[0].u)); await expect(other.locator("#along-found")).toHaveText(`1 of ${whole.length} found`, { timeout: 2500 }); }).toPass({ timeout: 45_000 });
  await look(at(-30, -30, -65));
  await expect.poll(async () => Number(await other.locator("#along-picture").getAttribute("data-look")), { timeout: 15_000 }).toBeLessThan(-26);
  await expect.poll(async () => (await strips(other)) & 1, { timeout: 15_000 }).toBe(1);
  await look(at(0, -30, -65));
  // Paused from outside: the headset says who it was, and that they can stop being watched.
  await other.locator("#along-pause").click();
  await expect(says).toHaveText("Paused");
  await expect(detail).toHaveText("Whoever is watching pressed Pause.");
  await expect(page.locator("#xr-alone")).toHaveText("Stop sharing");
  await other.locator("#along-go").click();
  await expect(other.locator("#along-state")).toContainText("Searching");
  await other.locator("#along-pause").click();
  await other.locator("#along-finish").click();
  await expect(says).toHaveText("Whoever is watching finished the round.");
  await expect(says).toHaveText("How did that feel?", { timeout: 20_000 });
  await expect(other.locator("#along-state")).toHaveText("Saying how it felt");
  expect(problems).toEqual([]);
  await other.context().close();
});
