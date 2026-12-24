// Meena, 41, a mid-price Android in a hospital corridor: the link from her brother, a round by herself, Save, her page, the invite.
import { BASE, device, felt, folder, open, press, round, tell, until, watch } from "./lib.mjs";
const b = await open(), c = await device(b, { w: 360, h: 664, motion: true }), p = await c.newPage(), { shot, out } = folder("meena"); watch(p, "meena");
await p.goto(`${BASE}/`); await p.waitForTimeout(2500); await shot(p, "link-opens"); await tell(p, "home");
for (let i = 1; i <= 7; i++) { await p.evaluate(() => scrollBy({ top: innerHeight - 70, behavior: "instant" })); await p.waitForTimeout(900); await shot(p, `home-scroll-${i}`); }
await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await p.waitForTimeout(300);
await press(p, "#start"); await until(p, () => location.pathname === "/play" && !!document.querySelector("canvas[data-drawn]")); await p.waitForTimeout(900);
await shot(p, "play-first"); await tell(p, "play first screen");
await p.evaluate(() => scrollBy({ top: innerHeight - 70, behavior: "instant" })); await p.waitForTimeout(400); await shot(p, "play-below"); await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
const t0 = Date.now();
await round(p, { on: async (m) => { await shot(p, `r-${m}`); await tell(p, m); } }); console.log("round took", Math.round((Date.now() - t0) / 1000), "s");
await felt(p); await shot(p, "result"); await tell(p, "result"); await shot(p, "result-whole", true);
await press(p, "#save-open"); await p.waitForTimeout(700); await shot(p, "save-card"); await tell(p, "save card");
await p.locator("#save-name").fill("Papa"); await press(p, "#save-go"); await until(p, () => !!document.getElementById("save-done")); await p.waitForTimeout(900); await shot(p, "saved"); await tell(p, "saved"); await shot(p, "saved-whole", true);
await press(p, "#play-result a[href^='/family']"); await until(p, () => location.pathname === "/family" && !!document.getElementById("tab-h")); await p.waitForTimeout(1300);
await shot(p, "family-today"); await tell(p, "family today"); await shot(p, "family-today-whole", true);
for (const tab of ["Rounds", "Therapist", "Family"]) { await press(p, p.locator("nav:visible").getByRole("link", { name: new RegExp(`^${tab}`) })); await p.waitForTimeout(900); await shot(p, `family-${tab.toLowerCase()}`); await tell(p, tab); await shot(p, `family-${tab.toLowerCase()}-whole`, true); }
await c.storageState({ path: `${out}/state.json` });
await b.close();
