// Odd presses, by real touches and a real mouse in real time: two fingers, a palm, a drag off, twice in a moment, fifty in two seconds.
import { launch, open, say, state, places, wait, record, OUT } from "./lib.mjs";
const b = await launch(), only = process.argv[2], cases = [];
const it = (name, f) => { if (!only || name.includes(only)) cases.push([name, f]); };
const set = { level: "easy", side: "L", aloud: false };
async function round(o = {}) {
  const p = await open(b, { path: "/play?seed=7", ...o, settings: { ...set, ...o.settings } });
  p.cdp = await p.ctx.newCDPSession(p.page);
  p.touch = (type, pts) => p.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y, id = 0, r = 6]) => ({ x, y, id, radiusX: r, radiusY: r })) });
  p.tap = async (x, y, ms = 40) => { await p.touch("touchStart", [[x, y]]); await wait(ms); await p.touch("touchEnd", []); };
  p.start = async () => { await p.page.locator("#play-start").click(); await p.page.waitForSelector("[data-stage=task]"); await p.page.waitForFunction(() => !!window.__scene && document.querySelector("#play-table canvas")?.dataset.drawn !== undefined, null, { timeout: 30000 }); await wait(900); };
  return p;
}
const ev = (page) => page.evaluate(() => window.__engine.current.report("x", "x").near.events.map((e) => `${e.t}:${e.id}${e.r[0]}`));
const lit = (page) => page.evaluate(() => window.__engine.current.litIds("near"));
const free = async (page, kind = "whole") => (await places(page)).filter((q) => q.kind === kind && q.in && q.free && !q.lit && q.get === q.id);

