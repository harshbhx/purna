// Anjali, occupational therapist, on her own phone (390) or the clinic's computer: two people before lunch, and her list afterwards.
import { BASE, device, felt, folder, open, press, round, tell, until, watch } from "./lib.mjs";
const wide = process.argv.includes("--wide"), b = await open(), c = await device(b, wide ? { w: 1366, h: 650 } : { w: 390, h: 720 }), p = await c.newPage(), { shot, out } = folder(wide ? "anjali-wide" : "anjali"); watch(p, "anjali");
let taps = 0; const go = async (sel) => { taps++; await press(p, sel); };
await p.goto(`${BASE}/for-therapists`); await p.waitForTimeout(1200); await shot(p, "for-therapists"); await tell(p, "for therapists");
await p.goto(`${BASE}/doctor`); await p.waitForTimeout(1500); await shot(p, "empty-list"); await tell(p, "empty list");
for (const [i, who] of ["Ramesh", "Savita"].entries()) {
  taps = 0;
  await go(p.getByRole("button", { name: "Start with someone new" })); await p.waitForTimeout(600); if (!i) { await shot(p, "ask"); await tell(p, "ask"); }
  await p.locator("#new-name").fill(who); taps++;
  if (i) await go(p.locator("#new-person label", { hasText: "Right" }));
  await go("#new-agreed"); if (!i) await shot(p, "ask-filled");
  await go(p.getByRole("button", { name: "Play the first round" }));
  await until(p, () => location.pathname === "/play" && !!document.querySelector("canvas[data-drawn]")); await p.waitForTimeout(700); if (!i) { await shot(p, "their-first-screen"); await tell(p, "their first screen"); }
  await round(p, { side: i ? "L" : "R" }); await felt(p); await p.waitForTimeout(700); if (!i) { await shot(p, "after-round"); await tell(p, "after the round"); await shot(p, "after-round-whole", true); }
  const back = p.locator("#play-result a[href^='/doctor']").first(); await go(back); await until(p, () => location.pathname === "/doctor"); await p.waitForTimeout(1300); if (!i) { await shot(p, "make-their-page"); await tell(p, "make their page"); }
  await go("#keep-go"); await until(p, () => !!document.getElementById("hand-over-h")); await p.waitForTimeout(900); await shot(p, `hand-over-${i + 1}`); if (!i) { await tell(p, "hand over"); await shot(p, "hand-over-whole", true); }
  await go("#hand-over-done"); await p.waitForTimeout(1200); await shot(p, `person-${i + 1}`); if (!i) { await tell(p, "person"); await shot(p, "person-1-whole", true); }
  await p.goto(`${BASE}/doctor`); await p.waitForTimeout(1200); await shot(p, `list-${i + 1}`);
  console.log(`${who}: ${taps} taps and the round's own`);
}
await tell(p, "her list of two");
await c.storageState({ path: `${out}/state.json` });
await p.goto(`${BASE}/doctor#demo`); await p.waitForTimeout(1800); await shot(p, "example"); await tell(p, "example"); await shot(p, "example-whole", true);
await b.close();
