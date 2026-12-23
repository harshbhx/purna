// Photographs Purna itself for its own pages: a round on a phone, a tablet and a laptop, the family's page and the
// therapist's, all with the example's simulated players. Run it again whenever those screens change.
//   node scripts/brand/shots.mjs http://localhost:8787 [name...]        (the built site has to be running there)
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const [base, ...only] = process.argv.slice(2), OUT = resolve("web/public/media/shots"), TMP = resolve(".tmp/shots");
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });
const PHONE = { viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, TABLET = { viewport: { width: 1000, height: 725 }, deviceScaleFactor: 1.6 }, LAPTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 4 / 3 };
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome", args: ["--enable-unsafe-swiftshader"] });

/** A round, part of the way through: a few found on the side they notice, one or two on the side they miss. */
async function round(page, theme, finds) {
  await page.addInitScript((t) => localStorage.setItem("purna.settings", JSON.stringify({ practice: false, theme: t, level: "standard" })), theme);
  await page.goto(`${base}/play`);
  await page.locator("#play-start").click();
  await page.locator("[data-stage=task]").waitFor({ timeout: 30_000 });
  const table = page.locator("#play-table"), lit = async () => Number(await table.getAttribute("data-lit"));
  await page.waitForTimeout(400);
  for (let i = 0; i < 40 && (await lit()) < finds; i++) { await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await page.waitForTimeout(60); }
  // A touch on the wall behind the table puts the keyboard's ring away.
  await page.mouse.click(page.viewportSize().width / 2, 16);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(2200);
}
const still = async (page, path, ready) => { await page.goto(base + path); await page.locator(ready).first().waitFor({ timeout: 30_000 }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1800); };
const SHOTS = {
  round: [TABLET, (p) => round(p, "lamps", 5)], "round-phone": [PHONE, (p) => round(p, "flowers", 4)], "round-laptop": [LAPTOP, (p) => round(p, "cups", 5)],
  family: [PHONE, async (p) => { await still(p, "/family#example", "h1"); await p.getByRole("button", { name: "See this round" }).or(p.getByRole("link", { name: "See this round" })).first().click(); for (let i = 0; i < 9 && !/4 of 6 on the left/.test(await p.locator("body").innerText()); i++) { await p.waitForTimeout(400); await p.getByRole("button", { name: /earlier|before|older|previous/i }).first().click(); } await p.waitForTimeout(2500); }], therapist: [LAPTOP, (p) => still(p, "/doctor#demo/papa", "#who, h1")],
};
for (const [name, [device, go]] of Object.entries(SHOTS)) {
  if (only.length && !only.includes(name)) continue;
  const c = await browser.newContext({ ...device, reducedMotion: "reduce", locale: "en-GB", timezoneId: "Asia/Kolkata" }), page = await c.newPage();
  await go(page);
  await page.screenshot({ path: `${TMP}/${name}.png` });
  await c.close();
  execFileSync("python3", ["-c", "import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGB');i.save(sys.argv[2]+'.avif',quality=60,speed=5);i.save(sys.argv[2]+'.webp',quality=80,method=5);print(sys.argv[2].split('/')[-1],i.size)", `${TMP}/${name}.png`, `${OUT}/${name}`], { stdio: "inherit" });
}
await browser.close();
