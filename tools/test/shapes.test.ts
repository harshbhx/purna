// What the Lens draws, checked as numbers: the things on the table, the flower, the buttons and the words.
import { describe, expect, it } from "vitest";
import { LINE_DEG, PILL_DEG, SHELF_CM, TITLE_DEG, WIDE_DEG, cm } from "../../Assets/Scripts/Brand";
import { THEMES, Theme } from "../../Assets/Scripts/Core/PurnaTypes";
import { ATKINSON, GABARITO } from "../../Assets/Scripts/Data/Letters";
import { MODELS } from "../../Assets/Scripts/Data/Models";
import { LINE, Packed, widthOf, words, wrap } from "../../Assets/Scripts/Letters";
import { readModel } from "../../Assets/Scripts/Models";
import * as S from "../../Assets/Scripts/Shapes";
import { SAY, THINGS } from "../../Assets/Scripts/Things";

type Shape = S.Shape;
const LOOKS = ["whole", "found", "brokenL", "brokenR"] as const;
type Look = (typeof LOOKS)[number];
const coded = (t: Theme, l: Look) => S.thing(t, l === "brokenL" ? "L" : l === "brokenR" ? "R" : null, l === "found");
/** Every shape a round can use: the ones made in code and, where there are any, the ones from Blender. */
const all: [string, Theme, Look, Shape][] = THEMES.flatMap((t) => LOOKS.flatMap((l) => {
  const made: [string, Theme, Look, Shape][] = [[t + " " + l, t, l, coded(t, l)]], packed = MODELS[t]?.[l];
  if (packed) made.push([t + " " + l + " (Blender)", t, l, readModel(packed)]);
  return made;
}));
const corners = (s: Shape) => Array.from({ length: s.data.length / S.STRIDE }, (_, i) => s.data.slice(i * S.STRIDE, (i + 1) * S.STRIDE));
const range = (v: number[]) => [v.reduce((a, b) => Math.min(a, b), Infinity), v.reduce((a, b) => Math.max(a, b), -Infinity)];
const triangles = (s: Shape) => Array.from({ length: s.index.length / 3 }, (_, t) => [0, 1, 2].map((k) => s.data.slice(s.index[t * 3 + k] * S.STRIDE, s.index[t * 3 + k] * S.STRIDE + 3)));
const normal = ([a, b, c]: number[][]) => {
  const u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k]);
  return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
};
const sound = (s: Shape) => {
  const n = s.data.length / S.STRIDE;
  expect(Number.isInteger(n) && n > 2 && n < 65536 && s.index.length > 0 && s.index.length % 3 === 0).toBe(true);
  expect(s.data.every(Number.isFinite)).toBe(true);
  expect(s.index.every((i) => Number.isInteger(i) && i >= 0 && i < n)).toBe(true);
  expect(corners(s).every((c) => c.slice(6).every((v) => v >= 0 && v <= 1))).toBe(true);
};

describe("the things on the table", () => {
  for (const [name, theme, , s] of all) it(`${name}: a sound shape, about 1 cm across, standing on the table`, () => {
    sound(s);
    const c = corners(s), [x0, x1] = range(c.map((v) => v[0])), [y0, y1] = range(c.map((v) => v[1]));
    expect(x1 - x0).toBeGreaterThan(0.55);
    expect(x1 - x0).toBeLessThan(1.12);
    expect(Math.abs(y0)).toBeLessThan(0.03);
    expect(y1).toBeLessThan(S.TALL[theme] * 1.3);
    // A round can have 24 of them: this keeps the glasses at 60 frames a second.
    expect(s.index.length / 3).toBeLessThan(2400);
    // Its triangles face outward, so none of it disappears.
    let volume = 0;
    for (const [a, b, d] of triangles(s)) volume += a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0]);
    expect(volume).toBeGreaterThan(0);
  });

  for (const [name, , look, s] of all) if (look === "whole" || look === "found") it(`${name}: nothing about a whole one says left or right`, () => {
    const x = corners(s).map((c) => c[0]), [x0, x1] = range(x);
    expect(Math.abs(x0 + x1)).toBeLessThan(0.04);
  });

  for (const theme of THEMES) for (const from of ["code", "Blender"]) {
    const get = (l: Look) => all.find((a) => a[1] === theme && a[2] === l && a[0].endsWith("(Blender)") === (from === "Blender"))?.[3];
    const whole = get("whole"), L = get("brokenL"), R = get("brokenR");
    if (whole && L && R) it(`${theme} (${from}): whole and broken differ only in shape, and the gap stays in its own half`, () => {
      for (const [s, side] of [[L, -1], [R, 1]] as [Shape, number][]) {
        const area = (shape: Shape, half: number) => triangles(shape).reduce((sum, t) => { const n = normal(t), x = (t[0][0] + t[1][0] + t[2][0]) / 3; return x * half > 0.04 ? sum + Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) / 2 : sum; }, 0);
        // The good half is as it was; something is plainly gone from the other.
        expect(area(s, -side) / area(whole, -side)).toBeGreaterThan(0.97);
        expect(area(s, -side) / area(whole, -side)).toBeLessThan(1.03);
        const [x0, x1] = range(corners(s).map((c) => c[0] * side)), [w0, w1] = range(corners(whole).map((c) => c[0] * side));
        expect(Math.abs(x0 - w0)).toBeLessThan(0.02);
        expect(w1 - x1).toBeGreaterThan(theme === "cups" ? -0.01 : 0.02);
        // Nobody can tell by colour: the broken one has no colour the whole one hasn't got, near enough.
        const mean = (shape: Shape) => [6, 7, 8].map((k) => { const c = corners(shape); return c.reduce((sum, v) => sum + v[k], 0) / c.length; }), a = mean(s), b = mean(whole);
        a.forEach((v, k) => expect(Math.abs(v - b[k])).toBeLessThan(0.12));
      }
    });
  }

  it("comes apart into a left and a right half, for Feel neglect at its strongest", () => {
    for (const theme of THEMES) {
      const s = coded(theme, "whole"), h = S.halves(s);
      sound(h.L);
      sound(h.R);
      expect(h.L.index.length + h.R.index.length).toBe(s.index.length);
      const middle = (p: Shape) => { const c = corners(p); return c.reduce((sum, v) => sum + v[0], 0) / c.length; };
      expect(middle(h.L)).toBeLessThan(-0.1);
      expect(middle(h.R)).toBeGreaterThan(0.1);
    }
  });
});

