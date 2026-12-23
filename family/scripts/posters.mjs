// The first picture of the table on /play and /xr: photographs of the live table itself, so it can be on the screen before the
// 3D one has loaded, and the live one can fade in over it without anything moving. Run it again when the table's look changes.
//   npm run build && npm run posters            writes web/public/media/table/show-<thing>-<shape>.avif
//   npm run posters mid tall                    only these shapes
// The camera (components/purna/table/camera.ts) keeps the same height in view on every wide screen and the same width on every
// phone, so one very wide and one very tall picture, cut by object-fit: cover, match any of them. "mid" is for a tablet held upright.
import { chromium } from "@playwright/test";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PORT = 4179, OUT = "web/public/media/table", THINGS = ["lamps", "flowers", "cups", "apples", "biscuits"];
const ALL = { wide: [2200, 1000], mid: [1040, 1444], tall: [900, 2000] }, only = process.argv.slice(2);
const SHAPES = Object.entries(ALL).filter(([shape]) => !only.length || only.includes(shape));

const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore", detached: true });
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/play.html`)).ok) break; } catch { /* not up yet */ } await new Promise((ok) => setTimeout(ok, 250)); }
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] }), tmp = mkdtempSync(join(tmpdir(), "posters-"));
  for (const thing of THINGS) for (const [shape, [width, height]] of SHAPES) {
    // Less motion: the table is drawn once, sharp, and nothing flickers.
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", serviceWorkers: "block" });
    await page.addInitScript((theme) => localStorage.setItem("purna.settings", JSON.stringify({ theme })), thing);
    await page.goto(`http://localhost:${PORT}/play.html`);
    await page.waitForSelector("#play-table canvas[data-drawn]", { timeout: 60_000 });
    await page.addStyleTag({ content: "* { visibility: hidden !important; transition: none !important } #play-table canvas { visibility: visible !important; opacity: 1 !important }" });
    await page.waitForTimeout(1500);
    const png = join(tmp, `${thing}-${shape}.png`), avif = join(OUT, `show-${thing}-${shape}.avif`);
    await page.screenshot({ path: png });
    const made = spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-i", png, "-c:v", "libaom-av1", "-still-picture", "1", "-crf", "36", "-cpu-used", "4", "-pix_fmt", "yuv420p", avif], { stdio: "inherit" });
    if (made.status) throw new Error(`ffmpeg couldn't write ${avif}`);
    console.log(avif, `${Math.round(statSync(avif).size / 1024)} KB`);
    await page.close();
  }
  await browser.close();
} finally { process.kill(-server.pid); }
