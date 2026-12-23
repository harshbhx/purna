// Everything the Lens draws, as plain triangles: what stands on the table, the flower, the buttons. Pure numbers with no Lens
// calls, so the tests can check them and they can be looked at without Lens Studio; Meshes.ts hands them to the glasses.
//
// Things are 1 cm across and stand on y = 0, so an object's scale is its size. +x is right, +z is toward the person. They're the
// website's things (family/web/src/components/purna/table/shapes.ts): the lamp is round with its wick upright in the middle, so
// nothing about a whole one points left or right, and whole and broken share every colour. Only the shape tells them apart.
//
// The glasses add light to the room: black is clear and dark colours vanish, so the light and shade are painted on here, bright,
// with the light coming from the left.

import { Side, Theme } from "./Core/PurnaTypes";

export interface Shape {
  /** Ten numbers a corner: where it is, which way it faces, its colour and how solid it is. */
  data: number[];
  index: number[];
}
type Ring = [number, number]; // from the middle, height
type Rgb = [number, number, number];
export const STRIDE = 10;

const LIGHT = unit([-0.52, 0.78, 0.36]);
const SEEN_FROM = unit([0, 0.5, 0.87]); // the person sits in front, looking down a little
const SHINE = unit([LIGHT[0] + SEEN_FROM[0], LIGHT[1] + SEEN_FROM[1], LIGHT[2] + SEEN_FROM[2]]);

/** Half of the missing piece, as an angle, and how far it's turned toward the person. All of it stays in its own half. */
export const GAP = 1.2, TOWARD = 0.35;
const TURN = 28; // corners round a whole thing: 5 or 6 cm at arm's length needs no more
const GAP_STEPS = 22;

function unit(v: number[]): number[] {
  const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  return l > 1e-9 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 1, 0];
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const step = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** The same bumps every time. */
const grain = (k: number) => { const s = Math.sin(k * 12.9898) * 43758.5453; return s - Math.floor(s); };

interface Turning {
  /** How many corners round. */
  round?: number;
  colour: (ring: number, angle: number, y: number) => Rgb;
  /** 0 is painted by the light, 1 glows by itself. */
  glow?: number;
  shine?: number;
  /** A missing piece: how low the wall is broken down to (or, pulled, how far in it's bitten), from the edge (0) to the middle (1). */
  gap?: { side: Side; rough: number; depth: (t: number) => number; pull?: boolean } | null;
}

class Solid {
  private at: number[] = [];
  private colour: number[] = [];
  private own: number[] = []; // glow and shine
  private index: number[] = [];

  corner(x: number, y: number, z: number, c: Rgb, glow = 0, shine = 0): number {
    this.at.push(x, y, z);
    this.colour.push(c[0], c[1], c[2]);
    this.own.push(glow, shine);
    return this.at.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) { this.index.push(a, b, c); }
  get corners(): number { return this.at.length / 3; }

  /** Turns a profile round the middle, from the foot, over the rim and down inside. */
  turn(rings: Ring[], o: Turning) {
    const first = this.corners, R = rings.length, n = o.round || TURN, gap = o.gap;
    const middle = gap ? (gap.side === "R" ? TOWARD : Math.PI - TOWARD) : 0;
    const angles: { a: number; k: number }[] = []; // k: which step of the break it is, or -1
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n, d = Math.abs(((a - middle + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
      if (!gap || d >= GAP) angles.push({ a, k: -1 });
    }
    if (gap) for (let k = 0; k <= GAP_STEPS; k++) angles.push({ a: (middle - GAP + (2 * GAP * k) / GAP_STEPS + 2 * Math.PI) % (2 * Math.PI), k });
    angles.sort((p, q) => p.a - q.a);
    let top = 0;
    rings.forEach((r, i) => { if (r[1] > rings[top][1]) top = i; });
    /** The wall's distance from the middle at a height, outside or inside, so a broken edge is as thin as the wall. */
    const wall = (y: number, inside: boolean) => {
      const part = inside ? rings.slice(top).reverse() : rings.slice(0, top + 1);
      for (let q = 1; q < part.length; q++) if (y <= part[q][1]) { const a = part[q - 1], b = part[q]; return a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, (y - a[1]) / (b[1] - a[1] || 1))); }
      return part[part.length - 1][0];
    };
    for (let q = 0; q < R; q++) for (const { a, k } of angles) {
      const byHand = 1 + 0.011 * Math.sin(3 * a + 1.3) + 0.007 * Math.sin(5 * a + 2.1);
      let r = rings[q][0] * byHand, y = rings[q][1];
      if (gap && k >= 0 && r > 0) {
        const t = 1 - Math.abs((2 * k) / GAP_STEPS - 1), jag = 0.55 * Math.sin(k * 0.95 + 0.7) + 0.35 * Math.sin(k * 2.3 + 1.9) + 0.5 * (grain(k) - 0.5);
        const cut = gap.depth(t) * (1 + gap.rough * jag);
        if (gap.pull) { const keep = 0.5 * (1 - cut); if (r > keep) r = keep * (R > 2 ? 0.9 + 0.1 * Math.cos((y - 0.45) * 5) : 1); }
        else if (y > cut) { y = cut; r = (R > 3 ? wall(cut, q > top) : rings[q][0]) * byHand; }
      }
      this.corner(r * Math.cos(a), y, r * Math.sin(a), o.colour(q, a, rings[q][1]), o.glow, o.shine);
    }
    const w = angles.length;
    for (let q = 0; q < R - 1; q++) for (let k = 0; k < w; k++) {
      const m = (k + 1) % w, a = first + q * w + k, b = first + q * w + m, c = a + w, d = b + w;
      if (rings[q][0] > 0) this.tri(a, d, b);
      if (rings[q + 1][0] > 0) this.tri(a, c, d);
    }
  }

