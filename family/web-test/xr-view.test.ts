// Any headset, measured: what its view is like, how words and things are fitted into it, how steadily it draws, and what a
// test of it comes to. The views are the makers' own numbers where they give them (docs/headsets.md has the sources).
import { describe, expect, it } from "vitest";
import { AWAY, layout, sizeOf, TYPE, type ShelfSpec, type StyleName } from "@/components/purna/xr/layout";
import { ALONG } from "@/lib/along-text";
import { LANGS } from "@/lib/lang";
import { PLAY, sentenceOf } from "@/lib/play-text";
import type { SessionJson } from "@/lib/types";
import { Pace } from "@/lib/xr-pace";
import { judge, ready, reportText, type HeadsetReport } from "@/lib/xr-report";
import { degFor } from "@/lib/xr-size";
import { followsEyes } from "@/lib/xr-support";
import { XR_TEST } from "@/lib/xr-test-text";
import { XR } from "@/lib/xr-text";
import { afterDizzy } from "@/lib/xr-words";
import { ARC, DIE, onDie, sized, fitOf, reachOf, USUAL_VIEW, viewOf, type Eye } from "@/lib/xr-view";

/** An eye's projection from how far it sees to each side (degrees), the way WebXR gives it. */
function eye(left: number, right: number, up: number, down: number, width = 1680, height = 1760): Eye {
  const [l, r, u, d] = [left, right, up, down].map((a) => Math.tan((a * Math.PI) / 180)), n = 0.05, f = 60;
  return { projection: [2 / (l + r), 0, 0, 0, 0, 2 / (u + d), 0, 0, (r - l) / (l + r), (u - d) / (u + d), -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0], width, height };
}
/** Two eyes, each seeing further out than in. */
const pair = (out: number, inward: number, up: number, down: number, w?: number, h?: number) => [eye(out, inward, up, down, w, h), eye(inward, out, up, down, w, h)];
/** The kinds of view there are: a wide headset, Meta's lighter glasses, Magic Leap, HoloLens, SPECS, Spectacles, and a phone in a cardboard holder. */
const VIEWS: Record<string, Eye[]> = {
  wide: pair(54, 40, 44, 55), light: pair(37, 37, 25, 43), tall: pair(22, 22, 27, 27, 1440, 1760), low: pair(22.1, 22.1, 15.1, 15.1, 1440, 950), small: pair(15, 15, 21, 21, 1100, 1450), smallest: pair(13.5, 13.5, 19.2, 19.2, 550, 800), cardboard: pair(30, 30, 40, 40, 600, 800),
};

