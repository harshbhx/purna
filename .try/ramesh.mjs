// Ramesh, 72: the phone is handed to him with a round open. Right hand, misses the left. He presses what he sees.
import { BASE, device, folder, open, press, reads, round, stage, table, tapAt, tell, until, watch } from "./lib.mjs";
const b = await open(), c = await device(b, { w: 360, h: 664, motion: true }), p = await c.newPage(), { shot } = folder("ramesh"); watch(p, "ramesh");
await p.goto(`${BASE}/play`); await until(p, () => !!document.querySelector("canvas[data-drawn]")); await p.waitForTimeout(900); await shot(p, "first"); await tell(p, "first");
await round(p, { side: "R", on: async (m) => { await shot(p, m); await tell(p, m); } });
await press(p, "#comfort-tired"); await until(p, () => !!document.getElementById("result-h")); await p.waitForTimeout(1500); await shot(p, "tired"); await tell(p, "after tired"); await shot(p, "tired-whole", true);
// Once more, dizzy this time.
await p.goto(`${BASE}/play`); await until(p, () => !!document.querySelector("canvas[data-drawn]")); await p.waitForTimeout(700); await shot(p, "again-first"); await tell(p, "again");
await round(p, { side: "R" }); await press(p, "#comfort-dizzy"); await p.waitForTimeout(1200); await shot(p, "dizzy"); await tell(p, "dizzy"); await shot(p, "dizzy-whole", true);
// He presses Pause, and doesn't know why.
await p.goto(`${BASE}/play`); await until(p, () => !!document.querySelector("canvas[data-drawn]")); await press(p, "#play-start"); await until(p, () => document.querySelector("[data-stage]")?.dataset.stage === "task"); await p.waitForTimeout(1500);
await press(p, "#play-pause"); await p.waitForTimeout(700); await shot(p, "paused"); await tell(p, "paused");
await press(p, "#play-resume"); await p.waitForTimeout(500);
// He presses a broken one, and the empty cloth.
const t = await table(p), bad = t.items.find((x) => !x.whole && x.x); if (bad) { await tapAt(p, bad.x, bad.y); await p.waitForTimeout(350); await shot(p, "pressed-broken"); await tell(p, "pressed a broken one"); }
// He looks to the right again and again, to the end.
for (let i = 0; i < 8; i++) { await p.locator("#look-right").tap({ force: true }).catch(() => {}); await p.waitForTimeout(300); } await p.waitForTimeout(600); await shot(p, "far-right"); await tell(p, "far right");
await b.close();
