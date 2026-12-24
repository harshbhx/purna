// The internet goes away, and a round still works: on a device that has opened /play once, the page, the table, the bell and
// the voice are all there, and Save waits until Purna can be reached again.
//
// The browser's own "offline" switch doesn't reach a service worker, so this test pulls the plug itself: everything goes
// through a small relay to the server, and the relay can stop answering.
import { readFileSync } from "node:fs";
import { createServer, request as ask, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test, type Page } from "./test";
import { familyTab, finishRound, keepIt, keepSettings, pairFamily } from "./helpers";

test.use({ serviceWorkers: "allow" });

let relay: Server, here = "", down = false;
test.beforeEach(async ({ baseURL }) => {
  const { hostname, port } = new URL(baseURL!);
  down = false;
  relay = createServer((req, res) => {
    if (down) { req.socket.destroy(); return; }
    const on = ask({ hostname, port, path: req.url, method: req.method, headers: { ...req.headers, host: `${hostname}:${port}` } }, (r) => { res.writeHead(r.statusCode!, r.headers); r.pipe(res); });
    on.on("error", () => req.socket.destroy());
    req.pipe(on);
  });
  await new Promise<void>((ok) => relay.listen(0, "localhost", ok));
  here = `http://localhost:${(relay.address() as AddressInfo).port}`;
});
test.afterEach(async () => { relay.closeAllConnections(); await new Promise((ok) => relay.close(ok)); });

/** Waits until this device has everything a round needs. */
async function ready(page: Page) {
  await expect.poll(() => page.evaluate(async () => {
    const names = await caches.keys(), voice = names.includes("purna-voice") ? (await (await caches.open("purna-voice")).keys()).length : 0;
    return !!navigator.serviceWorker.controller && voice > 100;
  }), { timeout: 40_000 }).toBe(true);
}
const table = (page: Page) => page.locator("#play-table");

test("a round without the internet, saved when it's back", async ({ page, request }) => {
  test.setTimeout(150_000);
  const key = await pairFamily(request, "Dada");
  await page.addInitScript((k) => localStorage.setItem("purna.familyKey", k), key);
  await keepSettings(page, {});
  await page.goto(`${here}/play`);
  await ready(page);

  down = true;
  relay.closeAllConnections();
  await page.goto(`${here}/play`);
  await expect(page.getByRole("heading", { level: 1, name: "Find the whole lamps." })).toBeVisible();
  // The voice is here too.
  await page.getByRole("button", { name: "Read it to me" }).click();
  await expect(page.getByRole("button", { name: "Stop reading" })).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("[data-stage=task]")).toBeVisible();
  await expect(table(page).locator("canvas")).toBeVisible();
  for (let i = 0; i < 12 && (await table(page).getAttribute("data-lit")) === "0"; i++) { await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); }
  await finishRound(page);
  await expect(page.locator("#result-h")).toHaveText(/^You found \d (of 4 on the left and \d of 4 on the right|on the (left\. The right|right\. The left) is still waiting)\.$/);
  await page.locator("#save-go").click();
  await expect(page.locator("#save-kept")).toHaveText("Kept on this device for now. It goes to the family’s page when you’re back online.");

  // Other pages say what's going on; the family's page is safe, and Safety can be read.
  await page.goto(`${here}/science`);
  await expect(page.getByRole("heading", { level: 1, name: "No internet just now." })).toBeVisible();
  await page.goto(`${here}/docs/safety`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Safety");
  await page.goto(`${here}/family`);
  await expect(page.getByRole("heading", { level: 1, name: "We can’t reach Purna just now" })).toBeVisible();

  // Back online: the round goes out by itself, and it's the newest one on the page.
  down = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dada’s practice" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("purna.unsent"))).toBeNull();
  const me = await (await request.get("/api/v1/me", { headers: { authorization: `Bearer ${key}` } })).json() as { sessions: unknown[] };
  expect(me.sessions).toHaveLength(10);
});

