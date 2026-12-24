// The shelf: a pane of night glass standing at the far edge of the table, with a title, a line and up to four pills. It
// stands in the room, turned once to face the person, and stays put. What it says changes in place: the old words go, the
// pane takes its new size, the new words come.
import { Matrix4 } from "three";
import { pxPerCm } from "@/lib/xr-size";
import { between, settle, toward } from "./ease";
import { AWAY, layout, sizeOf, TYPE, type Laid, type ShelfSpec } from "./layout";
import type { Fit } from "@/lib/xr-view";
import type { Mark, Marks } from "./marks";
import { Pill } from "./pill";
import type { Sheet } from "./sheet";
import { GLASS, type Slab, type Slabs } from "./slabs";

const THICK = 1, PILLS = 4;
/** How long the pane takes to come, to change, and to go (seconds). */
const COME = 0.36, CHANGE = 0.32, GO = 0.2;

/** One set of words and pills. There are two, so the old can go while the new comes. */
class Leaf {
  rows: { mark: Mark; x: number; y: number; w: number; h: number; on: boolean }[] = [];
  pills: Pill[] = [];
  seen = 0;
  constructor(slabs: Slabs, private marks: Marks) { for (let i = 0; i < PILLS; i++) this.pills.push(new Pill(slabs, marks)); }
  set(spec: ShelfSpec, laid: Laid, sheet: Sheet) {
    // As many as the words need: a line left out would change what they say.
    while (this.rows.length < laid.rows.length) this.rows.push({ mark: this.marks.take(), x: 0, y: 0, w: 0, h: 0, on: false });
    this.rows.forEach((r, i) => {
      const from = laid.rows[i];
      r.on = !!from;
      if (!from) return;
      const em = sizeOf(from.style), w = sheet.word(from.text, TYPE[from.style], em * pxPerCm(AWAY));
      r.mark.cut(w).ink(from.style === "line" ? GLASS.soft : GLASS.white);
      r.x = from.x;
      r.w = w.wide * em;
      r.h = (w.h / w.size) * em;
      r.y = from.y + w.base * em;
    });
    this.pills.forEach((p, i) => { const s = spec.pills?.[i], b = laid.pills.find((q) => q.id === s?.id); if (s && b) p.set(s, b, sheet); else p.clear(); });
  }
}

export class Shelf {
  /** The middle of the pane's lower edge; x to the right, y up the pane, z toward the person. Room centimetres. */
  readonly frame = new Matrix4();
  private pane: Slab;
  private leaves: [Leaf, Leaf];
  private on = 0;
  private want = false;
  private shown = 0;
  private from = { w: 40, h: 12 }; private to = { w: 40, h: 12 }; private k = 1;
  private measure: (text: string, style: keyof typeof TYPE) => number;

  /** `look`: how wide it may be, and whether the lenses only add light: a dark pane would be a grey veil there, so the
   *  words stand in the room by themselves, as they do on the glasses (docs/02-DESIGN.md §11). */
  constructor(private slabs: Slabs, marks: Marks, private sheet: Sheet, private calm: boolean, private look: { readonly fit: Fit; readonly adds: boolean }) {
    this.pane = slabs.take();
    this.pane.skin(GLASS.panel, GLASS.solid, GLASS.hair, GLASS.hairline);
    this.leaves = [new Leaf(slabs, marks), new Leaf(slabs, marks)];
    this.measure = sheet.measure(sizeOf);
  }

  /** What it would measure, before it's shown: where it stands depends on how tall it is. */
  size(spec: ShelfSpec): Laid { return layout(spec, this.measure, this.look.fit); }

  /** Shows new words. Where there were none, the pane comes up out of the table. */
  show(spec: ShelfSpec) {
    const laid = this.size(spec), first = this.shown <= 0.02;
    if (!first) this.on ^= 1;
    this.leaves[this.on].set(spec, laid, this.sheet);
    this.leaves[this.on].seen = 0;
    this.from = first ? { w: laid.w, h: laid.h } : { w: this.w, h: this.h };
    this.to = { w: laid.w, h: laid.h };
    this.k = first ? 1 : 0;
    this.want = true;
  }
  hide() { this.want = false; }
  get up() { return this.want; }
  get w() { return between(this.from.w, this.to.w, settle(this.k)); }
  get h() { return between(this.from.h, this.to.h, settle(this.k)); }
  /** How much of it shows, for its shadow on the table. */
  get seen() { return settle(this.shown); }
  get pills(): Pill[] { return this.leaves[this.on].pills; }

  step(dt: number) {
    this.shown = toward(this.shown, this.want ? 1 : 0, dt / (this.want ? COME : GO));
    this.k = this.calm && this.leaves[this.on ^ 1].seen <= 0 ? 1 : toward(this.k, 1, dt / CHANGE);
    const old = this.leaves[this.on ^ 1], now = this.leaves[this.on];
    old.seen = toward(old.seen, 0, dt / 0.12);
    // The new words wait until the old ones are nearly gone, so two lines never lie over each other.
    if (this.want && old.seen < 0.2) now.seen = toward(now.seen, 1, dt / 0.26);
    const pane = this.seen, w = this.w, h = this.h, sink = this.calm ? 0 : (1 - pane) * -3;
    this.pane.at(this.frame, 0, h / 2 + sink, -THICK / 2, w, h, THICK, 4.5).seen(this.look.adds ? 0 : pane).now(0, 0, 0, 0);
    for (const leaf of [old, now]) {
      const a = settle(leaf.seen) * pane, rise = sink - (this.calm ? 0 : (1 - settle(leaf.seen)) * 1);
      for (const r of leaf.rows) { r.mark.alpha(r.on ? a : 0); if (r.on && a > 0) r.mark.at(this.frame, r.x, r.y + rise, 0.07, r.w, r.h); }
      leaf.pills.forEach((p, i) => {
        p.live = leaf === now && this.want;
        p.seen = p.spec ? a : 0;
        p.step(dt);
        p.draw(this.frame, rise);
        if (leaf !== now || !this.slabs.over[i]) return;          // three of them throw a shadow; a fourth is there only while somebody watches along
        const b = p.place;
        this.slabs.over[i].set(b.x, b.y + rise - h / 2 - sink, p.spec ? b.w / 2 : 0, b.h / 2);
        this.slabs.held[i].set(p.lift, b.r, p.seen, 0);
      });
    }
  }
}
