// What's on the table today: the five things stand on felt mats in a shallow arc, big enough to know from across a room, or
// like the five on a die where the view is too narrow for that.
// The chosen one rises off its mat, turns slowly, and has its name in front of it. When a therapist has chosen the round,
// only the thing this device uses stands there. Before the first round, the lesson: a whole one and a broken one, to try.
import { THEMES, type Side, type Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { pxPerCm, typeFor } from "@/lib/xr-size";
import { ARC, DIE, onDie } from "@/lib/xr-view";
import { catching } from "../table/motion";
import { between, settle, smooth, toward } from "./ease";
import { lying } from "./flower";
import type { Mark } from "./marks";
import { modelOf } from "./models";
import { felt, halo, soft } from "./pieces";
import { GLASS } from "./slabs";
import { CLEAR, closeness, noticed, type Stage, type Touch } from "./stage";
import { thing, type Thing } from "./table";

/** Where each stands at first, from the middle outward: lamps, then toward the side they notice. The chosen one always has the
 *  middle, right under Start: picking another brings it there, and the one that was there takes its place. */
const PLACES: Record<Theme, number> = { lamps: 0, flowers: 1, cups: -1, apples: 2, biscuits: -2 };
/** Sizes in centimetres: twice what they are in a round, with a hand's width between them. */
const SIZE = 13, APART = 18.8, MAT = 17.2, LIFT = 5.6, REST = 0.45;
/** On a die: how far each of the four is from the chosen one, to its side, behind it and in front of it (cm). */
const FOUR = { side: 14, back: 15, front: 17.5 };
/** How long it takes to come to the middle (seconds). */
const MOVE = 0.42;
/** How tall each is for its width, flame and leaf and all; and its highest edge, for the shelf to hang clear of: a cup's is its far rim. */
const TALL: Record<Theme, number> = { lamps: 0.78, flowers: 0.48, cups: 0.65, apples: 0.98, biscuits: 0.15 };
const highest = (theme: Theme, size: number, lift: number, z: number) => ({ y: lift + size * TALL[theme], z: theme === "cups" ? z - size / 2 : z });

interface Choice { theme: Theme; id: string; slot: number; was: number; it: Thing }

export class Choosing {
  private all: Choice[] = []; private mats: Thing[] = [];
  private shades: Mark[]; private rounds: Mark[]; private rings: Mark[]; private name: Mark;
  private on = false; private since = 0; private moved = -9; private named = "";
  /** Whether they stand like the five on a die, and how much smaller and closer together everything is for this view. */
  private get die() { return onDie(this.s.fit); }
  private get k() { return closeness(this.s, this.die ? DIE : ARC); }
  private get size() { return SIZE * this.k; }
  private get mat() { return MAT * this.k; }

  constructor(private s: Stage) {
    const f = felt(s.sheet), h = halo(s.sheet);
    this.shades = THEMES.map(() => shadeUnder(s));
    this.rounds = THEMES.map(() => s.flat.take().cut(f).ink([0.36, 0.23, 0.52]));
    this.rings = THEMES.map(() => s.flat.take().cut(h).ink(GLASS.marigold));
    this.name = s.flat.take().ink(GLASS.white);
  }

  private spot(slot: number) {
    const { k } = this;
    return this.die ? { x: Math.sign(slot) * FOUR.side * k, z: -2 + (Math.abs(slot) > 1 ? -FOUR.back : slot ? FOUR.front : 0) * k } : { x: slot * APART * k, z: -4 + slot * slot * 2.7 * k };
  }
  /** How far the chosen one comes up. An apple is twice as tall as the rest, so it needs less to be seen. */
  private lifted(theme: Theme) { return (theme === "apples" ? 3 : LIFT) * this.k; }

  show(t: number, chosen: Theme, side: Side, theirs: boolean) {
    const way = noticed(side), up = this.s.calm ? REST : -this.size;
    this.all = (theirs ? [chosen] : THEMES).map((theme) => {
      const slot = theme === chosen ? 0 : theme === "lamps" ? PLACES[chosen] * way : PLACES[theme] * way, { x, z } = this.spot(slot);
      return { theme, id: `thing:${theme}`, slot, was: slot, it: { ...thing(theme, null, x, z, this.size), lift: up } };
    });
    this.mats = this.all.map((_, i) => { const { x, z } = this.spot(theirs ? 0 : i - 2); return { ...thing("mat", null, x, z, this.mat), seen: 0 }; });
    this.s.table.stand("choosing", [...this.mats, ...this.all.map((c) => c.it)]);
    this.s.table.side = side;
    const pool = (dark: number): [number, number, number, number] => (this.die ? [24, 20, 20, dark] : [46, 14, 20, dark]);
    this.s.table.dress(this.s.adds ? { ...CLEAR, pool: pool(0) } : this.s.own ? { day: 0.44, moon: 0.05, clear: 0.12, pool: pool(0.5) } : { day: 0, moon: 0.3, clear: 0.8, pool: pool(0) });
    this.on = true;
    this.since = t;
    this.moved = -9;
    this.named = "";
  }
  hide(t: number) { if (this.on) { this.on = false; this.since = t; } }
  /** Brings one to the middle. */
  pick(theme: Theme, t: number) {
    const now = this.all.find((c) => c.theme === theme), was = this.all.find((c) => c.slot === 0);
    if (!now || !was || now === was) return;
    for (const c of this.all) c.was = c.slot;
    was.slot = now.slot;
    now.slot = 0;
    this.moved = t;
  }
  /** The other side was picked: the arc is mirrored, so what comes next stays toward the side they notice. */
  turn(t: number) { for (const c of this.all) { c.was = c.slot; c.slot = -c.slot; } this.moved = t; }

  /** The highest edges of what's lifted, and how near they are, so the shelf can hang clear of them: the far rim of a cup, an apple's leaf. */
  get tops() { const { z } = this.spot(0), back = this.spot(2).z; return THEMES.flatMap((x) => [highest(x, this.size, this.lifted(x), z), ...(this.die ? [highest(x, this.size, REST, back)] : [])]); }
  /** The chosen one needs no pointing at: it stands in front of Start, and a hand's ray may pass through it on its way there. */
  reach(each: Touch) { if (this.on) for (const { it, id, slot } of this.all) if (slot) each(id, it.x, it.lift + it.size * 0.3, it.z, it.size * 0.42); }
  at(theme: Theme): Thing | undefined { return this.all.find((c) => c.theme === theme)?.it; }

  update(t: number, dt: number, pointed: ReadonlySet<string>) {
    if (!this.all.length) return;
    const { calm } = this.s, model = !!modelOf("mat"), k = calm ? 1 : smooth((t - this.moved) / MOVE);
    let named = "", over = -9;
    for (const c of this.all) {
      const { it } = c, mid = this.on && c.slot === 0, here = this.on && pointed.has(c.id), a = this.spot(c.was), b = this.spot(c.slot), far = Math.min(1, Math.abs(c.slot - c.was));
      if (here) { named = c.theme; over = c.slot; }
      it.x = between(a.x, b.x, k);
      it.z = between(a.z, b.z, k) + (c.was === 0 && far ? Math.sin(Math.PI * k) * 7 : 0);       // the one that leaves goes round the front of the one that comes
      it.over = here;
      const rest = mid ? this.lifted(c.theme) : here ? 1.6 : REST;
      if (calm) { it.lift = mid ? this.lifted(c.theme) : REST; it.seen = toward(it.seen, this.on ? 1 : 0, dt / 0.3); }
      else it.lift = this.on ? toward(it.lift, rest + (mid && far ? Math.sin(Math.PI * k) * 5 : 0), dt * (it.lift < 0 ? 48 : 30)) : toward(it.lift, -it.size, dt * 48);
      it.lit = toward(it.lit, mid && (c.theme === "lamps" || c.theme === "cups") ? 1 : 0, dt / 0.35);
      if (mid && !calm) it.turn += dt * 0.5;
    }
    this.mats.forEach((m, i) => {
      const slot = this.mats.length > 1 ? i - 2 : 0;
      m.seen = model ? toward(m.seen, this.on ? 1 : 0, dt / 0.3) : 0;
      under(this.shades[i], m).fade(this.on ? 0.6 : 0, dt, 0.3);
      // Drawn ones, until the real mats have arrived. They can arrive while these are out, so these go away either way.
      this.rounds[i].at(LIE, m.x, -m.z, 0.06, this.mat, this.mat).fade(this.on && !model ? 0.96 : 0, dt, 0.3);
      this.rings[i].at(LIE, m.x, -m.z, 0.09, this.mat + 2.6 * this.k, this.mat + 2.6 * this.k).fade(this.on && slot === 0 ? 1 : slot === over ? 0.6 : 0, dt);
    });
    named ||= this.all.find((c) => c.slot === 0)!.theme;
    if (this.on && named !== this.named) this.write(named as Theme);
    this.name.fade(this.on && k > 0.6 ? 1 : 0, dt, 0.16);
    if (!this.on && t - this.since > 0.6) { this.all = []; this.s.table.stand("choosing", []); }
  }
  /** Its name, propped up a little in front of the mat like a card; on a die, in front of all five. */
  private write(theme: Theme) {
    const c = this.all.find((q) => q.theme === theme)!, x = this.die ? 0 : this.spot(c.slot).x, { z } = this.spot(this.die && this.all.length > 1 ? 1 : c.slot), em = typeFor(2.1, 62, "display") * (0.4 + 0.6 * this.k), w = this.s.sheet.word(this.s.words.names[theme], { face: "display", weight: 740 }, em * pxPerCm(62));
    this.name.cut(w).at(lying(x, z + this.mat / 2 + 8.4 * (0.3 + 0.7 * this.k), 1.7, 0.75), 0, 0, 0, w.wide * em, (w.h / w.size) * em).alpha(0);
    this.named = theme;
  }
}

/** The rule, shown once for whatever is on the table: the whole one on the side they notice, and a broken one. Then they try
 *  it, because picking something in a headset is the hard part for many people, not searching (docs/17-IN-A-HEADSET.md): the
 *  whole one lights, and the broken one ticks and stays as it is, the same as in a round. */
const LESSON = 15.5, ASIDE = 17, FELT = LESSON * 1.32, RULE = ["rule:whole", "rule:broken"];
export class Lesson {
  /** When the whole one was picked (seconds), or -1. */
  picked = -1;
  private theme: Theme = "lamps";
  get tops() { return [highest(this.theme, LESSON * this.k, REST, 0)]; }
  private get k() { return closeness(this.s, ASIDE + FELT / 2); }
  private things: Thing[] = []; private mats: Thing[] = []; private on = false; private since = 0;
  private shades: Mark[];
  constructor(private s: Stage) { this.shades = [0, 1].map(() => shadeUnder(s)); }
  show(t: number, theme: Theme, side: Side) {
    const { k } = this, way = noticed(side), big = LESSON * k, up = this.s.calm ? REST : -big;
    const whole = { ...thing(theme, null, ASIDE * k * way, 0, big), lift: up }, broken = { ...thing(theme, side === "R" ? "L" : "R", -ASIDE * k * way, 0, big), lift: up };
    this.theme = theme;
    this.picked = -1;
    this.things = [whole, broken];
    whole.among = broken.among = true;            // the lesson shows what a round will
    this.mats = this.things.map((q) => ({ ...thing("mat", null, q.x, q.z, FELT * k), seen: 0 }));
    this.s.table.stand("lesson", [...this.mats, ...this.things]);
    this.s.table.dress(this.s.adds ? { ...CLEAR, pool: [36, 15, 20, 0] } : this.s.own ? { day: 0.4, moon: 0.05, clear: 0.3, pool: [36, 15, 20, 0.5] } : { day: 0, moon: 0.3, clear: 0.8, pool: [36, 15, 20, 0] });
    this.on = true;
    this.since = t;
  }
  hide(t: number) { if (this.on) { this.on = false; this.since = t; } }
  reach(each: Touch) { if (this.on) this.things.forEach((it, i) => each(RULE[i], it.x, REST + it.size * 0.25, it.z, it.size * 0.55)); }
  press(id: string, t: number) {
    const i = RULE.indexOf(id), it = this.things[i];
    if (!it) return;
    if (i) { it.rocked = t; this.s.sound.tick(it.x, it.z); } else if (this.picked < 0) { this.picked = t; this.s.sound.light(it.x, it.z); }
  }
  update(t: number, dt: number, pointed: ReadonlySet<string>) {
    if (!this.things.length) return;
    const s = t - this.since, { calm } = this.s;
    for (let i = 0; i < 2; i++) {
      const it = this.things[i];
      if (calm) it.seen = toward(it.seen, this.on ? 1 : 0, dt / 0.3);
      else it.lift = this.on ? REST - (LESSON + REST) * (1 - settle(s / 0.42)) : toward(it.lift, -LESSON * 1.2, dt * 46);
      if (i === 0) it.lit = this.on && this.picked >= 0 ? (calm ? 1 : catching(t - this.picked + 0.02)) : toward(it.lit, 0, dt / 0.2);
      it.over = this.on && pointed.has(RULE[i]);
      this.mats[i].seen = toward(this.mats[i].seen, this.on ? 1 : 0, dt / 0.3);
      under(this.shades[i], this.mats[i]).fade(this.on ? 0.6 : 0, dt, 0.3);
    }
    if (!this.on && s > 0.6) { this.things = []; this.s.table.stand("lesson", []); }
  }
}
/** The felt's own shadow on the table. */
const shadeUnder = (s: Stage) => s.flat.take().cut(soft(s.sheet)).ink([0.02, 0, 0.04]);
const under = (m: Mark, mat: Thing) => m.at(LIE, mat.x + 0.3, -mat.z - 0.9, 0.04, mat.size * 1.4, mat.size * 1.4);
const LIE = lying();