describe("a headset's view", () => {
  it("is read back from its projection, and both eyes together see only what each of them does", () => {
    const [l] = pair(54, 40, 44, 55), r = reachOf(l.projection);
    expect([r.left, r.right, r.up, r.down].map((x) => Math.round(x))).toEqual([54, 40, 44, 55]);
    const v = viewOf(VIEWS.wide);
    expect([Math.round(v.wide), Math.round(v.tall), v.eyes]).toEqual([80, 99, 2]);
    expect(viewOf([eye(30, 30, 45, 45)]).eyes).toBe(1);
  });
  it("is as sharp as the pixels in a degree straight ahead", () => {
    const flat = viewOf([eye(45, 45, 45, 45, 2000, 2000)]);
    expect(flat.sharp).toBeCloseTo(1000 * Math.tan(Math.PI / 180), 0);
    expect(viewOf(VIEWS.cardboard).sharp).toBeLessThan(13);
  });
  it("falls back on the usual one when a headset says nothing sensible", () => {
    expect(viewOf([])).toEqual(USUAL_VIEW);
    expect(viewOf([{ projection: new Array(16).fill(0), width: 0, height: 0 }])).toEqual(USUAL_VIEW);
  });
  it("changes nothing where there's room for everything", () => {
    const f = fitOf(viewOf(VIEWS.wide));
    expect(degFor(f.wide, AWAY)).toBeCloseTo(46, 6);
    expect([f.big, sized(f, ARC), sized(f, 27.2), f.flower]).toEqual([1, 1, 1, 1]);
    expect(onDie(f)).toBe(false);
  });
  it("brings things closer together in a narrow one, and makes letters bigger in a coarse one", () => {
    const [small, tall] = [VIEWS.small, VIEWS.tall].map((v) => fitOf(viewOf(v)));
    expect(sized(tall, ARC)).toBeCloseTo(0.52, 2);
    expect([onDie(tall), onDie(small)]).toEqual([false, true]);
    expect(sized(small, DIE) / sized(small, ARC)).toBeGreaterThan(1.8);                       // on a die they're nearly twice what they'd be in a row
    expect(fitOf(viewOf(VIEWS.cardboard)).big).toBeGreaterThan(1.1);
  });
  it("makes everything on the shelf bigger with Large and clear, as far as the view has room, and never wider than it", () => {
    for (const [name, eyes] of Object.entries(VIEWS)) {
      const v = viewOf(eyes), usual = fitOf(v), large = fitOf(v, true);
      expect(large.big, name).toBeGreaterThanOrEqual(usual.big);
      expect((Math.atan((large.wide * large.big) / 200) * 360) / Math.PI, name).toBeLessThanOrEqual(Math.max(58, v.wide * 0.89));
      if (v.wide > 80) expect(large.big, name).toBeGreaterThanOrEqual(1.3);
    }
  });
  it("has all five things to choose from in view at once, even in the narrowest", () => {
    // Someone looking down at them is 70 cm away, and each eye sees a little further out on its own side.
    for (const [name, eyes] of Object.entries(VIEWS)) {
      const v = viewOf(eyes), f = fitOf(v), out = onDie(f) ? DIE : ARC;
      expect(out * sized(f, out), name).toBeLessThan(70 * Math.tan((v.wide * Math.PI) / 360) - 3.2);
      expect(sized(f, out), name).toBeGreaterThanOrEqual(0.5);
    }
  });
  it("shows the whole flower to both eyes, and its counts with it, in the narrowest too", () => {
    for (const [name, eyes] of Object.entries({ ...VIEWS, phone: [eye(16.5, 16.5, 34, 34)] })) {
      const v = viewOf(eyes), half = 70 * Math.tan((v.wide * Math.PI) / 360) - (v.eyes > 1 ? 3.2 : 0), k = fitOf(v).flower;
      expect(17 * k, name).toBeLessThan(half - 3.5);
      expect(k, name).toBeGreaterThanOrEqual(0.55);
    }
    expect(fitOf(viewOf(VIEWS.tall)).flower).toBe(1);
    // The counts lie some 58 cm away. Side by side they need 4 cm each at the very least, or their figures are too small to read.
    for (const [name, eyes] of Object.entries(VIEWS)) {
      const v = viewOf(eyes), { counts } = fitOf(v);
      expect(counts, name).toBeLessThan(58 * Math.tan((v.wide * Math.PI) / 360) - 3.2);
      expect(counts, name).toBeGreaterThan(8);
    }
  });
});

