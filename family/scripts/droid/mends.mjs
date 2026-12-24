// The mends, on a real Chrome for Android with real touches: every kind of press once, sixty odd ones that must each count once, a scroll
// that must stay a scroll, a drag down in a round, a page two fingers have made larger, a round after Android has closed the browser, TalkBack.
import { back, chrome, front, glass, link, nodes, picture, say, screen, shell, Tab, title, wait } from "./phone.mjs";
import { begin, finish, lamps, search, until, where } from "./player.mjs";
const mark = (t) => t.run(() => { window.__same = 1; window.__clicks = []; addEventListener("click", (e) => window.__clicks.push(e.target.closest("button,a,label,input,summary")?.id || e.target.closest("label")?.innerText || e.target.tagName)); });
const clicks = (t) => t.run(() => window.__clicks.splice(0)), same = (t) => t.run(() => window.__same === 1).catch(() => false);
const zoom = (t) => t.run(() => +visualViewport.scale.toFixed(2)), stage = async (t) => (await where(t)).stage;
const comes = async (t, was) => { for (let i = 0; i < 14; i++) { await wait(200); const s = await stage(t); if (s !== was) return s; } return was; };
const fresh = async (path = "/play") => { link(path); await wait(3500); const t = await Tab.open(); if (path.startsWith("/play")) await until(t, (w) => w.stage === "intro"); await wait(1500); await mark(t); return t; };
chrome("/play", { fresh: true }); await wait(9000);
let t = await Tab.open(); const dot = await t.run(() => devicePixelRatio); t.close();
const s = screen(), ok = (yes) => (yes ? "ok" : "NOT RIGHT");
const hold = (at, ms) => glass.tap(at.x, at.y, ms), slip = (at, dx, dy, ms = 170) => glass.slide(at.x, at.y, at.x + dx * dot, at.y + dy * dot, ms);

title("Start, in every way");
for (const [name, act, want] of [["held 700 ms", (a) => hold(a, 700)], ["held 3 s", (a) => hold(a, 3000)], ["slid 12 across", (a) => slip(a, 12, 2)], ["slid 18 across", (a) => slip(a, 18, 3)], ["slid 14 down", (a) => slip(a, 2, 14)], ["a scroll that begins on it", (a) => slip(a, 0, -160, 260), "intro"], ["a flick up", (a) => slip(a, 3, -70, 70), "intro"]]) {
  t = await fresh(); const at = await t.where("#play-start"); await act(at); const now = await comes(t, "intro"); say(ok(now === (want ?? "practice")), `${name}: ${now}, clicks`, await clicks(t), "scrolled", await t.run(() => Math.round(scrollY))); t.close(); }

title("A side, by its word, held; then a round with every answer held");
t = await fresh(); { const at = await t.run(() => { const e = [...document.querySelectorAll("#play-side label")].pop(), b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }).then((p) => t.at(p.x, p.y)); await hold(at, 800); await wait(500); const side = await t.run(() => document.querySelector("#play-side input:checked").value); say(ok(side === "R"), "Right, held 800 ms:", side, await clicks(t), "words picked out:", await t.run(() => String(getSelection()))); }
await begin(t, { lesson: "skip" }); await search(t, { most: 3 }); await clicks(t);
const press = async (sel, ms) => { const at = await t.where(sel); if (!at) { say(ok(false), "not there:", sel); return; } await hold(at, ms); await wait(1100); };
await press("#play-pause", 900); say(ok((await where(t)).paused === "true"), "Pause held:", (await where(t)).paused, await clicks(t));
await press("#play-resume", 900); say(ok((await where(t)).paused === "false"), "Go on held:", (await where(t)).paused, await clicks(t));

title("Sixty odd presses on the arrows");
{ let wrong = 0, all = 0; await clicks(t);
  for (let i = 0; i < 60; i++) { const sel = i % 2 ? "#look-left" : "#look-right", a = await t.where(sel); if (!a) { say("no arrow:", await where(t)); if ((await where(t)).paused === "true") await t.tap("#play-resume"); break; }
    const ms = [70, 120, 260, 320, 420, 480, 560, 700, 1000, 1400][i % 10], px = (i * 7) % 19, up = i % 3 ? 1 : -1, x = a.x - (px * dot) / 2, y = a.y;
    if (px < 3) await glass.tap(a.x, a.y, ms); else { const n = 8; for (let k = 0; k <= n; k++) { await glass.send([{ id: 0, x: x + (px * dot * k) / n, y: y + (up * px * 0.4 * dot * k) / n }]); await wait(ms / n); } await glass.send([{ id: 0, x: x + px * dot, y: y + up * px * 0.4 * dot, p: 0 }]); }
    await wait(420); const c = await clicks(t); all++; if (c.length !== 1) { wrong++; say(`press ${i}: ${ms} ms, ${px} points:`, c); } }
  say(ok(!wrong && all === 60), `${all} presses, ${wrong} that didn't count exactly once`, await where(t)); }

title("A drag down from Pause, and two fingers");
if ((await where(t)).stage !== "task") { t.close(); t = await fresh(); await begin(t, { lesson: "skip" }); await search(t, { most: 2 }); }
{ const a = await t.where("#play-pause"); if (a) { await glass.slide(a.x, a.y, a.x + 6, a.y + s.h * 0.42, 420, 0, 250); await wait(2500); say(ok((await same(t)) === true), "the page after a drag down from Pause is", (await same(t)) ? "the same" : "NEW", await where(t).catch(() => "")); } }
const pinch = async (cx, cy, from, to, ms = 400) => { const n = 20; for (let i = 0; i <= n; i++) { const d = (from + ((to - from) * i) / n) / 2; await glass.send([{ id: 0, x: cx - d, y: cy - d * 0.4 }, { id: 1, x: cx + d, y: cy + d * 0.4 }]); await wait(ms / n); } await glass.send([{ id: 0, x: cx, y: cy, p: 0 }]); await glass.send([{ id: 1, x: cx, y: cy, p: 0 }]); await wait(600); };
await pinch(s.w / 2, s.h * 0.55, 160, s.w * 0.8); say(ok((await zoom(t)) === 1), "two fingers in a round: the page is", await zoom(t), "times as large"); t.close();
t = await fresh(); await pinch(s.w / 2, s.h * 0.72, 160, s.w * 0.8); let z = await zoom(t);
if (z < 1.1) { await t.ask("Emulation.setPageScaleFactor", { pageScaleFactor: 2.6 }); await wait(500); z = await zoom(t); say("(larger by its own tool)"); }
say("on the first screen:", z); picture("large"); await t.run(() => document.querySelector("#play-start").click()); await wait(1500); if ((await stage(t)) === "practice") { await t.run(() => document.querySelector("#play-skip")?.click()); await wait(900); }
say(ok(z > 1.1 && (await zoom(t)) === 1), "in the round:", await zoom(t), await where(t)); picture("own-size"); t.close();
process.exit(0);
