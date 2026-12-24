// Sizes in a headset: degrees to centimetres and back, sharp enough words, and a shelf that keeps to the design's limits
// (docs/02-DESIGN.md §9) whatever it says.
import { describe, expect, it } from "vitest";
import { AWAY, layout, lines, PILL_LEAST, sizeOf, TYPE, WORDS_WIDE, type ShelfSpec, type StyleName } from "@/components/purna/xr/layout";
import { cmFor, degFor, pxPerCm, SHARP, stretch, typeFor, CAPITAL } from "@/lib/xr-size";
import { PLAY, sentenceOf } from "@/lib/play-text";
import { LANGS } from "@/lib/lang";
import { XR } from "@/lib/xr-text";
import type { SessionJson } from "@/lib/types";

describe("degrees and centimetres", () => {
  it("one degree is 1.75 cm a metre away, and twice that at two metres", () => {
    expect(cmFor(1, 100)).toBeCloseTo(1.745, 3);
    expect(cmFor(1, 200)).toBeCloseTo(3.49, 2);
    expect(degFor(cmFor(7, 83), 83)).toBeCloseTo(7, 9);
  });
  it("type is sized by its capitals, which are what people see", () => {
    expect(typeFor(1.8, 100, "display") * CAPITAL.display).toBeCloseTo(cmFor(1.8, 100), 9);
  });
  it("words are drawn as finely as the eye gets to see them, wherever they stand", () => {
    for (const away of [60, 100, 160]) expect(pxPerCm(away) / degFor(1, away)).toBeCloseTo(SHARP, 9);
    expect(pxPerCm(60)).toBeGreaterThan(pxPerCm(160));
  });
  it("letters lying on a low table are drawn taller, and never more than twice as tall", () => {
    expect(stretch(500, 1)).toBeCloseTo(1, 2);
    expect(stretch(45, 60)).toBeGreaterThan(stretch(80, 60));
    expect(stretch(1, 200)).toBe(2);
  });
});

// About as wide as Gabarito and Atkinson really run over a sentence, letter for letter (read from the fonts: 0.43 to 0.47).
const measure = (text: string, style: StyleName) => text.length * 0.47 * sizeOf(style);
const round = (l: number, lt: number, r: number, rt: number, feedback = "replay") => ({ near: { leftHits: l, leftTotal: lt, rightHits: r, rightTotal: rt }, settings: { feedback } }) as unknown as SessionJson;

