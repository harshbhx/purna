// The things on a sheet of paper, in line: one black line on white, so they print clearly and cost little ink. Each is drawn
// once, whole, the same on its left as on its right. The broken one is that very drawing with a piece taken out of its left
// side, and turned over for the right: so the gap is the only thing that tells them apart, and only looking finds it.
// Drawn in a circle 100 wide with its middle at 0, 0.
import type { Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";

export type P = readonly [x: number, y: number];
/** A curve: where it starts, the two points that pull it, and where it ends. */
export type Curve = readonly [P, P, P, P];
/** `lines` can be cut anywhere. What's painted on, `marks` and `dots`, is either there or gone. */
export interface Drawn { lines: Curve[]; marks: Curve[]; dots: { at: P; r: number }[] }
type Gone = (x: number, y: number) => boolean;

/** How thick the line is, and how much bigger the circle is than anything drawn in it. */
export const LINE = 2.7, REACH = 50;
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const turn = ([x, y]: P, deg: number): P => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const over = ([x, y]: P): P => [-x, y];
const line = (a: P, b: P): Curve => [a, mix(a, b, 1 / 3), mix(a, b, 2 / 3), b];
const through = (...ps: P[]): Curve[] => ps.slice(1).map((p, i) => line(ps[i], p));
/** Part of an oval, from one angle to another: 0 is the right, 90 the bottom. */
function oval([cx, cy]: P, rx: number, ry: number, from = 0, to = 360): Curve[] {
  const n = Math.ceil(Math.abs(to - from) / 90), step = ((to - from) / n) * (Math.PI / 180), k = (4 / 3) * Math.tan(step / 4), at = (a: number, u = 0): P => [cx + rx * (Math.cos(a) - u * Math.sin(a)), cy + ry * (Math.sin(a) + u * Math.cos(a))];
  return Array.from({ length: n }, (_, i) => { const a = (from * Math.PI) / 180 + i * step; return [at(a), at(a, k), at(a + step, -k), at(a + step)]; });
}
/** The right half, and the same turned over: both start at the top. */
const both = (right: Curve[]): Curve[] => [...right, ...right.map((c) => c.map(over) as unknown as Curve)];
export const point = ([a, b, c, d]: Curve, t: number): P => { const ab = mix(a, b, t), bc = mix(b, c, t), cd = mix(c, d, t); return mix(mix(ab, bc, t), mix(bc, cd, t), t); };
function part(c: Curve, t0: number, t1: number): Curve {
  const split = ([a, b, d, e]: Curve, t: number): [Curve, Curve] => { const ab = mix(a, b, t), bd = mix(b, d, t), de = mix(d, e, t), l = mix(ab, bd, t), r = mix(bd, de, t), m = mix(l, r, t); return [[a, ab, l, m], [m, r, de, e]]; };
  return split(split(c, t1)[0], t0 / t1)[1];
}
/** What's left of some curves when everything `gone` says is gone has been cut away. */
function cut(curves: Curve[], gone: Gone): Curve[] {
  const N = 24, is = (c: Curve, t: number) => gone(...point(c, t));
  return curves.flatMap((c) => {
    const out: Curve[] = []; let from = is(c, 0) ? -1 : 0;
    for (let i = 1; i <= N; i++) {
      const was = is(c, (i - 1) / N), now = is(c, i / N);
      if (was === now) continue;
      let lo = (i - 1) / N, hi = i / N;
      for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (is(c, m) === was) lo = m; else hi = m; }
      if (now) out.push(part(c, from, lo)); else from = hi;
      if (now) from = -1;
    }
    if (from >= 0) out.push(from ? part(c, from, 1) : c);
    return out;
  });
}
/** Whether a point lies inside a shape made of these curves. */
const inside = (shape: Curve[]): Gone => { const ps = shape.flatMap((c) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => point(c, i / 8))); return (x, y) => { let n = false; for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) if (ps[i][1] > y !== ps[j][1] > y && x < ((ps[j][0] - ps[i][0]) * (y - ps[i][1])) / (ps[j][1] - ps[i][1]) + ps[i][0]) n = !n; return n; }; };

