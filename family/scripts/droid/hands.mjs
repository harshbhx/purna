// Hands as they are: a long press, one that slides, a palm on the lower edge, two fingers that pull apart, a drag down.
import { back, chrome, front, glass, link, picture, say, screen, shell, Tab, title, wait } from "./phone.mjs";
import { begin, lamps, search, touch, until, where } from "./player.mjs";
const mark = (t) => t.run(() => { window.__same = 1; window.__clicks = []; addEventListener("click", (e) => window.__clicks.push(e.target.closest("button,a,label,input")?.id || e.target.tagName), true); });
const same = (t) => t.run(() => window.__same === 1).catch(() => "gone");
const clicks = (t) => t.run(() => window.__clicks.splice(0));
const zoom = (t) => t.run(() => ({ scale: +visualViewport.scale.toFixed(2), x: Math.round(visualViewport.offsetLeft), y: Math.round(visualViewport.offsetTop) }));
const fresh = async (path = "/play") => { link(path); await wait(3500); const t = await Tab.open(); await until(t, (w) => w.stage === "intro"); await wait(1500); await mark(t); return t; };
const dot = await (async () => { chrome("/play", { fresh: true }); await wait(9000); const t = await Tab.open(); const d = await t.run(() => devicePixelRatio); t.close(); return d; })();

title("Start, pressed for longer and longer");
for (const ms of [120, 350, 450, 600, 900, 1500]) { const t = await fresh(); const at = await t.where("#play-start"); await glass.tap(at.x, at.y, ms); await wait(1200); const w = await where(t); say(`held ${ms} ms: stage ${w.stage}, clicks`, await clicks(t)); if (ms === 900) picture("held-900"); t.close(); }

title("Start, with a finger that slides (in the page's own points)");
for (const px of [6, 12, 18, 26, 40]) { const t = await fresh(); const at = await t.where("#play-start"); await glass.slide(at.x, at.y, at.x + px * dot, at.y + px * 0.3 * dot, 160); await wait(1200); const w = await where(t); say(`slid ${px} px: stage ${w.stage}, scrolled to ${w.y}, clicks`, await clicks(t)); t.close(); }

title("Start, with a palm resting on the lower edge");
{ const t = await fresh(), at = await t.where("#play-start"), s = screen(); await glass.send([{ id: 1, x: s.w * 0.7, y: s.h * 0.86, p: 90, major: 260, minor: 200 }]); await wait(500); await glass.tap(at.x, at.y, 110, 0); await wait(300); await glass.send([{ id: 1, x: s.w * 0.7, y: s.h * 0.86, p: 0 }]); await wait(1200); say("with a palm down: stage", (await where(t)).stage, "clicks", await clicks(t)); t.close(); }

title("In a round: the arrow, Pause, and a lamp, pressed long, sliding, and with a palm down");
{ const t = await fresh(); say(await begin(t, { lesson: "skip" }));
  const yaw = async () => (await where(t)).yaw, arrow = await t.where("#look-left"), s = screen();
  let y = await yaw(); await glass.tap(arrow.x, arrow.y, 700); await wait(500); say("arrow held 700 ms: view", y, "->", await yaw(), "clicks", await clicks(t));
  y = await yaw(); await glass.slide(arrow.x - 10 * dot, arrow.y, arrow.x + 10 * dot, arrow.y, 180); await wait(500); say("arrow slid 20 px:", y, "->", await yaw(), "clicks", await clicks(t));
  y = await yaw(); await glass.slide(arrow.x, arrow.y - 9 * dot, arrow.x, arrow.y + 9 * dot, 180); await wait(500); say("arrow slid 18 px down:", y, "->", await yaw(), "clicks", await clicks(t));
  y = await yaw(); await glass.send([{ id: 1, x: s.w * 0.6, y: s.h * 0.8, p: 90, major: 260, minor: 200 }]); await wait(400); await glass.tap(arrow.x, arrow.y, 100, 0); await wait(500); await glass.send([{ id: 1, x: s.w * 0.6, y: s.h * 0.8, p: 0 }]); say("arrow with a palm on the table:", y, "->", await yaw(), "clicks", await clicks(t));
  const l = (await t.run(lamps)).find((l) => l.kind === "whole" && !l.lit); if (l) { const at = await t.at(l.x, l.y), was = (await where(t)).lit; await glass.tap(at.x, at.y, 1200); await wait(600); say("a lamp held 1.2 s: lit", was, "->", (await where(t)).lit); }
  const p = await t.where("#play-pause"); await glass.tap(p.x, p.y, 800); await wait(600); say("Pause held 800 ms: paused", (await where(t)).paused, "clicks", await clicks(t)); picture("pause-held");
  t.close(); }

