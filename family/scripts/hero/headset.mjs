// The picture on /devices of what the headset version looks like today: a real round on /xr in a simulated Meta Quest 3
// (IWER), in the virtual room, with the lamps on the right lit and the ones on the left still to find.
//   npx vite build && npx vite preview --port 4173 &   then   node scripts/hero/headset.mjs   (CHROME=/path/to/chrome)
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Quaternion, Vector3 } from "three";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const site = process.env.SITE || "http://localhost:4173", seed = process.env.SEED || "4242", out = join(root, "web", "public", "media", "devices", "headset-now");
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--enable-unsafe-swiftshader", "--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
page.on("pageerror", (e) => { console.error(e.message); process.exitCode = 1; });
await page.addInitScript({ path: createRequire(import.meta.url).resolve("iwer/build/iwer.min.js") });
await page.addInitScript(() => {
  const d = (window.quest = new window.IWER.XRDevice(window.IWER.metaQuest3));
  d.installRuntime({ forceInstall: true });
  d.fovy = 0.86;                                                   // closer than the headset's own wide view, so a small picture still shows the lamps
  d.quaternion.set(Math.sin(-0.17), 0, 0, Math.cos(-0.17));        // looking down at the table
});
const wait = (ms) => page.waitForTimeout(ms);
const pull = async () => { for (const v of [1, 0]) { await page.evaluate((x) => { window.quest.controllers.right.updateButtonValue("trigger", x); }, v); await wait(1200); } };
async function round() {
  await page.locator("#xr-settings").click();
  await page.getByRole("radio", { name: "A virtual room" }).check();
  await page.keyboard.press("Escape");
  await page.locator("#xr-start").click();
  await page.locator("#xr-live").waitFor();
  await wait(4000);
  await pull();
}
await page.goto(`${site}/xr?seed=${seed}`);
await round();
await page.evaluate(() => { void window.quest.activeSession.end(); });
await page.locator("#comfort-fine").click();
await page.locator("#play-again").waitFor();
const items = await page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played"))[0].near.items);

await page.goto(`${site}/xr?seed=${seed}`);
await round();
await page.evaluate(() => { document.getElementById("root").style.visibility = "hidden"; });
const head = new Vector3(0, 1.6, 0);
for (const it of items.filter((x) => x.kind === "whole" && x.x > 0)) {
  const from = await page.evaluate(() => { const p = window.quest.controllers.right.position; return [p.x, p.y, p.z]; });
  const to = head.clone().add(new Vector3(it.x, -29, -65 + it.u).multiplyScalar(0.01)).sub(new Vector3(...from)).normalize();
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), to);
  await page.evaluate((v) => { window.quest.controllers.right.quaternion.set(...v); }, [q.x, q.y, q.z, q.w]);
  await wait(1200);
  await pull();
}
await page.evaluate(() => { for (const c of Object.values(window.quest.controllers)) c.connected = false; });
await wait(Number(process.env.WAIT || 5000));
writeFileSync(`${out}.png`, await page.screenshot({ clip: { x: 0, y: 110, width: 1560, height: 780 } }));
execFileSync("python3", ["-c", "import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB')\nim.save(sys.argv[2]+'.avif',quality=60,speed=3)\nim.save(sys.argv[2]+'.webp',quality=80,method=6)", `${out}.png`, out], { stdio: "inherit" });
if (process.env.KEEP_PNG !== "1") rmSync(`${out}.png`);
console.log(...["avif", "webp"].map((x) => `${x} ${Math.round(readFileSync(`${out}.${x}`).length / 1024)} KB`));
await browser.close();
