// What both looks share: the engine of this image, and a page that tells what went wrong on it. Plain old JavaScript, because
// the images bring the Node of their days.
const fs = require("fs"), path = require("path");
const V = process.env.PWV, KIND = process.argv[2], OUT = process.env.OUTDIR || "/out", SITE = process.env.SITE || "http://localhost:8799";
const pw = require(V ? "/pw/" + V + "/node_modules/playwright-core" : process.env.PWPATH);
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function start() {
  const o = KIND === "chromium" ? { args: ["--force-prefers-reduced-motion", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"].concat(Number(V.split(".")[1]) < 33 ? ["--use-gl=swiftshader"] : []) } : KIND === "firefox" ? { firefoxUserPrefs: { "ui.prefersReducedMotion": 1, "webgl.force-enabled": true } } : {};
  if (KIND === "chrome") { o.channel = "chrome"; o.args = ["--force-prefers-reduced-motion", "--enable-unsafe-swiftshader"]; }
  const b = await pw[KIND === "chrome" ? "chromium" : KIND].launch(o), v = b.version();
  const name = { chromium: "cr", firefox: "ff", webkit: "wk", chrome: "now" }[KIND] + v.split(".").slice(0, KIND === "webkit" ? 2 : 1).join(".");
  const dir = path.join(OUT, name); fs.mkdirSync(dir, { recursive: true });
  return { b, v, name, dir };
}
/** A page of a phone or of the laptop on a clinic's desk, and everything it complains about. */
async function open(b, phone, dark) {
  const o = { viewport: phone ? { width: 390, height: 780 } : { width: 1366, height: 768 }, deviceScaleFactor: 1, colorScheme: dark ? "dark" : "light", locale: "en-GB" };
  if (phone && KIND !== "firefox") { o.isMobile = true; o.hasTouch = true; }
  let c; try { c = await b.newContext(Object.assign({ reducedMotion: "reduce", serviceWorkers: "block" }, o)); } catch (e) { c = await b.newContext(o); }
  const p = await c.newPage(), said = [];
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => said.push("ERROR " + String(e.message || e).slice(0, 260)));
  p.on("console", (m) => { if (m.type() === "error" || /WebGL: INVALID/.test(m.text())) said.push("console " + m.text().slice(0, 260)); });
  p.on("requestfailed", (r) => { const f = r.failure(); if (r.url().indexOf(SITE) === 0 && !/abort|cancel|NS_BINDING/i.test(f ? f.errorText : "")) said.push("failed " + r.url().slice(SITE.length, 200) + " " + (f ? f.errorText : "")); });
  return { c, p, said };
}
module.exports = { fs, path, KIND, OUT, SITE, sleep, start, open };