  /** Tips everything so far toward the person (radians), then sets it down on the table again. */
  tip(by: number) {
    const v = this.at, c = Math.cos(by), s = Math.sin(by);
    let low = Infinity;
    for (let o = 0; o < v.length; o += 3) { const y = v[o + 1], z = v[o + 2]; v[o + 1] = y * c - z * s; v[o + 2] = y * s + z * c; low = Math.min(low, v[o + 1]); }
    for (let o = 0; o < v.length; o += 3) v[o + 1] -= low;
  }

  /** Smooth, then lit from the left. `shadeAt` darkens what little light reaches (inside a bowl, under a rim). `facing` says which way
   *  a surface will face once the thing has been turned, when that isn't the way it faces here. */
  done(shadeAt?: (x: number, y: number, z: number, n: number[]) => number, facing?: (n: number[]) => number[]): Shape {
    const p = this.at, i = this.index, n: number[] = p.map(() => 0);
    for (let t = 0; t < i.length; t += 3) {
      const a = i[t] * 3, b = i[t + 1] * 3, c = i[t + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2];
      const f = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      for (const o of [a, b, c]) for (let k = 0; k < 3; k++) n[o + k] += f[k];
    }
    const data: number[] = [];
    for (let v = 0; v < p.length / 3; v++) {
      const at = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], f = unit([n[v * 3], n[v * 3 + 1], n[v * 3 + 2]]), glow = this.own[v * 2], shine = this.own[v * 2 + 1];
      const g = facing ? facing(f) : f, light = paint(g, shadeAt ? shadeAt(at[0], at[1], at[2], f) : 1), gloss = shine * Math.pow(Math.max(0, g[0] * SHINE[0] + g[1] * SHINE[1] + g[2] * SHINE[2]), 42);
      data.push(at[0], at[1], at[2], f[0], f[1], f[2]);
      for (let k = 0; k < 3; k++) data.push(Math.min(1, this.colour[v * 3 + k] * (light + (1 - light) * glow) + gloss));
      data.push(1);
    }
    return { data, index: i };
  }
}
/** How bright a surface facing `n` is painted. Never dark: what's dark can't be seen on the glasses. */
export function paint(n: number[], shade = 1): number {
  const d = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
  return shade * (0.4 + 0.62 * Math.max(0, d) + 0.06 * Math.max(0, -d));
}

// ---- What stands on the table ----

const LAMP_D = 7.88;
const LAMP: Ring[] = ([[0, 0], [1.25, 0], [2.0, 0.1], [2.72, 0.42], [3.36, 0.96], [3.78, 1.6], [3.94, 2.12], [3.92, 2.33], [3.76, 2.4], [3.58, 2.29], [3.38, 1.8], [2.96, 1.22], [2.26, 0.78], [1.25, 0.56], [0, 0.52]] as Ring[]).map((r): Ring => [r[0] / LAMP_D, r[1] / LAMP_D]);
const CUP: Ring[] = ([[0, 0], [1.9, 0], [2.15, 0.12], [2.35, 0.7], [2.62, 2.0], [2.86, 3.5], [2.9, 3.66], [2.84, 3.74], [2.74, 3.68], [2.5, 2.1], [2.2, 0.9], [1.6, 0.45], [0, 0.4]] as Ring[]).map((r): Ring => [r[0] / 5.8, r[1] / 5.8]);
const APPLE: Ring[] = rounded(([[0, 0.35], [0.7, 0.12], [1.5, 0.1], [2.3, 0.7], [2.85, 1.7], [3.0, 2.8], [2.85, 3.9], [2.3, 4.8], [1.5, 5.2], [0.8, 5.05], [0, 4.55]] as Ring[]).map((r): Ring => [r[0] / 6, r[1] / 6]));
/** Where a lamp's flame stands. */
export const WICK_TOP = 3.0 / LAMP_D;
/** How tall each thing is, for a hand or a look to find it (1 = its width). */
export const TALL: { [t in Theme]: number } = { lamps: 0.39, flowers: 0.46, cups: 0.65, apples: 0.98, biscuits: 0.24 };

/** How far each is tipped toward the person (radians), so its top can be seen from a chair. tools/scripts/models.py tips the daisy the same. */
export const TIPPED: { [t in Theme]: number } = { lamps: 0, flowers: 0.46, cups: 0, apples: 0, biscuits: 0.12 };