describe("the shelf", () => {
  it("has big words: titles at least 1.8 degrees tall, the rest at least 1.1", () => {
    expect(TYPE.title.deg).toBeGreaterThanOrEqual(1.8);
    for (const s of Object.values(TYPE)) expect(s.deg).toBeGreaterThanOrEqual(1.1);
  });

  const w = XR.en, t = PLAY.en;
  const screens: Record<string, ShelfSpec> = {
    place: { title: w.set, line: w.setPinch },
    choose: { title: w.choose, pills: [{ id: "start", label: w.go, main: true }, { id: "side", label: t.right, above: w.miss }, { id: "move", label: w.move, under: true }], middle: "start" },
    learn: { pair: [w.broken, w.whole], pills: [{ id: "ok", label: w.ok, main: true }] },
    learnt: { pair: [w.broken, w.whole], pills: [{ id: "ok", label: w.ok, main: true }, { id: "move", label: w.move, under: true }], middle: "ok" },
    round: { title: t.h.biscuits, line: w.pinchOther },
    paused: { title: t.paused, pills: [{ id: "finish", label: w.end }, { id: "on", label: t.on, main: true }, { id: "move", label: w.move, under: true }], middle: "on" },
    ended: { title: t.ended },
    feel: { title: t.feelH, pills: [{ id: "fine", label: w.good, feel: "fine" }, { id: "tired", label: t.tired, feel: "tired" }, { id: "dizzy", label: t.dizzy, feel: "dizzy" }] },
    stop: { title: w.stop, line: w.stopB },
    flower: { title: sentenceOf(t, round(18, 20, 19, 20)), line: w.rest, pills: [{ id: "done", label: w.enough }, { id: "again", label: t.again, main: true }], middle: "again" },
  };
  it("is never wider than 46 degrees, and every button is at least 16 by 7 cm with 2 cm between", () => {
    for (const [name, spec] of Object.entries(screens)) for (const easy of [1, -1] as const) {
      const laid = layout({ ...spec, easy }, measure);
      expect(degFor(laid.w, AWAY), name).toBeLessThanOrEqual(46);
      expect(degFor(laid.h, AWAY), name).toBeLessThan(24);
      const low = Math.min(...laid.pills.map((p) => p.y)), row = laid.pills.filter((p) => p.y === low).sort((a, b) => a.x - b.x);
      for (const p of laid.pills) if (!row.includes(p)) { expect([p.id, p.x], `${name}: the main one by itself over the others`).toEqual([spec.middle, 0]); expect(p.y - p.h / 2 - Math.max(...row.map((q) => q.y + q.h / 2)), name).toBeGreaterThanOrEqual(1.99); }
      row.forEach((p, i) => {
        expect(p.w, name).toBeGreaterThanOrEqual(PILL_LEAST.w);
        expect(p.h, name).toBeGreaterThanOrEqual(PILL_LEAST.h);
        expect(Math.abs(p.x) + p.w / 2, `${name}: ${p.id} inside`).toBeLessThan(laid.w / 2);
        if (i) expect(p.x - p.w / 2 - (row[i - 1].x + row[i - 1].w / 2), name).toBeGreaterThanOrEqual(1.99);
      });
    }
  });
  it("keeps the main button in the middle and the other toward the side the person notices", () => {
    for (const easy of [1, -1] as const) for (const name of ["choose", "paused", "flower"]) {
      const { pills } = layout({ ...screens[name], easy }, measure), main = pills.find((p) => p.id === screens[name].middle)!, other = pills.find((p) => p !== main && p.id !== "move")!;
      expect(main.x).toBe(0);
      expect(Math.sign(other.x)).toBe(easy);
    }
  });
  // "Another round" is long, and once pushed Done out of the middle, for someone who had just said they were tired.
  it("keeps the main button in the very middle, whatever stands beside it, and inside the panel", () => {
    const wider = (t: string, s: StyleName) => measure(t, s) * 1.04;
    for (const { code } of LANGS) for (const easy of [1, -1] as const) for (const [main, other] of [
      [{ label: XR[code].go }, { label: PLAY[code].left, above: XR[code].miss }], [{ label: XR[code].go }, { label: PLAY[code].right, above: XR[code].miss }],
      [{ label: XR[code].enough }, { label: PLAY[code].again }], [{ label: PLAY[code].again }, { label: XR[code].enough }], [{ label: PLAY[code].on }, { label: XR[code].end }],
    ]) {
      const all = layout({ title: XR[code].choose, pills: [{ id: "main", main: true, ...main }, { id: "other", ...other }], middle: "main", easy }, wider), at = (id: string) => all.pills.find((p) => p.id === id)!;
      expect(at("main").x, `${code} ${main.label}`).toBe(0);
      if (at("other").x === 0) expect(at("main").y).toBeGreaterThan(at("other").y); else expect(Math.sign(at("other").x)).toBe(easy);
      for (const p of all.pills) expect(Math.abs(p.x) + p.w / 2, `${code} ${main.label}`).toBeLessThanOrEqual(all.w / 2);
    }
  });
  it("never lets words and buttons touch", () => {
    for (const [name, spec] of Object.entries(screens)) {
      const laid = layout(spec, measure), top = Math.max(0, ...laid.pills.map((p) => p.y + p.h / 2));
      for (const r of laid.rows) expect(r.y, name).toBeGreaterThan(top + 2);
      expect(Math.max(...laid.rows.map((r) => r.y + sizeOf(r.style) * 0.7)), name).toBeLessThan(laid.h - 2);
    }
  });
  it("breaks the sentence where a person would, in every language", () => {
    expect(lines(sentenceOf(t, round(2, 6, 5, 6)), "title", WORDS_WIDE, measure)).toEqual(["You found 2 of 6 on the left", "and 5 of 6 on the right."]);
    for (const { code } of LANGS) {
      const all = lines(sentenceOf(PLAY[code], round(2, 6, 5, 6)), "title", WORDS_WIDE, measure);
      expect(all.length, code).toBeLessThanOrEqual(3);
      expect(all.join(" ")).toBe(sentenceOf(PLAY[code], round(2, 6, 5, 6)));
    }
  });
});
