// Somebody who plays a round with their fingers on the phone's glass. Where each lamp stands is asked of the page itself, the way it
// finds out for itself what a finger is on; the presses are real ones.
import { glass, say, shell, Tab, wait } from "./phone.mjs";

/** Run in the page: every lamp that can be pressed now, and where its middle is (CSS pixels). */
export function lamps() {
  const cv = document.querySelector("#play-table canvas");
  if (!cv) return [...document.querySelectorAll("#play-table [role=button]")].map((e, id) => { const b = e.getBoundingClientRect(), s = e.getAttribute("aria-label") ?? ""; return { id, kind: /whole/i.test(s) ? "whole" : "chipped", lit: /lit|found/i.test(s), x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width / 2, says: s }; }).filter((i) => i.x > 0 && i.x < innerWidth);
  const key = Object.keys(cv).find((k) => k.startsWith("__reactFiber$"));
  let f = cv[key];
  while (f && !(f.memoizedProps?.find && f.memoizedProps?.items)) f = f.return;
  if (!f) return [];
  const p = f.memoizedProps, find = p.find.current, b = cv.getBoundingClientRect(), got = new Map(), step = Math.max(4, Math.round(b.width / 90));
  if (!find) return [];
  for (let y = b.top + step / 2; y < b.bottom; y += step) for (let x = b.left + step / 2; x < b.right; x += step) { const it = find(x, y); if (it) { const g = got.get(it.id) ?? { it, n: 0, x: 0, y: 0, l: 1e9, r: -1e9 }; g.n++; g.x += x; g.y += y; g.l = Math.min(g.l, x); g.r = Math.max(g.r, x); got.set(it.id, g); } }
  return [...got.values()].map(({ it, n, x, y, l, r }) => ({ id: it.id, kind: it.kind, side: it.side, lit: p.lit.has(it.id), x: x / n, y: y / n, r: (r - l) / 2, n })).filter((i) => { const e = document.elementFromPoint(i.x, i.y); return e === cv; });
}

/** Where the page is: which screen, how many are lit, what's said, and whether it's paused. */
export const where = (t) => t.run(() => { const q = (s) => document.querySelector(s), T = q("#play-table"); return { stage: q("[data-stage]")?.dataset.stage, lit: Number(T?.dataset.lit ?? 0), items: Number(T?.dataset.items ?? 0), yaw: T?.dataset.yaw, view: T?.dataset.view, paused: T?.dataset.paused, says: q("#play-says")?.innerText.trim() ?? "", now: q("#play-result")?.dataset.now, history: history.length, depth: history.state?.purna, y: Math.round(scrollY) }; });
export async function until(t, what, ms = 20000) { const end = Date.now() + ms; let w; do { try { w = await where(t); if (what(w)) return w; } catch { /* not there yet */ } await wait(250); } while (Date.now() < end); say("waited in vain:", w ?? "no page"); return null; }

/** A finger on one lamp. */
export async function touch(t, it, how = "tap") { const at = await t.at(it.x, it.y); if (how === "roll") await glass.roll(at.x, at.y); else await glass.tap(at.x, at.y, 70 + Math.random() * 60); }

/** From the first screen into a round: Start, and the lesson if it comes. */
export async function begin(t, { lesson = "do" } = {}) {
  await t.tap("#play-start");
  await wait(900);
  let w = await until(t, (w) => w.stage === "practice" || w.stage === "task");
  if (w?.stage === "practice") {
    if (lesson === "skip") await t.tap("#play-skip");
    else { let whole; for (let i = 0; i < 20 && !whole; i++) { whole = (await t.run(lamps)).find((l) => l.kind === "whole"); if (!whole) await wait(400); } if (whole) await touch(t, whole); else say("no whole one in the lesson"); }
    w = await until(t, (w) => w.stage === "task");
  }
  await wait(700);
  return w;
}

/** Looks for so many whole ones (all of them, if not said), and presses each once. Gives back how many are lit. */
export async function search(t, { most = Infinity, broken = 0, how = "tap", quick = 250 } = {}) {
  let left = most, wrong = broken;
  for (let turn = 0, way = "left", ends = 0; turn < 40 && left > 0; turn++) {
    const w = await where(t);
    if (w.stage !== "task" || w.paused === "true") return w;
    const all = await t.run(lamps);
    for (const l of all.filter((l) => l.kind === "whole" && !l.lit)) {
      if (left <= 0) break;
      const was = (await where(t)).lit;
      await touch(t, l, how);
      await wait(quick);
      const is = await where(t);
      if (is.stage !== "task") return is;
      if (is.lit === was) { await wait(400); const again = await where(t); if (again.lit === was) say(`pressed ${l.id} (${l.side}) at ${Math.round(l.x)},${Math.round(l.y)} r${Math.round(l.r)}: nothing lit`, again); }
      left--;
    }
    if (wrong > 0) { const c = all.find((l) => l.kind !== "whole"); if (c) { await touch(t, c); wrong--; await wait(200); } }
    if (left <= 0) break;
    const at = await t.run((s) => document.querySelector(s)?.getAttribute("aria-disabled"), `#look-${way}`);
    if (at === "true") { way = way === "left" ? "right" : "left"; if (++ends > 2) break; }
    await t.tap(`#look-${way}`);
    await wait(500);
  }
  return where(t);
}

/** Ends the round from its pause, and answers how it felt. */
export async function finish(t, felt = "fine") {
  if ((await where(t)).stage === "task") { if ((await where(t)).paused !== "true") await t.tap("#play-pause"); await wait(700); await t.tap("#play-finish"); }
  await until(t, (w) => w.stage === "feel");
  await wait(700);
  if (felt) { await t.tap(felt === "enough" ? "#feel-enough" : `#comfort-${felt}`); await wait(900); }
  return where(t);
}

export const pids = (re = /com\.android\.chrome/) => shell("ps -A -o PID,RSS,NAME").split("\n").filter((l) => re.test(l)).map((l) => l.trim().split(/\s+/)).map(([pid, rss, name]) => ({ pid, mb: Math.round(+rss / 1024), name }));
export { Tab };
