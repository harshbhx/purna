// A press, and what lies under the same finger a moment later: 60, 200 and 400 ms after it. A hand that shakes presses that too.
import { launch, open, say, keep } from "./lib.mjs";
const b = await launch(), SC = [[390, 844], [360, 640], [320, 568], [280, 653], [844, 390], [568, 320], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [320, 256]], part = Number(process.env.PART ?? 0), of = Number(process.env.OF ?? 1);
const found = {};
let n = 0;
for (const who of ["new", "known"]) for (const [w, h] of SC) {
  if (n++ % of !== part) continue;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1100, isMobile: w < 1100, serviceWorkers: "block", reducedMotion: "reduce" });
  if (who === "known") { await ctx.addInitScript(() => localStorage.setItem("purna.familyKey", "K".repeat(43))); await ctx.route("**/api/v1/me", (r) => r.fulfill({ json: { patient: { name: "Nani" }, sessions: [], notes: [], shares: [], plan: null, noticed: [] } })); }
  const { page } = await open(b, { context: ctx, own: { frame: 50 }, settings: { level: "easy", view: "drawing", practice: true, aloud: false } });
  const run = (ms) => page.evaluate((ms) => window.__run(ms), ms);
  /** Presses it at its middle, and looks at what's there afterwards. */
  const press = async (sel, name = sel) => {
    const r = await page.evaluate(async (sel) => {
      const el = document.querySelector(sel); if (!el) return null;
      el.scrollIntoView({ block: "nearest" });
      const q = el.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, first = document.elementFromPoint(x, y);
      if (!first || !(el.contains(first) || first.contains(el))) return { covered: first?.id || first?.tagName };
      el.click();
      const seen = [], what = () => { const e = document.elementFromPoint(x, y)?.closest("a, button, label, input, summary, [role=button], canvas"); return e && e !== el ? (e.id || e.getAttribute("aria-label") || e.textContent.trim().slice(0, 30) || e.tagName) : e === el ? "(itself)" : ""; };
      for (const ms of [60, 140, 200]) { await window.__run(ms); seen.push(what()); }
      return { seen };
    }, sel);
    if (!r) { say(`${who} ${w}x${h}: no ${sel}`); return; }
    const hit = r.covered ? `COVERED by ${r.covered}` : r.seen.some((s) => s && s !== "(itself)") ? r.seen.join(" | ") : "";
    if (hit) (found[`${name} -> ${hit}`] ??= []).push(`${w}x${h} ${who}`);
    await run(700);
  };
  const lamps = (k) => page.evaluate(async (k) => { for (let i = 0; i < k; i++) { [...document.querySelectorAll("#play-table [role=button]")].find((e) => e.getAttribute("aria-label") === "Whole")?.dispatchEvent(new MouseEvent("click", { bubbles: true })); await window.__run(500); } }, k);
  await press("#play-start", "Start"); await press("#play-skip", "Skip");
  await run(1200); await lamps(2);
  await press("#play-pause", "Pause"); await press("#play-resume", "Go on"); await press("#play-pause", "Pause"); await press("#play-finish", "Finish"); await run(600);
  await press("#comfort-dizzy", "Dizzy"); await press("#feel-slip", "That was a slip"); await press("#comfort-dizzy", "Dizzy"); await press("#play-see", "See, after dizzy");
  await page.reload(); await run(1500);
  for (const c of ["fine", "tired"]) {
    await press("#play-start", "Start"); await run(3000); if (await page.locator("#play-skip").count()) await press("#play-skip", "Skip"); await lamps(2);
    await page.evaluate(() => document.querySelector("#play-pause").click()); await run(600); await page.evaluate(() => document.querySelector("#play-finish").click()); await run(1000);
    await press(`#comfort-${c}`, c);
    if (c === "fine") {
      await press("#play-again", "Another round"); await run(1500); await lamps(2);
      await page.evaluate(() => document.querySelector("#play-pause").click()); await run(600); await page.evaluate(() => document.querySelector("#play-finish").click()); await run(1000);
      await press("#comfort-fine", "Fine, on to the next"); await run(1500); await lamps(2);
      await page.evaluate(() => document.querySelector("#play-pause").click()); await run(600); await page.evaluate(() => document.querySelector("#play-finish").click()); await run(1000);
      await press("#feel-enough", "Enough for today");
    }
    await page.evaluate(() => sessionStorage.clear()); await page.reload(); await run(1500);
  }
  await ctx.close();
}
for (const [k, v] of Object.entries(found).sort()) say(`${k}   [${v.length}] ${v.slice(0, 8).join(", ")}`);
await b.close();
