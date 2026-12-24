// A whole sitting on every headset, pair of glasses and phone we can pretend to have, played the way somebody would with what
// that device gives them, and then the things that go wrong: the menu in the middle, losing track, hands that come and go, a
// browser that says no. The devices are in headsets/devices.ts, what makes the browser behave like them in headsets/pretend.ts.
// Simulated, all of it: it proves the logic on what each maker writes down, and never how a real one feels.
//   npm run headsets                                 all of them, and what came out into web/public/data/headsets.json
//   npm run headsets -- -g "Magic Leap 2"            one
//   HEADSETS_LOOK=/tmp/look npm run headsets -- ...  and a picture of what's seen at each step
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { DEVICES, type Device, type Input } from "./headsets/devices";
import { Person, TABLE } from "./headsets/person";
import type { Told } from "./headsets/pretend";
import { COST, savedRounds, SEED } from "./headsets/shared";
import { dealt } from "./headsets/table";
import { keepSettings, watchConsole } from "./helpers";

type V3 = [number, number, number];
type Spot = { x: number; u: number };
const { step } = test;
/** Where somebody looks for their table: straight ahead, within reach. */
const AHEAD: V3 = [0, TABLE, -0.65];
const SAYS = { place: "Where’s your table?", choose: "What’s on the table today?", learn: /^(Leave the broken ones\.|Find the whole ones\.| )+$/, round: "Find the whole lamps.", paused: "Paused", rise: "Stay sitting for two minutes.", feel: "How did that feel?", all: "You found them all, on both sides." };
const items = dealt(SEED), whole = items.filter((i) => i.kind === "whole"), broken = items.filter((i) => i.kind === "chipped");
/** How many tests each device has, so the result can tell a run of all of them from a run of some (headsets/result.ts). */
const has = new Map<string, number>();

interface Visit extends Partial<Told> { path?: string; settings?: Record<string, unknown>; use?: Input; evening?: boolean; /** False where the page has no Start to press. */ opens?: boolean }
/** Opens the page on a device. */
async function visit(page: Page, info: TestInfo, d: Device, { path = `/xr?seed=${SEED}`, settings, use = d.input, evening = d.picksRoom, opens = true, ...told }: Visit = {}) {
  const problems = watchConsole(page), me = await Person.wear(page, d, told);
  info.annotations.push({ type: "of", description: `${has.get(d.id)}` }, { type: "with", description: use });
  if (settings) await keepSettings(page, settings);
  await page.goto(path);
  if (opens) await expect(page.locator("#xr-start")).toBeVisible();
  if (evening) { await page.locator("#xr-settings").click(); await page.getByRole("radio", { name: "A virtual room" }).check({ force: true }); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0); }
  if (use !== d.input) await me.use(use);
  return { me, problems };
}
/** From the first picture to the things to choose from. */
async function toChoosing(me: Person, d: Device, next: string | RegExp = SAYS.choose, evening = false) {
  if (d.opens === "immersive-ar" && !evening) {
    await me.says(SAYS.place);
    await me.face(AHEAD);
    await me.run((d.findsAfter ?? 0) + 0.8);
    await me.until(next, () => me.press(AHEAD));
  } else await me.says(next);
  await me.run(0.9);
}
/** From the page to a round on the table, without the lesson. */
async function toRound(page: Page, info: TestInfo, d: Device, more: Visit = {}) {
  const out = await visit(page, info, d, { settings: { practice: false }, ...more });
  await out.me.enter();
  await toChoosing(out.me, d, SAYS.choose, more.evening);
  await out.me.until(SAYS.round, () => out.me.button("start"));
  await out.me.run(0.7);
  return out;
}
/** Before the first round they try it: the whole one stands on the side they notice, and once it's picked there's a button to go on. */
async function tryIt(me: Person, side: "L" | "R" = "L", hand?: "left" | "right") {
  const way = side === "R" ? -1 : 1, asks = async () => (await me.words()).pills.filter((id) => id !== "finish" && id !== "move"), all = (await me.things()).filter((t) => t.seen > 0.5 && Math.abs(t.lift) < 1.5), at = async (to: 1 | -1) => { const it = all.find((t) => t.x * way * to > 4); if (!it) throw new Error(`nothing stands on ${to > 0 ? "the side they notice" : "the other side"}`); return me.onTable(it.x, 2.5, it.z); };
  await me.press(await at(-1), hand);
  await me.run(1.3);
  expect(await asks(), "after the broken one there's nothing to go on with yet").toEqual([]);
  for (let i = 0; i < 3 && !(await asks()).includes("ok"); i++) { await me.press(await at(1), hand); await me.run(1.6); }
  expect(await asks(), "after the whole one there's a button to go on").toEqual(["ok"]);
}
const lamp = (me: Person, it: Spot, up = 1.2) => me.onTable(it.x, up, it.u);
/** How many are found, by what it says: in Hindi the whole number comes first, "8 में से 1 मिले". */
const count = async (me: Person) => Math.min(...((await me.words()).count.match(/\d+/g) ?? ["0"]).map(Number));
/** Lights one, and makes sure it was that one. */
async function light(me: Person, it: Spot, how: "press" | "take" | "stare" = "press", hand?: "left" | "right") {
  const was = await count(me), at = await lamp(me, it);
  await (how === "stare" ? me.stare(at) : me[how](at, hand));
  expect(await count(me), `lit after the whole lamp ${Math.round(Math.abs(it.x))} cm to the ${it.x < 0 ? "left" : "right"} of the middle, ${Math.round(it.u + 22)} cm from the far edge`).toBe(was + 1);
}
/** A round has ended in the headset, by itself or because they said so, and it asks how that felt. `all`: with every whole lamp found, which is what the result counts. */
async function ended(me: Person, info: TestInfo, all = false) { await me.says(SAYS.feel); if (all) info.annotations.push({ type: "round" }); }
/** Everything on the shelf can be seen without moving the head, no two buttons touch, and the one to press first (`main`) is in the very middle. */
async function fits(me: Person, main?: string) {
  const shelf = await me.shelf(), on = await me.onShelf();
  expect(await me.fills(shelf), "the shelf, as a share of what can be seen at once").toBeLessThanOrEqual(1);
  if (!on.length) return;
  const x = [0, 1, 2].map((i) => on[0].corners[1][i] - on[0].corners[0][i]), y = [0, 1, 2].map((i) => on[0].corners[3][i] - on[0].corners[0][i]), along = (p: number[], a: number[]) => (p[0] * a[0] + p[1] * a[1] + p[2] * a[2]) / Math.hypot(...a);
  on.forEach((a, i) => on.slice(i + 1).forEach((b) => expect(Math.max(Math.abs(along(a.at, x) - along(b.at, x)) - (a.wide + b.wide) / 2, Math.abs(along(a.at, y) - along(b.at, y)) - (a.high + b.high) / 2), `between ${a.id} and ${b.id} (m)`).toBeGreaterThan(0.01)));
  if (main) { const words = (await me.lines()).map((l) => along(l.at, x)), b = on.find((q) => q.id === main)!; expect(Math.abs(along(b.at, x) - (Math.min(...words) + Math.max(...words)) / 2), `how far ${main} is from the middle (m)`).toBeLessThan(0.01); }
}
/** On a phone the page lies over the camera's picture: its words on a card at the top and its buttons at the foot, so that nothing
 *  covers what they're about. And nothing calls it a headset. */
async function clear(page: Page) {
  const { height } = page.viewportSize()!, card = (await page.locator("#xr-caption").locator("..").boundingBox())!, foot = await page.locator("#xr-pills :is(button, a)").first().boundingBox({ timeout: 500 }).catch(() => null);
  expect((card.y + card.height) / height, "how far down the screen the words end").toBeLessThan(0.3);
  if (foot) expect(foot.y / height, "how far down the buttons begin").toBeGreaterThan(0.7);
  await expect(page.getByText("In the headset now")).toBeHidden();
}
/** Where lamps are, to compare: "12.3 -4.5", in centimetres. */
const places = (all: Spot[]) => all.map((i) => `${i.x.toFixed(1)} ${i.u.toFixed(1)}`).sort();
/** The lamps that are up on the table now. */
const standing = async (me: Person) => places((await me.things()).filter((t) => t.what <= 0 && t.seen > 0.5 && Math.abs(t.lift) < 1).map((t) => ({ x: t.x, u: t.z })));
/** The dearest picture, for the record and against the limit. */
async function cost(me: Person, info: TestInfo, most = 1) {
  const c = await me.cost();
  info.annotations.push({ type: "cost", description: `${c.draws} ${c.triangles}` });
  expect(c.draws, "draws, for both eyes").toBeLessThanOrEqual(COST.draws);
  expect(c.triangles, "triangles, for both eyes").toBeLessThanOrEqual(COST.triangles * most);
}
/** Out of the headset, on the page. */
const out = async (me: Person) => { for (let s = 0; s < 9 && await me.open(); s += 0.5) await me.run(0.5); await expect(async () => { expect(await me.open()).toBe(false); }).toPass({ timeout: 10_000 }); };

