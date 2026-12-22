// The still pictures behind the live table: the table half lit (shown first on the home page) and fully lit (the foot of
// every public page), drawn by the same light mixer the page uses, so the still and the live table match exactly.
//   node scripts/hero/stills.mjs            (after prepare.py; needs a Chromium: CHROME=/path/to/chrome)
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pub = join(root, "web", "public"), code = join(root, "web", "src", "components", "site", "lamp-table");
const { outputFiles } = await build({
  stdin: { contents: `import { Stage } from "./stage"; window.Stage = Stage;`, resolveDir: code, loader: "ts" },
  bundle: true, format: "iife", write: false,
});
const types = { ".webp": "image/webp", ".avif": "image/avif", ".html": "text/html", ".js": "text/javascript" };
const server = createServer((q, r) => {
  const p = new URL(q.url, "http://x").pathname;
  if (p === "/") { r.setHeader("content-type", types[".html"]); return r.end("<!doctype html><script src=/stage.js></script>"); }
  if (p === "/stage.js") { r.setHeader("content-type", types[".js"]); return r.end(outputFiles[0].text); }
  const f = join(pub, p);
  if (!existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader("content-type", types[p.slice(p.lastIndexOf("."))] ?? "application/octet-stream");
  r.end(readFileSync(f));
}).listen(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--enable-unsafe-swiftshader", "--no-sandbox"] });
const page = await browser.newPage();
page.on("pageerror", (e) => { console.error(e.message); process.exitCode = 1; });
await page.goto(url);
for (const id of ["wide", "tall"]) {
  const plate = JSON.parse(readFileSync(join(code, `${id}.json`), "utf8"));
  const dir = join(pub, "media", "table", id);
  if (!existsSync(join(dir, "moon.avif"))) { console.log(id, "has no pictures yet"); continue; }
  for (const [name, lamps] of [["half", plate.lamps.map((l) => (l.side === "R" ? 1 : 0))], ["whole", plate.lamps.map(() => 1)]]) {
    const data = await page.evaluate(async ({ id, plate, lamps }) => {
      const load = (src) => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => bad(new Error("missing " + src)); im.src = src; });
      const dir = `/media/table/${id}/`;
      const [chroma, ...light] = await Promise.all([load(dir + "chroma.avif"), ...plate.layers.map((l) => load(`${dir}${l.name}.avif`))]);
      const c = document.createElement("canvas");
      c.width = light[0].naturalWidth; c.height = light[0].naturalHeight;
      const s = new window.Stage(c, plate, light, chroma, true);
      s.draw({ lamps, moon: 1, beam: 0, reach: 0, t: 1.2 });
      return c.toDataURL("image/png");
    }, { id, plate, lamps });
    const png = join(dir, `${name}.png`);
    writeFileSync(png, Buffer.from(data.split(",")[1], "base64"));
    execFileSync("python3", ["-c", "import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB')\nim.save(sys.argv[2],quality=int(sys.argv[4]),speed=3)\nim.save(sys.argv[3],quality=int(sys.argv[5]),method=6)", png, join(dir, `${name}.avif`), join(dir, `${name}.webp`), "62", "80"], { stdio: "inherit" });
    if (process.env.KEEP_PNG !== "1") rmSync(png);
    console.log(id, name, ...["avif", "webp"].map((x) => `${x} ${Math.round(readFileSync(join(dir, `${name}.${x}`)).length / 1024)} KB`));
  }
}
await browser.close();
server.close();