describe("light, the flower and the buttons", () => {
  const lying: [string, Shape][] = [["pool", S.pool()], ["ring", S.pool(0.55)], ["petal", S.petal(8)], ["petal glow", S.petalGlow(8, 0.2)], ["petal line", S.petalOutline(12, 0.02)], ["corners", S.corners(70, 45, 7, 0.7)], ["thread", S.thread()], ["light map", S.lightMap([0, 0.2, 1, 0.4], 70, 45)]];
  for (const [name, s] of lying) it(`${name}: faces up, so somebody sitting at the table sees it`, () => {
    sound(s);
    for (const t of triangles(s)) expect(normal(t)[1]).toBeGreaterThan(-1e-9);
  });
  const standing: [string, Shape][] = [["rim", S.rim(16, 7.2, 0.36)], ["shaft", S.shaft()], ["halo", S.halo(16, 7.2, 2.4)], ["words", words("Where’s your table?", "bold")]];
  for (const [name, s] of standing) it(`${name}: faces the person`, () => {
    sound(s);
    for (const t of triangles(s)) expect(normal(t)[2]).toBeGreaterThan(-1e-6);
  });
  it("slab: a button with a front and soft edges", () => {
    const s = S.slab(16, 7.2, 1.2), front = triangles(s).filter((t) => t.every((p) => p[2] > 1));
    sound(s);
    expect(front.length).toBeGreaterThan(40);
    for (const t of front) expect(normal(t)[2]).toBeGreaterThan(-1e-6);
  });
  it("keeps its petals apart, however many there are", () => {
    for (let n = 4; n <= 24; n++) {
      const slice = Math.PI / Math.max(4, n);
      for (const s of [S.petal(n), S.daisyPetal(n, "R", 90 / n, 0.42, n), S.daisyPetal(n, "L", 360 - 90 / n, 0.42, 3)]) {
        sound(s);
        for (const t of triangles(s)) expect(normal(t)[1]).toBeGreaterThan(-1e-9); // it lies open, face up
        for (const c of corners(s)) {
          const far = Math.sqrt(c[0] * c[0] + c[2] * c[2]);
          expect(far).toBeLessThan(1.001);
          if (far > 0.4) expect(Math.abs(Math.atan2(c[0], -c[2]))).toBeLessThan(slice);
        }
      }
    }
  });
  it("lights each petal for the way it points: one flower, one light, from the left", () => {
    const bright = (angle: number, turn = 0) => { const c = corners(S.daisyPetal(8, "R", angle, turn, 1)); return c.reduce((sum, v) => sum + v[7], 0) / c.length; };
    expect(Math.abs(bright(22.5) - bright(157.5))).toBeGreaterThan(0.01);
    expect(bright(22.5, 0.42)).not.toBeCloseTo(bright(22.5), 3);
  });
  it("covers the petals' narrow ends with its heart", () => { for (let n = 4; n <= 24; n++) { expect(S.heartSize(n)).toBeGreaterThan(S.petalLine(n)[0][1] + 0.03); expect(S.heartSize(n)).toBeLessThan(0.45); } });
  it("lights the table where they looked, from left to right", () => {
    const s = S.lightMap([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5], 70, 45), bright = corners(s).filter((c) => c[9] > 0.45).map((c) => c[0]);
    expect(range(bright)[0]).toBeCloseTo(-35, 5);
    expect(range(bright)[1]).toBeCloseTo(35, 5);
    expect(corners(s).filter((c) => Math.abs(c[0]) < 20).every((c) => c[9] === 0)).toBe(true);
  });
  it("makes the demo's hand", () => { sound(S.ball([1, 0.8, 0.6])); sound(S.bone([1, 0.8, 0.6])); sound(S.heart(0.42)); sound(S.mat()); sound(S.flame()); sound(S.flame(true)); });
});

