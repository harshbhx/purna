// /xr: the table in a headset, driven in an emulated Meta Quest 3 (IWER, Meta's WebXR emulator). The emulator is
// injected by the test only; the page loads nothing extra. Not a real headset: it proves the logic, not the feel.
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { Quaternion, Vector3 } from "three";
import { watchConsole } from "./helpers";

const iwerPath = createRequire(import.meta.url).resolve("iwer/build/iwer.min.js");
const SEED = 4242;

type Saved = { schema: string; lensVersion: string; settings: { seed: number }; near: { items: { id: number; x: number; u: number; kind: string; chip: "L" | "R" | null }[]; events: { r: string }[] } };
const savedRounds = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") || "[]") as Saved[]);

async function emulateQuest3(page: Page) {
  await page.addInitScript({ path: iwerPath });
  await page.addInitScript(() => {
    const w = window as unknown as { IWER: { XRDevice: new (c: unknown) => { installRuntime: (o: { forceInstall: boolean }) => void }; metaQuest3: unknown }; __iwer: unknown };
    const d = new w.IWER.XRDevice(w.IWER.metaQuest3);
    d.installRuntime({ forceInstall: true }); // Chrome has its own navigator.xr, with no headset behind it
    w.__iwer = d;
  });
}

/** Presses and releases the right controller's trigger: one WebXR select. */
async function pull(page: Page) {
  await page.evaluate(() => (window as never as { __iwer: { controllers: { right: { updateButtonValue: (id: string, v: number) => void } } } }).__iwer.controllers.right.updateButtonValue("trigger", 1));
  await page.waitForTimeout(150);
  await page.evaluate(() => (window as never as { __iwer: { controllers: { right: { updateButtonValue: (id: string, v: number) => void } } } }).__iwer.controllers.right.updateButtonValue("trigger", 0));
  await page.waitForTimeout(150);
}

/** Points the right controller at a point in the emulator's space (metres). */
async function aimAt(page: Page, target: Vector3) {
  const pos = await page.evaluate(() => {
    const p = (window as never as { __iwer: { controllers: { right: { position: { x: number; y: number; z: number } } } } }).__iwer.controllers.right.position;
    return { x: p.x, y: p.y, z: p.z };
  });
  const dir = target.clone().sub(new Vector3(pos.x, pos.y, pos.z)).normalize();
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), dir);
  await page.evaluate(([x, y, z, w]) => {
    (window as never as { __iwer: { controllers: { right: { quaternion: { set: (a: number, b: number, c: number, d: number) => void } } } } }).__iwer.controllers.right.quaternion.set(x, y, z, w);
  }, [q.x, q.y, q.z, q.w]);
  await page.waitForTimeout(200); // a few frames, so the page sees the new pose before the trigger
}

/** Opens the headset from the page and waits for the first words in it. */
async function enter(page: Page, words: string) {
  await page.locator("#xr-start").click();
  await expect(page.locator("#xr-live")).toBeVisible();
  await expect(page.locator("#xr-caption")).toHaveText(words);
}
const endSession = (page: Page) => page.evaluate(() => (window as never as { __iwer: { activeSession: { end: () => Promise<void> } } }).__iwer.activeSession.end());

test("without a headset, /xr says where to open it and offers the round on this screen", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/xr");
  await expect(page.getByRole("heading", { level: 1, name: "Purna for headsets" })).toBeVisible();
  await expect(page.locator("#xr-setup")).toContainText("purna.byharsh.cv/xr");
  await expect(page.locator("#xr-honest")).toContainText("hasn’t been tried on a real one yet");
  await expect(page.locator("#xr-start")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Which headsets, and when?" })).toHaveAttribute("href", "/devices");
  await page.getByRole("link", { name: "Play on this screen" }).click();
  await expect(page.locator("#play-start")).toBeVisible();
  expect(problems).toEqual([]);
});

