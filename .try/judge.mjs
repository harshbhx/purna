// A judge with 90 seconds and a laptop (1440 x 900, so 1440 x 789 of page).
import { BASE, device, felt, folder, open, press, round, tell, until, watch } from "./lib.mjs";
const b = await open(), c = await device(b, { w: 1440, h: 789, motion: true }), p = await c.newPage(), { shot } = folder("judge"); watch(p, "judge");
const scroll = async (n, name) => { for (let i = 1; i <= n; i++) { await p.evaluate(() => scrollBy({ top: innerHeight - 90, behavior: "instant" })); await p.waitForTimeout(900); await shot(p, `${name}-${i}`); } };
await p.goto(`${BASE}/`); await p.waitForTimeout(300); await shot(p, "home-at-once"); await p.waitForTimeout(2500); await shot(p, "home"); await tell(p, "home"); await scroll(10, "home");
await p.goto(`${BASE}/play`); await until(p, () => !!document.querySelector("canvas[data-drawn]")); await p.waitForTimeout(900); await shot(p, "play"); await tell(p, "play");
await round(p, { on: async (m) => { await shot(p, `r-${m}`); } }); await felt(p); await shot(p, "result"); await tell(p, "result"); await shot(p, "result-whole", true);
await p.goto(`${BASE}/results`); await p.waitForTimeout(1500); await shot(p, "results"); await scroll(3, "results");
await p.goto(`${BASE}/family#example`); await p.waitForTimeout(1800); await shot(p, "family-example"); await tell(p, "family example");
await b.close();