for (const d of DEVICES) test.describe(d.name, () => {
  const small = d.window[0] < 500, phone = d.input === "taps", seesRoom = d.opens === "immersive-ar", points = d.input === "hands" || d.input === "controllers";
  test.use({ viewport: { width: d.window[0], height: d.window[1] }, userAgent: d.ua, hasTouch: small, isMobile: small, deviceScaleFactor: small ? 2 : 1 });
  /** Names a test, and counts it. */
  const one = (title: string) => { has.set(d.id, (has.get(d.id) ?? 0) + 1); return title; };

  for (const use of [d.input, ...(d.also ? [d.also] : [])]) test(one(`a whole sitting, with ${use}`), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { use });
    await me.picture("page");
    await step("the page offers it, in words that fit the device", async () => {
      await expect(page.locator("#xr-start")).toHaveText(phone ? "Start with the camera" : "Start in the headset");
      if (phone) await expect(page.locator("#xr-setup > div > p").first()).not.toContainText(/pinch|headset/i);
      // Who shouldn't wear one stands where nobody has to scroll for it, and in Meta's own window everything does.
      for (const id of ["#xr-start", "#xr-care", ...(d.window[1] === 670 ? ["#xr-flat", "#play-things"] : [])]) await expect(page.locator(id), `${id}, without scrolling`).toBeInViewport({ ratio: 1 });
    });
    await step("it opens, the first time it's asked", async () => {
      await me.enter();
      expect(await page.evaluate(() => window.__xr.asked.map((a) => [a.mode, a.said]))).toEqual([[d.opens, "opened"]]);
    });
    if (d.notice) await step("the device's own notice goes, and the first words are still there", async () => { await me.run(d.notice!); await me.says(SAYS.place, 0.5); });
    if (seesRoom) await step("the table is set where theirs is", async () => {
      await me.says(SAYS.place);
      await me.picture("place-words", phone ? AHEAD : (await me.shelf()).at);
      if (phone) await clear(page);
      await me.face(AHEAD);
      await me.run((d.findsAfter ?? 0) + 0.8);
      await me.picture("place");
      await me.until(SAYS.learn, () => me.press(AHEAD));
      // Found by the headset, or laid by eye where it can't tell a page about surfaces: either way it's where theirs is.
      expect((await me.onTable(0, 0, 0))[1], d.features.includes("hit-test") ? "the height of the table it found (m)" : "the height of the table they looked at (m)").toBeCloseTo(TABLE, 1);
    });
    await step("the first time, it goes straight on to the rule: a whole one and a broken one", async () => {
      await me.says(SAYS.learn);
      await me.run(0.9);
      if (points || phone) expect((await me.words()).pills.includes("finish"), "a way out before the first round: on the table, or on a phone the page's own").toBe(points);
      if (!phone) await me.picture("learn", (await me.shelf()).at);
      await me.picture("learn-things", await me.onTable(0, 0, 0));
      await (phone ? clear(page) : fits(me));
    });
    if (!phone) await step("light letters, with nothing as light between them", async () => {
      const [line] = (await me.lines()).sort((a, b) => b.wide - a.wide);
      await me.face(line.at, 0.2);
      const s = await me.shine(line.corners);
      expect(s.light, "the letters").toBeGreaterThan(0.75);
      expect(s.middle, "what's between them").toBeLessThan(0.35);
    });
    await step("they try it: the broken one stays as it is, the whole one lights", async () => {
      await tryIt(me);
      expect((await me.words()).pills.includes("move"), "a table set down in the wrong place can be moved").toBe(seesRoom);
      if (!phone) await me.picture("learnt", await me.onTable(0, 0, 0));
      await (phone ? clear(page) : fits(me, "ok"));
    });
    await step("a round begins with every lamp where it was dealt", async () => {
      await me.until(SAYS.round, () => me.button("ok"));
      await me.run(0.7);
      expect((await me.words()).count).toBe(`0 of ${whole.length} found`);
      await me.picture("round", await me.onTable(0, 0, 0));
      expect(await standing(me)).toEqual(places(items));
    });
    await step("every whole lamp lights when it's pressed, wherever it stands", async () => {
      for (const it of whole.slice(0, -1)) await light(me, it);
      await me.run(0.8);
      await me.picture("lit", await me.onTable(0, 0, 0));
    });
    await step("a broken one stays dark", async () => {
      const was = await count(me);
      await me.press(await lamp(me, broken[0]));
      expect(await count(me)).toBe(was);
    });
    await step("the last one ends the round, and it asks how that felt", async () => {
      await light(me, whole[whole.length - 1]);
      await ended(me, info, true);
      await me.run(0.6);
      await me.picture("feel", phone ? undefined : (await me.shelf()).at);
      await (phone ? clear(page) : fits(me));
    });
    await step("the flower opens", async () => {
      await me.button("fine");
      await me.says(SAYS.all);
      await me.run(1);
      await me.picture("flower", await me.onTable(0, 0, 0));
      if (!phone) await me.picture("flower-words", (await me.shelf()).at);
      await (phone ? clear(page) : fits(me, "again"));
    });
    await step("before another round there are things to choose from, with Start over them", async () => {
      await me.until(SAYS.choose, () => me.button("again"));
      await me.run(0.9);
      expect((await me.words()).pills.filter((id) => id !== "finish")).toEqual(["start", "side", ...(seesRoom ? ["move"] : [])]);
      if (!phone) await me.picture("choose", (await me.shelf()).at);
      await me.picture("choose-things", await me.onTable(0, 0, 0));
    });
    await step(phone ? "the words are over them and the buttons under them" : "the words and buttons fit in what can be seen at once, with the main one in the middle", () => (phone ? clear(page) : fits(me, "start")));
    await step("the second round, without the rule", async () => {
      await me.until(SAYS.round, () => me.button("start"));
      await me.run(0.7);
      for (const it of whole) await light(me, it);
      await ended(me, info, true);
      await me.run(0.6);
      await me.button("fine");
      await me.says(SAYS.all);
      await me.run(1);
    });
    await step("Done says to stay sitting, then closes by itself, and the page has the same result", async () => {
      await me.button("done");
      if (!phone) { await me.says(SAYS.rise); await me.run(0.8); await me.picture("rise", (await me.shelf()).at); await fits(me); }
      await out(me);
      await expect(page.locator("#result-h")).toHaveText(SAYS.all);
      await expect(page.locator("#save-open")).toBeVisible();
      await me.picture("result");
    });
    await step("both rounds are kept, with every press in them", async () => {
      const saved = await savedRounds(page);
      expect(saved).toHaveLength(2);
      for (const s of saved) {
        expect(s).toMatchObject({ schema: "purna.session.v1", comfort: "fine", settings: { seed: SEED, theme: "lamps", side: "L" } });
        expect(s.lensVersion).toMatch(/-webxr$/);
        s.near.items.forEach((i, n) => { expect(i.kind).toBe(items[n].kind); expect(Math.hypot(i.x - items[n].x, i.u - items[n].u), `lamp ${n} (cm from where it was dealt)`).toBeLessThan(0.1); });
      }
      expect(saved[1].near.events.map((e) => e.r)).toEqual([...whole.slice(1).map(() => "lit"), "chipped", "lit"]);
      expect(saved[0].near.events.map((e) => e.r)).toEqual(whole.map(() => "lit"));
    });
    await step("no picture costs more than a headset can draw", () => cost(me, info));
    expect(problems).toEqual([]);
  });

  const held = phone || d.id === "cardboard", plugged = d.id === "pc-headset";
  test(one("the address typed by hand: Start leads the right way, and in a headset it's five presses to the first round"), async ({ page }, info) => {
    const problems = watchConsole(page), me = await Person.wear(page, d), start = page.locator("#start").first();
    info.annotations.push({ type: "of", description: `${has.get(d.id)}` });
    await page.goto("/");
    await expect(start, "without scrolling").toBeInViewport({ ratio: 1 });
    if (held || plugged) {
      await step("somebody who looks at a screen gets the table on it, and the headset beside it where one is plugged in", async () => {
        await expect(start).toHaveText("Start a round");
        await start.click();
        await expect(page.locator("#play-start")).toBeVisible();
        const into = page.getByRole("link", { name: "Start in the headset" });
        if (held) { await page.waitForTimeout(500); await expect(into).toHaveCount(0); return; }
        await into.click();
        await expect(page.locator("#xr-start")).toBeEnabled();
      });
    } else {
      await step("the first button on the home page leads into it", async () => {
        await expect(start).toHaveText("Start in this headset");
        await start.click();
        await expect(page.locator("#xr-start")).toBeEnabled();
      });
      await step("from there it's one press on the page, the table, one lamp to try, and Got it", async () => {
        await me.enter();
        if (seesRoom) { await me.says(SAYS.place); await me.face(AHEAD); await me.run((d.findsAfter ?? 0) + 0.8); await me.press(AHEAD); }
        await me.says(SAYS.learn, 6);
        await me.run(1);
        const it = (await me.things()).find((t) => t.seen > 0.5 && Math.abs(t.lift) < 1.5 && t.x > 4)!;
        await me.press(await me.onTable(it.x, 2.5, it.z));
        await me.run(1.4);
        await me.button("ok");
        await me.says(SAYS.round, 3);
      });
    }
    expect(problems).toEqual([]);
  });

  if (seesRoom && d.virtual && !phone) test(one("the virtual room instead, because they'd rather"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d, { evening: true });
    await step("the table is there already, and every whole lamp on it lights", async () => {
      expect(await page.evaluate(() => window.__xr.asked.map((a) => [a.mode, a.said]))).toEqual([["immersive-vr", "opened"]]);
      await me.picture("evening", await me.onTable(0, 0, 0));
      for (const it of whole) await light(me, it);
      await ended(me, info, true);
    });
    await step("the room round it costs no more than a headset can draw", () => cost(me, info));
    expect(problems).toEqual([]);
  });

  if (["quest-3", "pico-4-ultra", "spectacles", "android-phone"].includes(d.id)) test(one("their own table: never set in the air, and it can be set down again"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { settings: { practice: false } }), EARLY = phone ? "Point the phone at it, then tap." : "Look down at your table first.", TO: V3 = [0.14, TABLE, -0.72];
    const level = async (near: V3) => { const at = await me.onTable(0, 0, 0); expect(Math.abs(at[1] - TABLE), "how far above or below their table it is (m)").toBeLessThan(near[2] < -0.7 && !d.features.includes("hit-test") ? 0.1 : 0.05); expect(Math.hypot(at[0] - near[0], at[2] - near[2]), "how far from where they looked (m)").toBeLessThan(0.15); };
    if (!phone) await step("hands in the lap, reading the words for twenty seconds: nothing is set", async () => {
      await page.evaluate(() => window.__xr.present("both", false));
      await me.enter();
      const at = (await me.shelf()).at;
      for (let s = 0; s < 20; s++) { await me.face([at[0] + 0.01 * (s % 2), at[1], at[2]], 0.2); await me.run(0.8); }
      expect((await me.words()).screen).toBe("place");
      await page.evaluate(() => window.__xr.present("both", true));
      await me.run(0.4);
      await me.press(at);
      expect(await me.words(), "after a press on the words").toMatchObject({ screen: "place", detail: EARLY });
    }); else await me.enter();
    await step("nor by a press while they look at somebody beside them", async () => {
      for (const wait of [0.1, 1.6]) { await me.run(wait); await me.press([0.9, 1.2, -0.5]); expect(await me.words()).toMatchObject({ screen: "place", detail: EARLY }); }
    });
    await step("looking at their table and pressing sets it there", async () => { await toChoosing(me, d); await level(AHEAD); });
    await step("before a round it can be set down again", async () => {
      await me.until(SAYS.place, () => me.button("move"));
      await me.face(TO);
      await me.run(0.8);
      await me.until(SAYS.choose, () => me.press(TO));
      await level(TO);
      await me.run(0.9);
    });
    await step("and from the pause of one, which waits as it was", async () => {
      await me.until(SAYS.round, () => me.button("start"));
      await me.run(0.7);
      await light(me, whole[0]);
      await page.evaluate(() => window.__xr.menu("visible-blurred"));
      await me.run(0.3);
      await page.evaluate(() => window.__xr.menu("visible"));
      await me.says(SAYS.paused);
      await me.run(0.8);
      if (!phone) await fits(me, "on");
      await me.until(SAYS.place, () => me.button("move"));
      await me.run(0.4);
      expect(await standing(me), "lamps in view while the table is moved").toEqual([]);
      await me.face(AHEAD);
      await me.run(0.8);
      await me.until(SAYS.paused, () => me.press(AHEAD));
      await level(AHEAD);
      expect(await standing(me)).toEqual(places(items));
      await me.run(0.8);
      await me.button("on");
      await me.run(0.6);
      expect(await count(me)).toBe(1);
      await light(me, whole[1]);
      await me.button("finish");
      await ended(me, info);
      const [s] = await savedRounds(page);
      expect(s.near.events.map((e) => e.r)).toEqual(["lit", "lit"]);
      expect(s.rest?.pauses).toBe(1);
    });
    expect(problems).toEqual([]);
  });

  if (d.input === "hands" || d.also === "hands") test(one("with a hand on the thing itself: closed round a lamp, and a fingertip on a button"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d, { use: "hands" });
    await step("fingers closed round a lamp light it", async () => { for (const it of [whole[0], whole[3], whole[5]]) await light(me, it, "take"); });
    await step("Finish lies where hands rest: resting on it, sliding off it and brushing over it don't press it", async () => {
      const ways: [string, V3[], number, V3][] = [
        ["resting on it", [[0, 0, 9], [0, 0, 1.2], [0, 0, -0.7]], 2.2, [0, 0, 9]],
        ["sliding off it", [[-4, 0, 9], [-4, 0, 1.2], [-4, 0, -0.7], [4, 0, -0.7]], 0, [4, 0, 9]],
        ["brushing over it", [[-14, 0, 1], [-6, 0, 1], [-3, 0, 0], [3, 0, 0], [6, 0, 1]], 0, [14, 0, 2]],
      ];
      for (const [what, places, wait, away] of ways) {
        await me.tip("finish", places);
        if (wait) await me.run(wait);
        await me.tip("finish", [away]);
        await me.run(0.3);
        expect((await me.words()).screen, what).toBe("round");
      }
    });
    await step("a tap on it does", async () => { await me.push("finish"); await ended(me, info); });
    await step("a fingertip answers how it felt", async () => { await me.run(0.8); await me.push("tired"); await me.says(/^You found/); });
    expect(problems).toEqual([]);
  });

  if (points) test(one("hands that rest, and the one that's at it"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d), over = async () => (await me.things()).filter((t) => t.over).length;
    const point = async (side: "left" | "right", it: Spot) => { await page.evaluate(([s, p]) => window.__xr.point(s, p), [side, await lamp(me, it)] as const); await me.run(0.3); };
    await light(me, whole[0]);
    if (!d.oneHanded) await step("one hand searches: the other marks nothing meanwhile", async () => {
      await page.evaluate(() => window.__xr.point("left", [0, 0.75, -0.6], [-0.17, 1, -0.3]));
      await point("left", whole[1]);
      await point("right", whole[2]);
      const rays = await me.rays();
      expect(rays.map((r) => r.from[0] > 0), "lines of light, and whether each is the right hand's").toEqual([true]);
      expect(await over(), "lamps pointed at").toBeLessThanOrEqual(1);
    });
    await step("held still for a few seconds, it marks nothing either; it does again as soon as it moves", async () => {
      await me.run(3.6);
      expect(await me.rays()).toEqual([]);
      expect(await over()).toBe(0);
      await point("right", whole[3]);
      expect(await me.rays()).toHaveLength(1);
      await light(me, whole[3]);
    });
    if (!d.oneHanded) await step("a press with the other hand makes it that one's turn", async () => {
      await light(me, whole[4], "press", "left");
      await page.evaluate((p) => window.__xr.point("left", p), await lamp(me, whole[1]));
      await me.run(0.3);
      expect((await me.rays()).map((r) => r.from[0] < 0), "lines of light, and whether each is the left hand's").toEqual([true]);
    });
    await step("from the table's edge, a little off, the lamp that's meant still lights and not one in front of it", async () => {
      me.resting = true;
      for (const [i, it] of whole.entries()) if (![0, 3, ...(d.oneHanded ? [] : [4])].includes(i)) {
        const was = await count(me), [x, y, z] = await lamp(me, it);
        await me.press([x + (i % 2 ? 0.008 : -0.008), y + 0.005, z]);
        expect((await me.things()).filter((t) => t.lit > 0).some((t) => Math.abs(t.x - it.x) < 0.1 && Math.abs(t.z - it.u) < 0.1), `the lamp ${Math.round(it.x)} cm across and ${Math.round(it.u)} cm down is lit`).toBe(true);
        expect(await count(me)).toBe(was + 1);
      }
      await ended(me, info, true);
    });
    expect(problems).toEqual([]);
  });

  if (d.id === "quest-3" || d.id === "vive-focus-vision") test(one("a weak hand that lies there, half closed, and twitches"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d, { use: "hands" });
    const twitch = async (times: number) => { for (let i = 0; i < times; i++) { await me.run(1.9); for (const down of [true, false]) { await page.evaluate((v) => window.__xr.hold("left", v), down); await me.run(0.3); } } };
    await step("on the table's edge, toward a lamp or not: seven times its fingers touch, and nothing is pressed", async () => {
      for (const x of [-0.18, -0.1, -0.4]) {
        await page.evaluate((at) => window.__xr.point("left", [at, 0.762, -0.68], [-0.18, 0.84, -0.3]), x);
        await twitch(7);
        expect((await me.words()).detail, "what they're told").not.toMatch(/hold still/);
      }
      expect(await count(me)).toBe(0);
    });
    await step("the good hand goes on meanwhile", async () => { await light(me, whole[0]); await twitch(3); await light(me, whole[1]); });
    await step("and the record has only what that one did", async () => {
      await me.button("finish");
      await ended(me, info);
      const [s] = await savedRounds(page);
      expect(s.near.events.map((e) => [e.r, e.hand])).toEqual([["lit", "R"], ["lit", "R"]]);
      expect(s.settings.input).toBe("pinch");
    });
    expect(problems).toEqual([]);
  });

  if (points && !d.oneHanded) test(one("the hand they use is chosen in Settings, and the other one does nothing"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d, { settings: { practice: false, hand: "R" } });
    await step("the left one presses no lamp, however it's meant", async () => { await me.press(await lamp(me, whole[0]), "left"); await me.press(await lamp(me, whole[1]), "left"); expect(await count(me)).toBe(0); });
    await step("nor a button", async () => { await me.button("finish", "left"); await me.run(0.5); expect((await me.words()).screen).toBe("round"); });
    await step("and the right one does", async () => {
      await light(me, whole[0]);
      await me.button("finish");
      await ended(me, info);
      const [s] = await savedRounds(page);
      expect(s.near.events.map((e) => [e.r, e.hand])).toEqual([["lit", "R"]]);
      expect((s.settings as { hand?: string }).hand).toBe("R");
    });
    expect(problems).toEqual([]);
  });

  if (seesRoom && d.ownRoom === "clear") test(one("a lamp at the edge of clear lenses shows whole, or not at all"), async ({ page }, info) => {
    // Clear lenses show things only in the middle of what somebody sees. A whole lamp cut off by that edge would look like a broken one.
    // Hints ring and don't shine, because the light of one would lie right where the lamp isn't.
    const { me, problems } = await toRound(page, info, d, { settings: { practice: false, cueMode: "sound" } });
    const box = (it: Spot & { sizeCm: number }) => Promise.all(([[-0.5, 0, -0.5], [0.5, 0, -0.5], [-0.5, 0, 0.5], [0.5, 0, 0.5], [0, 0.45, 0], [0, 0.95, 0]] as V3[]).map(([x, y, z]) => me.onTable(it.x + x * it.sizeCm, y * it.sizeCm, it.u + z * it.sizeCm)));
    const ends = [...whole].sort((a, b) => a.x - b.x), looked = [ends[0], ends[ends.length - 1]];
    await step("the lamps at both ends show whole when they're looked at", async () => {
      for (const it of looked) { const all = await box(it); await me.face(await lamp(me, it, 3)); await me.picture(it === looked[0] ? "left-end" : "right-end"); expect(await me.reaches(all, true), "how far out in the picture").toBeLessThan(0.9); expect((await me.shine(all)).light, "how light the lightest of it is").toBeGreaterThan(0.35); }
    });
    await step("turned until the edge cuts one, none of it shows", async () => {
      for (const [i, it] of looked.entries()) {
        const all = await box(it), at = await lamp(me, it, 3);
        // Looking on toward the middle of the table, a centimetre at a time, until part of it is out and part of it still in.
        const cut = await page.evaluate(([to, all, way]) => {
          for (let by = 0.02; by < 1; by += 0.005) { void window.__xr.face([to[0] + way * by, to[1], to[2]], 0); const x = all.map((p) => Math.abs(window.__xr.inPicture(p).x)); if (Math.max(...x) > 1.05 && Math.min(...x) < 0.95) return [Math.min(...x), Math.max(...x)]; }
          return null;
        }, [at, all, i ? -1 : 1] as const);
        expect(cut, "a way to look that leaves only part of it in").not.toBeNull();
        await me.run(0.2);
        if (!i) await me.picture("edge");
        expect((await me.shine(all)).middle, "how light the part that's still in is").toBeLessThan(0.03);
      }
    });
    expect(problems).toEqual([]);
  });

  test(one("the device's own menu, in the middle of a round"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d);
    await light(me, whole[0]);
    await step("it pauses", async () => {
      await page.evaluate(() => window.__xr.menu("visible-blurred"));
      await me.run(0.4);
      await me.says(SAYS.paused);
    });
    await step("and waits for somebody to go on", async () => {
      await page.evaluate(() => window.__xr.menu("visible"));
      await me.run(0.8);
      await me.press(await lamp(me, whole[1]));
      expect((await me.words()).caption).toBe(SAYS.paused);
      await me.picture("paused", phone ? undefined : (await me.shelf()).at);
      if (!phone) await fits(me, "on");
    });
    await step("then the round is where it was", async () => {
      await me.button("on");
      await me.run(0.6);
      expect((await me.words()).screen).toBe("round");
      await light(me, whole[1]);
    });
    await step("off the head for a minute: it waits, and none of that is counted", async () => {
      await page.evaluate(() => window.__xr.menu("hidden"));
      await me.run(0.1);
      await page.evaluate(() => window.__xr.stop(60));
      await page.evaluate(() => window.__xr.menu("visible"));
      await me.run(0.6);
      await me.says(SAYS.paused);
      await me.button("on");
      await me.run(0.6);
      await light(me, whole[2]);
      await me.button("finish");
      await ended(me, info);
      const [s] = await savedRounds(page);
      expect(s.rest?.pauses).toBe(2);
      expect(s.durationS, "seconds of practice").toBeLessThan(40);
    });
    expect(problems).toEqual([]);
  });

  test(one("the pictures stop for a minute and a half, and nobody says why"), async ({ page }, info) => {
    // Snap writes that its palm menu pauses a page, not how the page is told. A minute and a half is as long as a round.
    const { me, problems } = await toRound(page, info, d);
    await light(me, whole[0]);
    await step("a hiccup of two seconds is nothing", async () => {
      await page.evaluate(() => window.__xr.stop(2));
      await me.run(0.4);
      expect((await me.words()).screen).toBe("round");
    });
    await step("it waits, says so, and none of that is counted", async () => {
      await page.evaluate(() => window.__xr.stop(90));
      await me.run(0.4);
      await me.says(SAYS.paused, 1);
      await me.run(0.6);
      await me.button("on");
      await me.run(0.6);
      await light(me, whole[1]);
      await me.button("finish");
      await ended(me, info);
      const [s] = await savedRounds(page);
      expect(s.near.events.map((e) => e.r)).toEqual(["lit", "lit"]);
      expect(s.rest?.pauses).toBe(1);
      expect(s.durationS, "seconds of practice").toBeLessThan(40);
    });
    expect(problems).toEqual([]);
  });

  if (["quest-3", "vive-focus-vision", "android-phone"].includes(d.id)) for (const back of [true, false]) test(one(back ? "the graphics are taken away for a moment, in the middle of a round" : "the graphics are taken away, and don't come back"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d), DARK = "The picture went away for a moment. The round waited.";
    await light(me, whole[0]);
    await step("the round waits: a minute later nothing has rung, and nothing that was pressed counts", async () => {
      await page.evaluate(() => window.__xr.graphics(false));
      await expect(page.locator("#xr-live")).toHaveAttribute("data-screen", "paused");
      await me.run(5);
      await me.press(await lamp(me, whole[1]));
      expect(await count(me)).toBe(1);
    });
    if (back) {
      await step("then it's drawn again, says what happened, and waits for somebody to go on", async () => {
        await page.evaluate(() => window.__xr.graphics(true));
        await expect(async () => { await me.run(0.2); expect((await me.words()).detail).toBe(DARK); }).toPass({ timeout: 10_000 });
        await me.run(1);
        if (!phone) { await fits(me, "on"); await me.picture("back", (await me.shelf()).at); }
      });
      await step("the round is where it was", async () => {
        await me.button("on");
        await me.run(0.9);
        await light(me, whole[1]);
        const at = await lamp(me, whole[1], 2), s = await me.shine([[-0.03, -0.03], [0.03, 0.03]].map(([x, y]): V3 => [at[0] + x, at[1] + y, at[2]]));
        expect(s.light, "a lit lamp").toBeGreaterThan(0.5);
        await me.button("finish");
        await ended(me, info);
        const [r] = await savedRounds(page);
        expect(r.near.events.map((e) => e.r)).toEqual(["lit", "lit"]);
        expect(r.durationS, "seconds of practice").toBeLessThan(15);
      });
    } else await step("the headset closes, the page says why, and that round isn't kept", async () => {
      await expect(page.locator("#xr-note")).toHaveText("The picture was lost in the middle of a round, so that one isn’t counted. You can start again.", { timeout: 15_000 });
      expect(await me.open()).toBe(false);
      expect(await savedRounds(page)).toEqual([]);
    });
    expect(problems.filter((p) => !/context|CONTEXT_LOST/i.test(p))).toEqual([]);
  });

  test(one("losing track, for two seconds"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d);
    await light(me, whole[0]);
    await step("of the head: nothing is pressed, and the round goes on", async () => {
      await page.evaluate(() => window.__xr.lose("head"));
      await me.run(2);
      expect((await me.words()).screen).toBe("round");
      await page.evaluate(() => window.__xr.lose(""));
      await me.run(0.3);
      expect(await count(me)).toBe(1);
      await light(me, whole[1]);
    });
    if (points || d.input === "eyes") await step("of the hands: they point at nothing until they're seen again", async () => {
      if (points) await page.evaluate((p) => window.__xr.point("right", p), await lamp(me, whole[2]));
      await me.run(0.2);
      await page.evaluate(() => window.__xr.lose("hands"));
      await me.run(2);
      expect(await me.rays(), "lines of light from hands nobody can see").toEqual([]);
      expect((await me.things()).filter((t) => t.over).length, "lamps lit up as if something pointed at them").toBe(0);
      if (points) { for (const down of [true, false]) { await page.evaluate((v) => window.__xr.hold("right", v), down); await me.run(0.15); } expect(await count(me), "a press nobody could see").toBe(2); }
      await page.evaluate(() => window.__xr.lose(""));
      await me.run(0.3);
      await light(me, whole[2]);
    });
    if (points) await step("in the middle of a pinch: what it began on still counts", async () => {
      await page.evaluate((p) => window.__xr.point("right", p), await lamp(me, whole[3]));
      await me.run(0.2);
      await page.evaluate(() => window.__xr.hold("right", true));
      await me.run(0.15);
      await page.evaluate(() => window.__xr.lose("hands"));
      await me.run(0.2);
      await page.evaluate(() => window.__xr.hold("right", false));
      await me.run(0.2);
      expect(await count(me)).toBe(4);
      await page.evaluate(() => window.__xr.lose(""));
      await me.run(0.2);
    });
    if (points || d.input === "eyes") await step("hands go down, come back, and work", async () => {
      await page.evaluate(() => window.__xr.present("both", false));
      await me.run(2);
      expect(await me.rays()).toEqual([]);
      await page.evaluate(() => window.__xr.present("both", true));
      await me.run(0.3);
      await light(me, whole[4]);
    });
    if (d.also) await step(`the ${d.input} are put down, and they go on with ${d.also}; and back`, async () => {
      await me.use(d.also!);
      await me.run(0.5);
      await light(me, whole[5]);
      await me.use(d.input);
      await me.run(0.5);
      await light(me, whole[6]);
    });
    expect(problems).toEqual([]);
  });

  test(one("the view is brought back in front of them, in the middle of a round"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d);
    await light(me, whole[0]);
    for (const says of [true, false]) await step(says ? "and the headset says how far it moved" : "and it doesn't say", async () => {
      const was = await me.onTable(0, 0, 0);
      // Turned a third of the way to the right, and leaning a little.
      await me.face([1.2, 1.1, -1.4]);
      if (!d.turnsOnly) await page.evaluate(() => window.__xr.moveHead([0.12, 1.16, 0.05]));
      await me.run(0.2);
      await page.evaluate((s) => window.__xr.recentre(s), says);
      await me.run(0.4);
      const now = await me.onTable(0, 0, 0);
      if (seesRoom) expect(Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]), "how far the lamps slid on their own table (m)").toBeLessThan(0.02);
      else { const { x, y } = await page.evaluate((p) => window.__xr.inView(p), now); expect(Math.abs(x), "the evening table is in front of them").toBeLessThan(0.15); expect(Math.abs(y)).toBeLessThan(1); }
      await light(me, whole[says ? 1 : 2]);
    });
    expect(problems).toEqual([]);
  });

  test(one("closed before the round, and in the middle of one"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { settings: { practice: false } });
    await step("before it: the page says so, and Start works again", async () => {
      await me.enter();
      await toChoosing(me, d);
      await page.evaluate(() => window.__xr.close());
      await expect(page.locator("#xr-note")).toContainText("closed before the round began");
      expect(await savedRounds(page)).toHaveLength(0);
      if (points) await page.evaluate(() => window.__xr.present("both", false));
      await me.enter();
      if (points) {
        // Their hands are still in their lap. Looking is offered meanwhile, and a press works as soon as there's a hand.
        for (let s = 0; s < 14 && !/hold still/.test((await me.words()).detail); s += 0.5) await me.run(0.5);
        expect((await me.words()).detail).toMatch(/hold still/);
        await page.evaluate(() => window.__xr.present("both", true));
        await me.run(0.4);
      }
      await toChoosing(me, d);
      await me.until(SAYS.round, () => me.button("start"));
      expect((await me.words()).detail, "what somebody who presses is told").not.toMatch(d.input === "head" ? /tap|pinch/i : /hold still/);
      await me.run(0.7);
    });
    await step("in the middle: what was found is kept, and the page asks how it felt", async () => {
      await light(me, whole[0]);
      await light(me, whole[1]);
      await page.evaluate(() => window.__xr.close());
      await expect(page.getByRole("heading", { name: SAYS.feel })).toBeFocused();
      await page.locator("#comfort-fine").click();
      await expect(page.locator("#result-h")).toBeFocused();
      const [s, ...more] = await savedRounds(page);
      expect(more).toEqual([]);
      expect(s.near.events.map((e) => e.r)).toEqual(["lit", "lit"]);
    });
    expect(problems).toEqual([]);
  });

  test(one("the browser says no"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { settings: { practice: false }, refuse: "first" });
    await step("when it asks for permission and gets none, the page says what to press", async () => {
      await page.locator("#xr-start").click();
      await expect(page.locator("#xr-note")).toContainText(phone ? "choose Allow" : "permission");
      if (phone) await expect(page.locator("#xr-instead"), "and a round on its screen is one press away").toHaveAttribute("href", "/play");
      await me.picture("refused");
    });
    await step("and it opens the second time", async () => { await me.enter(); await toChoosing(me, d); });
    expect(problems).toEqual([]);
  });

  test(one("a browser that won't open with extras"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { settings: { practice: false }, refuse: "extras" });
    await step("it's asked again for less, and a round can still be played", async () => {
      await me.enter();
      expect((await page.evaluate(() => window.__xr.asked.map((a) => a.said)))).toEqual(["NotSupportedError", "opened"]);
      // Without hand tracking a hand isn't there at all: looking and holding still is what's left.
      if (d.input === "hands") {
        if (seesRoom) { await me.says(SAYS.place); await me.stare(AHEAD, 5 + (d.findsAfter ?? 0)); await me.says(SAYS.choose, 8); }
        await me.run(1);
        await me.dwell("start", SAYS.round);
        await me.run(0.7);
        await light(me, whole[0], "stare");
      } else {
        await toChoosing(me, d);
        await me.until(SAYS.round, () => me.button("start"));
        await me.run(0.7);
        await light(me, whole[0]);
      }
    });
    expect(problems).toEqual([]);
  });

  if (d.layers) test(one("a browser that offers layers, and can't make one"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d, { refuse: "layers" });
    await step("it's shown the older way", () => light(me, whole[0]));
    expect(problems).toEqual([]);
  });

  if (d.id === "quest-3" || d.id === "pico-4-ultra") for (const [name, more] of [["hands and controllers that nobody announces", { tells: "never" }], ["they were announced to a first try at drawing, which failed", { tells: "early", refuse: "layers", layers: true, pixels: [360, 300], hz: 20 }]] as [string, Partial<Told>][]) test(one(name), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { settings: { practice: false }, ...more });
    await step("they're found within a second or two, and a round can be played with them", async () => {
      await me.enter();
      await me.run(1.2);
      await toChoosing(me, d);
      await me.until(SAYS.round, () => me.button("start"));
      expect((await me.words()).detail, "what they're told").not.toMatch(/hold still/);
      await me.run(0.7);
      await light(me, whole[0]);
      if (d.also) { await me.use(d.also); await me.run(1.3); await light(me, whole[1]); }
    });
    expect(problems).toEqual([]);
  });

  if (d.layers) test(one("its pictures go through layers"), async ({ page }, info) => {
    // The emulator's layers draw every picture for real, so they're small and few.
    const { me, problems } = await toRound(page, info, d, { layers: true, pixels: [360, 300], hz: 20 });
    await step("a round is played, and it's drawn", async () => {
      await light(me, whole[0]);
      await light(me, whole[1]);
      const at = await lamp(me, whole[1], 2), s = await me.shine([[-0.03, -0.03], [0.03, 0.03]].map(([x, y]): V3 => [at[0] + x, at[1] + y, at[2]]));
      expect(s.light, "a lit lamp").toBeGreaterThan(0.5);
    });
    expect(problems).toEqual([]);
  });

  if (["pc-headset", "steam-frame", "vision-pro"].includes(d.id) || phone) test(one("a browser that takes layers, and never shows them"), async ({ page }, info) => {
    // Chrome 157 on Linux even says that it has them (utzcoz/chromium-webxr-linux, issue 10).
    const { me, problems } = await toRound(page, info, d, { layers: true, refuse: "layers-dark", features: [...d.features, ...(d.id === "steam-frame" ? ["layers"] : [])], pixels: phone ? [180, 400] : [360, 360], hz: 20 });
    await step("it's drawn the older way, so there's something to see", async () => {
      await light(me, whole[0]);
      const at = await lamp(me, whole[0], 2), s = await me.shine([[-0.03, -0.03], [0.03, 0.03]].map(([x, y]): V3 => [at[0] + x, at[1] + y, at[2]]));
      expect(s.light, "a lit lamp").toBeGreaterThan(0.5);
    });
    expect(problems).toEqual([]);
  });

  if (d.id === "quest-3") test(one("a browser that lays the page over the room, and calls that a screen"), async ({ page }, info) => {
    // A headset that grants dom-overlay isn't a phone: nobody can tap the page, so the words and buttons have to be in the room.
    const { me, problems } = await visit(page, info, d, { settings: { practice: false }, features: [...d.features, "dom-overlay"] });
    await step("the words and buttons are in the room, and a round can be played", async () => {
      await me.enter();
      await toChoosing(me, d);
      await fits(me, "start");
      await me.until(SAYS.round, () => me.button("start"));
      expect((await me.words()).detail).toMatch(/^Pinch/);
      await me.run(0.7);
      await light(me, whole[0]);
      await me.button("finish");
      await ended(me, info);
    });
    expect(problems).toEqual([]);
  });

  if (!seesRoom && !d.turnsOnly) test(one("opened by one person and worn by another, who faces another way"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { settings: { practice: false } });
    await step("the room turns with the table and the words, so they're in front of them", async () => {
      await me.enter();
      await me.says(SAYS.choose);
      await me.run(1);
      await page.evaluate(() => window.__xr.moveHead([0.25, 1.1, 0.2]));
      await me.face([1.25, 1, 0.4]);
      await me.run(2);
      const all = [...(await me.shelf()).corners, await me.onTable(0, 0, 0)];
      expect(await me.reaches(all), "how far out in the view the words and the table are").toBeLessThan(1);
    });
    await step("and they can play", async () => {
      await me.until(SAYS.round, () => me.button("start"));
      await me.run(0.7);
      await light(me, whole[0]);
    });
    expect(problems).toEqual([]);
  });

  // A wide view, a high one and the lowest there is.
  if (["quest-3", "vision-pro", "hololens-2"].includes(d.id)) test(one("leaning back, as in bed"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { settings: { practice: false } });
    await step("the words come to where they look, all of them in view", async () => {
      await me.enter();
      await toChoosing(me, d);
      await me.face([0.1, me.seat + 1, -1.2]);
      await me.run(1);
      expect(await me.reaches((await me.shelf()).corners), "not at once").toBeGreaterThan(1);
      await me.run(3);
      expect(await me.reaches((await me.shelf()).corners), "how far out in the view the words are").toBeLessThan(1);
    });
    await step("and are back over the table when they look down at it, to play", async () => {
      await me.face(await me.onTable(0, 0, 0));
      await me.run(4);
      await me.until(SAYS.round, () => me.button("start"));
      await me.run(0.7);
      await light(me, whole[0]);
    });
    expect(problems).toEqual([]);
  });

  if (!seesRoom && !d.turnsOnly) test(one("opened standing up, and then they sit down"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { seat: 1.65, settings: { practice: false } });
    await step("the table comes down with them, before the round at the latest", async () => {
      await me.enter();
      await me.says(SAYS.choose);
      await me.run(2);
      for (let y = 1.6; y > 1.19; y -= 0.05) { await page.evaluate((v) => window.__xr.moveHead([0, v, 0]), y); await me.run(0.06); }
      me.seat = 1.2;
      await me.run(1);
      await me.until(SAYS.round, () => me.button("start"));
      await me.run(0.7);
      const down = 1.2 - (await me.onTable(0, 0, 0))[1];
      expect(down, "how far below their eyes it is (m)").toBeGreaterThan(0.22);
      expect(down, "how far below their eyes it is (m)").toBeLessThan(0.55);
      await light(me, whole[0]);
    });
    expect(problems).toEqual([]);
  });

  if (d.id === "quest-3") test(one("the twelfth round looks like the first"), async ({ page }, info) => {
    // Every new sentence is drawn once and kept on one sheet, with the shadows and rings. A long sitting mustn't write over them.
    const { me, problems } = await toRound(page, info, d), middle = await me.onTable(0, 0, 0);
    await step("the table at the start of a round is the same picture each time", async () => {
      await me.press(await me.onTable(0, 0, -45));
      await me.face(middle);
      await page.evaluate(() => window.__xr.remember());
      for (let n = 2; n <= 12; n++) {
        for (const [i, it] of whole.entries()) if ((n >> (i % 4)) & 1 && i !== n % 8) await light(me, it);
        await me.button("finish");
        await ended(me, info);
        await me.run(0.8);
        await me.button("fine");
        await me.says(/^You found/);
        await me.run(1);
        await me.until(SAYS.round, () => me.button("again"));
        await me.run(0.7);
        await me.press(await me.onTable(0, 0, -45));
        await me.face(middle);
        expect(await page.evaluate(() => window.__xr.differs()), `how much of the picture has changed by round ${n}`).toBeLessThan(0.01);
      }
      await me.picture("twelfth", middle);
    });
    expect(problems).toEqual([]);
  });

  if (["quest-3", "vision-pro", "spectacles"].includes(d.id)) for (const late of [true, false]) test(one(late ? "a slow line: the lamps' files arrive while they're choosing" : "a line so slow that the lamps' files never arrive"), async ({ page }, info) => {
    let arrive = () => {};
    const line = new Promise<void>((ok) => { arrive = ok; });
    await page.route("**/models/*.glb", async (route) => { await line; await route.continue().catch(() => {}); });
    const { me, problems } = await visit(page, info, d, { settings: { practice: false } });
    await step("they choose among shapes made in code", async () => {
      await me.enter();
      await toChoosing(me, d);
      await me.run(10);
      const all = await me.things();
      expect(all.filter((t) => t.seen > 0.5 && !t.model).length, "things to choose from").toBe(5);
      expect(all.filter((t) => t.model).length).toBe(0);
      if (late) { const here = page.waitForResponse((r) => r.url().endsWith("/models/lamp.glb")).then((r) => r.finished()); arrive(); await here; await page.waitForTimeout(1500); await me.run(1); }
      await me.picture(late ? "late-choose" : "never-choose", await me.onTable(0, 0, 0));
    });
    await step(late ? "in the round they're the real ones" : "and play with them", async () => {
      await me.until(SAYS.round, () => me.button("start"));
      await me.run(0.7);
      expect((await me.things()).filter((t) => Math.abs(t.lift) < 1).every((t) => t.model === late)).toBe(true);
      expect(await standing(me)).toEqual(places(items));
      await me.picture(late ? "late-round" : "never-round", await me.onTable(0, 0, 0));
      for (const it of whole) await light(me, it);
      await ended(me, info, true);
    });
    await step("no picture costs more than a headset can draw", () => cost(me, info));
    arrive();
    expect(problems).toEqual([]);
  });

  // The narrowest view and the shallowest, where long words and people who sit or stand differently have the least room.
  const tight = d.id === "spectacles" || d.id === "hololens-2";
  if (tight || d.id === "quest-3") for (const [who, seat, side, hand] of [["in a low chair, with only their left hand, who misses the right", 1, "R", "left"], ["tall, who stands", 1.66, "L", "right"]] as const) test(one(`somebody ${who}`), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { seat, settings: { side, practice: true } }), its = dealt(SEED, { side }).filter((i) => i.kind === "whole");
    await step("the words and buttons fit, from the table to the rule", async () => {
      if (hand === "left") await page.evaluate(() => window.__xr.present("right", false));
      await me.enter();
      await me.on("place");
      await me.face(AHEAD);
      await me.run(0.8);
      await me.until(SAYS.learn, () => me.press(AHEAD, hand));
      expect((await me.onTable(0, 0, 0))[1], "the height of the table it found (m)").toBeCloseTo(TABLE, 1);
      await me.run(0.9);
      await fits(me);
      await tryIt(me, side, hand);
      await fits(me, "ok");
    });
    await step("every whole lamp lights", async () => {
      await me.until(SAYS.round, () => me.button("ok", hand));
      await me.run(0.7);
      await me.picture(`${side}-round`, await me.onTable(0, 0, 0));
      for (const it of its) await light(me, it, "press", hand);
      await ended(me, info, true);
    });
    await step("and what comes after it fits too", async () => {
      await me.run(0.6);
      await fits(me);
      await me.button("fine", hand);
      await me.says(SAYS.all);
      await me.run(1);
      await fits(me, "again");
      await me.picture(`${side}-flower`, (await me.shelf()).at);
      await me.until(SAYS.choose, () => me.button("again", hand));
      await me.run(0.9);
      await me.picture(`${side}-choose`, (await me.shelf()).at);
      await fits(me, "start");
    });
    expect(problems).toEqual([]);
  });
  if (tight) for (const [lang, name] of [["es", "Spanish"], ["fr", "French"], ["pt", "Portuguese"], ["hi", "Hindi"], ["gu", "Gujarati"]]) test(one(`every screen fits in ${name}`), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { path: `/xr?seed=${SEED}&lang=${lang}` });
    const next = async (screen: string, act: () => Promise<unknown>) => { for (let i = 0; i < 3 && (await me.words()).screen !== screen; i++) { await act(); await me.run(0.4); } await me.on(screen); await me.run(0.9); };
    const look = async (name: string, main?: string) => { await step(name, async () => { await me.picture(`${lang}-${name}`, (await me.shelf()).at); await fits(me, main); }); };
    await me.enter();
    await me.on("place");
    await me.run(0.6);
    await look("place");
    await me.face(AHEAD);
    await me.run(0.8);
    await next("learn", () => me.press(AHEAD));
    await look("learn");
    await tryIt(me);
    await look("learnt", "ok");
    await next("round", () => me.button("ok"));
    await look("round");
    await light(me, whole[0]);
    await page.evaluate(() => window.__xr.menu("visible-blurred"));
    await me.run(0.3);
    await page.evaluate(() => window.__xr.menu("visible"));
    await me.on("paused");
    await me.run(0.8);
    await look("paused", "on");
    await me.button("on");
    await me.run(0.6);
    await me.button("finish");
    await me.on("feel");
    await me.run(0.8);
    await look("feel");
    await me.button("tired");
    await me.on("flower");
    await me.run(1);
    await look("flower", "done");
    await next("choose", () => me.button("again"));
    await look("choose", "start");
    expect(problems).toEqual([]);
  });

  if (d.id === "vision-pro") test(one("an older Safari that says it can show your own room, and can't"), async ({ page }, info) => {
    // visionOS 26 before January 2026 (bugs.webkit.org 305459).
    const { me, problems } = await visit(page, info, d, { settings: { practice: false }, refuse: "ar-lie" });
    await step("one press more, at most, and it's in the virtual room", async () => {
      await page.locator("#xr-start").click();
      const other = page.locator("#xr-room");
      await expect(async () => expect(await other.isVisible() || await page.locator("#xr-live").isVisible()).toBe(true)).toPass({ timeout: 15_000 });
      if (await other.isVisible()) await other.click();
      await expect(page.locator("#xr-live")).toBeVisible();
      await me.says(SAYS.choose);
      expect(await page.evaluate(() => window.__xr.asked.pop())).toMatchObject({ mode: "immersive-vr", said: "opened" });
    });
    expect(problems).toEqual([]);
  });

  // Whatever comes next: ways to see and to press that no device on the list puts together yet.
  const other: Device | null = d.id === "magic-leap-2" ? { ...d, input: "head", also: undefined, features: ["hit-test"], layers: false } : null;
  if (other) test(one("clear lenses with nothing to point with but the head, and a press on their side"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, other);
    await step("a whole round on their own table", async () => {
      expect(await page.evaluate(() => window.__xr.asked.map((a) => [a.mode, a.said]))).toEqual([["immersive-ar", "opened"]]);
      await me.picture("other", await me.onTable(0, 0, 0));
      for (const it of whole) await light(me, it);
      await me.says(SAYS.feel);
    });
    await step("the flower, and Done", async () => { await me.run(0.6); await fits(me); await me.button("fine"); await me.says(SAYS.all); await me.run(1); await fits(me, "again"); await me.button("done"); await out(me); });
    expect(problems).toEqual([]);
  });

  if (phone) test(one("a phone whose camera can't do it: only a split picture for a viewer"), async ({ page }, info) => {
    // Every Android phone's Chrome offers a virtual room, for a cardboard viewer; only the ones with Google Play Services for AR offer the camera.
    const { problems } = await visit(page, info, d, { modes: ["immersive-vr"], opens: false });
    await step("somebody without a viewer is offered the round on this screen, and the viewer only as a link", async () => {
      await expect(page.getByRole("link", { name: "Play on this screen" }).first()).toBeVisible();
      await expect(page.locator("#xr-viewer")).toBeVisible();
      await expect(page.locator("#xr-start")).toHaveCount(0);
    });
    expect(problems).toEqual([]);
  });

  if (phone) test(one("it can't tell where it is, in a dark room"), async ({ page }, info) => {
    const { problems } = await visit(page, info, d, { settings: { practice: false }, blind: 1e6 }), says = page.locator("#xr-caption");
    await step("it says how to help, and after a while there's a way past the camera", async () => {
      await page.locator("#xr-start").click();
      await expect(says).toHaveText("Opening the camera…");
      await expect(says).toHaveText("Move the phone slowly from side to side.", { timeout: 15_000 });
      await expect(page.locator("#xr-out")).toBeVisible({ timeout: 20_000 });
      await clear(page);
    });
    await step("which leads to a round on its screen", async () => {
      await page.locator("#xr-out").click();
      await expect(page.locator("#play-start")).toBeVisible();
    });
    expect(problems).toEqual([]);
  });

  if (phone) test(one("it loses its bearings in the middle of a round"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d);
    await light(me, whole[0]);
    await step("the round waits, and says how to help", async () => {
      await page.evaluate(() => window.__xr.lose("head"));
      await me.run(3.5);
      expect(await me.words()).toMatchObject({ screen: "paused", detail: "Move the phone slowly from side to side." });
      await clear(page);
    });
    await step("and goes on from where it was", async () => {
      await page.evaluate(() => window.__xr.lose(""));
      await me.run(0.5);
      await me.button("on");
      await me.run(0.7);
      await light(me, whole[1]);
    });
    expect(problems).toEqual([]);
  });

  if (!phone) test(one("nobody presses anything: looking and holding still does all of it"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { settings: { practice: false } });
    info.annotations.push({ type: "with", description: "head" });
    await step("it's offered after a while, in words", async () => {
      await me.enter();
      await me.says(seesRoom ? SAYS.place : SAYS.choose);
      await me.face(seesRoom ? AHEAD : [0, 0.6, -0.4]);
      for (let s = 0; s < 14 && !/hold still/.test((await me.words()).detail); s += 0.5) await me.run(0.5);
      expect((await me.words()).detail).toMatch(/hold still/);
    });
    if (seesRoom) await step("the table is set by holding still", async () => { await me.stare(AHEAD, 5); await me.says(SAYS.choose); });
    await step("Start, by looking at it", async () => { await me.dwell("start", SAYS.round, 12); expect((await me.words()).detail).toBe("Look at each one and hold still."); });
    await step("three lamps, one after another", async () => { await me.run(0.7); for (const it of whole.slice(0, 3)) await light(me, it, "stare"); await me.picture("held"); });
    await step("Finish lies where heads come to rest: a look isn't enough, and holding on is, bell or no bell", async () => {
      await me.stare(await me.find("finish"), 2.5);
      expect((await me.words()).screen).toBe("round");
      await me.face(await me.onTable(0, 0, -45));
      const took = await me.dwell("finish", SAYS.feel, 40);
      expect(took, "how long it takes (seconds)").toBeGreaterThan(3);
      expect(took, "how long it takes (seconds)").toBeLessThan(10);
    });
    await step("how it felt; and what comes up next isn't pressed by the look that was there already", async () => {
      await me.dwell("fine", /^You found/, 12);
      await me.run(1.8);
      expect((await me.words()).screen).toBe("flower");
    });
    await step("another round, all of it by looking, and Done", async () => {
      await me.dwell("again", SAYS.round, 14);
      await me.run(0.7);
      for (const it of whole) await light(me, it, "stare");
      await ended(me, info, true);
      await me.dwell("tired", SAYS.all, 12);
      await me.run(1);
      await me.stare(await me.find("done"), 9);
      await out(me);
      const saved = await savedRounds(page);
      expect(saved.map((s) => s.settings.input)).toEqual(["dwell", "dwell"]);
      expect(saved[0].near.events.map((e) => e.r)).toEqual(whole.map(() => "lit"));
    });
    expect(problems).toEqual([]);
  });

  if (points) test(one("hands that come up only after looking has set things going"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { settings: { practice: false } });
    await step("with their hands in their lap, the first screen goes by holding still", async () => {
      await page.evaluate(() => window.__xr.present("both", false));
      await me.enter();
      if (seesRoom) { await me.stare(AHEAD, 9); await me.says(SAYS.choose, 6); }
      else { await me.face([0, 0.6, -0.4]); await me.run(6); }
    });
    await step("then they press, and from there on a look alone presses nothing", async () => {
      await page.evaluate(() => window.__xr.present("both", true));
      await me.run(0.9);
      await me.until(SAYS.round, () => me.button("start"));
      expect((await me.words()).detail, "what they're told").not.toMatch(/hold still/);
      await me.run(0.7);
      await me.stare(await lamp(me, whole[0]), 3);
      expect(await count(me), "lamps lit by looking at them for three seconds").toBe(0);
      await light(me, whole[0]);
    });
    expect(problems).toEqual([]);
  });

  if (points) test(one("a hand the headset can't see, in the middle of a round"), async ({ page }, info) => {
    const { me, problems } = await toRound(page, info, d), LIFT = "Lift your hand, so the headset can see it.";
    await light(me, whole[0]);
    await step("for a while that's nothing: a hand rests while its owner looks", async () => {
      await page.evaluate(() => window.__xr.lose("hands"));
      for (let i = 0; i < 9; i++) { await me.run(1); expect((await me.words()).caption, `after ${i + 1} s`).not.toBe(LIFT); }
    });
    await step("then they're asked to lift it, no hint comes while the round waits, and there it is", async () => {
      await me.says(LIFT, 9);
      if (!phone) { await me.picture("lift", (await me.shelf()).at); await fits(me); }
      for (let i = 0; i < 5; i++) { await me.run(1); expect((await me.words()).caption, "what it says while it waits").toBe(LIFT); }
      await page.evaluate(() => window.__xr.lose(""));
      await me.run(0.4);
      expect((await me.words()).caption).not.toBe(LIFT);
      await light(me, whole[1]);
    });
    await step("the next time it stays away, and looking takes its place", async () => {
      await page.evaluate(() => window.__xr.lose("hands"));
      await me.says(LIFT, 25);
      await me.says(SAYS.round, 10);
      expect((await me.words()).detail, "what they're told").toMatch(/hold still/);
      await me.run(0.7);
      await light(me, whole[2], "stare");
      await light(me, whole[3], "stare");
    });
    await step("once the hand is back and has pressed something, a look alone lights nothing", async () => {
      await page.evaluate(() => window.__xr.lose(""));
      await me.run(0.5);
      await light(me, whole[4]);
      await me.run(0.7);
      await me.stare(await lamp(me, whole[5]), 3);
      expect(await count(me), "lamps lit").toBe(5);
    });
    await step("and the session says so", async () => {
      await me.button("finish");
      await ended(me, info);
      const [s] = await savedRounds(page);
      expect(s.hand!.asked).toBe(2);
      expect(s.hand!.waitedS, "the first wait, and eight seconds of the second (s)").toBeGreaterThan(12);
      expect(s.hand!.waitedS).toBeLessThan(16);
    });
    expect(problems).toEqual([]);
  });

  test(one("a check: forty lamps, and no hint however long it takes"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { path: "/xr?check" }), table = dealt(SEED, { check: "A" });
    await step("it says what it is, and shows the rule again", async () => {
      await me.enter();
      await toChoosing(me, d, "Time for a check.");
      if (!phone) { await me.picture("check", (await me.shelf()).at); await fits(me, "start"); }
      await me.until(SAYS.learn, () => me.button("start"));
      await me.run(0.8);
      await tryIt(me);
      await me.until(SAYS.round, () => me.button("ok"));
      await me.run(0.7);
      expect((await me.words()).count).toBe("0 of 20 found");
      await me.picture("check-round", await me.onTable(0, 0, 0));
    });
    await step("the ones at both ends can be picked out from their neighbours", async () => {
      const w = table.filter((i) => i.kind === "whole").sort((a, b) => a.x - b.x);
      for (const it of [w[0], w[1], w[w.length - 2], w[w.length - 1]]) await light(me, it);
    });
    await step("no bell comes", async () => { await me.run(14); expect((await me.words()).caption).toBe(""); });
    await step("Done ends it", async () => {
      await me.button("finish");
      await ended(me, info);
      const [s] = await savedRounds(page);
      expect([s.settings.check, s.near.items.length, s.cues?.hint1]).toEqual(["A", 40, 0]);
    });
    await step("twice the lamps still costs no more than a headset can draw", () => cost(me, info, 1.6));
    expect(problems).toEqual([]);
  });

  test(one("the test of the headset itself"), async ({ page }, info) => {
    const { me, problems } = await visit(page, info, d, { path: "/xr?test" });
    const looks = async (name: string, main?: string) => { await me.run(1); if (!phone) { await me.picture(name, (await me.shelf()).at); await fits(me, main); } };
    await step("it opens at something to read", async () => {
      await me.enter();
      await toChoosing(me, d, "Can you read this?");
      await looks("test-read", "yes");
      await me.button("yes");
    });
    await step("three lamps, from one end of the table to the other", async () => {
      await me.says("Light these three lamps.");
      await looks("test-reach");
      for (const [x, u] of [[0, -13], [31, 11], [-31, 11]]) await me.press(await lamp(me, { x, u }));
    });
    await step("whether they stand on the table", async () => { await me.says("Do they stand on the table?"); await looks("test-stand", "yes"); await me.button("yes"); });
    await step("a bell from each side", async () => {
      for (let n = 0; n < 2; n++) {
        await me.says("Which side was the bell?");
        await me.run(1.6);
        if (!n) await looks("test-hear");
        const rang = await page.locator("#xr-live").getAttribute("data-rang");
        expect(rang).toMatch(/^[LR]$/);
        await me.button(`bell:${rang}`);
        await me.run(0.3);
      }
    });
    await step("how they feel, and then it closes by itself", async () => { await me.says("How do you feel?"); await looks("test-well"); await me.button("fine"); await me.run(5); await out(me); });
    await step("the page says it works here, and what was measured", async () => {
      // "so" is "works, with something to know": here, that looking and holding still is the way to press.
      await expect(page.locator("#xr-report")).toBeVisible();
      for (const [line, is] of [["opened", "yes"], ["read", "yes"], ["press", d.input === "head" ? "so" : "yes"], ["reach", "yes"], ["stand", "yes"], ["sound", "yes"], ["pace", "yes"], ["track", "yes"], ["well", "yes"]]) await expect(page.locator(`[data-line="${line}"]`), line).toHaveAttribute("data-is", is);
      const text = (await page.locator("#report-text").textContent())!;
      expect(text).toContain(`Opened: ${d.opens}, ${d.bare ? "" : seesRoom ? (d.ownRoom === "clear" ? "additive" : "alpha-blend") : "opaque"}`);
      await me.picture("test-report");
      if (process.env.HEADSETS_LOOK) info.annotations.push({ type: "report", description: text });
    });
    await step("one press sends it", async () => { await page.locator("#report-send").click(); await expect(page.locator("#report-send")).toBeDisabled(); await expect(page.locator("#report-unsent")).toBeEmpty(); });
    expect(problems).toEqual([]);
  });
});