/** A bite: a round piece with the marks of `teeth` teeth along its edge. */
const bite = (cx: number, cy: number, r: number, teeth: number, half: number): { gone: Gone; edge: Curve[] } => {
  const at = (i: number): P => { const a = ((-half + (2 * half * i) / teeth) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const edge = Array.from({ length: teeth }, (_, i): Curve[] => { const a = at(i), b = at(i + 1), mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy, l = Math.hypot(mx, my), w = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.42, o: P = [(mx / l) * w, (my / l) * w]; return [[a, [a[0] + o[0], a[1] + o[1]], [b[0] + o[0], b[1] + o[1]], b]]; }).flat();
  const shape = [...edge, ...through(at(teeth), [-90, at(teeth)[1]], [-90, at(0)[1]], at(0))];
  return { gone: inside(shape), edge };
};
/** A break: everything to the left of a jagged line. */
const breakAt = (...jag: P[]): { gone: Gone; edge: Curve[] } => ({ edge: through(...jag), gone: inside(through(...jag, [-90, jag[jag.length - 1][1]], [-90, jag[0][1]], jag[0])) });
const broken = (whole: Drawn, shape: Curve[], { gone, edge }: { gone: Gone; edge: Curve[] }): Drawn => {
  const has = inside(shape), near = (x: number, y: number, d: number) => [0, 45, 90, 135, 180, 225, 270, 315].some((a) => { const [dx, dy] = turn([d, 0], a); return gone(x + dx, y + dy); });
  return { lines: [...cut(whole.lines, gone), ...cut(edge, (x, y) => !has(x, y))], marks: whole.marks.filter((c) => ![0, 0.25, 0.5, 0.75, 1].some((t) => near(...point(c, t), LINE * 1.5))), dots: whole.dots.filter((d) => !near(...d.at, d.r + LINE)) };
};
/** Dots in a ring round the middle, `first` degrees from the top. */
const ring = (count: number, far: number, r: number, first = 0) => Array.from({ length: count }, (_, i) => ({ at: turn([0, -far], first + (i * 360) / count), r }));

// ---- a daisy: twelve petals round a heart. The broken one has lost four of them.
const PETAL: Curve[] = both([[[1.4, -12.6], [2.6, -21], [7.3, -27], [7.3, -37.5]], [[7.3, -37.5], [7.3, -44], [5.2, -48.4], [2.7, -48.4]], [[2.7, -48.4], [1.4, -48.4], [0.7, -47.4], [0, -46.7]]]);
const daisy = (keep: (angle: number) => boolean): Drawn => ({
  lines: [...Array.from({ length: 12 }, (_, i) => 15 + i * 30).filter(keep).flatMap((a) => PETAL.map((c) => c.map((p) => turn(p, a)) as unknown as Curve)), ...oval([0, 0], 12, 12)],
  marks: [], dots: [{ at: [0, 0], r: 1.4 }, ...ring(6, 6, 1.4)],
});

// ---- a cup without a handle, so its two sides are the same
const cupSide: Curve = [[41, -26.5], [40, 3], [30.5, 25.5], [17, 34.5]], cupFoot = [line([17, 34.5], [16, 40.5]), ...oval([0, 40.5], 16, 4, 0, 90)];
/** Short strokes painted round its belly. */
const strokes = [21, 44, 67, 90, 113, 136, 159].map((d): Curve => { const a = (d * Math.PI) / 180, on = (y: number, rx: number, ry: number): P => [rx * Math.cos(a), y + ry * Math.sin(a)]; return line(on(-12, 37, 10), on(0, 33, 9.4)); });
const cup: Drawn = { lines: [...oval([0, -26.5], 41, 10.5), ...both([cupSide, ...cupFoot])], marks: strokes, dots: [] };

// ---- an apple, and a biscuit, each with a bite out of it
const appleHalf: Curve[] = [[[0, -26], [8, -37], [46, -39], [46, 0]], [[46, 0], [46, 29], [24, 48], [10, 44.5]], [[10, 44.5], [6, 43.3], [3, 42.6], [0, 42.6]]];
const apple: Drawn = { lines: [...both(appleHalf), ...both([[[0, -26], [0.4, -33], [1, -39], [2.6, -45.5]], line([2.6, -45.5], [0, -45.5])])], marks: [], dots: [] };
const SCALLOPS = 16, biscuitEdge = Array.from({ length: SCALLOPS }, (_, i): Curve => { const p = (k: number, r: number) => turn([0, -r], ((i + k) * 360) / SCALLOPS); return [p(0, 43.6), p(0.16, 50.2), p(0.84, 50.2), p(1, 43.6)]; });
const biscuit: Drawn = { lines: biscuitEdge, marks: [], dots: [{ at: [0, 0], r: 2 }, ...ring(6, 14, 2), ...ring(12, 28, 2, 15)] };

// ---- a clay lamp, seen a little from above, with its wick and a row of dots painted on
const lampSide: Curve = [[48, -9], [47, 12], [32, 25], [16, 29]], lampFoot = [line([16, 29], [15, 33]), ...oval([0, 33], 15, 3.8, 0, 90)];
const lamp: Drawn = {
  lines: [...oval([0, -9], 48, 18), ...oval([0, -9.5], 37, 11.4), ...both([lampSide, ...lampFoot])], marks: [],
  dots: [...[-16.5, -15, -13.5, -12, -10.5, -9].map((y) => ({ at: [0, y] as P, r: 2.7 })), ...[32, 61, 90, 119, 148].map((a) => ({ at: [36 * Math.cos((a * Math.PI) / 180), 1.5 + 15.5 * Math.sin((a * Math.PI) / 180)] as P, r: 2.3 }))],
};

export const THINGS: Record<Theme, { whole: Drawn; broken: Drawn }> = {
  flowers: { whole: daisy(() => true), broken: daisy((a) => a < 210 || a > 330) },
  cups: { whole: cup, broken: broken(cup, both([...oval([0, -26.5], 41, 10.5, -90, 0), cupSide, ...cupFoot]), breakAt([-3, -50], [-5, -33], [-13, -25], [-11, -13], [-24, -5], [-23, 4], [-60, 18])) },
  apples: { whole: apple, broken: broken(apple, both(appleHalf), bite(-55, 6, 33, 3, 62)) },
  biscuits: { whole: biscuit, broken: broken(biscuit, biscuitEdge, bite(-56, 0, 36, 4, 66)) },
  lamps: { whole: lamp, broken: broken(lamp, both([...oval([0, -9], 48, 18, -90, 0), lampSide, ...lampFoot]), breakAt([-4, -50], [-6, -21], [-15, -13], [-13, -1], [-27, 5], [-26, 12], [-60, 25])) },
};

const n = (v: number) => String(Math.round(v * 10) / 10);
/** The curves as one path, joined up where one ends and the next begins. */
export function pathOf(lines: Curve[]): string {
  let d = "", at = "";
  for (const [a, b, c, e] of lines) { const from = `${n(a[0])} ${n(a[1])}`; if (from !== at) d += `M${from}`; d += `C${[b, c, e].map((p) => `${n(p[0])} ${n(p[1])}`).join(" ")}`; at = `${n(e[0])} ${n(e[1])}`; }
  return d;
}