title("A drag down: on the table, on the words, on the pause, on the question");
{ let t = await fresh(); await begin(t, { lesson: "skip" }); await search(t, { most: 2 }); await mark(t); const s = screen();
  const drag = async (what, x, y) => { await glass.slide(x, y, x + 6, y + s.h * 0.42, 420, 0, 250); await wait(2500); const ok = await same(t); say(`dragged down on ${what}: the page is ${ok === true ? "the same" : "NEW"}`, ok === true ? await where(t) : ok); if (ok !== true) { picture(`new-after-${what.replace(/\W+/g, "-")}`); t.close(); t = await Tab.open(); await wait(2500); await t.see("after"); await until(t, (w) => w.stage === "intro"); await begin(t, { lesson: "skip" }); await search(t, { most: 2 }); await mark(t); } };
  const f = await t.frame();
  await drag("the table", s.w * 0.5, f.y + 260 * dot);
  await drag("the top edge of the table", s.w * 0.4, f.y + 12 * dot);
  { const a = await t.where("#play-pause"); await drag("the Pause button", a.x, a.y); }
  await t.tap("#play-pause"); await wait(900); say("paused", (await where(t)).paused);
  await drag("the pause", s.w * 0.5, f.y + 90 * dot);
  if ((await where(t)).paused !== "true") { await t.tap("#play-pause"); await wait(700); }
  await t.tap("#play-finish"); await until(t, (w) => w.stage === "feel"); await wait(900);
  await drag("the question", s.w * 0.5, f.y + 40 * dot);
  await t.see("then"); t.close(); }

title("Two fingers that pull apart, then a round");
{ const t = await fresh(), s = screen();
  const pinch = async (cx, cy, from, to, ms = 400) => { const n = 20; for (let i = 0; i <= n; i++) { const d = (from + ((to - from) * i) / n) / 2; await glass.send([{ id: 0, x: cx - d, y: cy - d * 0.4 }, { id: 1, x: cx + d, y: cy + d * 0.4 }]); await wait(ms / n); } await glass.send([{ id: 0, x: cx, y: cy, p: 0 }, { id: 1, x: cx, y: cy, p: 0 }]); await wait(500); };
  await pinch(s.w / 2, s.h * 0.45, 160, s.w * 0.8); say("on the first screen:", await zoom(t)); picture("zoomed-first");
  await t.tap("#play-start"); await wait(1500); say("after Start:", await where(t), await zoom(t)); picture("zoomed-start");
  if ((await where(t)).stage === "practice") { const sk = await t.where("#play-skip"); say("Skip is at", sk); if (sk) await glass.tap(sk.x, sk.y); await wait(1200); }
  say("in the round:", await where(t), await zoom(t)); picture("zoomed-round");
  await pinch(s.w / 2, s.h * 0.5, s.w * 0.8, 120); say("pinched back together on the table:", await zoom(t)); picture("pinched-back");
  await pinch(s.w / 2, s.h * 0.5, s.w * 0.8, 120); say("once more:", await zoom(t));
  back(); await wait(1200); say("Back:", await where(t), await zoom(t)); picture("zoomed-pause");
  await pinch(s.w / 2, s.h * 0.5, s.w * 0.8, 120); say("pinched together on the pause:", await zoom(t));
  t.close(); }
say("in front", front()); process.exit(0);
