// The shelf's words and buttons, laid out. Sizes come from the design in degrees (lib/xr-size.ts); everything here is in
// centimetres for a shelf 100 cm from the eyes, and the shelf is scaled as a whole when it stands nearer or further.
// Pure sums: the widths of words are handed in, so the tests can check every screen without a canvas.
import { cmFor, typeFor, type Face } from "@/lib/xr-size";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

/** How far from the eyes the shelf is designed for (cm). */
export const AWAY = 100;

export interface TypeStyle { face: Face; weight: number; /** Height of a capital, in degrees. */ deg: number; /** From one line to the next, in type sizes. */ leading: number }
export const TYPE = {
  title: { face: "display", weight: 760, deg: 1.9, leading: 1.14 },
  line: { face: "text", weight: 520, deg: 1.18, leading: 1.36 },
  pill: { face: "display", weight: 720, deg: 1.5, leading: 1.1 },
  above: { face: "text", weight: 600, deg: 1.1, leading: 1.2 },
} satisfies Record<string, TypeStyle>;
export type StyleName = keyof typeof TYPE;
/** The type size of a style on the shelf (cm). */
export const sizeOf = (s: StyleName): number => typeFor(TYPE[s].deg, AWAY, TYPE[s].face);

export interface PillSpec {
  id: string; label: string;
  /** A few words over the label, for a button that shows what's set now. */
  above?: string;
  /** The one to press: marigold. */
  main?: boolean;
  /** A face over the word, for how a round felt: reading can be the hard part after a stroke. */
  feel?: Comfort;
  off?: boolean;
}
export interface ShelfSpec {
  title?: string; line?: string;
  /** Two short titles side by side, each over the thing on the table that it's about. */
  pair?: [left: string, right: string];
  pills?: PillSpec[];
  /** Which pill stands in the middle; the others go toward the side the person notices. Without it, the row is centred. */
  middle?: string;
  /** Where the noticed side is: 1 right, -1 left. */
  easy?: 1 | -1;
}

export interface Row { text: string; style: StyleName; /** Its middle, and its baseline's height. */ x: number; y: number }
export interface PillBox { id: string; x: number; y: number; w: number; h: number; r: number }
/** Measured from the middle of the panel's lower edge: x to the right, y up. */
export interface Laid { w: number; h: number; rows: Row[]; pills: PillBox[] }

/** The least a button may measure (cm, a metre away): a hand pinches it from afar. */
export const PILL_LEAST = { w: 16, h: 7 };
const PILL = { h: 8, side: 4.6, gap: 2.8 }, TILE = { w: 18, h: 17.6, r: 5.2 };
const PAD = { side: 5.6, top: 4.2, low: 3.8 }, GAP = 3.3;
/** The widest words may run before they take a second line, and the widest the panel may ever be (cm). */
export const WORDS_WIDE = 66, PANEL_WIDE = cmFor(46, AWAY);

export type Measure = (text: string, style: StyleName) => number;

/** Words that a second line reads well from: "… on the left / and 5 of 6 on the right." */
const STARTS = new Set(["and", "y", "et", "e", "और"]);

/** Words over as few lines as they need, the lines about as long as each other. */
export function lines(text: string, style: StyleName, wide: number, measure: Measure): string[] {
  const words = text.split(" ");
  if (measure(text, style) <= wide) return [text];
  const joint = words.findIndex((w, i) => i > 1 && STARTS.has(w)), halves = [words.slice(0, joint).join(" "), words.slice(joint).join(" ")];
  if (joint > 0 && halves.every((h) => measure(h, style) <= wide)) return halves;
  const fit = (limit: number): string[] => {
    const out: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (line && measure(next, style) > limit) { out.push(line); line = w; } else line = next;
    }
    return line ? [...out, line] : out;
  };
  const least = fit(wide).length;
  let lo = Math.max(...words.map((w) => measure(w, style))), hi = wide;
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (fit(mid).length <= least) hi = mid; else lo = mid; }
  return fit(hi);
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export function layout(s: ShelfSpec, measure: Measure): Laid {
  const pills = s.pills ?? [], tiles = pills.some((p) => p.feel);
  const box = pills.map((p) => (tiles ? { w: Math.max(TILE.w, measure(p.label, "pill") + 5), h: TILE.h, r: TILE.r } : (() => {
    const w = Math.max(measure(p.label, "pill"), p.above ? measure(p.above, "above") : 0), h = p.above ? PILL.h + 1.4 : PILL.h;
    return { w: Math.max(p.main ? 24 : PILL_LEAST.w + 1, w + PILL.side * 2), h, r: h / 2 };
  })()));
  const rowH = Math.max(0, ...box.map((b) => b.h)), rowW = sum(box.map((b) => b.w)) + PILL.gap * Math.max(0, box.length - 1);
  // Everything is stacked from the lower edge up: buttons, the line, the title.
  const rows: Row[] = [], out: PillBox[] = [];
  let y = PAD.low, wide = 0;
  if (box.length) {
    const mid = s.middle ? pills.findIndex((p) => p.id === s.middle) : -1, easy = s.easy ?? 1;
    if (mid < 0) {
      let x = -rowW / 2;
      box.forEach((b, i) => { out.push({ id: pills[i].id, x: x + b.w / 2, y: y + rowH / 2, ...b }); x += b.w + PILL.gap; });
      wide = rowW;
    } else {
      out.push({ id: pills[mid].id, x: 0, y: y + rowH / 2, ...box[mid] });
      let x = box[mid].w / 2 + PILL.gap;
      box.forEach((b, i) => { if (i === mid) return; out.push({ id: pills[i].id, x: easy * (x + b.w / 2), y: y + rowH / 2, ...b }); x += b.w + PILL.gap; });
      wide = 2 * (x - PILL.gap);
    }
    y += rowH + GAP;
  }
  const put = (text: string, style: StyleName, x: number, limit: number) => {
    const all = lines(text, style, limit, measure), step = sizeOf(style) * TYPE[style].leading;
    all.forEach((t, i) => rows.push({ text: t, style, x, y: y + (all.length - 1 - i) * step }));
    return { w: Math.max(...all.map((t) => measure(t, style))), h: (all.length - 1) * step + sizeOf(style) * 0.72 };
  };
  if (s.line) { const b = put(s.line, "line", 0, WORDS_WIDE); wide = Math.max(wide, b.w); y += b.h + (s.title || s.pair ? 2.7 : 0); }
  if (s.title) { const b = put(s.title, "title", 0, WORDS_WIDE); wide = Math.max(wide, b.w); y += b.h; }
  if (s.pair) {
    const col = 34, [l, r] = [put(s.pair[0], "title", -col / 2 - 1, col - 4), put(s.pair[1], "title", col / 2 + 1, col - 4)];
    wide = Math.max(wide, col * 2);
    y += Math.max(l.h, r.h);
  }
  if (!s.title && !s.pair && !s.line && box.length) y -= GAP;
  return { w: Math.min(PANEL_WIDE, wide + PAD.side * 2), h: y + PAD.top, rows, pills: out };
}