test("in an emulated Quest 3: set the table, light a whole lamp, finish in the headset, see the search and save", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "the headset emulator runs once, at desktop size");
  test.setTimeout(90_000);
  const problems = watchConsole(page);
  await emulateQuest3(page);
  await page.goto(`/xr?seed=${SEED}`);
  // Quest 3 has passthrough, so the table goes on your own one. The first pinch sets it: with no real surface found,
  // 65 cm ahead and 30 cm below the eyes.
  await enter(page, "Where should the table go?");
  await pull(page);
  await expect(page.locator("#xr-caption")).toHaveText("Light every whole lamp");
  await expect(page.locator("#xr-count")).toHaveText("0 of 8 found");

  // A first, empty round: ending at once still asks how it felt and shows the table, and says where every lamp sat.
  await endSession(page);
  await expect(page.getByRole("heading", { name: "How did that feel?" })).toBeFocused();
  await page.locator("#comfort-fine").click();
  await expect(page.locator("#result-h")).toBeFocused();
  const items = (await savedRounds(page))[0].near.items;
  expect(items).toHaveLength(16);

  // ?seed= deals the same table again, so this round has the lamps where the first one did.
  await page.locator("#play-again").click();
  await expect(page.locator("#xr-caption")).toHaveText("Where should the table go?");
  await pull(page);
  await expect(page.locator("#xr-count")).toHaveText("0 of 8 found");
  const whole = items.filter((it) => it.kind === "whole").sort((a, b) => b.x - a.x)[0]; // the rightmost whole one
  const broken = items.filter((it) => it.kind === "chipped")[0];
  const head = new Vector3(0, 1.6, 0); // the emulator's headset, looking straight ahead
  const at = (it: { x: number; u: number }) => head.clone().add(new Vector3(it.x, -29, -65 + it.u).multiplyScalar(0.01));
  await aimAt(page, at(whole));
  await pull(page);
  await expect(page.locator("#xr-count")).toHaveText("1 of 8 found");
  // A broken one is left dark: pinching it doesn't count.
  await aimAt(page, at(broken));
  await pull(page);
  await expect(page.locator("#xr-count")).toHaveText("1 of 8 found");
  // Finish lies at the near corner on the easy side (right, for left neglect): pinching it ends the round, and the
  // headset closes by itself a moment later.
  await aimAt(page, head.clone().add(new Vector3(43, -27.8, -48).multiplyScalar(0.01)));
  await pull(page);
  await expect(page.locator("#xr-caption")).toHaveText("Well done");
  await expect(page.getByRole("heading", { name: "How did that feel?" })).toBeFocused({ timeout: 12_000 });
  await page.locator("#comfort-dizzy").click();
  await expect(page.locator("#dizzy-advice")).toBeVisible();
  await page.locator("#play-see").click();
  await expect(page.locator("#result-h")).toHaveText(new RegExp(whole.x < 0 ? "1 of . on the left" : "1 of . on the right"));
  await expect(page.locator("#xr-replay canvas")).toBeVisible();
  await expect(page.locator("#play-again")).toHaveCount(0); // after dizzy, nobody is sent straight back in

  // It's kept like a round from /play, marked as one from a headset.
  const saved = await savedRounds(page);
  expect(saved).toHaveLength(2);
  expect(saved[0].near.items).toEqual(items);
  expect(saved[0].schema).toBe("purna.session.v1");
  expect(saved[0].lensVersion).toMatch(/-webxr$/);
  expect(saved[0].settings.seed).toBe(SEED);
  expect(saved[0].near.events.map((ev) => ev.r)).toEqual(["lit", "chipped"]);
  await expect(page.locator("#save-h")).toBeVisible();
  expect(problems).toEqual([]);
});

test("in the virtual room the table is already there, and one pinch starts the round", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "the headset emulator runs once, at desktop size");
  test.setTimeout(90_000);
  const problems = watchConsole(page);
  await emulateQuest3(page);
  await page.goto(`/xr?seed=${SEED}`);
  await page.locator("#xr-settings").click();
  await page.getByRole("radio", { name: "A virtual room" }).check();
  await page.keyboard.press("Escape");
  await enter(page, "Light every whole lamp");
  await expect(page.locator("#xr-detail")).toHaveText("Pinch to start.");
  await expect(async () => { await pull(page); await expect(page.locator("#xr-count")).toHaveText("0 of 8 found", { timeout: 1500 }); }).toPass({ timeout: 40_000 });
  await endSession(page);
  await expect(page.getByRole("heading", { name: "How did that feel?" })).toBeFocused();
  expect((await savedRounds(page))[0].lensVersion).toMatch(/-webxr$/);
  expect(problems).toEqual([]);
});