// About as wide as Gabarito and Atkinson really run over a sentence (web-test/xr-size.test.ts); Mukta's Devanagari a little less.
const measure = (text: string, style: StyleName) => text.length * 0.47 * sizeOf(style);
const round = { near: { leftHits: 18, leftTotal: 20, rightHits: 19, rightTotal: 20 }, settings: { feedback: "replay" } } as unknown as SessionJson;
/** Everything the shelf ever says, in one language. */
function screens(lang: (typeof LANGS)[number]["code"]): Record<string, ShelfSpec> {
  const w = XR[lang], t = PLAY[lang], q = XR_TEST[lang].words, feel = (["fine", "tired", "dizzy"] as const).map((id) => ({ id, label: id === "fine" ? w.good : t[id], feel: id }));
  const yes = [{ id: "yes", label: q.yes, main: true }, { id: "no", label: q.no }], move = { id: "move", label: w.move, under: true };
  return {
    place: { title: w.set, line: w.setOutline }, pull: { title: w.set, line: w.setOutlinePull }, hold: { title: w.set, line: w.setHold }, raise: { title: w.set, line: w.setRaise },
    choose: { title: w.choose, line: w.startRaise, pills: [{ id: "start", label: w.go, main: true }, { id: "side", label: t.right, above: w.miss }, move], middle: "start" },
    check: { title: t.check.h, line: t.check.lede, pills: [{ id: "start", label: w.go, main: true }], middle: "start" },
    learn: { pair: [w.broken, w.whole], pills: [{ id: "ok", label: w.ok, main: true }] }, learnt: { pair: [w.broken, w.whole], pills: [{ id: "ok", label: w.ok, main: true }, move], middle: "ok" }, attempt: { pair: [w.broken, w.whole], line: w.tryPull }, stuck: { pair: [w.broken, w.whole], line: w.tryPull, pills: [{ id: "ok", label: w.ok, main: true }, move], middle: "ok" }, rise: { title: w.rise, line: w.riseB },
    round: { title: t.h.biscuits, line: w.pinchOther }, trigger: { title: t.h.biscuits, line: w.pull }, paused: { title: t.paused, pills: [{ id: "on", label: t.on, main: true }, { id: "finish", label: w.end }, move], middle: "on" },
    lying: { title: w.choose, line: w.below, pills: [{ id: "start", label: w.go, main: true }, { id: "side", label: t.right, above: w.miss }, move], middle: "start" }, lesson: { pair: [w.broken, w.whole], line: w.below, pills: [{ id: "ok", label: w.ok, main: true }, move], middle: "ok" },
    early: { title: w.set, line: w.setDown }, watched: { title: t.paused, pills: [{ id: "on", label: t.on, main: true }, { id: "finish", label: w.end }, { id: "alone", label: ALONG[lang].stop }, move], middle: "on" },
    ended: { title: t.ended }, feel: { title: t.feelH, pills: feel }, ...Object.fromEntries(afterDizzy({ stop: w.stop, stopB: w.stopB, dizzyB: t.dizzyB }).map((x, i) => [`dizzy ${i + 1}`, x])),
    flower: { title: sentenceOf(t, round), line: w.rest, pills: [{ id: "done", label: w.enough, main: true }, { id: "again", label: t.again }], middle: "done" },
    see: { title: q.see, line: q.seeB, pills: yes, middle: "yes" }, reach: { title: q.reach, line: q.reachB, pills: [{ id: "skip", label: q.skip }] }, stand: { title: q.stand, pills: yes, middle: "yes" },
    hear: { title: q.hear, pills: [{ id: "bell:L", label: t.left }, { id: "bell:", label: q.none }, { id: "bell:R", label: t.right }] }, well: { title: q.well, pills: feel }, over: { title: q.over },
  };
}

