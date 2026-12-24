// With the masks: for dealt tables, can every whole one be pressed from somewhere along the table, in a round and once Done is there?
import { readFileSync } from "node:fs";
import { camera, project, generateLayout, NEAR_FIELD, PRESETS, LARGE_SCALE, LARGE_GAP_SCALE, TableScene, REACH } from "./core.mjs";
const at = TableScene.prototype.at, masks = JSON.parse(readFileSync(process.argv[2], "utf8")), N = Number(process.argv[3] ?? 120);
const drag = []; for (let c = -REACH; c <= REACH; c += 1) drag.push(c);
const arrows = new Set([0]); for (let i = 0; i < 40; i++) for (const c of [...arrows]) for (const d of [-7, 7]) arrows.add(Math.max(-REACH, Math.min(REACH, c + d)));
for (const [key, m] of Object.entries(masks)) for (const state of ["start", "done"]) {
  const mk = m[state], free = (x, y) => { const r = mk.rows[Math.floor(y / mk.step)], c = r?.[Math.floor(x / mk.step)]; return c === "0"; }, name = (x, y) => mk.names[(mk.rows[Math.floor(y / mk.step)]?.charCodeAt(Math.floor(x / mk.step)) ?? 48) - 48];
  const t = { n: 0, noCentre: 0, noWay: 0, noArrow: 0 }, why = {};
  let ex = "";
  for (const preset of ["easy", "standard", "hard", "dense"]) for (let s = 1; s <= N; s++) {
    const p = PRESETS[preset], seed = s * 104729 + 17, items = generateLayout(NEAR_FIELD, p.near, p.near, seed, p.nearSizeCm * (m.large ? LARGE_SCALE : 1), p.nearGapCm * (m.large ? LARGE_GAP_SCALE : 1));
    const good = items.map(() => 0), some = items.map(() => 0), byArrow = items.map(() => 0);
    const look = (cx, arrow) => {
      const cam = camera(m.w / m.h, cx), scene = { canvas: { width: m.w, height: m.h }, items, cam };
      items.forEach((it, i) => {
        if (it.kind !== "whole" || (arrow ? byArrow[i] : good[i])) return;
        const q = project(cam.vp, it.x, it.sizeCm * 0.2, it.u), e = project(cam.vp, it.x + it.sizeCm / 2, it.sizeCm * 0.2, it.u), x = (q.x + 1) / 2 * m.w, y = (1 - q.y) / 2 * m.h, r = Math.abs(e.x - q.x) / 2 * m.w;
        if (x < 0 || y < 0 || x >= m.w || y >= m.h) return;
        if (free(x, y)) { if (arrow) byArrow[i] = 1; else good[i] = 1; return; }
        const n = name(x, y); why[n] = why[n] ?? 0;
        if (!arrow) for (const [dx, dy] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.5, -0.5], [-0.5, -0.5]]) { const px = x + dx * r, py = y + dy * r; if (px > 0 && py > 0 && px < m.w && py < m.h && free(px, py) && at.call(scene, px / m.w * 2 - 1, 1 - py / m.h * 2) === i) some[i] = 1; }
      });
    };
    for (const c of drag) look(c, false);
    for (const c of arrows) look(c, true);
    items.forEach((it, i) => { if (it.kind !== "whole") return; t.n++; if (!good[i]) { t.noCentre++; if (!some[i]) { t.noWay++; ex = ex || `${preset} seed ${seed} id ${it.id} at (${it.x.toFixed(1)}, ${it.u.toFixed(1)})`; } } if (!byArrow[i]) t.noArrow++; });
  }
  const pc = (v) => (100 * v / t.n).toFixed(2) + "%";
  console.log(`${key} ${state}: of ${t.n} whole ones: middle never free ${pc(t.noCentre)}, no way at all ${pc(t.noWay)}, not by arrows alone ${pc(t.noArrow)}  ${ex}`);
}