it("each whole one in view, its middle, by a real touch", async () => {
  for (const [w, h] of [[390, 844], [280, 653], [844, 390], [1280, 720], [320, 256], [768, 1024]]) {
    const p = await round({ w, h, settings: { theme: w === 280 ? "apples" : w === 844 ? "cups" : "lamps" } }), t = w < 900 && h > 300;
    await p.start();
    const wrong = [], n0 = await free(p.page);
    for (const q of n0) { const now = (await places(p.page)).find((x) => x.id === q.id); if (t) await p.tap(now.x, now.y); else await p.page.mouse.click(now.x, now.y); await wait(120); if (!(await lit(p.page)).includes(q.id)) wrong.push(q.id); }
    say(`  ${w}x${h}: ${n0.length} pressed, not lit: ${JSON.stringify(wrong)}`, p.problems.join("|"));
    await p.close();
  }
});
it("two fingers at once on two lamps, and a palm beside a finger", async () => {
  const p = await round(); await p.start();
  const [a, c, d] = await free(p.page);
  await p.touch("touchStart", [[a.x, a.y, 0], [c.x, c.y, 1]]); await wait(60); await p.touch("touchEnd", []); await wait(200);
  say("  two at once:", JSON.stringify([a.id, c.id]), "lit", JSON.stringify(await lit(p.page)));
  if (d) { await p.touch("touchStart", [[60, 800, 0, 40], [100, 815, 1, 30]]); await wait(120); await p.touch("touchStart", [[60, 800, 0, 40], [100, 815, 1, 30], [d.x, d.y, 2]]); await wait(60); await p.touch("touchEnd", [[60, 800, 0, 40], [100, 815, 1, 30]]); await wait(100); say("  finger beside a palm:", d.id, "lit", JSON.stringify(await lit(p.page))); await p.touch("touchEnd", []); }
  say("  ", JSON.stringify(await state(p.page)), p.problems.join("|"));
  await p.close();
});
it("Go on, pressed twice by a hand that shakes: what's under it?", async () => {
  for (const gap of [120, 250, 400]) for (const [w, h] of [[390, 844], [844, 390], [1280, 720]]) {
    let hit = 0, n = 0; const what = [];
    for (const seed of [7, 11, 23, 42]) {
      const p = await round({ w, h, path: `/play?seed=${seed}`, settings: { level: "dense" } }); await p.start();
      await p.page.locator("#play-pause").click(); await wait(700);
      const r = await p.page.locator("#play-resume").boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (w < 900) { await p.tap(x, y); await wait(gap); await p.tap(x, y); } else { await p.page.mouse.click(x, y); await wait(gap); await p.page.mouse.click(x, y); }
      await wait(300); n++; const e = await ev(p.page); if (e.length) { hit++; what.push(...e); }
      await p.close();
    }
    say(`  ${w}x${h}, ${gap} ms apart: in ${hit} of ${n} rounds something was pressed`, what.join(" "));
  }
});
it("Start, pressed twice: does the lesson answer itself?", async () => {
  for (const gap of [120, 250, 400]) for (const [w, h] of [[390, 844], [360, 640], [844, 390], [1280, 720], [768, 1024]]) {
    let yes = 0, no = 0; const n = 5;
    for (let k = 0; k < n; k++) {
      const p = await round({ w, h, settings: { practice: true } });
      const r = await p.page.locator("#play-start").boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (w < 900) { await p.tap(x, y); await wait(gap); await p.tap(x, y); } else { await p.page.mouse.click(x, y); await wait(gap); await p.page.mouse.click(x, y); }
      await wait(500); const s = await state(p.page); if (/^That|Yes/i.test(s.says) && !/broken/i.test(s.says)) yes++; else if (/broken/i.test(s.says)) no++;
      if (k === 0) say("   ", s.stage, s.says, s.lit);
      await p.close();
    }
    say(`  ${w}x${h}, ${gap} ms apart: ${yes} of ${n} lessons were answered right by it, ${no} wrong`);
  }
});
it("fifty presses in two seconds, anywhere", async () => {
  for (const [w, h] of [[390, 844], [1280, 720]]) {
    const p = await round({ w, h, settings: { level: "dense" } }); await p.start();
    const t = Date.now(); let n = 0;
    while (Date.now() - t < 2500 && n < 50) { const x = 10 + Math.random() * (w - 20), y = 90 + Math.random() * (h - 220); if (w < 900) await p.tap(x, y, 5); else await p.page.mouse.click(x, y); n++; }
    await wait(300);
    say(`  ${w}x${h}: ${n} in ${Date.now() - t} ms:`, JSON.stringify(await ev(p.page)), JSON.stringify(await state(p.page)), p.problems.join("|"));
    await p.close();
  }
});
it("one lamp pressed twice by a hand that shakes", async () => {
  const p = await round(); await p.start();
  const [a, c] = await free(p.page), [k] = await free(p.page, "chipped");
  await p.tap(a.x, a.y, 30); await wait(120); await p.tap(a.x + 3, a.y + 2, 30); await wait(400);
  if (k) { await p.tap(k.x, k.y, 30); await wait(120); await p.tap(k.x - 3, k.y + 2, 30); await wait(300); }
  await p.page.locator("#play-pause").click(); await p.page.locator("#play-finish").click(); await p.page.waitForSelector("#feel-h"); await wait(600); await p.page.locator("#comfort-fine").click(); await p.page.waitForSelector("#play-numbers"); await p.page.locator("#play-numbers summary").click();
  say("  the numbers say:", (await p.page.locator("#play-measures").innerText()).replace(/\n/g, " ").slice(0, 400));
  await p.close();
});
it("down on a lamp, and then: Pause, the bell, the page hidden, the round over", async () => {
  const p = await round(); await p.start();
  let [a] = await free(p.page);
  await p.touch("touchStart", [[a.x, a.y]]); await p.page.keyboard.press("p"); await wait(100); await p.touch("touchEnd", []); await wait(200);
  say("  down, Pause by key, up:", JSON.stringify(await state(p.page)), JSON.stringify(await ev(p.page)));
  await p.page.locator("#play-resume").click(); await wait(300);
  [a] = await free(p.page);
  await p.touch("touchStart", [[a.x, a.y]]); await p.page.evaluate(() => window.__hide()); await wait(300); await p.page.evaluate(() => window.__show()); await wait(200); await p.touch("touchEnd", []); await wait(300);
  say("  down, hidden, back, up:", JSON.stringify(await state(p.page)), JSON.stringify(await ev(p.page)));
  if (await p.page.locator("#play-resume").count()) await p.page.locator("#play-resume").click(); await wait(500);
  const [c] = await free(p.page); await p.tap(c.x, c.y); await wait(300);
  say("  and the next press:", JSON.stringify(await ev(p.page)), p.problems.join("|"));
  await p.close();
});
it("a mouse: held down and dragged off the screen, the right button, the wheel, a double click", async () => {
  const p = await round({ w: 1280, h: 720 }); await p.start(); const { page } = p;
  let [a, c] = await free(page);
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 200, a.y, { steps: 5 }); await page.mouse.move(-20, -20, { steps: 3 }); await page.mouse.up(); await wait(400);
  say("  dragged off:", JSON.stringify(await ev(page)), "yaw", await page.locator("#play-table").getAttribute("data-yaw"));
  await page.mouse.move(600, 400); await wait(200); const yaw = await page.locator("#play-table").getAttribute("data-yaw"); await page.mouse.move(300, 400, { steps: 4 }); await wait(200);
  say("  does it still drag without the button?", yaw, await page.locator("#play-table").getAttribute("data-yaw"));
  [a, c] = await free(page);
  await page.mouse.click(a.x, a.y, { button: "right" }); await wait(200); await page.keyboard.press("Escape"); await wait(200); say("  right button:", JSON.stringify(await ev(page)), (await state(page)).paused);
  if ((await state(page)).paused === "true") await page.locator("#play-resume").click(); await wait(300);
  [a, c] = await free(page); await page.mouse.dblclick(a.x, a.y); await wait(300); say("  double click:", JSON.stringify(await ev(page)));
  await page.mouse.move(640, 400); await page.mouse.wheel(0, 500); await page.mouse.wheel(300, 0); await wait(300); say("  wheel: scrolled", await page.evaluate(() => [scrollX, scrollY]), "yaw", await page.locator("#play-table").getAttribute("data-yaw"));
  await p.close();
});
it("turned and resized in the middle: the picture and the press agree", async () => {
  const p = await round(); await p.start(); const { page } = p, bad = [];
  for (const [w, h] of [[844, 390], [390, 844], [390, 500], [1024, 768], [320, 256], [717, 717], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await wait(900);
    const box = await page.evaluate(() => { const c = document.querySelector("#play-table canvas"), r = c.getBoundingClientRect(); return [c.width / c.height, r.width / r.height]; });
    const q = (await places(page)).filter((x) => x.in && x.free); const off = q.filter((x) => x.get !== x.id).map((x) => x.id);
    if (Math.abs(box[0] - box[1]) > 0.02 || off.length) bad.push(`${w}x${h} canvas ${box.map((v) => v.toFixed(3))} off ${off}`);
  }
  say("  ", bad.length ? bad.join("; ") : "all agree", p.problems.join("|"));
  await p.close();
});
for (const [name, f] of cases) { say("# " + name); try { await f(); } catch (e) { say("  FAILED", String(e).slice(0, 500)); } }
await b.close();