/** The same profile with a round line through its points instead of straight ones. */
function rounded(p: Ring[]): Ring[] {
  const out: Ring[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (const t of [0, 0.5]) {
      const on = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      out.push([Math.max(0, on(0)), on(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

const CLAY: Rgb = [0.98, 0.6, 0.37], CLAY_RIM: Rgb = [1, 0.79, 0.58], CLAY_IN: Rgb = [0.86, 0.47, 0.27], OIL: Rgb = [0.45, 0.2, 0.06], OIL_LIT: Rgb = [1, 0.7, 0.2], WICK: Rgb = [1, 0.95, 0.84];
const GLAZE: Rgb = [0.8, 0.68, 0.98], CREAM: Rgb = [1, 0.95, 0.87], TEA: Rgb = [1, 0.56, 0.17];
const SKIN: Rgb = [1, 0.26, 0.19], STREAK: Rgb = [1, 0.58, 0.28], GOLD: Rgb = [1, 0.68, 0.1], GOLD_STREAK: Rgb = [1, 0.84, 0.36], STEM: Rgb = [0.62, 0.42, 0.26];
const PETAL: Rgb = [1, 0.97, 0.93], PETAL_LIT: Rgb = [1, 0.7, 0.1], HEART: Rgb = [1, 0.8, 0.2], HEART_LIT: Rgb = [0.84, 0.72, 1], LEAF: Rgb = [0.5, 0.74, 0.36];
const BAKED: Rgb = [1, 0.78, 0.5], CRUST: Rgb = [0.9, 0.58, 0.3], ICING: Rgb = [1, 0.7, 0.13];

/** One thing: whole (`gap` null) or with a piece missing on its left or right; `found` is how a whole one looks once it's found. */
export function thing(theme: Theme, gap: Side | null, found = false): Shape {
  const s = new Solid();
  if (theme === "cups") {
    const outside = 6;
    s.turn(CUP, { colour: (q) => (q <= outside ? GLAZE : CREAM), shine: 0.35, gap: gap ? { side: gap, rough: 0.16, depth: (t) => (3.7 - 2.5 * Math.sqrt(t)) / 5.8 } : null });
    if (found) s.turn([[0.452, 0.525], [0.38, 0.525], [0, 0.525]], { colour: (q) => (q === 0 ? mix(TEA, CREAM, 0.35) : TEA), glow: 0.85 });
    return s.done((x, y, z, n) => (n[0] * x + n[2] * z < 0 && y > 0.05 ? 0.62 + 0.38 * step(0.1, 0.62, y) : 0.82 + 0.18 * step(0, 0.25, y)));
  }
  if (theme === "apples") {
    const streaks = (a: number, y: number) => 0.62 * step(0.52, 0.86, 0.5 + 0.26 * Math.sin(a * 9 + 2 * Math.sin(a * 2)) + 0.24 * Math.sin(a * 23 + y * 6)) * step(0.05, 0.75, y);
    s.turn(APPLE, { colour: (_q, a, y) => mix(found ? GOLD : SKIN, found ? GOLD_STREAK : STREAK, streaks(a, y)), shine: 0.75, gap: gap ? { side: gap, rough: 0.05, depth: (t) => 0.62 * Math.sqrt(t), pull: true } : null });
    s.turn([[0.026, 0.74], [0.02, 0.9], [0.03, 0.97], [0, 0.985]], { round: 8, colour: () => STEM });
    return s.done((x, y) => (y > 0.7 && x * x < 0.02 ? 0.8 : 0.78 + 0.22 * step(0, 0.35, y)));
  }
  if (theme === "flowers") {
    s.turn([[0, 0.01], [0.16, 0.02], [0.185, 0.045], [0.12, 0.07], [0, 0.075]], { round: 16, colour: () => LEAF });
    daisyPetals(s, gap, found);
    s.turn([[0.02, 0.06], [0.142, 0.085], [0.152, 0.12], [0.132, 0.158], [0.09, 0.182], [0.04, 0.192], [0, 0.194]], { round: 20, colour: (q, a) => mix(found ? HEART_LIT : HEART, [1, 1, 1], 0.3 * grain(q * 7 + Math.round(a * 9))) });
    s.tip(TIPPED.flowers); // it looks up at the person, so its petals can be counted
    return s.done();
  }
  if (theme === "biscuits") {
    biscuit(s, gap, found);
    s.tip(TIPPED.biscuits);
    return s.done();
  }
  const outside = 6, rim = 9;
  const clay = (q: number, y: number): Rgb => {
    const c = q <= outside ? CLAY : q <= rim ? CLAY_RIM : mix(CLAY_IN, CLAY_RIM, step(0.1, 0.3, y) * 0.5);
    return found ? mix(c, [1, 0.74, 0.36], q <= outside ? 0.35 * step(0.1, 0.29, y) : 0.65) : c;
  };
  s.turn(LAMP, { colour: (q, _a, y) => clay(q, y), glow: found ? 0.3 : 0, gap: gap ? { side: gap, rough: 0.16, depth: (t) => (2.34 - 1.72 * Math.pow(t, 0.42)) / LAMP_D } : null });
  // Oil and wick are in broken lamps too, so the gap is the only thing that tells them apart.
  s.turn([[3.4 / LAMP_D, 1.86 / LAMP_D], [1.6 / LAMP_D, 1.84 / LAMP_D], [0, 1.83 / LAMP_D]], { colour: (q) => (found ? mix(OIL_LIT, [1, 0.42, 0.06], q === 0 ? 0.75 : 0) : OIL), glow: found ? 1 : 0.35, gap: gap ? { side: gap, rough: 0.05, depth: (t) => 0.62 * Math.pow(t, 0.45), pull: true } : null });
  s.turn([[0.52 / LAMP_D, 0.5 / LAMP_D], [0.36 / LAMP_D, 2.2 / LAMP_D], [0, 2.24 / LAMP_D]], { round: 10, colour: () => CLAY_RIM });
  s.turn([[0.22 / LAMP_D, 2.0 / LAMP_D], [0.15 / LAMP_D, 3.0 / LAMP_D], [0, 3.05 / LAMP_D]], { round: 8, colour: () => WICK, glow: found ? 1 : 0.3 });
  return s.done((x, y, z, n) => (n[0] * x + n[2] * z < -0.02 && y > 0.06 ? 0.7 + 0.3 * step(0.14, 0.3, y) : 1));
}

/** Twelve petals lying open: narrow at the heart, round at the end. On the side of the gap they're gone. */
function daisyPetals(s: Solid, gap: Side | null, found: boolean) {
  const middle = gap === "R" ? TOWARD : Math.PI - TOWARD, L = 7, W = 4;
  for (let k = 0; k < 12; k++) {
    const a = (2 * Math.PI * (k + 0.5)) / 12 + Math.PI / 2;
    if (gap && Math.abs(((a - middle + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) < 1.16) continue;
    const first = s.corners, lift = 0.012 * Math.sin(k * 2.4), long = 1 + 0.03 * Math.sin(k * 3.7 + 1);
    for (let i = 0; i <= L; i++) for (let j = 0; j <= W; j++) {
      const t = i === L ? 1 : (i / L) * 0.97, across = (j / W) * 2 - 1, r = (0.1 + 0.4 * t) * (i === 0 ? 1 : long);
      const half = (0.024 + 0.088 * Math.pow(Math.min(1, t / 0.62), 0.8)) * (t > 0.7 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.7) / 0.3, 2.2))) : 1) * across;
      const y = 0.075 + lift * t + 0.11 * Math.sin(Math.PI * 0.72 * t) - 0.045 * t * t - 0.05 * across * across * (0.3 + t);
      const c = found ? mix([1, 0.5, 0.04], PETAL_LIT, step(0, 0.5, t)) : mix([1, 0.9, 0.72], PETAL, step(0, 0.45, t));
      s.corner(r * Math.cos(a) - half * Math.sin(a), y, r * Math.sin(a) + half * Math.cos(a), mix(c, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.84], j % 2 ? 0.5 : 0), 0.25);
      if (i < L && j < W) { const p = first + i * (W + 1) + j, q = p + W + 1; s.tri(p, p + 1, q + 1); s.tri(p, q + 1, q); }
    }
  }
}

/** A round biscuit with a wavy edge; bitten, three bites out of one side. Found, it's iced. */
function biscuit(s: Solid, gap: Side | null, found: boolean) {
  const ROUND = 88, middle = gap === "R" ? TOWARD * 0.6 : Math.PI - TOWARD * 0.6, first = s.corners;
  const bites = gap ? [[-0.56, 0.25], [0, 0.285], [0.57, 0.24]].map(([d, r]) => [0.475 * Math.cos(middle + d), 0.475 * Math.sin(middle + d), r]) : [];
  const edge = (j: number) => {
    const a = (2 * Math.PI * j) / ROUND, c = Math.cos(a), z = Math.sin(a);
    let r = 0.485 + 0.013 * Math.cos(22 * a);
    for (const [bx, bz, br] of bites) {
      const along = bx * c + bz * z, room = br * br - (bx * bx + bz * bz) + along * along;
      if (along > 0 && room > 0) r = Math.min(r, along - Math.sqrt(room) + 0.006 * Math.sin(j * 2.7));
    }
    return { r, c, z };
  };
  const rings: Ring[] = [[0.88, 0], [1, 0.06], [0.99, 0.12], [0.93, 0.163], [0.7, 0.177], [0.38, 0.177], [0, 0.177]];
  rings.forEach(([k, y], q) => {
    for (let j = 0; j < ROUND; j++) { const e = edge(j); s.corner(e.r * k * e.c, y, e.r * k * e.z, q < 3 ? CRUST : mix(BAKED, CRUST, 0.35 * grain(q * 31 + j)), 0.1); }
  });
  for (let q = 0; q < rings.length - 1; q++) for (let k = 0; k < ROUND; k++) {
    const m = (k + 1) % ROUND, a = first + q * ROUND + k, b = first + q * ROUND + m, c = a + ROUND, d = b + ROUND;
    s.tri(a, d, b);
    if (rings[q + 1][0] > 0) s.tri(a, c, d);
  }
  // The little holes a baker pricks, in rings.
  for (const [n, r] of [[1, 0], [6, 0.17], [12, 0.33]]) for (let k = 0; k < n; k++) {
    const a = (2 * Math.PI * (k + 0.5)) / n, x = r * Math.cos(a), z = r * Math.sin(a);
    if (found || bites.some(([bx, bz, br]) => (x - bx) * (x - bx) + (z - bz) * (z - bz) < (br + 0.03) * (br + 0.03))) continue;
    dot(s, x, 0.1785, z, 0.017, [0.66, 0.38, 0.17]);
  }
  if (!found) return;
  const ice = s.corners, N = 40, rows: Ring[] = [[1, 0.178], [0.97, 0.2], [0.88, 0.212], [0, 0.216]];
  rows.forEach(([k, y]) => {
    for (let j = 0; j < N; j++) { const a = (2 * Math.PI * j) / N, r = (0.375 + 0.02 * Math.sin(5 * a + 0.6) + 0.013 * Math.sin(8 * a + 2)) * k; s.corner(r * Math.cos(a), y, r * Math.sin(a), ICING, 0.3, 0.4); }
  });
  for (let q = 0; q < rows.length - 1; q++) for (let k = 0; k < N; k++) {
    const m = (k + 1) % N, a = ice + q * N + k, b = ice + q * N + m, c = a + N, d = b + N;
    s.tri(a, d, b);
    if (rows[q + 1][0] > 0) s.tri(a, c, d);
  }
  const sweet: Rgb[] = [[1, 1, 1], [0.82, 0.68, 1], [1, 0.6, 0.62]];
  for (let k = 0; k < 26; k++) {
    const a = k * 2.39996, r = 0.33 * Math.sqrt((k + 0.6) / 26), x = r * Math.cos(a), z = r * Math.sin(a), t = grain(k) * Math.PI, c = Math.cos(t) * 0.024, d = Math.sin(t) * 0.024, w = 0.28;
    const p = [s.corner(x - c + d * w, 0.2215, z - d - c * w, sweet[k % 3], 0.8), s.corner(x + c + d * w, 0.2215, z + d - c * w, sweet[k % 3], 0.8), s.corner(x + c - d * w, 0.2215, z + d + c * w, sweet[k % 3], 0.8), s.corner(x - c - d * w, 0.2215, z - d + c * w, sweet[k % 3], 0.8)];
    s.tri(p[0], p[2], p[1]); s.tri(p[0], p[3], p[2]);
  }
}
function dot(s: Solid, x: number, y: number, z: number, r: number, c: Rgb) {
  const p: number[] = [];
  for (let k = 0; k < 6; k++) p.push(s.corner(x + r * Math.cos((k * Math.PI) / 3), y, z + r * Math.sin((k * Math.PI) / 3), c, 0.5));
  for (let k = 1; k < 5; k++) s.tri(p[0], p[k + 1], p[k]);
}

/** The two halves of a thing, for the view that leaves out one side of everything (Feel neglect, strongest). */
export function halves(s: Shape): { L: Shape; R: Shape } {
  const out = { L: { data: [] as number[], index: [] as number[] }, R: { data: [] as number[], index: [] as number[] } };
  const seen: { [k in Side]: { [i: number]: number } } = { L: {}, R: {} };
  for (let t = 0; t < s.index.length; t += 3) {
    const c = [s.index[t], s.index[t + 1], s.index[t + 2]], side: Side = s.data[c[0] * STRIDE] + s.data[c[1] * STRIDE] + s.data[c[2] * STRIDE] < 0 ? "L" : "R", to = out[side];
    for (const i of c) {
      if (seen[side][i] === undefined) { seen[side][i] = to.data.length / STRIDE; for (let k = 0; k < STRIDE; k++) to.data.push(s.data[i * STRIDE + k]); }
      to.index.push(seen[side][i]);
    }
  }
  return out;
}

// ---- Light ----

/** A pool of light lying on the table, 1 cm from the middle to its edge. `hollow` leaves the middle clear. */
export function pool(hollow = 0): Shape {
  const data: number[] = [], index: number[] = [], N = 24, rows: [number, number][] = hollow > 0 ? [[hollow, 0], [hollow + (1 - hollow) * 0.35, 1], [1, 0]] : [[0, 1], [0.35, 0.62], [0.7, 0.2], [1, 0]];
  rows.forEach(([r, a]) => { for (let k = 0; k < N; k++) { const t = (2 * Math.PI * k) / N; data.push(r * Math.cos(t), 0, r * Math.sin(t), 0, 1, 0, 1, 1, 1, a); } });
  for (let q = 0; q < rows.length - 1; q++) for (let k = 0; k < N; k++) { const m = (k + 1) % N, a = q * N + k, b = q * N + m, c = a + N, d = b + N; index.push(a, b, d, a, d, c); }
  return { data, index };
}

/** A shaft of light standing on the table and facing the person, 1 wide and 1 tall: brightest down its middle and at its foot. */
export function shaft(): Shape {
  const data: number[] = [], index: number[] = [], xs: [number, number][] = [[-0.5, 0], [-0.24, 0.12], [-0.09, 0.6], [0, 1], [0.09, 0.6], [0.24, 0.12], [0.5, 0]], ys: [number, number][] = [[0, 1], [0.3, 0.78], [0.65, 0.32], [1, 0]];
  for (const [y, b] of ys) for (const [x, a] of xs) data.push(x, y, 0, 0, 0, 1, 1, 1, 1, a * b);
  for (let q = 0; q < ys.length - 1; q++) for (let k = 0; k + 1 < xs.length; k++) { const a = q * xs.length + k, b = a + xs.length; index.push(a, a + 1, b + 1, a, b + 1, b); }
  return { data, index };
}
/** A line of light lying on the table: from x = 0 to 1, and 1 from the end of its glow on one side to the other. */
export function thread(): Shape {
  const data: number[] = [], index: number[] = [], rows: [number, number][] = [[-0.5, 0], [-0.17, 0.3], [-0.075, 1], [0.075, 1], [0.17, 0.3], [0.5, 0]];
  rows.forEach(([z, a]) => { for (const x of [0, 1]) data.push(x, 0, z, 0, 1, 0, 1, 1, 1, a); });
  for (let q = 0; q < rows.length - 1; q++) { const a = q * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  return { data, index };
}
/** Light over an area `w` by `d` on the table, as strong from left to right as `values` say (0 to 1), soft at its near and far edges. */
export function lightMap(values: number[], w: number, d: number): Shape {
  const data: number[] = [], index: number[] = [], n = values.length, C = n * 2 + 1, rows: [number, number][] = [[-0.5, 0], [-0.36, 1], [0.36, 1], [0.5, 0]];
  const at = (u: number) => { const p = Math.max(0, Math.min(n - 1, u * n - 0.5)), i = Math.min(n - 2, Math.floor(p)), k = p - i; return n < 2 ? values[0] || 0 : values[i] * (1 - k) + values[i + 1] * k; };
  for (const [z, a] of rows) for (let c = 0; c < C; c++) { const u = c / (C - 1); data.push((u - 0.5) * w, 0, z * d, 0, 1, 0, 1, 1, 1, a * at(u)); }
  for (let q = 0; q < rows.length - 1; q++) for (let c = 0; c + 1 < C; c++) { const a = q * C + c, b = a + C; index.push(a, b, a + 1, a + 1, b, b + 1); }
  return { data, index };
}

/** A flame, 1 cm tall, standing on its foot. `core` is the bright middle. */
export function flame(core = false): Shape {
  const rows: [number, number][] = [[0, 0], [0.1, 0.02], [0.165, 0.11], [0.18, 0.24], [0.158, 0.42], [0.112, 0.62], [0.06, 0.8], [0.02, 0.93], [0, 1]];
  const s = new Solid(), low: Rgb = core ? [1, 0.86, 0.5] : [1, 0.42, 0.05], high: Rgb = core ? [1, 1, 0.94] : [1, 0.78, 0.24];
  const first = s.corners, N = 10;
  rows.forEach(([r, y]) => { for (let k = 0; k < N; k++) { const a = (2 * Math.PI * k) / N; s.corner(r * (core ? 0.56 : 1) * Math.cos(a), (core ? 0.06 : 0) + y * (core ? 0.62 : 1), r * (core ? 0.56 : 1) * Math.sin(a), mix(low, high, step(0, 0.7, y)), 1); } });
  for (let q = 0; q < rows.length - 1; q++) for (let k = 0; k < N; k++) { const m = (k + 1) % N, a = first + q * N + k, b = first + q * N + m, c = a + N, d = b + N; if (rows[q][0] > 0) s.tri(a, d, b); if (rows[q + 1][0] > 0) s.tri(a, c, d); }
  return s.done();
}

// ---- The flower: the mark, a round, and the ring that fills while someone looks and holds ----

/** One petal of a flower of `n`, as [half its width, how far out], from the heart to the tip; 1 is the flower's edge. The website's
 *  petal (lib/flower.ts). `steps` is how many corners go up its side, and as many again round its tip. */
export function petalLine(n: number, steps = 9): [number, number][] {
  const R = 49.5, sin = Math.sin(Math.PI / Math.max(4, n)), gap = 0.8 + 16 / Math.max(8, n), r0 = Math.min(21, 7.5 + Math.max(0, n - 8) * 0.42), w = (R * sin - gap / 2) / (1 + sin), rc = R - w, h = rc - r0;
  const out: [number, number][] = [];
  for (let k = 0; k < steps; k++) {
    const t = k / steps, u = 1 - t, on = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
    out.push([on(0, w * 0.5, w, w) / R, on(r0, r0 + h * 0.34, rc - h * 0.3, rc) / R]);
  }
  for (let k = 0; k <= steps; k++) { const a = (k / steps) * (Math.PI / 2); out.push([(w * Math.cos(a)) / R, (rc + w * Math.sin(a)) / R]); }
  return out;
}
/** How far the heart reaches: over the narrow ends of the petals, however many there are. */
export function heartSize(n: number): number { return petalLine(n, 1)[0][1] + 0.05; }

/** A flat white petal lying on the table and pointing away from the person: the mark's, and a petal of light. */
export function petal(n: number): Shape {
  const s = new Solid(), rows = petalLine(n);
  rows.forEach(([half, r], i) => {
    for (const a of [-1, 0, 1]) s.corner(half * a, 0, -r, [1, 1, 1], 1);
    if (i < rows.length - 1) for (const p of [i * 3, i * 3 + 1]) { s.tri(p, p + 1, p + 4); s.tri(p, p + 4, p + 3); }
  });
  return s.done();
}

/** The daisy's own colours, from under the heart to the tip: marigold on the left, white on the right. */
const RAY: { [s in Side]: [Rgb, Rgb, Rgb] } = { L: [[0.96, 0.36, 0.02], [1, 0.62, 0.06], [1, 0.76, 0.2]], R: [[0.74, 0.69, 0.84], [0.95, 0.93, 0.96], [1, 0.99, 0.97]] };
/**
 * A petal of the flower a round grows into. It lies open and points away from the person; the flower turns it to `angle` (degrees
 * clockwise from the far end) and tips its face up by `tip` (radians), so the light is painted for where it will be. It's a daisy's
 * petal: narrow and shaded where it leaves the heart, arched, its edges turned up a little, with soft veins that run to an uneven tip.
 * `like` makes each one slightly its own.
 */
export function daisyPetal(n: number, side: Side, angle: number, tip: number, like = 0): Shape {
  const s = new Solid(), line = petalLine(n, 12), r0 = line[0][1], w = line.reduce((m, p) => Math.max(m, p[0]), 0), rc = 1 - w, bend = w / 0.25, L = 15, W = 14; // a narrow petal bends less
  const half = (r: number) => { for (let k = 1; k < line.length; k++) if (r <= line[k][1]) { const a = line[k - 1], b = line[k]; return a[0] + ((b[0] - a[0]) * (r - a[1])) / (b[1] - a[1] || 1); } return 0; };
  const own = (k: number) => 2 * grain(like * 5 + k + 1) - 1, dip = (a: number, at: number, wide: number) => Math.exp(-((a - at) * (a - at)) / (wide * wide));
  const [low, mid, high] = RAY[side];
  for (let i = 0; i <= L; i++) for (let j = 0; j <= W; j++) {
    // Every line of corners runs from the heart to the edge of the tip, so the veins fan out the way they do on a real one. Rows start
    // straight and bend toward the round tip.
    const a = Math.sin((j / W - 0.5) * Math.PI), edge = rc + w * (Math.sqrt(1 - a * a) - 0.07 * dip(a, 0.3 + 0.1 * own(1), 0.13) - 0.05 * dip(a, -0.33 + 0.1 * own(2), 0.13)), t = Math.pow(i / L, 0.9), row = r0 + (rc - r0) * t, r = row + (edge - rc) * t * t, u = (r - r0) / (1 - r0);
    const x = a * (i === L ? w : half(row)), vein = j % 2 ? 0 : j === W / 2 ? 1.3 : 0.55 + 0.45 * grain(like + j), runs = step(0.02, 0.3, u) * (1 - 0.75 * step(0.6, 1, u));
    const arch = 0.014 + (0.118 + 0.014 * own(3)) * Math.sin(Math.PI * 0.7 * u), cup = 0.05 * bend * a * a * step(0.05, 0.6, u), curl = (0.022 * bend * own(4) * a + 0.016 * own(5)) * step(0.62, 1, u);
    const c = u < 0.4 ? mix(low, mid, step(0, 0.4, u)) : mix(mid, high, step(0.4, 0.95, u)), k = (1 - 0.06 * vein * runs) * (1 - 0.2 * Math.pow(Math.abs(a), 3) * (1 - step(0.2, 0.75, u)));
    s.corner(x, arch + cup + curl - 0.0032 * bend * vein * runs, -r, [c[0] * k, c[1] * k, c[2] * k], 0.12);
    if (i < L && j < W) { const p = i * (W + 1) + j, q = p + W + 1; s.tri(p, p + 1, q + 1); s.tri(p, q + 1, q); }
  }
  const turn = (-angle * Math.PI) / 180, ct = Math.cos(turn), st = Math.sin(turn), cp = Math.cos(tip), sp = Math.sin(tip);
  return s.done(undefined, (f) => { const x = f[0] * ct + f[2] * st, z = f[2] * ct - f[0] * st; return [x, f[1] * cp - z * sp, f[1] * sp + z * cp]; });
}
/** The light a lit petal throws on the table: steady under it, gone `wide` past its edge. */
export function petalGlow(n: number, wide: number): Shape {
  const half = petalLine(n), N = half.length, data: number[] = [], index: number[] = [], steps: [number, number][] = [[0, 0.5], [0.3, 0.26], [0.62, 0.09], [1, 0]], S = steps.length;
  const at = (x: number, z: number, alpha: number) => { data.push(x, 0, z, 0, 1, 0, 1, 1, 1, alpha); return data.length / STRIDE - 1; };
  // Down the middle, then out past each side: the two sides meet at the tip.
  const mid = half.map(([, r]) => at(0, -r, 0.5));
  for (const side of [-1, 1]) {
    const first = data.length / STRIDE;
    half.forEach(([x, r], k) => {
      const a = half[Math.max(0, k - 1)], b = half[Math.min(N - 1, k + 1)], dx = b[0] - a[0], dr = b[1] - a[1], l = Math.sqrt(dx * dx + dr * dr) || 1, tip = k === N - 1;
      for (const [e, alpha] of steps) at(side * (x + (tip ? 0 : (dr / l) * e * wide)), -(r - (tip ? -1 : dx / l) * e * wide), alpha);
    });
    const tri = (a: number, b: number, c: number) => { if (side > 0) index.push(a, b, c); else index.push(a, c, b); };
    for (let k = 0; k + 1 < N; k++) {
      const p = first + k * S, q = p + S;
      tri(mid[k], p, mid[k + 1]); tri(p, q, mid[k + 1]);
      for (let e = 0; e < S - 1; e++) { tri(p + e, p + e + 1, q + e); tri(p + e + 1, q + e + 1, q + e); }
    }
  }
  return { data, index };
}
/** A petal as a thin line, `wide` across: one that's still waiting. */
export function petalOutline(n: number, wide: number): Shape {
  const half = petalLine(n, 14), loop = half.concat(half.slice(0, -1).reverse().map(([x, r]): [number, number] => [-x, r])).slice(0, -1), N = loop.length, data: number[] = [], index: number[] = [];
  for (let k = 0; k < N; k++) {
    const a = loop[(k + N - 1) % N], b = loop[(k + 1) % N], dx = b[0] - a[0], dr = b[1] - a[1], l = Math.sqrt(dx * dx + dr * dr) || 1;
    for (const e of [0, wide]) data.push(loop[k][0] - (dr / l) * e, 0, -(loop[k][1] + (dx / l) * e), 0, 1, 0, 1, 1, 1, 1);
  }
  for (let k = 0; k < N; k++) { const a = k * 2, b = ((k + 1) % N) * 2; index.push(a, b, b + 1, a, b + 1, a + 1); }
  return { data, index };
}
/** The flower's heart: a low dome of small buds in the spiral every daisy has, 1 cm to its edge. Tipped like the petals. */
export function heart(tip = 0): Shape {
  const s = new Solid(), N = 190, H = 0.46;
  s.turn([[0.9, -0.12], [1, -0.02], [0.97, 0.1], [0.84, 0.24], [0.6, 0.36], [0.3, 0.43], [0, 0.45]], { round: 30, colour: () => [0.93, 0.5, 0.05], glow: 0.3 });
  for (let k = 0; k < N; k++) {
    // Evenly over the dome, a quarter turn and a bit from each to the next, down past its edge.
    const a = k * 2.39996, up = 1 - ((k + 0.5) / N) * 1.04, r = Math.sqrt(1 - up * up), c = Math.cos(a), d = Math.sin(a), y = H * up, n = unit([r * H * c, up, r * H * d]), w = 0.088 * (0.84 + 0.2 * r);
    const out = [c * n[1], -(n[0] * c + n[2] * d), d * n[1]], at = (e: number, f: number, h: number): [number, number, number] => [r * c + out[0] * e - d * f + n[0] * h, y + out[1] * e + n[1] * h, r * d + out[2] * e + c * f + n[2] * h];
    const warm = step(0.35, 1, r), bright = 0.92 + 0.08 * grain(k), lit = mix([1, 0.93, 0.45], [1, 0.76, 0.17], warm).map((v) => v * bright) as Rgb, low = mix([1, 0.72, 0.16], [0.97, 0.56, 0.06], warm), side: number[] = [];
    const top = s.corner(...at(0, 0, w * 0.62), lit, 0.35);
    for (let j = 0; j < 7; j++) { const t = (j * 2 * Math.PI) / 7; side.push(s.corner(...at(w * Math.cos(t), w * Math.sin(t), 0), low, 0.25)); }
    for (let j = 0; j < 7; j++) s.tri(top, side[(j + 1) % 7], side[j]);
  }
  const cp = Math.cos(tip), sp = Math.sin(tip);
  return s.done(undefined, (f) => [f[0], f[1] * cp - f[2] * sp, f[1] * sp + f[2] * cp]);
}

// ---- What the person chooses with ----

/** Points round a pill (or a rounded box) `w` by `h` with corners of radius `r`, starting on the right, going up. */
function outline(w: number, h: number, r: number): number[][] {
  const out: number[][] = [], K = 9, x = w / 2 - r, y = h / 2 - r;
  for (const [cx, cy, from] of [[x, y, 0], [-x, y, 1], [-x, -y, 2], [x, -y, 3]]) for (let k = 0; k <= K; k++) { const a = ((from + k / K) * Math.PI) / 2; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  return out;
}
/** A button's slab, standing up and facing +z: `w` by `h`, `d` thick, with soft edges. White; the material gives it its colour. */
export function slab(w: number, h: number, d: number): Shape {
  const s = new Solid(), line = outline(w, h, h / 2), N = line.length, soft = Math.min(0.55, d * 0.45);
  // From the back edge, round the front edge, to the middle of the face: [in from the outline, out from the back, how bright].
  const rows = [[0.12, 0, 0.42], [0, d * 0.35, 0.5], [0, d - soft, 0.66], [soft * 0.3, d - soft * 0.3, 0.9], [soft, d, 1], [h / 2, d, 1]];
  rows.forEach(([into, z, b]) => { for (const [x, y, nx, ny] of line) { const up = 0.5 + 0.5 * ny, g = Math.min(1, b * (into < soft ? 0.72 + 0.36 * up : 0.95 + 0.05 * (0.5 + (y - ny * into) / h))); s.corner(x - nx * into, y - ny * into, z, [g, g, g], 1); } });
  for (let q = 0; q < rows.length - 1; q++) for (let k = 0; k < N; k++) { const m = (k + 1) % N, a = q * N + k, b = q * N + m, c = a + N, e = b + N; s.tri(a, b, e); s.tri(a, e, c); }
  return s.done();
}
/** A bright line round a button's face, `line` wide. */
export function rim(w: number, h: number, line: number): Shape {
  const data: number[] = [], index: number[] = [], p = outline(w, h, h / 2), N = p.length;
  for (const [x, y, nx, ny] of p) for (const into of [0, line]) data.push(x - nx * into, y - ny * into, 0, 0, 0, 1, 1, 1, 1, 1);
  for (let k = 0; k < N; k++) { const a = k * 2, b = ((k + 1) % N) * 2; index.push(a, b, b + 1, a, b + 1, a + 1); }
  return { data, index };
}
/** Soft light round a button's edge, gone `out` past it. */
export function halo(w: number, h: number, out: number): Shape {
  const data: number[] = [], index: number[] = [], p = outline(w, h, h / 2), N = p.length, rows: [number, number][] = [[-0.12, 0], [0, 0.75], [0.3, 0.32], [0.65, 0.09], [1, 0]];
  for (const [k, a] of rows) for (const [x, y, nx, ny] of p) data.push(x + nx * k * out, y + ny * k * out, 0, 0, 0, 1, 1, 1, 1, a);
  for (let q = 0; q < rows.length - 1; q++) for (let k = 0; k < N; k++) { const m = (k + 1) % N, a = q * N + k, b = q * N + m, c = a + N, d = b + N; index.push(a, d, b, a, c, d); }
  return { data, index };
}
/** A round felt mat, 1 cm to its edge: soft, a little uneven, with a line of stitches. */
export function mat(): Shape {
  const s = new Solid(), N = 40, rows: Ring[] = [[1, 0], [1, 0.05], [0.96, 0.062], [0.62, 0.062], [0.3, 0.062], [0, 0.062]];
  rows.forEach(([r, y], q) => { for (let k = 0; k < N; k++) { const a = (2 * Math.PI * k) / N, e = 1 + 0.008 * Math.sin(9 * a) + 0.006 * Math.sin(17 * a + 1), g = 0.86 + 0.2 * (grain(q * 53 + k) - 0.5); s.corner(r * e * Math.cos(a), y, r * e * Math.sin(a), [0.6 * g, 0.46 * g, 0.82 * g], 0.45); } });
  for (let q = 0; q < rows.length - 1; q++) for (let k = 0; k < N; k++) { const m = (k + 1) % N, a = q * N + k, b = q * N + m, c = a + N, d = b + N; s.tri(a, d, b); if (rows[q + 1][0] > 0) s.tri(a, c, d); }
  for (let k = 0; k < 30; k++) {
    const a = (2 * Math.PI * k) / 30, b = a + 0.12, w = 0.011, c: Rgb = [0.95, 0.88, 1], at = (r: number, t: number) => s.corner(r * Math.cos(t), 0.068, r * Math.sin(t), c, 0.8), p = [at(0.88 + w, a), at(0.88 + w, b), at(0.88 - w, b), at(0.88 - w, a)];
    s.tri(p[0], p[2], p[1]); s.tri(p[0], p[3], p[2]);
  }
  return s.done();
}
/** The four corners of an area `w` by `d` on the table, as marks `long` each way. */
export function corners(w: number, d: number, long: number, line: number): Shape {
  const data: number[] = [], index: number[] = [];
  const bar = (x0: number, z0: number, x1: number, z1: number) => { const f = data.length / STRIDE; for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) data.push(x, 0, z, 0, 1, 0, 1, 1, 1, 1); index.push(f, f + 2, f + 1, f, f + 3, f + 2); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = (sx * w) / 2, z = (sz * d) / 2, inX = x - sx * long, inZ = z - sz * long, lx = x - sx * line, lz = z - sz * line;
    bar(Math.min(x, inX), Math.min(z, lz), Math.max(x, inX), Math.max(z, lz));
    bar(Math.min(x, lx), Math.min(lz, inZ), Math.max(x, lx), Math.max(lz, inZ));
  }
  return { data, index };
}

// ---- The demo's hand ----

/** A ball, 1 cm across, round its middle. */
export function ball(c: Rgb): Shape {
  const s = new Solid(), rings: Ring[] = [];
  for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + (Math.PI * k) / 10; rings.push([Math.max(0, 0.5 * Math.cos(a)), 0.5 * Math.sin(a)]); }
  s.turn(rings, { round: 16, colour: () => c });
  return s.done();
}
/** A finger bone: 1 cm across, from y = 0 to y = 1, round at both ends. */
export function bone(c: Rgb, glow = 0): Shape {
  const s = new Solid();
  s.turn([[0, 0], [0.25, 0.03], [0.42, 0.1], [0.5, 0.22], [0.5, 0.78], [0.42, 0.9], [0.25, 0.97], [0, 1]], { round: 14, colour: () => c, glow });
  return s.done();
}
