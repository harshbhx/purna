// Draws the pictures for "How a round goes" and the devices page from the lights that scenes.py rendered, with the same
// light mixer as the home page's live table; on "search" it adds the path between the lamps and a ring round each miss.
//   node scripts/hero/draw.mjs <scenes folder> <web/public/media>      (after prepare_scenes.py; CHROME=/path/to/chrome)
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [src, out] = process.argv.slice(2).map((p) => resolve(p));
const web = join(resolve(dirname(fileURLToPath(import.meta.url)), "..", ".."), "web", "src"), code = join(web, "components", "site", "lamp-table");
/** Where each finished picture goes, and how its lights are mixed. */
const SHOTS = [
  { scene: "lamps", file: "how/lamps", moon: 1, beam: 0, reach: 0 },
  { scene: "bell", file: "how/bell", moon: 1, beam: 0.8, reach: 0.34 },
  { scene: "search", file: "how/search", moon: 1, beam: 0, reach: 0 },
  { scene: "day", file: "devices/table-by-day", moon: 1, beam: 0, reach: 0 },
];
const { outputFiles } = await build({ stdin: { contents: `import { Stage } from "./stage"; window.Stage = Stage;`, resolveDir: code, loader: "ts" }, alias: { "@": web }, bundle: true, format: "iife", write: false });
const server = createServer((q, r) => {
  const p = new URL(q.url, "http://x").pathname;
  if (p === "/") { r.setHeader("content-type", "text/html"); return r.end("<!doctype html><script src=/stage.js></script>"); }
  if (p === "/stage.js") { r.setHeader("content-type", "text/javascript"); return r.end(outputFiles[0].text); }
  const f = join(src, p);
  if (!existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader("content-type", "image/png");
  r.end(readFileSync(f));
}).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--enable-unsafe-swiftshader", "--no-sandbox"] });
const page = await browser.newPage();
page.on("pageerror", (e) => { console.error(e.message); process.exitCode = 1; });
await page.goto(`http://localhost:${server.address().port}/`);
for (const s of SHOTS) {
  const dir = join(src, s.scene, "grey");
  if (!existsSync(join(dir, "plate.json"))) { console.log(s.scene, "isn't rendered yet"); continue; }
  const plate = JSON.parse(readFileSync(join(dir, "plate.json"), "utf8"));
  const data = await page.evaluate(async ({ plate, s }) => {
    const load = (u) => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => bad(new Error("missing " + u)); im.src = u; });
    const base = `/${s.scene}/grey/`;
    const [chroma, ...light] = await Promise.all([load(base + "chroma.png"), ...plate.layers.map((l) => load(base + l.file))]);
    const gl = document.createElement("canvas");
    const w = (gl.width = light[0].naturalWidth), h = (gl.height = light[0].naturalHeight);
    new window.Stage(gl, plate, light, chroma, true).draw({ lamps: plate.lamps.map(() => 1), moon: s.moon, beam: s.beam, reach: s.reach, t: 1.7 });
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.drawImage(gl, 0, 0);
    const line = (pts) => { x.beginPath(); pts.forEach(([u, v], i) => x[i ? "lineTo" : "moveTo"](u * w, v * h)); x.stroke(); };
    x.lineCap = "round"; x.lineJoin = "round";
    for (const [width, colour, blur] of [[w / 130, "rgba(255,170,70,.30)", w / 60], [w / 260, "rgba(255,222,165,.92)", 0]]) {
      x.lineWidth = width; x.strokeStyle = colour; x.shadowColor = "rgba(255,150,50,.8)"; x.shadowBlur = blur;
      plate.path.forEach(line);
    }
    x.shadowBlur = 0; x.lineWidth = w / 230; x.strokeStyle = "rgba(255,176,92,.85)"; x.setLineDash([w / 70, w / 75]);
    plate.rings.forEach(line);
    return c.toDataURL("image/png");
  }, { plate, s });
  const png = join(src, `${s.scene}.png`), to = join(out, s.file);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(png, Buffer.from(data.split(",")[1], "base64"));
  execFileSync("python3", ["-c", "import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB')\nim.save(sys.argv[2]+'.avif',quality=66,speed=3)\nim.save(sys.argv[2]+'.webp',quality=84,method=6)", png, to], { stdio: "inherit" });
  console.log(s.file, ...["avif", "webp"].map((x) => `${x} ${Math.round(readFileSync(`${to}.${x}`).length / 1024)} KB`));
}
await browser.close();
server.close();
