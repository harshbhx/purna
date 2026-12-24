// For every screen: which places on the table can be pressed, and what covers the others, in a round, and once Done stands there.
import { launch, open, say, keep, wait, OUT } from "./lib.mjs";
import { SCREENS } from "./screens.mjs";
const b = await launch(), out = {};
const mask = (page) => page.evaluate(() => {
  const step = 4, rows = [], names = [""], cv = document.querySelector("#play-table canvas");
  for (let y = 2; y < innerHeight; y += step) { let row = ""; for (let x = 2; x < innerWidth; x += step) { const e = document.elementFromPoint(x, y); let n = ""; if (e !== cv) { const h = e?.closest("[id]"); n = (e?.id || (h ? h.id + ">" + e.tagName : e?.tagName) || "?"); } let i = names.indexOf(n); if (i < 0) { names.push(n); i = names.length - 1; } row += String.fromCharCode(48 + i); } rows.push(row); }
  return { step, names, rows, w: innerWidth, h: innerHeight };
});
let n = 0; const part = Number(process.env.PART ?? 0), of = Number(process.env.OF ?? 1);
for (const side of ["L"]) for (const large of [false, true]) for (const [name, w, h, touch] of SCREENS) {
  if (n++ % of !== part) continue;
  const key = `${name}-${side}${large ? "-large" : ""}`;
  try {
    const { page, problems, close } = await open(b, { w, h, touch, calm: true, clock: true, settings: { side, large, level: "easy" }, path: "/play?seed=7" });
    await page.locator("#play-start").click();
    await page.waitForSelector("[data-stage=task]");
    await page.waitForFunction(() => !!window.__scene, null, { timeout: 20000 });
    await page.clock.runFor(600);
    const words = await mask(page);
    const boxes = () => page.evaluate(() => Object.fromEntries(["play-says", "play-pause", "look-left", "look-right", "play-enough", "play-keys"].map((id) => { const e = document.getElementById(id), i = id === "play-says" ? e?.firstElementChild : e, r = i?.getBoundingClientRect(); return [id, r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null]; })));
    const first = await boxes();
    if (side === "L") await page.screenshot({ path: `${OUT}/${key}-start.jpg`, type: "jpeg", quality: 60 });
    await page.clock.runFor(31000);
    const more = await mask(page), done = await boxes();
    if (side === "L") await page.screenshot({ path: `${OUT}/${key}-done.jpg`, type: "jpeg", quality: 60 });
    out[key] = { w, h, touch, side, large, start: words, done: more, first, last: done, problems };
    say(key, JSON.stringify(first), JSON.stringify(done), "covers:", more.names.slice(1).join(" "), problems.join(" | "));
    keep(`masks-${part}.json`, out);
    await close();
  } catch (e) { say(key, "FAILED", String(e).slice(0, 300)); }
}
await b.close();
