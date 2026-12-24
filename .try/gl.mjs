// The drawing: lost in the middle, never there, slow; and ten rounds in a row, does the memory come back?
import { launch, open, say, state, places, wait } from "./lib.mjs";
const b = await launch("chrome", ["--js-flags=--expose-gc", "--enable-precise-memory-info"]), only = process.argv[2], cases = [];
const it = (name, f) => { if (!only || name.includes(only)) cases.push([name, f]); };
const lose = (page) => page.evaluate(() => { const c = document.querySelector("#play-table canvas"); c?.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(); return !!c; });
const count = `(() => { window.__gls = []; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { const c = g.call(this, k, ...a); if (c && /webgl/.test(k) && !window.__gls.includes(c)) window.__gls.push(c); return c; }; })()`;
const lightOne = async (page) => { await page.locator("#play-table").focus(); for (let i = 0; i < 12; i++) { const n = (await state(page)).lit; await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await wait(60); if ((await state(page)).lit > n) return true; } return false; };
it("lost in the middle of a round", async () => {
  for (const when of ["round", "paused", "intro", "result", "over"]) {
    const p = await open(b, { settings: { level: "easy", aloud: false }, path: "/play?seed=7" }), { page } = p;
    if (when !== "intro") { await page.locator("#play-start").click(); await page.waitForSelector("[data-stage=task]"); await wait(1500); await lightOne(page); await lightOne(page); }
    if (when === "paused") await page.locator("#play-pause").click();
    if (when === "result" || when === "over") { await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); if (when === "result") { await page.waitForSelector("#feel-h"); await wait(700); await page.locator("#comfort-fine").click(); await page.waitForSelector("#play-result"); await wait(2500); } }
    const had = await lose(page); await wait(900);
    const s = await state(page), view = await page.locator("#play-table").getAttribute("data-view").catch(() => null);
    const items = await page.locator("#play-table [role=button]").count(), black = await page.locator("#play-table canvas").count();
    let on = "";
    if (when === "round") { on = `another lit: ${await lightOne(page)}`; await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); await page.waitForSelector("#feel-h"); on += ", and to its end"; }
    if (when === "intro") { await page.locator("#play-start").click(); await page.waitForSelector("[data-stage=task]"); on = `begins, view ${await page.locator("#play-table").getAttribute("data-view")}`; }
    say(`  ${when}: had one ${had}, now ${view}, ${items} things, canvas ${black}, lit ${s.lit}, stage ${s.stage}, focus ${s.focus}; ${on}`, p.problems.join("|"));
    await p.close();
  }
});
it("never there: no WebGL2, or without float targets", async () => {
  for (const how of ["none", "nofloat", "shader"]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    await ctx.addInitScript((how) => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { if (how === "none" && /webgl/.test(k)) return null; const c = g.call(this, k, ...a); if (how === "nofloat" && c && /webgl/.test(k)) c.getExtension = () => null; if (how === "shader" && c && /webgl/.test(k)) { const o = c.getShaderParameter.bind(c); c.getShaderParameter = (s, p) => (p === c.COMPILE_STATUS ? false : o(s, p)); } return c; }; }, how);
    const p = await open(b, { context: ctx, settings: { level: "easy", aloud: false } }), { page } = p;
    await wait(1200); await page.locator("#play-start").click(); await page.waitForSelector("[data-stage=task]"); await wait(800);
    say(`  ${how}: view ${await page.locator("#play-table").getAttribute("data-view")}, ${await page.locator("#play-table [role=button]").count()} things`, p.problems.join("|"));
    await ctx.close();
  }
});
it("eight pictures a second: a round by touch", async () => {
  const p = await open(b, { settings: { level: "easy", aloud: false }, path: "/play?seed=7", slow: 110 }), { page } = p;
  await page.locator("#play-start").click(); await page.waitForSelector("[data-stage=task]"); await wait(2500);
  const wrong = []; let n = 0;
  for (let k = 0; k < 4; k++) { for (const q of (await places(page)).filter((x) => x.kind === "whole" && x.in && x.free && !x.lit)) { const now = (await places(page)).find((x) => x.id === q.id); if (!now.in || !now.free) continue; await page.touchscreen.tap(now.x, now.y); await wait(250); n++; const e = await page.evaluate(() => window.__engine.current.litIds("near")); if (!e.includes(q.id)) wrong.push(q.id); } if ((await state(page)).stage !== "task") break; await page.locator(k < 2 ? "#look-left" : "#look-right").click().catch(() => {}); await wait(700); }
  say(`  ${n} pressed, not lit ${JSON.stringify(wrong)}`, JSON.stringify(await state(page)), p.problems.join("|"));
  await p.close();
});
it("ten rounds in a row on the live table", async () => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block", reducedMotion: "reduce" }); await ctx.addInitScript(count);
  const p = await open(b, { context: ctx, settings: { level: "easy", aloud: false } }), { page } = p, cdp = await ctx.newCDPSession(page), rows = [];
  for (let r = 0; r < 14; r++) {
    if (r === 0) await page.locator("#play-start").click();
    await page.waitForSelector("[data-stage=task]"); await wait(700);
    for (let i = 0; i < 3; i++) await lightOne(page);
    await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); await page.waitForSelector("#feel-h"); await wait(600);
    await page.locator("#comfort-fine").click(); await wait(400);
    if ((await state(page)).stage === "result") { await wait(500); await page.locator("#play-again").click(); }
    await cdp.send("HeapProfiler.collectGarbage"); const h = await cdp.send("Runtime.getHeapUsage"), d = await cdp.send("Memory.getDOMCounters"), g = await page.evaluate(() => [window.__gls.length, window.__gls.filter((c) => !c.isContextLost()).length, document.querySelectorAll("canvas").length]);
    rows.push(`${r + 1}: ${(h.usedSize / 1e6).toFixed(1)} MB, nodes ${d.nodes}, listeners ${d.jsEventListeners}, contexts ${g[0]} made ${g[1]} alive, canvases ${g[2]}`);
  }
  say("  " + rows.join("\n    "), p.problems.slice(0, 5).join("|"));
  await ctx.close();
});
for (const [name, f] of cases) { say("# " + name); try { await f(); } catch (e) { say("  FAILED", String(e).slice(0, 500)); } }
await b.close();