describe("the shelf in any view", () => {
  for (const [name, eyes] of Object.entries(VIEWS)) it(`fits a ${name} one, in every language: nothing cut, nothing over anything else`, () => {
    const view = viewOf(eyes), fit = fitOf(view);
    for (const { code } of LANGS) for (const [screen, spec] of Object.entries(screens(code))) for (const easy of [1, -1] as const) {
      const at = `${code} ${screen}`, laid = layout({ ...spec, easy }, measure, fit), pills = laid.pills;
      expect(degFor(laid.w * fit.big, AWAY), at).toBeLessThanOrEqual(view.wide);
      expect(laid.rows.length, `${at}: lines`).toBeLessThanOrEqual(9);
      expect(degFor(laid.h * fit.big, AWAY), `${at}: how tall`).toBeLessThan(view.tall * 0.97);
      expect(pills.map((p) => p.id).sort(), at).toEqual((spec.pills ?? []).map((p) => p.id).sort());
      for (const r of laid.rows) expect(Math.abs(r.x) + measure(r.text, r.style) / 2, `${at}: "${r.text}"`).toBeLessThanOrEqual(laid.w / 2);
      pills.forEach((p, i) => {
        expect(Math.abs(p.x) + p.w / 2, `${at}: ${p.id}`).toBeLessThanOrEqual(laid.w / 2);
        expect(Math.min(p.w * fit.big, p.h * fit.big * 1.6), `${at}: ${p.id} is big enough to hit`).toBeGreaterThanOrEqual(12);
        for (const q of pills.slice(i + 1)) expect(Math.max(Math.abs(p.x - q.x) - (p.w + q.w) / 2, Math.abs(p.y - q.y) - (p.h + q.h) / 2), `${at}: ${p.id} and ${q.id}`).toBeGreaterThanOrEqual(1.5);
      });
      const top = Math.max(0, ...pills.map((p) => p.y + p.h / 2));
      for (const r of laid.rows) expect(r.y, `${at}: words over buttons`).toBeGreaterThan(top + 1.5);
    }
  });
  it("puts the main button first, nearest the words, where buttons stand one above another", () => {
    const { pills } = layout(screens("en").choose, measure, fitOf(viewOf(VIEWS.small)));
    expect(pills.find((p) => p.id === "start")!.y).toBeGreaterThan(pills.find((p) => p.id === "side")!.y);
    expect(pills.every((p) => p.x === 0)).toBe(true);
  });
  it("keeps letters people can read in all of them", () => { for (const s of Object.values(TYPE)) expect(s.deg).toBeGreaterThanOrEqual(1.1); });
});

describe("how steadily a headset draws", () => {
  /** `n` frames, each this many ms after the last; how often it asked for less. */
  const run = (p: Pace, n: number, ms: (i: number) => number, from = 1000) => { let t = from, asked = 0; for (let i = 0; i < n; i++) { t += ms(i); if (p.frame(t)) asked++; } return asked; };
  it("leaves a steady one alone, whatever its rate, and forgives a hiccup", () => {
    for (const rate of [60, 72, 90, 120]) expect(run(new Pace(rate), 2000, () => 1000 / rate)).toBe(0);
    expect(run(new Pace(null), 2000, () => 1000 / 72)).toBe(0);
    expect(run(new Pace(90), 2000, (i) => (i % 40 ? 11.1 : 60))).toBe(0);
  });
  it("asks for less, one step at a time, while frames keep coming late, and never more than three times", () => {
    const p = new Pace(72);
    expect(run(p, 330, () => 27)).toBe(1);
    expect(p.eased).toBe(1);
    expect(run(p, 3000, () => 27, 20_000)).toBe(2);
    expect(p.eased).toBe(3);
    expect(p.lateShare).toBeGreaterThan(0.95);
    expect(p.at(0.5)).toBe(27);
  });
  it("doesn't count the time it was off the head", () => {
    const p = new Pace(72);
    run(p, 200, () => 13.9);
    p.rest();
    run(p, 200, () => 13.9, 90_000);
    expect(p.longest).toBeLessThan(20);
  });
});

const good: HeadsetReport = {
  schema: "purna.headset.v1", at: "2026-12-24T10:00:00.000Z", browser: "Chrome/142 VR", model: "Quest 3", gpu: "Adreno (TM) 740", mode: "immersive-ar", can: { ar: true, vr: true }, blend: "alpha-blend", features: ["local", "hit-test", "hand-tracking"], second: "",
  view: { wide: 80, tall: 96, sharp: 20.4, eyes: 2, width: 1680, height: 1760 }, inputs: [{ way: "tracked-pointer", hand: "right", profiles: ["generic-hand"], joints: true }], surface: 1.4, sound: "running",
  pace: { rate: 72, frames: 4000, middle: 14, slow: 14, longest: 31, late: 0.004, eased: 0 }, lost: { times: 0, seconds: 0 }, read: true,
  reached: [{ at: "middle", seconds: 2, misses: 0, head: 1, by: "a hand" }, { at: "right", seconds: 3, misses: 0, head: -24, by: "a hand" }, { at: "left", seconds: 6, misses: 1, head: 25, by: "a hand" }],
  stand: true, heard: [{ rang: "L", said: "L" }, { rang: "R", said: "R" }], held: false, well: "fine",
};
const line = (r: HeadsetReport, id: string) => judge(r).find((l) => l.id === id)?.is;

