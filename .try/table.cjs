// The same table in every engine: the dice are fixed, so what one engine leaves out is missing beside another's picture.
// table.cjs <engine> with GLARGS (flags for the graphics), EXE (another browser file), TAG (its folder).
const fs = require("fs"), path = require("path"), V = process.env.PWV, KIND = process.argv[2], OUT = process.env.OUTDIR, SITE = process.env.SITE;
const pw = require(V ? "/pw/" + V + "/node_modules/playwright-core" : process.env.PWPATH), sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
(async () => {
  const o = {}; if (KIND === "chrome") o.channel = "chrome"; if (process.env.EXE) o.executablePath = process.env.EXE;
  if (KIND !== "firefox" && KIND !== "webkit") o.args = ["--force-prefers-reduced-motion", "--ignore-gpu-blocklist"].concat((process.env.GLARGS || "").split(" ").filter(Boolean));
  const b = await pw[KIND === "chrome" ? "chromium" : KIND].launch(o), dir = path.join(OUT, process.env.TAG || KIND + b.version().split(".")[0]); fs.mkdirSync(dir, { recursive: true });
  for (const [size, w, h] of [["phone", 390, 780], ["laptop", 1366, 768]]) for (const seed of [1, 2, 3]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage();
    await p.addInitScript((n) => { let s = n * 7919; Math.random = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; if (!localStorage.getItem("purna.settings")) localStorage.setItem("purna.settings", JSON.stringify({ practice: false })); }, seed);
    try {
      await p.goto(SITE + "/play", { waitUntil: "load" }); await p.waitForSelector("#play-table canvas", { timeout: 20000 }); await sleep(1500);
      if (seed === 1 && size === "phone") console.log(process.env.TAG || KIND, b.version(), await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"); if (!g) return "no webgl2"; const e = g.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); }));
      await p.click("#play-start"); await p.waitForSelector("[data-stage=task]"); await sleep(2600);
      await p.screenshot({ path: path.join(dir, "table-" + size + "-" + seed + ".jpg"), type: "jpeg", quality: 82 });
    } catch (e) { console.log(process.env.TAG || KIND, size, seed, "STUCK", String(e.message).split("\n")[0]); }
    await c.close();
  }
  await b.close();
})().catch((e) => { console.log(process.env.TAG || KIND, "STOPPED", String(e.message).split("\n").slice(0, 3).join(" ").slice(0, 300)); });
