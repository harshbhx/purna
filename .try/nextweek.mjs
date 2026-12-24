// Anjali starts two people last Thursday; Ramesh's family practises at home on three days, Savita's never does. Then it's today: what does her list tell her?
import { BASE, device, felt, folder, open, press, round, tell, until, watch } from "./lib.mjs";
const wide = process.argv.includes("--wide"), b = await open(), day = 86400e3, { shot, out } = folder(wide ? "nextweek-wide" : "nextweek"), size = wide ? { w: 1366, h: 650 } : { w: 390, h: 720 };
const at = async (p, ago) => { await p.clock.install({ time: Date.now() - ago * day }); await p.clock.resume(); };
const c = await device(b, size), p = await c.newPage(); watch(p, "anjali"); await at(p, 7); const keys = [];
await p.goto(`${BASE}/doctor`); await p.waitForTimeout(1000);
for (const [i, who] of ["Ramesh", "Savita"].entries()) {
  await press(p, p.getByRole("button", { name: "Start with someone new" }).first()); await p.locator("#new-name").fill(who); await press(p, "#new-agreed"); await press(p, p.getByRole("button", { name: "Play the first round" }));
  await until(p, () => location.pathname === "/play" && !!document.querySelector("canvas[data-drawn]")); await round(p, { side: i ? "all" : "R" }); await felt(p); await press(p, p.locator("#play-result a[href^='/doctor']").first()); await until(p, () => location.pathname === "/doctor"); await p.waitForTimeout(900);
  await press(p, "#keep-go"); await until(p, () => !!document.getElementById("hand-over-h")); keys.push(await p.evaluate(() => JSON.parse(localStorage.getItem("purna.clinic")).find((x) => x.theirs).theirs)); await press(p, "#hand-over-done"); await p.waitForTimeout(600); await p.goto(`${BASE}/doctor`); await p.waitForTimeout(900);
}
const state = await c.storageState(); await c.close();
// Ramesh's daughter scans the square on the same day, and they practise on three days.
let theirs; for (const [i, ago] of [7, 6, 4, 2].entries()) {
  const f = await device(b, { w: 360, h: 664, ...(theirs ? { state: theirs } : {}) }), q = await f.newPage(); watch(q, "family"); await at(q, ago - 0.1);
  if (!i) { await q.goto(`${BASE}/join#k=${keys[0]}`); await q.waitForTimeout(1500); await shot(q, "family-scans"); await tell(q, "family scans"); const go = q.locator("main button, main a").first(); console.log("first press there:", await go.textContent()); await press(q, go); await q.waitForTimeout(1500); await shot(q, "family-in"); await tell(q, "family in"); await shot(q, "family-in-whole", true); }
  else { await q.goto(`${BASE}/play`); await until(q, () => !!document.querySelector("canvas[data-drawn]")); await q.waitForTimeout(500); if (i === 1) { await shot(q, "family-first-day"); await tell(q, "family's first screen the next day"); }
    await round(q, { side: i === 1 ? "R" : "all" }); await felt(q, i === 2 ? "tired" : "fine"); await q.waitForTimeout(600); if (i === 1) { await shot(q, "family-after"); await tell(q, "after the first at home"); } const keep = q.locator("#save-open"); if (await keep.count()) { await press(q, keep); await q.waitForTimeout(500); } if (i === 1) { await q.locator("#save-go").scrollIntoViewIfNeeded(); await q.waitForTimeout(300); await shot(q, "family-save"); await tell(q, "keep it?"); } if (await q.locator("#save-name").count()) await q.locator("#save-name").fill("Ramesh"); if (i !== 3) await press(q, "#save-go"); else { console.log("the last one isn't saved"); } await until(q, () => !!document.getElementById("save-done") || !!document.querySelector("#save [role=status]"), null, 15000).catch(() => console.log("no word that it was kept")); if (i === 1) { await q.waitForTimeout(500); await shot(q, "family-kept"); } }
  theirs = await f.storageState(); await f.close();
}
const d = await device(b, { ...size, state }), r = await d.newPage(); watch(r, "next week");
await r.goto(`${BASE}/doctor`); await r.waitForTimeout(1800); await shot(r, "her-list"); await tell(r, "her list, a week later");
await r.getByText("Ramesh").first().click(); await r.waitForTimeout(1500); await shot(r, "ramesh-now"); await tell(r, "ramesh a week later"); await shot(r, "ramesh-now-whole", true);
await r.goto(`${BASE}/doctor`); await r.waitForTimeout(1200); await r.getByText("Savita").first().click(); await r.waitForTimeout(1500); await shot(r, "savita-now"); await tell(r, "savita a week later");
await b.close(); void out;