describe("what a test of the headset comes to", () => {
  it("is ready when everything a round needs works", () => {
    expect(judge(good).every((l) => l.is === "yes")).toBe(true);
    expect(ready(judge(good))).toBe(true);
  });
  it("says no to what doesn't work, and isn't ready without words, pressing or both ends of the table", () => {
    expect(ready(judge({ ...good, read: false }))).toBe(false);
    expect(ready(judge({ ...good, reached: good.reached.slice(0, 2) }))).toBe(false);
    expect(ready(judge({ ...good, read: null, reached: [], stand: null, heard: [], well: null }))).toBe(false);
    expect(line({ ...good, heard: [{ rang: "L", said: "R" }, { rang: "R", said: "R" }] }, "sound")).toBe("no");
    expect(line({ ...good, pace: { ...good.pace, late: 0.4 } }, "pace")).toBe("no");
    expect(line({ ...good, well: "dizzy" }, "well")).toBe("no");
    expect(line({ ...good, stand: false }, "stand")).toBe("no");
  });
  it("tells apart what works with something to know: no sound from the right side doesn't stop a round, and neither does look and hold", () => {
    const r: HeadsetReport = { ...good, second: "plain", held: true, surface: null, lost: { times: 1, seconds: 0.4 }, pace: { ...good.pace, eased: 1 }, heard: [{ rang: "L", said: null }, { rang: "R", said: "R" }] };
    expect(["opened", "press", "surface", "track", "pace"].map((id) => line(r, id))).toEqual(["so", "so", "so", "so", "so"]);
    expect(ready(judge(r))).toBe(true);
    expect(line({ ...good, mode: "immersive-vr" }, "surface")).toBeUndefined();
  });
  it("has a sentence for every answer it can give, in every language", () => {
    const cases: HeadsetReport[] = [good, { ...good, second: "layers", held: true, surface: null, lost: { times: 2, seconds: 1 }, pace: { ...good.pace, late: 0.1 }, reached: good.reached.map((x) => ({ ...x, head: 0 })) },
      { ...good, read: false, stand: false, reached: [], heard: [{ rang: "L", said: null }], well: "tired", lost: { times: 9, seconds: 8 }, pace: { ...good.pace, late: 0.5 } }, { ...good, read: null, reached: [], stand: null }];
    for (const { code } of LANGS) for (const r of cases) for (const l of judge(r)) if (l.is !== "skip") expect(XR_TEST[code].lines[l.id][l.is], `${code} ${l.id} ${l.is}`).toBeTruthy();
  });
  it("writes a report that says what it measured, and nothing of anybody's body", () => {
    const text = reportText(good);
    for (const has of ["Quest 3", "Adreno (TM) 740", "immersive-ar, alpha-blend", "80 by 96 degrees", "rang left, heard left", "surface found after 1.4 s", "4000", "late 0.4%"]) expect(text).toContain(has);
    expect(text).toContain("There are no names and no rounds in this: only the headset, and how these two minutes in it went.");
    expect(text).not.toMatch(/\bmm\b|apart/);                    // a headset knows how far their eyes are apart, and that's nobody's business
    expect(text).not.toMatch(/undefined|NaN|null/);
  });
});

describe("eyes with a pinch", () => {
  it("are expected in Safari on a headset, and nowhere else", () => {
    expect(followsEyes("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15")).toBe(true);
    expect(followsEyes("Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/41.0 Chrome/142.0.0.0 VR Safari/537.36")).toBe(false);
    expect(followsEyes("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36")).toBe(false);
  });
});
