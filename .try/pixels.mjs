// The picture against the press. Every thing on a dealt table is drawn into a small picture of who is seen where, with the page's own
// shapes and camera; then every seen point is pressed, with the page's own way of telling what's under a finger.
import { camera, shape, generateLayout, NEAR_FIELD, PRESETS, LARGE_SCALE, LARGE_GAP_SCALE, TableScene, THEMES, project, outlineOf } from "./core.mjs";
import { SCREENS } from "./screens.mjs";
import { keep, say } from "./lib.mjs";
/** As it was before 24 December 2026. */
function atOld(x, y) {
  const aspect = this.canvas.width / this.canvas.height; let best = -1, d = Infinity;
  this.items.forEach((it, i) => { const p = project(this.cam.vp, it.x, it.sizeCm * 0.2, it.u), q = project(this.cam.vp, it.x + it.sizeCm / 2, it.sizeCm * 0.2, it.u), r = Math.abs(q.x - p.x) * aspect, e = Math.hypot((x - p.x) * aspect, y - p.y) / r; if (e < 1.25 && e < d) { d = e; best = i; } });
  return best;
}
const at = process.env.OLD ? atOld : TableScene.prototype.at, shake = {}, SEEDS = Number(process.env.SEEDS ?? 6), part = Number(process.env.PART ?? 0), of = Number(process.env.OF ?? 1);
const meshes = {};
for (const th of THEMES) for (const g of [null, "L", "R"]) meshes[th + g] = shape(th, g);
const rows = [];
let n = 0;
const ONLY = ["phone-390", "fold-shut", "phone-sideways", "tablet", "laptop", "fold-square"];
for (const [name, w0, h0, , mm] of SCREENS.filter((q) => ONLY.includes(q[0]))) for (const theme of THEMES) for (const preset of ["easy", "standard", "hard", "dense"]) for (const large of [false, true]) {
  if (n++ % of !== part) continue;
  const k = Math.min(1, 700 / Math.max(w0, h0)), w = Math.round(w0 * k), h = Math.round(h0 * k), p = PRESETS[preset];
  const sum = { seen: 0, right: 0, none: 0, wrong: 0, wrongKind: 0, worst: 0, worstNone: 0, few: 0 }; let ex = "", exN = "";
  for (let seed = 1; seed <= SEEDS; seed++) for (const cx of [-20, -7, 0, 14]) {
    const items = generateLayout(NEAR_FIELD, p.near, p.near, seed * 7919 + 13, p.nearSizeCm * (large ? LARGE_SCALE : 1), p.nearGapCm * (large ? LARGE_GAP_SCALE : 1));
    const cam = camera(w0 / h0, cx), m = cam.vp, who = new Int16Array(w * h).fill(-1), z = new Float32Array(w * h).fill(1e9);
    items.forEach((it, i) => {
      const { data, index } = meshes[theme + (it.kind === "whole" ? null : it.chip)], N = data.length / 8, X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), s = it.sizeCm;
      for (let v = 0; v < N; v++) {
        const tea = data[v * 8 + 6] === 5, x = it.x + (tea ? 0 : data[v * 8] * s), y = tea ? 0 : data[v * 8 + 1] * s, u = it.u + (tea ? 0 : data[v * 8 + 2] * s);
        const q = m[3] * x + m[7] * y + m[11] * u + m[15];
        X[v] = ((m[0] * x + m[4] * y + m[8] * u + m[12]) / q + 1) / 2 * w; Y[v] = (1 - (m[1] * x + m[5] * y + m[9] * u + m[13]) / q) / 2 * h; Z[v] = q;
      }
      for (let t = 0; t < index.length; t += 3) {
        const a = index[t], b = index[t + 1], c = index[t + 2], ar = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]);
        if (Math.abs(ar) < 1e-6) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(X[a], X[b], X[c]) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[c]) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(Y[a], Y[b], Y[c]) - 0.5));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + 0.5, py = y + 0.5, e0 = ((X[b] - px) * (Y[c] - py) - (X[c] - px) * (Y[b] - py)) / ar, e1 = ((X[c] - px) * (Y[a] - py) - (X[a] - px) * (Y[c] - py)) / ar, e2 = 1 - e0 - e1;
          if (e0 < 0 || e1 < 0 || e2 < 0) continue;
          const d = e0 * Z[a] + e1 * Z[b] + e2 * Z[c], o = y * w + x;
          if (d < z[o]) { z[o] = d; who[o] = i; }
        }
      }
    });
    const scene = { canvas: { width: w0, height: h0 }, items, cam, outline: outlineOf(meshes[theme + null]) }, seen = items.map(() => [0, 0, 0]);
    for (let y = 1; y < h; y += 5) for (let x = 1; x < w; x += 5) {
      const i = who[y * w + x];
      if (i < 0) continue;
      const got = at.call(scene, ((x + 0.5) / w) * 2 - 1, 1 - ((y + 0.5) / h) * 2);
      seen[i][0]++;
      if (got === i) sum.right++; else if (got < 0) { sum.none++; seen[i][1]++; } else { sum.wrong++; seen[i][2]++; if (items[got].kind !== items[i].kind) sum.wrongKind++; }
      sum.seen++;
    }
    // A finger that trembles: from the middle of what's seen of each one, so many millimetres away.
    const mid = items.map(() => [0, 0, 0]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = who[y * w + x]; if (i >= 0) { mid[i][0] += x; mid[i][1] += y; mid[i][2]++; } }
    items.forEach((it, i) => {
      if (it.kind !== "whole" || mid[i][2] < 60) return;
      const X = mid[i][0] / mid[i][2], Y = mid[i][1] / mid[i][2];
      for (const d of [0, 3, 6, 10, 14]) for (let a = 0; a < (d ? 12 : 1); a++) {
        const px = X + Math.cos(a * Math.PI / 6) * d * mm * k, py = Y + Math.sin(a * Math.PI / 6) * d * mm * k;
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const got = at.call(scene, (px / w) * 2 - 1, 1 - (py / h) * 2), under = who[Math.floor(py) * w + Math.floor(px)], s = ((shake[`${w0 > h0 ? "wide" : "upright"}${large ? " large" : ""} ${theme} ${d} mm`] ??= { n: 0, same: 0, nothing: 0, otherSeen: 0, otherBare: 0 }));
        s.n++; if (got === i) s.same++; else if (got < 0) s.nothing++; else if (under === got) s.otherSeen++; else s.otherBare++;
      }
    });
    items.forEach((it, i) => {
      const [a, no, wr] = seen[i];
      if (a < 8) return;
      if (wr / a > sum.worst) { sum.worst = wr / a; ex = `seed ${seed * 7919 + 13} cx ${cx} id ${it.id} (${it.x.toFixed(1)}, ${it.u.toFixed(1)})`; }
      if (no / a > sum.worstNone) { sum.worstNone = no / a; exN = `seed ${seed * 7919 + 13} cx ${cx} id ${it.id} (${it.x.toFixed(1)}, ${it.u.toFixed(1)})`; }
    });
  }
  const pc = (v) => +(100 * v / Math.max(1, sum.seen)).toFixed(2);
  rows.push({ name, theme, preset, large, wrong: pc(sum.wrong), wrongKind: pc(sum.wrongKind), none: pc(sum.none), worst: +(100 * sum.worst).toFixed(0), ex, worstNone: +(100 * sum.worstNone).toFixed(0), exN });
}
rows.sort((a, b) => b.wrong - a.wrong);
keep(`pixels-${part}.json`, rows);
for (const r of rows.slice(0, 25)) say(JSON.stringify(r));
const sum = {}; for (const r of rows) { const q = (sum[`${r.theme}${r.large ? " large" : ""}`] ??= { n: 0, wrong: 0, none: 0, worst: 0 }); q.n++; q.wrong += r.wrong; q.none += r.none; q.worst = Math.max(q.worst, r.worst); }
for (const [k, q] of Object.entries(sum)) say(`SUM ${k}: another one ${(q.wrong / q.n).toFixed(2)}%, nothing ${(q.none / q.n).toFixed(2)}%, the worst one ${q.worst}%`);
say("most that does nothing");
for (const r of rows.slice().sort((a, b) => b.none - a.none).slice(0, 12)) say(JSON.stringify(r));

keep(`shake-${part}.json`, shake);
