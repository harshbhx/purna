// Why a finger beside a palm pressed nothing on the pause: what the page itself is told of both.
import { chrome, glass, picture, say, screen, Tab, wait } from "./phone.mjs";
import { begin, search, until, where } from "./player.mjs";
chrome("/play", { fresh: true }); await wait(9000); const t = await Tab.open(); await until(t, (w) => w.stage === "intro"); await wait(3000);
await begin(t, { lesson: "skip" }); await search(t, { most: 2 });
await t.run(() => { window.__log = []; for (const k of ["touchstart", "touchend", "touchcancel", "click"]) addEventListener(k, (e) => window.__log.push(`${k}${e.changedTouches ? ` id${[...e.changedTouches].map((c) => `${c.identifier} r${Math.round(c.radiusX)} at ${Math.round(c.clientX)},${Math.round(c.clientY)} on ${c.target.id || c.target.tagName}`)} of ${e.touches.length}` : ` on ${e.target.closest("button")?.id || e.target.tagName}`}`), true); });
const s = screen(), log = () => t.run(() => window.__log.splice(0));
for (const [sel, y, x] of [["#play-resume", 0.9, 0.55], ["#play-finish", 0.93, 0.55], ["#play-finish", 0.9, 0.55], ["#play-finish", 0.75, 0.3]]) {
  if ((await where(t)).stage !== "task") break;
  if ((await where(t)).paused !== "true") { await t.tap("#play-pause"); await wait(1200); }
  const at = await t.where(sel); await log();
  await glass.send([{ id: 1, x: s.w * x, y: s.h * y, p: 95, major: 340, minor: 260 }]); await wait(900); await glass.tap(at.x, at.y, 110); await wait(900); const w = await where(t);
  say(`${sel}, palm at ${y}:`, w.stage, "paused", w.paused, await log()); await glass.send([{ id: 1, x: s.w * x, y: s.h * y, p: 0 }]); await wait(900); say("   palm lifted:", await log()); }
picture("palm"); process.exit(0);
