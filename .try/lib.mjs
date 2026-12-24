// What the walks share: a phone or a laptop in real Chrome, pictures, playing a round by the page's own hit test, and the words in view.
import { mkdirSync } from "node:fs";
import { chromium } from "../family/node_modules/@playwright/test/index.mjs";
export const BASE = process.env.BASE ?? "http://localhost:8799", OUT = process.env.OUT ?? "/tmp/out";
const UA = { android: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Mobile Safari/537.36" };
export const open = () => chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
/** One person's own device. `w` under 700 is a phone. */
export async function device(b, { w = 360, h = w < 700 ? 664 : 768, dark = false, locale = "en-IN", state, motion = false, block = true, touch = w < 700, perms } = {}) {
  const phone = w < 700;
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: touch, locale, timezoneId: "Asia/Kolkata", colorScheme: dark ? "dark" : "light", reducedMotion: motion ? "no-preference" : "reduce", serviceWorkers: block ? "block" : "allow", ...(phone ? { userAgent: UA.android } : {}), ...(state ? { storageState: state } : {}), ...(perms ? { permissions: perms } : {}) });
  c.setDefaultTimeout(20000);
  return c;
}
export function folder(name) {
  const out = `${OUT}/${name}`; mkdirSync(out, { recursive: true }); let n = 0;
  return { out, shot: async (p, what, full = false) => { const f = `${out}/${String(++n).padStart(2, "0")}-${what}.jpg`; await p.screenshot({ path: f, type: "jpeg", quality: 78, fullPage: full }); const s = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); console.log(`[${name}] ${String(n).padStart(2, "0")}-${what} ${s > 1 ? `SPILLS SIDEWAYS by ${s}` : ""} ${new URL(p.url()).pathname}`); return f; } };
}
export function watch(p, who = "") {
  p.on("pageerror", (e) => console.log(who, "PAGE ERROR", e.message.slice(0, 300)));
  p.on("console", (m) => { if (m.type() === "error") console.log(who, "CONSOLE", m.text().slice(0, 240)); });
}
export const until = async (p, f, arg, most = 60000) => { const t = Date.now(); for (;;) { try { const v = await p.evaluate(f, arg); if (v) return v; } catch { /* between two pages */ } if (Date.now() - t > most) throw new Error(`waited too long for ${f}`); await p.waitForTimeout(60); } };
const phoneOf = (p) => p.viewportSize().width < 700 || p.context()._options?.hasTouch;
export const press = async (p, sel) => { const l = typeof sel === "string" ? p.locator(sel).first() : sel; await l.scrollIntoViewIfNeeded(); await (phoneOf(p) ? l.tap() : l.click()); };
/** The things on the table and where they stand on the screen, by the page's own hit test. */
export const table = (p) => p.evaluate(() => {
  const host = document.querySelector("#play-table canvas")?.parentElement; if (!host) return null;
  let f = host[Object.keys(host).find((x) => x.startsWith("__reactFiber"))]; while (f && !(f.memoizedProps?.items && "onFail" in f.memoizedProps)) f = f.return;
  const q = f.memoizedProps, find = q.find?.current, at = new Map(); if (!find) return null;
  for (let y = 4; y < innerHeight; y += 8) for (let x = 4; x < innerWidth; x += 8) { const it = find(x, y); if (it && document.elementFromPoint(x, y)?.tagName === "CANVAS") { const s = at.get(it.id) ?? { x: 0, y: 0, n: 0 }; s.x += x; s.y += y; s.n++; at.set(it.id, s); } }
  return { cx: q.cx, items: q.items.map((it) => { const s = at.get(it.id); return { id: it.id, whole: it.kind === "whole", side: it.x > 0 ? "R" : "L", tx: it.x, lit: q.lit.has(it.id), ...(s ? { x: s.x / s.n, y: s.y / s.n, n: s.n } : {}) }; }) };
});
export const stage = (p) => p.evaluate(() => document.querySelector("[data-stage]")?.dataset.stage ?? "");
export const tapAt = (p, x, y) => (phoneOf(p) ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
/** Plays from the first screen to the question. `side`: "R" finds only what's on the right, "all" everything. `on`: called at moments. */
export async function round(p, { side = "all", on = async () => {}, start = "#play-start", most = 90000 } = {}) {
  if (start) { await until(p, () => !!document.querySelector("canvas[data-drawn]")); await p.waitForTimeout(300); await press(p, start); }
  await p.waitForTimeout(900);
  await until(p, () => ["practice", "task"].includes(document.querySelector("[data-stage]")?.dataset.stage));
  if ((await stage(p)) === "practice") {
    await until(p, () => !!document.querySelector("canvas[data-drawn]")); await p.waitForTimeout(600); await on("lesson");
    const it = (await table(p)).items.find((x) => x.whole && x.x); await tapAt(p, it.x, it.y); await p.waitForTimeout(500); await on("lesson-done");
    await until(p, () => document.querySelector("[data-stage]")?.dataset.stage === "task");
  }
  await p.waitForTimeout(900); await on("round");
  for (let k = 0; k < 9 && (await stage(p)) === "task"; k++) {
    for (const i of ((await table(p))?.items ?? []).filter((x) => x.whole && !x.lit && x.x && x.n > 5 && (side === "all" || x.side === side))) { if ((await stage(p)) !== "task") break; await tapAt(p, i.x, i.y); await p.waitForTimeout(260); }
    if (side !== "all") break;
    const left = (await table(p))?.items.filter((x) => x.whole && !x.lit); if (!left?.length) break;
    await press(p, left[0].side === "L" ? "#look-left" : "#look-right").catch(() => {}); await p.waitForTimeout(500);
  }
  if ((await stage(p)) === "task") {
    await on("found-some"); let bell = false, light = false; const t = Date.now();
    while (Date.now() - t < most && (await stage(p)) === "task" && !(await p.locator("#play-enough").count())) {
      const s = await p.evaluate(() => document.getElementById("play-says")?.textContent ?? "");
      if (!bell && /bell/i.test(s)) { bell = true; await on("bell"); } else if (!light && /light/i.test(s)) { light = true; await on("light"); }
      await p.waitForTimeout(150);
    }
    if ((await stage(p)) === "task") { await p.waitForTimeout(400); await on("enough"); await press(p, "#play-enough"); }
  }
  await until(p, () => !!document.getElementById("feel-h")); await p.waitForTimeout(400); await on("feel");
}
export async function felt(p, how = "fine") { await press(p, `#comfort-${how}`); if (how === "dizzy") return; await until(p, () => !!document.getElementById("result-h")); await p.waitForTimeout(1500); }
/** What the eye can read just now, in the order it stands on the screen, and what can be pressed. */
export const reads = (p) => p.evaluate(() => {
  const hidden = (e) => { for (; e && e !== document.documentElement; e = e.parentElement) { const s = getComputedStyle(e); if (s.clipPath !== "none" || (s.position === "absolute" && e.getBoundingClientRect().width <= 1)) return true; } return false; };
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 4 && r.top < innerHeight - 6 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !hidden(e); };
  const said = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) { const e = t.parentElement, s = t.data.trim(); if (!s || e.closest("script, style, noscript, title") || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || hidden(e)) continue; const r = document.createRange(); r.selectNodeContents(t); if ([...r.getClientRects()].some((q) => q.width > 2 && q.bottom > 2 && q.top < innerHeight - 6 && q.right > 0 && q.left < innerWidth)) said.push(s); }
  const go = [...document.querySelectorAll("a, button, summary, input, label:has(input)")].filter(seen).map((e) => { const r = e.getBoundingClientRect(); return `${(e.textContent.trim() || e.getAttribute("aria-label") || e.id).slice(0, 40)} @${Math.round(r.left)}-${Math.round(r.right)},${Math.round(r.top)}`; });
  return { said: said.join(" | "), words: said.join(" ").split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length, go, screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(1) };
});
export const tell = async (p, name) => { const x = await reads(p); console.log(`   ${name}: ${x.words} words in view, page ${x.screens} screens\n      words: ${x.said.slice(0, 900)}\n      press: ${x.go.join(" / ").slice(0, 900)}`); return x; };
