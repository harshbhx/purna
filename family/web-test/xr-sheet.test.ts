// The one sheet every word, shadow and ring in a headset is cut from (components/purna/xr/sheet.ts). A sitting asks it for more
// than it can hold, so it has to use its room again without ever drawing over something that's still in view.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AWAY, lines, sizeOf, TYPE, WORDS_WIDE, type StyleName } from "@/components/purna/xr/layout";
import { corner, dot, felt, gauge, halo, petal, ring, soft } from "@/components/purna/xr/pieces";
import { faceCut } from "@/components/purna/xr/pill";
import { Sheet, type Cut } from "@/components/purna/xr/sheet";
import { petalSize } from "@/lib/flower";
import { LANGS, type Lang } from "@/lib/lang";
import { PLAY } from "@/lib/play-text";
import { pxPerCm } from "@/lib/xr-size";
import { XR } from "@/lib/xr-text";
import { afterDizzy } from "@/lib/xr-words";

const WIDE = 2048, HIGH = 2560;
type Box = [x: number, y: number, x1: number, y1: number];
const box = (c: Cut): Box => { const x = c.u * WIDE, y = c.v * HIGH; return [x, y, x + c.w, y + c.h]; };
const over = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

beforeEach(() => {
  // A canvas that only knows how wide words are: a little over half their height a letter, as Gabarito's are.
  const g = new Proxy({ font: "", measureText(this: { font: string }, t: string) { return { width: t.length * 0.54 * Number(/([\d.]+)px/.exec(this.font)?.[1] ?? 10) }; } } as Record<string, unknown>, { get: (o, k: string) => (k in o ? o[k] : () => ({ addColorStop() {} })) });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(g as never);
  vi.stubGlobal("Path2D", class {});
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** How big a flower's outlines and shadows are, for so many petals (flower.ts). */
const petalOf = (n: number) => { const { r0, r1, w } = petalSize(n), wide = w * 0.68, long = (r1 - r0) * 0.34, fine = pxPerCm(70); return { outline: [(wide + 1.4) * fine, (long + 1.4) * fine], shade: [(wide + 5) * 5, (long + 5) * 5] } as const; };
/** The pieces a sitting asks for, screen by screen, the way index.ts and flower.ts do. */
function* sitting(sheet: Sheet, lang: Lang, rounds: number): Generator<Cut[]> {
  const t = PLAY[lang], x = XR[lang], say = (style: StyleName, ...all: string[]) => all.map((s) => sheet.word(s, TYPE[style], sizeOf(style) * pxPerCm(AWAY)));
  const name = (s: string) => sheet.word(s, { face: "display", weight: 740 }, 3.3 * pxPerCm(62)), halves = (s: string) => { const w = s.split(" "), m = Math.ceil(w.length / 2); return [w.slice(0, m).join(" "), w.slice(m).join(" ")]; };
  yield [...say("title", x.set), ...say("line", x.setPinch)];
  yield [...say("title", x.choose), ...say("pill", x.go, t.left), ...say("above", x.miss), ...["Lamps", "Flowers", "Cups", "Apples", "Biscuits"].map(name)];
  yield [...halves(x.whole), ...halves(x.broken)].flatMap((s) => say("title", s)).concat(say("pill", x.ok));
  for (let i = 0; i < rounds; i++) {
    const n = [4, 6, 8, 10][i % 4], l = (i * 7) % (n + 1), r = (i * 5) % (n + 1);
    yield [...say("title", t.h.lamps), ...say("line", x.pinch), ...say("pill", x.end)];
    yield [...say("title", t.bell("L")), ...say("pill", x.end)];
    yield [...say("title", t.light("L")), ...say("pill", x.end)];
    yield [...say("title", t.feelH), ...say("pill", x.good, t.tired, t.dizzy)];
    const big = 6 * pxPerCm(74), small = 3.2 * pxPerCm(74), counts = [`${l} of ${n}`, `${r} of ${n}`].map((s) => sheet.word(s, { face: "display", weight: 820 }, big)), sides = [t.left, t.right].map((s) => sheet.word(s, { face: "text", weight: 600 }, small));
    const { outline, shade } = petalOf(n * 2), flower = [sheet.cut(`outline|${n * 2}`, ...outline, () => {}), sheet.cut(`shade|${n * 2}`, ...shade, () => {}), ...counts, ...sides];
    yield [...flower, ...halves(t.heard("L", l, n)).flatMap((s) => say("title", s)), ...halves(t.heard("R", r, n)).flatMap((s) => say("title", s)), ...say("line", x.rest), ...say("pill", t.again, x.enough)];
  }
  for (const { title, line } of dizzy(lang)) yield [...(title ? say("title", title) : []), ...say("line", ...lines(line, "line", WORDS_WIDE, (s, style) => s.length * 0.54 * sizeOf(style)))];
}
/** What stands there after "Dizzy": the most words a sitting ever shows, one shelf after another. */
const dizzy = (lang: Lang) => afterDizzy({ stop: XR[lang].stop, stopB: XR[lang].stopB, dizzyB: PLAY[lang].dizzyB });

describe("the sheet", () => {
  it("never cuts a word out of what's in view, or out of a shadow, however long the sitting, in any language", () => {
    for (const { code: lang } of LANGS) {
      const sheet = new Sheet(), kept = [soft, petal, corner, felt, halo, ring, gauge, dot].map((f) => f(sheet)).concat((["fine", "tired", "dizzy"] as const).map((f) => faceCut(sheet, f, 150)));
      let before: Cut[] = [], screens = 0;
      for (const now of sitting(sheet, lang, 40)) {
        screens++;
        const all = [...new Map([...now, ...before].map((c) => [`${c.u},${c.v},${c.w},${c.h}`, c])).values()];      // the last screen is still leaving
        for (const c of all) {
          const b = box(c);
          expect(b[0] >= 0 && b[1] >= 0 && b[2] <= WIDE && b[3] <= HIGH, `${lang}, screen ${screens}: inside the sheet`).toBe(true);
          for (const k of kept) expect(over(b, box(k)), `${lang}, screen ${screens}: over a shadow or a ring`).toBe(false);
          for (const d of all) if (d !== c) expect(over(b, box(d)), `${lang}, screen ${screens}: two words in one place`).toBe(false);
        }
        before = now;
      }
      expect(screens).toBe(203 + dizzy(lang).length);
    }
  });
  it("gives back the same piece for the same words while it has them", () => {
    const sheet = new Sheet(), a = sheet.word("Finish", TYPE.pill, 66), b = sheet.word("Finish", TYPE.pill, 66);
    expect(b).toEqual(a);
    expect(sheet.word("Finish", TYPE.title, 84)).not.toEqual(a);
  });
});