test("in the language they picked, words, letters and voice, and nothing of the others", async ({ page }) => {
  test.setTimeout(120_000);
  await keepSettings(page, {});
  await page.goto(`${here}/play?lang=gu`);
  await ready(page);
  const kept = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (n) => (await (await caches.open(n)).keys()).map((r) => new URL(r.url).pathname)))).flat());
  expect(kept.filter((p) => /\/(gu|hi|es|fr|pt)-|mukta/.test(p)).map((p) => /\/(gu|hi|es|fr|pt|mukta-[a-z]+-[a-z]+-\d+)/.exec(p)![1]).sort()).toEqual(["gu", "gu", "mukta-vaani-gujarati-400", "mukta-vaani-gujarati-500", "mukta-vaani-gujarati-600"]);
  expect(new Set(kept.filter((p) => p.startsWith("/voice/")).map((p) => p.split("/")[2]))).toEqual(new Set(["gu"]));

  down = true;
  relay.closeAllConnections();
  await page.goto(`${here}/play`);
  await expect(page.getByRole("heading", { level: 1, name: "આખા દીવા શોધો." })).toBeVisible();
  await page.getByRole("button", { name: "વાંચી સંભળાવો" }).click();
  await expect(page.getByRole("button", { name: "વાંચવાનું બંધ કરો" })).toBeVisible();
});

test("nothing private is kept by it, and the public pages don't ask for it", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(`${here}/`);
  await page.waitForTimeout(3500);
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  await page.goto(`${here}/play`);
  await ready(page);
  await page.goto(`${here}/doctor#demo/papa`);
  await page.goto(`${here}/family#example`);
  await page.waitForTimeout(800);
  const kept = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (n) => (await (await caches.open(n)).keys()).map((r) => new URL(r.url).pathname)))).flat());
  expect(kept.filter((p) => /^\/(api|join|hackathon)/.test(p))).toEqual([]);
  expect(kept).toEqual(expect.arrayContaining(["/play", "/family", "/doctor", "/docs/safety", "/offline", "/theme.js"]));
});

test("a page that's only on this device: made, shown to a therapist and copied without the internet, and nothing of it is sent", async ({ page }) => {
  test.setTimeout(150_000);
  const sent: string[] = [];
  page.on("request", (r) => { if (new URL(r.url()).pathname.startsWith("/api/")) sent.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  await keepSettings(page, {});
  await page.goto(`${here}/play`);
  await ready(page);
  down = true;
  relay.closeAllConnections();
  await page.goto(`${here}/play`);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("[data-stage=task]")).toBeVisible();
  await finishRound(page);
  await keepIt(page);
  await page.getByRole("switch", { name: "Only on this device" }).click();
  await expect(page.locator("#save")).toContainText("Nothing is sent, nobody can open it anywhere else");
  await page.getByLabel("Who played?").fill("P-07");
  await page.locator("#save-go").click();
  await expect(page.locator("#save")).toContainText("It’s on P-07’s page.");

  await page.getByRole("link", { name: "Open the page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "P-07’s practice" })).toBeVisible();
  await familyTab(page, "Therapist");
  await page.getByRole("link", { name: "Open the therapist’s page" }).click();
  await expect(page.locator("#here-banner")).toContainText("This page is only on this device.");
  await page.getByLabel("Add a note for the family").fill("A round on Friday, in the morning.");
  await page.getByRole("button", { name: "Save note" }).click();
  await page.getByRole("link", { name: "Back to the family’s page" }).click();
  await expect(page.locator("#notes .note")).toContainText("A round on Friday");

  // The copy, everything gone, and back again from the copy.
  await familyTab(page, "Family");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Take a copy" }).click();
  const copy = await (await file).path();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.locator("#delete-confirm").fill("P-07");
  await page.locator("#delete-panel button[type=submit]").click();
  await expect(page.locator("#flash")).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /^purna\.(own|familyKey)/.test(k)))).toEqual([]);
  await page.locator("#copy-file").setInputFiles({ name: "purna-p-07.json", mimeType: "application/json", buffer: readFileSync(copy) });
  await expect(page.getByRole("heading", { level: 1, name: "P-07’s practice" })).toBeVisible();
  await familyTab(page, "Therapist");
  await expect(page.locator("#notes .note")).toContainText("A round on Friday");
  expect(sent).toEqual([]);
});
