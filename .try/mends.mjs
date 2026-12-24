// What was mended, looked at again.
import { BASE, device, felt, folder, open, press, round, tell, until, watch } from "./lib.mjs";
const b = await open(), { shot, out } = folder("mends");
const hits = (p) => p.evaluate(() => { const g = [...document.querySelectorAll("[role=group]")].find((x) => x.querySelector("svg") && /of/.test(x.textContent)); if (!g) return "no flower"; const petals = [...g.querySelectorAll("path")]; return [...g.querySelectorAll(".display")].map((d) => { const r = document.createRange(); r.selectNodeContents(d); const q = r.getBoundingClientRect(); let on = 0, all = 0; for (let y = q.top + 4; y < q.bottom - 4; y += 2) for (let x = q.left; x < q.right; x += 2) { all++; for (const e of petals) { const m = e.getScreenCTM()?.inverse(); if (m && e.isPointInFill?.(new DOMPoint(x, y).matrixTransform(m))) { on++; break; } } } return `${d.textContent}: ${on} of ${all} points on a petal`; }).join("; "); });
for (const w of [320, 360, 390, 412]) {
  const c = await device(b, { w, h: w < 360 ? 568 : 664 }), p = await c.newPage(); watch(p, String(w));
  await p.goto(`${BASE}/play`); await round(p); await felt(p); console.log(w, "round's own page:", await hits(p));
  await press(p, "#save-open"); await p.locator("#save-name").fill("Papa"); await press(p, "#save-go"); await until(p, () => !!document.getElementById("save-done")); await p.waitForTimeout(500);
  await press(p, "#play-result a[href^='/family']"); await until(p, () => location.pathname === "/family" && !!document.getElementById("tab-h")); await p.waitForTimeout(900);
  await p.locator("#latest").scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, 200)); await p.waitForTimeout(300); await shot(p, `latest-${w}`); console.log(w, "family's page:", await hits(p));
  await press(p, "#see-latest"); await p.waitForTimeout(1500); await shot(p, `open-round-${w}`); console.log(w, "open round:", await p.evaluate(() => { const g = document.querySelector("[role=dialog] [role=group]"); return g ? "there" : "none"; }));
  await c.close();
}
for (const [w, h] of [[360, 664], [1366, 650]]) {
  const c = await device(b, { w, h }), p = await c.newPage(); watch(p, String(w));
  await p.goto(`${BASE}/play`); await round(p, { side: "R" }); await press(p, "#comfort-dizzy"); await p.waitForTimeout(1000); await shot(p, `dizzy-${w}`); await c.close();
}
const c = await device(b, { w: 390, h: 720 }), p = await c.newPage(); watch(p, "anjali");
await p.goto(`${BASE}/doctor`); await p.waitForTimeout(1200); await press(p, p.getByRole("button", { name: "Start with someone new" })); await p.locator("#new-name").fill("Ramesh"); await press(p, "#new-agreed"); await press(p, p.getByRole("button", { name: "Play the first round" }));
await until(p, () => location.pathname === "/play" && !!document.querySelector("canvas[data-drawn]")); await p.waitForTimeout(700); await shot(p, "whose-first-screen"); await round(p, { side: "R" }); await felt(p);
await press(p, p.locator("#play-result a[href^='/doctor']").first()); await until(p, () => location.pathname === "/doctor"); await p.waitForTimeout(900); await press(p, "#keep-go"); await until(p, () => !!document.getElementById("hand-over-h")); await p.waitForTimeout(500);
await press(p, "#hand-over-done"); await p.waitForTimeout(900); await shot(p, "handed-over"); console.log("focus:", await p.evaluate(() => document.activeElement.id)); await press(p, "#show-again"); await p.waitForTimeout(600); await shot(p, "shown-again"); console.log("focus:", await p.evaluate(() => document.activeElement.id));
await b.close(); void out;