describe("words", () => {
  const said = Object.values(SAY).filter((v): v is string => typeof v === "string").concat([SAY.bell("L"), SAY.bell("R"), SAY.light("L"), SAY.light("R"), SAY.side("L"), SAY.side("R"), SAY.of(10, 12), SAY.code("purna.byharsh.cv"), "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"])
    .concat(Object.values(THINGS).flatMap((t) => [t.name, t.whole, t.broken]));
  it("has every letter it needs in both typefaces", () => {
    for (const font of [GABARITO, ATKINSON]) {
      const p = new Packed(font.letters), have = new Set<number>();
      while (p.left > 7) { have.add(p.u16()); p.u16(); const c = p.u16(), t = p.u16(); for (let i = 0; i < c * 2; i++) p.i16(); for (let i = 0; i < t * 3; i++) if (c < 256) p.u8(); else p.u16(); }
      for (const s of said) for (const ch of s.replace(/\n/g, "")) expect(have.has(ch.charCodeAt(0)), JSON.stringify(ch) + " in " + s).toBe(true);
    }
  });
  it("breaks into even lines that fit, and loses nothing", () => {
    const wide = cm(WIDE_DEG, SHELF_CM);
    for (const s of said) for (const [face, deg] of [["bold", TITLE_DEG], ["text", LINE_DEG]] as const) {
      const max = wide / cm(deg, SHELF_CM), out = wrap(s, face, max);
      expect(out.replace(/\n/g, " ")).toBe(s.replace(/\n/g, " "));
      if (s.includes(" ")) for (const l of out.split("\n")) expect(widthOf(l, face), l).toBeLessThanOrEqual(max + 1e-9);
    }
    expect(wrap("If it’s sudden, or comes with a stroke sign, call your emergency number.", "text", 24)).toBe("If it’s sudden, or comes\nwith a stroke sign, call\nyour emergency number.");
  });
  it("is centred, one unit to a capital", () => {
    const [x0, x1] = range(corners(words("HOH", "bold")).map((c) => c[0])), [y0, y1] = range(corners(words("HEH", "bold")).map((c) => c[1]));
    expect(Math.abs(x0 + x1)).toBeLessThan(0.2);
    expect(y1 - y0).toBeCloseTo(1, 1);
    expect(range(corners(words("H\nH", "bold")).map((c) => c[1]))[1]).toBeCloseTo(0.5 + LINE / 2, 1);
  });
  it("is big enough to read on the glasses", () => {
    expect(TITLE_DEG).toBeGreaterThanOrEqual(1.8);
    expect(Math.min(LINE_DEG, PILL_DEG)).toBeGreaterThanOrEqual(1.1);
    expect(WIDE_DEG).toBeLessThanOrEqual(34);
  });
  it("says nothing it shouldn't", () => { for (const s of said) expect(s).not.toMatch(/\b(game|rehab|score|patient|ignore\w*|look left|look right)\b|—/i); });
});

describe("a model from Blender", () => {
  const pack = (points: number[][], tris: number[]) => {
    const b = Buffer.alloc(4 + points.length * 13 + tris.length * 2);
    b.writeUInt16LE(points.length, 0);
    b.writeUInt16LE(tris.length / 3, 2);
    points.forEach((p, i) => { const o = 4 + i * 13; for (let k = 0; k < 3; k++) b.writeInt16LE(Math.round(p[k] * 20000), o + k * 2); for (let k = 0; k < 3; k++) b.writeInt8(Math.round(p[3 + k] * 127), o + 6 + k); for (let k = 0; k < 4; k++) b.writeUInt8(Math.round(p[6 + k] * 255), o + 9 + k); });
    tris.forEach((t, i) => b.writeUInt16LE(t, 4 + points.length * 13 + i * 2));
    return b.toString("base64");
  };
  const one = pack([[-0.5, 0, 0, 0, 1, 0, 1, 0.5, 0, 1], [0.5, 0, 0, 0, 1, 0, 1, 0.5, 0, 1], [0, 0.4, -0.25, 0, 1, 0, 1, 0.5, 0, 0]], [0, 1, 2]);
  it("comes back as it was packed", () => {
    const s = readModel(one), c = corners(s);
    expect(c[0].slice(0, 3)).toEqual([-0.5, 0, 0]);
    expect(c[2][1]).toBeCloseTo(0.4, 4);
    expect(c[0][7]).toBeCloseTo(0.5, 2); // it glows, so the light doesn't change it
    expect(c[2][7]).toBeLessThan(0.5);
    expect(s.index).toEqual([0, 1, 2]);
  });
  it("is refused when part of it is missing, so the shape made in code can stand in", () => {
    expect(() => readModel(one.slice(0, 40))).toThrow();
    expect(() => readModel("")).toThrow();
    expect(() => readModel(pack([[0, 0, 0, 0, 1, 0, 1, 1, 1, 0], [1, 0, 0, 0, 1, 0, 1, 1, 1, 0], [0, 1, 0, 0, 1, 0, 1, 1, 1, 0]], [0, 1, 7]))).toThrow();
  });
});
