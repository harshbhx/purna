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

test("without a headset, /xr says where to open it and offers the browser table", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/xr");
  await expect(page.getByRole("heading", { level: 1, name: "The table, in a headset" })).toBeVisible();
  await expect(page.locator("#xr-honest")).toContainText("emulated Meta Quest 3 only");
  await expect(page.locator("#xr-none")).toBeVisible();
  await expect(page.getByRole("region", { name: "Where it runs" })).toContainText("Meta Quest Browser");
  await expect(page.getByRole("link", { name: "Try the table in this browser" })).toHaveAttribute("href", "/play");
  expect(problems).toEqual([]);
});

test("in an emulated Quest 3: place the table, light a whole lamp, end with the in-headset button, see the report", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "the headset emulator runs once, at desktop size");
  test.setTimeout(60_000);
  const problems = watchConsole(page);
  await emulateQuest3(page);
  await page.goto(`/xr?seed=${SEED}`);
  await expect(page.locator("#xr-setup")).toBeVisible();
  // Quest 3 has passthrough and a virtual room; passthrough is the default.
  await expect(page.getByRole("radio", { name: "Your own room" })).toBeChecked();
  const enter = async () => {
    await page.getByRole("button", { name: "Start in the headset" }).click();
    await page.waitForFunction(() => !!(window as never as { __iwer: { activeSession?: unknown } }).__iwer.activeSession);
    await expect(page.locator("#xr-caption")).toContainText("Set the table");
    // The first pinch sets the table: with no real surface found, 65 cm ahead and 30 cm below the eyes.
    await pull(page);
    await expect(page.locator("#xr-caption")).toContainText("Find every whole lamp");
    await expect(page.locator("#xr-count")).toContainText("0 of 8 whole lamps lit");
  };
  const endSession = () => page.evaluate(() => (window as never as { __iwer: { activeSession: { end: () => Promise<void> } } }).__iwer.activeSession.end());

  // A first, empty round: ending at once still gives a report, and the report says where every lamp sat.
  await enter();
  await endSession();
  await expect(page.getByRole("heading", { level: 2, name: "Your search" })).toBeFocused();
  const items = (await savedRounds(page))[0].near.items;
  expect(items).toHaveLength(16);

  // ?seed= deals the same table again, so this round has the lamps where the first one did.
  await page.getByRole("button", { name: "Play again" }).click();
  await enter();
  const whole = items.filter((it) => it.kind === "whole").sort((a, b) => b.x - a.x)[0]; // the rightmost whole one
  const chipped = items.filter((it) => it.kind === "chipped")[0];
  const head = new Vector3(0, 1.6, 0); // the emulator's headset, looking straight ahead
  const at = (it: { x: number; u: number }) => head.clone().add(new Vector3(it.x, -29, -65 + it.u).multiplyScalar(0.01));

  await aimAt(page, at(whole));
  await pull(page);
  await expect(page.locator("#xr-count")).toContainText("1 of 8 whole lamps lit");

  // A broken one is left dark: pinching it doesn't count.
  await aimAt(page, at(chipped));
  await pull(page);
  await expect(page.locator("#xr-count")).toContainText("1 of 8 whole lamps lit");

  // The End round button lies at the near corner on the easy side (right, for left neglect): pinching it ends the round,
  // and the session closes by itself a moment later.
  await aimAt(page, head.clone().add(new Vector3(41, -29.2, -48).multiplyScalar(0.01)));
  await pull(page);
  await expect(page.locator("#xr-caption")).toContainText("Round over");
  await expect(page.getByRole("heading", { level: 2, name: "Your search" })).toBeFocused({ timeout: 8000 });
  await expect(page.locator("#xr-measures")).toContainText(new RegExp(`gap on the ${chipped.chip === "L" ? "left" : "right"}: 1`, "i"));
  await expect(page.locator("#xr-replay svg")).toBeVisible();

  // It's kept for the therapist view, like a round from /play.
  const saved = await savedRounds(page);
  expect(saved).toHaveLength(2);
  expect(saved[0].near.items).toEqual(items);
  expect(saved[0].schema).toBe("purna.session.v1");
  expect(saved[0].lensVersion).toMatch(/-webxr$/);
  expect(saved[0].settings.seed).toBe(SEED);
  expect(saved[0].near.events.map((ev) => ev.r)).toEqual(["lit", "chipped"]);

  await page.getByRole("button", { name: "Dizzy" }).click();
  await expect(page.locator("#xr-dizzy")).toBeVisible();
  expect(problems).toEqual([]);
});
