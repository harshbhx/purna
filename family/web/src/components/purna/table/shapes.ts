// What stands on the table, as triangles: the clay lamp (whole or with a piece out of its rim), the daisy, the cup, the
// apple and the biscuit.
// The lamp is a plain clay bowl: round, with the wick upright in the middle, so
// nothing about a whole lamp points left or right. Whole and broken ones share every colour; only the shape differs.
// Lengths are in centimetres for an object 1 cm across, so an instance's scale is its size.
import type { Side, Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

/** Which surface a vertex belongs to, for the shader. */
export const CLAY = 0, OIL = 1, WICK = 2, SKIN = 3, GLAZE = 4, TEA = 5, STEM = 6, PETAL = 7, HEART = 8, LEAF = 9, BAKED = 10;
export interface Shape {
  /** Per vertex: position, normal, surface, and how broken it is (0 or 1). */
  data: Float32Array;
  index: Uint16Array;
}
type Ring = [r: number, y: number];

/** Half the piece missing from a rim, as an angle, and how far it's turned toward the person (so the bite faces them). */
const BITE = 1.2, TOWARD = 0.35;
const LAMP_D = 7.88;                            // 7.88 cm across
const LAMP: Ring[] = ([                          // outside, then inside
  [0, 0], [1.25, 0], [2.0, 0.1], [2.72, 0.42], [3.36, 0.96], [3.78, 1.6], [3.94, 2.12], [3.92, 2.33], [3.76, 2.4], [3.58, 2.29],
  [3.38, 1.8], [2.96, 1.22], [2.26, 0.78], [1.25, 0.56], [0, 0.52],
] as Ring[]).map(([r, y]) => [r / LAMP_D, y / LAMP_D]);
const CUP: Ring[] = ([
  [0, 0], [1.9, 0], [2.15, 0.12], [2.35, 0.7], [2.62, 2.0], [2.86, 3.5], [2.9, 3.66], [2.84, 3.74], [2.74, 3.68], [2.5, 2.1], [2.2, 0.9], [1.6, 0.45], [0, 0.4],
] as Ring[]).map(([r, y]) => [r / 5.8, y / 5.8]);
/** The same profile with a round line through its points instead of straight ones. */
const rounded = (p: Ring[], steps = 5): Ring[] => p.slice(0, -1).flatMap((b, i) => {
  const a = p[Math.max(0, i - 1)], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
  return Array.from({ length: steps }, (_, k): Ring => {
    const t = k / steps, on = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
    return [Math.max(0, on(0)), on(1)];
  });
}).concat([p[p.length - 1]]);
const APPLE: Ring[] = rounded(([
  [0, 0.35], [0.7, 0.12], [1.5, 0.1], [2.3, 0.7], [2.85, 1.7], [3.0, 2.8], [2.85, 3.9], [2.3, 4.8], [1.5, 5.2], [0.8, 5.05], [0, 4.55],
] as Ring[]).map(([r, y]) => [r / 6, y / 6]));

/** The surface heights the shader and the light need, for an object 1 cm across. */
export const LAMP_RIM = 2.4 / LAMP_D, LAMP_WICK = 3.05 / LAMP_D, LAMP_FOOT = 1.7 / LAMP_D;

class Builder {
  private v: number[] = [];
  private i: number[] = [];
  /** Turns a profile round the middle. `bite` lowers or pulls in the wall over an angle, with a rough edge. */
  lathe(rings: Ring[], seg: number, mat: number, bite?: { side: Side; rough: number; depth: (t: number) => number; pull?: boolean }) {
    const first = this.v.length / 8, R = rings.length;
    // Angle 0 points right (+x) and quarter-turn points at the person (+z).
    const at = bite ? (bite.side === "R" ? TOWARD : Math.PI - TOWARD) : 0;
    // Broken clay: a few big steps and a little grit, the same on every lamp.
    const top = rings.reduce((m, q, i) => (q[1] > rings[m][1] ? i : m), 0);
    /** The wall's radius at a height, on its outside or its inside, so a broken edge is as thin as the wall. */
    const wall = (y: number, inside: boolean) => {
      const part = inside ? rings.slice(top).reverse() : rings.slice(0, top + 1);
      for (let q = 1; q < part.length; q++) if (y <= part[q][1]) { const [r0, y0] = part[q - 1], [r1, y1] = part[q]; return r0 + (r1 - r0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1))); }
      return part[part.length - 1][0];
    };
    const jag = Array.from({ length: seg }, (_, k) => 0.55 * Math.sin(k * 0.9 + 0.7) + 0.35 * Math.sin(k * 2.3 + 1.9) + 0.35 * (Math.sin(k * 12.9898) * 43758.5453 % 1));
    rings.forEach(([r, y], q) => {
      for (let k = 0; k < seg; k++) {
        const a = (2 * Math.PI * k) / seg;
        const uneven = 1 + 0.011 * Math.sin(3 * a + 1.3) + 0.007 * Math.sin(5 * a + 2.1);      // made by hand
        let rr = r * uneven, yy = y, broken = 0;
        if (bite && r > 0) {
          const d = Math.abs(((a - at + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
          if (d < BITE) {
            const t = 1 - d / BITE, j = jag[k];
            if (bite.pull) { const keep = 1 - bite.depth(t) * (1 + bite.rough * j); if (rr > 0.5 * keep) { rr = 0.5 * keep * (R > 2 ? 0.9 + 0.1 * Math.cos((y - 0.45) * 5) : 1); broken = R > 2 ? 1 : 0; } }
            else { const floor = bite.depth(t) * (1 + bite.rough * j); if (yy > floor) { yy = floor; rr = (R > 3 ? wall(floor, q > top) : r) * uneven; broken = 1; } }
          }
        }
        this.v.push(rr * Math.cos(a), yy, rr * Math.sin(a), 0, 0, 0, mat, broken);
      }
    });
    for (let q = 0; q < R - 1; q++) for (let k = 0; k < seg; k++) {
      const n = (k + 1) % seg, a = first + q * seg + k, b = first + q * seg + n, c = first + (q + 1) * seg + k, d = first + (q + 1) * seg + n;
      if (rings[q][0] > 0) this.i.push(a, d, b);
      if (rings[q + 1][0] > 0) this.i.push(a, c, d);
    }
  }
  /** A daisy's petals, lying open: narrow at the heart, round at the end, a little higher in the middle than at the tip.
   *  On the side of the gap they're gone. */
  petals(n: number, gap: Side | null) {
    const at = gap === "R" ? TOWARD : Math.PI - TOWARD, L = 14, W = 6;
    for (let k = 0; k < n; k++) {
      const a = (2 * Math.PI * (k + 0.5)) / n + Math.PI / 2;
      if (gap && Math.abs(((a - at + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) < 1.16) continue;
      const first = this.v.length / 8, lift = 0.012 * Math.sin(k * 2.4), long = 1 + 0.03 * Math.sin(k * 3.7 + 1);
      for (let i = 0; i <= L; i++) for (let j = 0; j <= W; j++) {
        const t = i / L, s = (j / W) * 2 - 1, r = (0.1 + 0.4 * t) * (i === 0 ? 1 : long);
        const half = (0.024 + 0.088 * Math.min(1, t / 0.62) ** 0.8) * (t > 0.7 ? Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2.2)) : 1);
        const y = 0.075 + lift * t + 0.11 * Math.sin(Math.PI * 0.72 * t) - 0.045 * t * t - 0.03 * s * s * (0.3 + t) + 0.012 * Math.cos(s * 9) * t;
        const across = half * s;
        this.v.push(r * Math.cos(a) - across * Math.sin(a), y, r * Math.sin(a) + across * Math.cos(a), 0, 0, 0, PETAL, t);
        if (i < L && j < W) { const p = first + i * (W + 1) + j, q = p + W + 1; this.i.push(p, p + 1, q + 1, p, q + 1, q); }
      }
    }
  }
  /** A round biscuit with a wavy edge; bitten, three bites out of one side. */
  biscuit(gap: Side | null) {
    const SEG = 132, at = gap === "R" ? TOWARD * 0.6 : Math.PI - TOWARD * 0.6, first = this.v.length / 8;
    const bites = gap ? [[-0.56, 0.25], [0, 0.285], [0.57, 0.24]].map(([d, r]) => [0.475 * Math.cos(at + d), 0.475 * Math.sin(at + d), r]) : [];
    const rings: Ring[] = [[0, 0], [0.88, 0], [0.97, 0.025], [1, 0.07], [0.99, 0.12], [0.95, 0.155], [0.88, 0.172], [0.7, 0.177], [0.4, 0.177], [0, 0.177]];
    for (const [k, y] of rings) for (let j = 0; j < SEG; j++) {
      const a = (2 * Math.PI * j) / SEG, c = Math.cos(a), s = Math.sin(a);
      let r = 0.485 + 0.013 * Math.cos(22 * a), eaten = 0;
      for (const [bx, bz, br] of bites) {
        const along = bx * c + bz * s, room = br * br - (bx * bx + bz * bz) + along * along;
        if (along > 0 && room > 0) { const near = along - Math.sqrt(room) + 0.006 * Math.sin(j * 2.7); if (near < r) { r = near; eaten = 1; } }
      }
      this.v.push(r * k * c, y, r * k * s, 0, 0, 0, BAKED, k > 0.93 ? eaten : 0);
    }
    for (let q = 0; q < rings.length - 1; q++) for (let k = 0; k < SEG; k++) {
      const n = (k + 1) % SEG, a = first + q * SEG + k, b = first + q * SEG + n, c = first + (q + 1) * SEG + k, d = first + (q + 1) * SEG + n;
      if (rings[q][0] > 0) this.i.push(a, d, b);
      if (rings[q + 1][0] > 0) this.i.push(a, c, d);
    }
  }
  /** Tips everything so far toward the person (radians), then sets it down on the table again. */
  tip(by: number) {
    const { v } = this, c = Math.cos(by), s = Math.sin(by);
    let low = Infinity;
    for (let o = 0; o < v.length; o += 8) { const y = v[o + 1], z = v[o + 2]; v[o + 1] = y * c - z * s; v[o + 2] = y * s + z * c; low = Math.min(low, v[o + 1]); }
    for (let o = 0; o < v.length; o += 8) v[o + 1] -= low;
  }
  /** Smooth normals: every triangle votes with its area. */
  finish(): Shape {
    const { v, i } = this;
    for (let t = 0; t < i.length; t += 3) {
      const [a, b, c] = [i[t] * 8, i[t + 1] * 8, i[t + 2] * 8];
      const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
      const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      for (const o of [a, b, c]) for (let k = 0; k < 3; k++) v[o + 3 + k] += n[k];
    }
    for (let o = 0; o < v.length; o += 8) {
      const l = Math.hypot(v[o + 3], v[o + 4], v[o + 5]) || 1;
      for (let k = 3; k < 6; k++) v[o + k] /= l;
    }
    return { data: new Float32Array(v), index: new Uint16Array(i) };
  }
}

/** One object: whole (`gap` null) or with a piece missing on its left or right. */
export function shape(theme: Theme, gap: Side | null): Shape {
  const b = new Builder();
  if (theme === "cups") {
    b.lathe(CUP, 72, GLAZE, gap ? { side: gap, rough: 0.16, depth: (t) => (3.7 - 2.5 * t ** 0.5) / 5.8 } : undefined);
    if (!gap) b.lathe([[0.445, 0.5], [0, 0.5]], 72, TEA);                                   // only there once the cup is full (shaders.ts)
  } else if (theme === "apples") {
    b.lathe(APPLE, 64, SKIN, gap ? { side: gap, rough: 0.05, depth: (t) => 0.62 * t ** 0.5, pull: true } : undefined);
    b.lathe([[0.022, 0.74], [0.018, 0.9], [0.026, 0.97], [0, 0.98]], 8, STEM);
  } else if (theme === "flowers") {
    b.lathe([[0, 0.01], [0.16, 0.02], [0.185, 0.045], [0.12, 0.07], [0, 0.075]], 40, LEAF);
    b.petals(12, gap);
    b.lathe([[0.02, 0.06], [0.142, 0.085], [0.152, 0.12], [0.132, 0.158], [0.09, 0.182], [0.04, 0.192], [0, 0.194]], 40, HEART);
    b.tip(0.46);                                                                            // it looks up at the person, so its petals can be counted
  } else if (theme === "biscuits") {
    b.biscuit(gap);
    b.tip(0.12);
  } else {
    b.lathe(LAMP, 96, CLAY, gap ? { side: gap, rough: 0.16, depth: (t) => (2.34 - 1.72 * t ** 0.42) / LAMP_D } : undefined);
    // Oil and wick are in broken lamps too, so the gap is the only thing that tells them apart.
    b.lathe([[3.4 / LAMP_D, 1.86 / LAMP_D], [0, 1.83 / LAMP_D]], 64, OIL, gap ? { side: gap, rough: 0.05, depth: (t) => 0.62 * t ** 0.45, pull: true } : undefined);
    b.lathe([[0.52 / LAMP_D, 0.5 / LAMP_D], [0.36 / LAMP_D, 2.2 / LAMP_D], [0, 2.24 / LAMP_D]], 18, CLAY);
    b.lathe([[0.2 / LAMP_D, 2.0 / LAMP_D], [0.13 / LAMP_D, 3.0 / LAMP_D], [0, 3.05 / LAMP_D]], 12, WICK);
  }
  return b.finish();
}

/** How wide it is at a few heights, for an object 1 cm across, from the table up: enough to tell whether a finger is on it. */
export function outlineOf({ data }: Shape, steps = 7): Ring[] {
  let top = 0;
  for (let o = 0; o < data.length; o += 8) top = Math.max(top, data[o + 1]);
  const out: Ring[] = Array.from({ length: steps }, () => [0, 0]);
  for (let o = 0; o < data.length; o += 8) {
    const r = Math.hypot(data[o], data[o + 2]), k = Math.min(steps - 1, Math.max(0, Math.floor((data[o + 1] / top) * steps)));
    if (r > out[k][0]) out[k] = [r, data[o + 1]];
  }
  return out.filter(([r]) => r > 0);
}
