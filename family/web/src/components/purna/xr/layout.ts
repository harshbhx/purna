// The shelf's words and buttons, laid out. Sizes come from the design in degrees (lib/xr-size.ts); everything here is in
// centimetres for a shelf 100 cm from the eyes, and the shelf is scaled as a whole when it stands nearer or further.
// Pure sums: the widths of words are handed in, so the tests can check every screen without a canvas.
import { cmFor, typeFor, type Face } from "@/lib/xr-size";
import { USUAL_FIT, type Fit } from "@/lib/xr-view";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

/** How far from the eyes the shelf is designed for (cm). */
export const AWAY = 100;

export interface TypeStyle { face: Face; weight: number; /** Height of a capital, in degrees. */ deg: number; /** From one line to the next, in type sizes. */ leading: number }
export const TYPE = {
  title: { face: "display", weight: 760, deg: 1.9, leading: 1.14 },
  /** The same words where the view is too narrow for three lines of the big ones. */
  small: { face: "display", weight: 760, deg: 1.5, leading: 1.18 },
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
  /** Something that's seldom needed: on a line of its own under the others, and a little lower. */
  under?: boolean;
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
export interface PillBox { id: string; x: number; y: number; w: number; h: number; r: number; /** Its face stands beside its word, not over it. */ beside?: boolean }
/** Measured from the middle of the panel's lower edge: x to the right, y up. */
export interface Laid { w: number; h: number; rows: Row[]; pills: PillBox[] }

/** The least a button may measure (cm, a metre away): a hand pinches it from afar. */
export const PILL_LEAST = { w: 16, h: 7 };
const PILL = { h: 8, side: 4.6, gap: 2.8 }, UNDER = { h: 7.5, gap: 1.8 }, TILE = { w: 18, h: 17.6, r: 5.2 };
/** In a narrow view: three faces closer together, and if even that's too wide, each on a line of its own. */
const TIGHT = { w: 13, h: 15, r: 4.4, gap: 1.7, room: 2.6 }, BESIDE = { h: 9.2, face: 8.4, gap: 2 };
const PAD = { side: 5.6, slim: 3, top: 4.2, low: 3.8 }, GAP = 3.3;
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

/** `fit`: how wide the view lets it be (lib/xr-view.ts). Where there isn't room for a row the buttons stand closer, then one
 *  above another with the main one first, and long words take smaller letters before a fourth line. One that goes under the
 *  others shares the last line with the one before it, if there's room for both. */
export function layout(s: ShelfSpec, measure: Measure, fit: Fit = USUAL_FIT): Laid {
  const most = Math.min(PANEL_WIDE, fit.wide), side = most < WORDS_WIDE ? PAD.slim : PAD.side, room = most - side * 2, words = Math.min(WORDS_WIDE, room);
  const pills = (s.pills ?? []).filter((p) => !p.under), under = (s.pills ?? []).filter((p) => p.under), tiles = pills.some((p) => p.feel);
  let gap = PILL.gap;
  let box: Omit<PillBox, "id" | "x" | "y">[] = pills.map((p) => (tiles ? { w: Math.max(TILE.w, measure(p.label, "pill") + 5), h: TILE.h, r: TILE.r } : (() => {
    const w = Math.max(measure(p.label, "pill"), p.above ? measure(p.above, "above") : 0), h = p.above ? PILL.h + 1.4 : PILL.h;
    return { w: Math.max(p.main ? 24 : PILL_LEAST.w + 1, w + PILL.side * 2), h, r: h / 2 };
  })()));
  const across = () => sum(box.map((b) => b.w)) + gap * Math.max(0, box.length - 1);
  if (tiles && across() > room) {
    const wide = pills.map((p) => measure(p.label, "pill"));
    gap = TIGHT.gap;
    box = wide.map((w) => ({ w: Math.max(TIGHT.w, w + TIGHT.room), h: TIGHT.h, r: TIGHT.r }));
    if (across() > room) { const w = Math.min(room, Math.max(...wide) + BESIDE.face + PILL.side * 2); gap = BESIDE.gap; box = wide.map(() => ({ w, h: BESIDE.h, r: BESIDE.h / 2, beside: true })); }
  }
  // Everything is stacked from the lower edge up: buttons, the line, the title.
  const rows: Row[] = [], out: PillBox[] = [];
  let y = PAD.low, wide = 0;
  const lower = under.map((p) => ({ id: p.id, w: Math.min(room, Math.max(PILL_LEAST.w + 1, measure(p.label, "pill") + PILL.side * 2)), h: UNDER.h, r: UNDER.h / 2 }));
  let beside = box.length > 1 ? lower.pop() : undefined;
  if (beside) gap = BESIDE.gap;
  for (const b of lower.reverse()) { out.push({ ...b, x: 0, y: y + b.h / 2 }); y += b.h + (box.length > 1 ? UNDER.gap : BESIDE.gap); wide = Math.max(wide, b.w); }
  if (box.length) {
    const mid = s.middle ? pills.findIndex((p) => p.id === s.middle) : -1, easy = s.easy ?? 1, rowH = Math.max(...box.map((b) => b.h));
    // The main one is always in the very middle, where they look first. So a row takes as much room on its empty side as on
    // the other. The others give up some of the space round their words for that, and may come nearer the edge; where even
    // that's too wide, they stand one above another.
    const centred = () => (mid < 0 ? 0 : 2 * (across() - box[mid].w / 2)), least = most - PAD.low, was = box;
    if (centred() > least) {
      box = box.map((b, i) => (i === mid ? b : { ...b, w: Math.max(PILL_LEAST.w + 1, b.w - 2.6) }));
      gap = BESIDE.gap;
    }
    const rowW = across(), stacked = !!beside || rowW > room || box[0].beside || centred() > least;
    if (stacked) box = was;
    if (stacked) {
      const order = mid < 0 ? box.map((_, i) => i) : [mid, ...box.map((_, i) => i).filter((i) => i !== mid)];
      for (const i of order.reverse()) {
        const b = { ...box[i], w: Math.min(room, box[i].w) }, [w, w2] = beside ? [b.w, beside.w].map((x) => Math.max(PILL_LEAST.w, x - 2.6)) : [0, 0], all = w + BESIDE.gap + w2;
        if (beside && all <= most - PAD.low * 2) {
          out.push({ id: pills[i].id, ...b, x: (easy * (all - w)) / 2, y: y + b.h / 2, w }, { ...beside, x: (-easy * (all - w2)) / 2, y: y + b.h / 2, w: w2 });
          wide = Math.max(wide, all);
        } else {
          if (beside) { out.push({ ...beside, x: 0, y: y + beside.h / 2 }); y += beside.h + UNDER.gap; wide = Math.max(wide, beside.w); }
          out.push({ id: pills[i].id, x: 0, y: y + b.h / 2, ...b });
          wide = Math.max(wide, b.w);
        }
        beside = undefined;
        y += b.h + gap;
      }
      y += GAP - gap;
    } else {
      if (mid < 0) {
        let x = -rowW / 2;
        box.forEach((b, i) => { out.push({ id: pills[i].id, x: x + b.w / 2, y: y + rowH / 2, ...b }); x += b.w + gap; });
        wide = rowW;
      } else {
        out.push({ id: pills[mid].id, x: 0, y: y + rowH / 2, ...box[mid] });
        let x = box[mid].w / 2 + gap;
        box.forEach((b, i) => { if (i === mid) return; out.push({ id: pills[i].id, x: easy * (x + b.w / 2), y: y + rowH / 2, ...b }); x += b.w + gap; });
        wide = 2 * (x - gap);
      }
      y += rowH + GAP;
    }
  }
  const put = (text: string, style: StyleName, x: number, limit: number) => {
    const all = lines(text, style, limit, measure), step = sizeOf(style) * TYPE[style].leading;
    all.forEach((t, i) => rows.push({ text: t, style, x, y: y + (all.length - 1 - i) * step }));
    return { w: Math.max(...all.map((t) => measure(t, style))), h: (all.length - 1) * step + sizeOf(style) * 0.72 };
  };
  /** Big letters, unless they'd need a fourth line here, one word of them is wider than the line, or smaller ones would make
   *  two good lines out of three poor ones: "… on the left / and 5 of 6 on the right." */
  const titled = (text: string, limit: number): StyleName => {
    if (words >= WORDS_WIDE) return "title";
    const big = lines(text, "title", limit, measure).length;
    return big > 3 || text.split(" ").some((q) => measure(q, "title") > limit) || (big > 2 && lines(text, "small", limit, measure).length < 3) ? "small" : "title";
  };
  if (s.line) { const b = put(s.line, "line", 0, words); wide = Math.max(wide, b.w); y += b.h + (s.title || s.pair ? 2.7 : 0); }
  if (s.title) { const b = put(s.title, titled(s.title, words), 0, words); wide = Math.max(wide, b.w); y += b.h; }
  if (s.pair) {
    const col = Math.min(34, room / 2), at = [-col / 2 - 1, col / 2 + 1], inside = col - (col < 20 ? 0.8 : col < 34 ? 1.6 : 4);
    const style = s.pair.some((t) => titled(t, inside) === "small") ? "small" : "title", [l, r] = s.pair.map((t, i) => put(t, style, at[i], inside));
    wide = Math.max(wide, col * 2);
    y += Math.max(l.h, r.h);
  }
  if (!s.title && !s.pair && !s.line && box.length) y -= GAP;
  return { w: Math.min(most, wide + side * 2), h: y + PAD.top, rows, pills: out };
}
