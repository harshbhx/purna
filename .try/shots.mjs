// Pictures of a page with a lot on it: node shots.mjs <out folder> <keys.json> <what,...> [--phone] [--dark] [--w 1440] [--port 8884] [--lang hi]
import { chromium } from "../family/node_modules/@playwright/test/index.mjs";
import { mkdirSync, readFileSync } from "node:fs";
const a = process.argv.slice(2), [out, keys, which] = a, has = (k) => a.includes(k), val = (k, d) => (has(k) ? a[a.indexOf(k) + 1] : d);
const phone = has("--phone"), w = Number(val("--w", phone ? 390 : 1440)), h = Number(val("--h", phone ? 844 : 900)), base = `http://localhost:${val("--port", 8799)}`, { familyKey, token } = JSON.parse(readFileSync(keys, "utf8")), lang = val("--lang", "");
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, reducedMotion: "reduce", colorScheme: has("--dark") ? "dark" : "light", locale: "en-IN", timezoneId: "Asia/Kolkata", serviceWorkers: "block" });
await c.addInitScript(([k, l]) => { if (!localStorage.getItem("purna.familyKey")) localStorage.setItem("purna.familyKey", k); if (l) localStorage.setItem("purna.lang", l); }, [familyKey, lang]);
const p = await c.newPage(); p.setDefaultTimeout(60000);
p.on("pageerror", (e) => console.log("PAGE ERROR", e.message.slice(0, 300))); p.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 200)); });
const tag = `${phone ? "phone" : "laptop"}${has("--dark") ? "-dark" : ""}${lang ? `-${lang}` : ""}`;
const whole = async (name, most = 5) => {
  const tall = await p.evaluate(() => document.documentElement.scrollHeight), spill = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (spill > 1) console.log("SPILLS SIDEWAYS by", spill, "px on", name);
  const cut = phone ? 1900 : 1800; let i = 1; for (let y = 0; y < tall && i <= most; y += cut) { const f = `${out}/${name}-${tag}-${i++}.jpg`; await p.screenshot({ path: f, type: "jpeg", quality: 80, fullPage: true, clip: { x: 0, y, width: w, height: Math.min(cut, tall - y) } }); console.log(f); } console.log(name, "is", tall, "px tall,", (tall / h).toFixed(1), "screens");
};
const sel = async (name, s) => { const f = `${out}/${name}-${tag}.jpg`; await p.locator(s).first().screenshot({ path: f, type: "jpeg", quality: 84 }); console.log(f); };
for (const what of which.split(",")) {
  const [page, more] = what.split(":");
  if (page === "today") { await p.goto(`${base}/family${lang ? `?lang=${lang}` : ""}`); await p.locator("#week-line").waitFor(); await p.waitForTimeout(900); await whole("today", more ? Number(more) : 3); }
  if (page === "rounds") { await p.goto(`${base}/family${lang ? `?lang=${lang}` : ""}#rounds`); await p.reload(); await p.locator("#garden").waitFor(); await p.waitForTimeout(1200); await whole("rounds", more ? Number(more) : 5); }
  if (page === "doctor") { await p.goto(`${base}/doctor#t=${token}`); await p.locator("#answer").waitFor(); await p.waitForTimeout(1500); await whole("doctor", more ? Number(more) : 9); }
  if (page === "sel") { const [name, s, go] = more.split("|"); if (go) { await p.goto(`${base}${go}`); await p.reload(); await p.waitForTimeout(1500); } await sel(name, s); }
}
await b.close();
