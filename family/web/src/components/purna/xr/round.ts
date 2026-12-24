// A round: the same engine as everywhere (Assets/Scripts/Core) says what's on the table, what a pinch does and when a hint
// comes; this lights the lamps, rings the bell and keeps time. Nothing else is in view but the table, and one Finish pill at
// its near corner.
import { Matrix4, Vector3 } from "three";
import type { PurnaEngine } from "../../../../../../Assets/Scripts/Core/PurnaEngine";
import { BELL_GAIN, type Hand, type Side } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { pastDrift } from "@/lib/round";
import { catching } from "../table/motion";
import { settle, smooth, toward } from "./ease";
import { lying } from "./flower";
import type { Mark } from "./marks";
import { Pill } from "./pill";
import { petal, soft } from "./pieces";
import { GLASS } from "./slabs";
import { moodFor, noticed, type Stage, type Touch, type XrSet } from "./stage";
import { thing, type Thing } from "./table";

const GLOWS = 24;
/** Where Finish lies (cm from the table's middle, on the side they notice), and how big it is next to a pill on the shelf. Before a
 *  round it's Done that lies there; and nearer to them while they choose, clear of the last of the five things. */
const FINISH = new Vector3(44, 3.2, 18.5), CHOOSING = new Vector3(36, 3.2, 29), FINISH_SCALE = 0.8;

export class Round {
  readonly things: Thing[];
  readonly startedAt = new Date().toISOString();
  readonly whole: number;
  /** When it ended (seconds), or -1. */
  over = -1;
  private ids: string[]; private items; private litAt: number[]; private cueUntil = 0; private looks = 0; private gone = false;

  constructor(private p: Play, readonly e: PurnaEngine, readonly set: XrSet, private from: number) {
    const { s } = p;
    this.items = e.items("near");
    this.things = this.items.map((it) => ({ ...thing(set.theme, it.kind === "whole" ? null : it.chip, it.x, it.u, it.sizeCm), lift: s.calm ? 0 : -it.sizeCm, seen: s.calm ? 0 : 1, among: true }));
    this.ids = this.items.map((it) => `item:${it.id}`);
    this.litAt = this.items.map(() => -1);
    this.whole = this.items.filter((it) => it.kind === "whole").length;
    s.table.side = set.side;
    s.table.cue = "none";
    s.table.stand("round", this.things);
    s.table.dress(moodFor(set.theme, s, set.large));
    pastDrift(e, from, e.start(from).phase);
  }

  get found() { return this.e.litIds("near").length; }
  /** Off the table while that's being moved, and back on it. Meanwhile the round waits. */
  away(on: boolean) { const { s } = this.p; this.gone = on; s.table.stand("round", on ? [] : this.things); if (!on) s.table.dress(moodFor(this.set.theme, s, this.set.large)); }
  reach(each: Touch) { if (this.over < 0) for (let i = 0; i < this.items.length; i++) { const it = this.items[i]; each(this.ids[i], it.x, 1.2, it.u, it.sizeCm / 2 + 1.2); } }

  /** A pinch on one of them, or whatever they press with. What it was, for whoever watches along. */
  pinch(id: string, t: number, yaw: number, hand?: Hand, by = ""): { id: number; ok: boolean } | null {
    const i = this.ids.indexOf(id), it = this.items[i];
    if (!it || this.over >= 0) return null;
    if (by === "a look") this.looks++;
    const kind = this.e.pinch(t, it.id, yaw, hand);
    if (kind === "lit") { this.litAt[i] = t; this.p.s.sound.light(it.x, it.u); if (this.set.theme !== "lamps") this.p.rise(it.x, it.u, t); }
    else if (kind === "chipped") { this.things[i].rocked = t; this.p.s.sound.tick(it.x, it.u); }
    return kind === "lit" || kind === "chipped" ? { id: it.id, ok: kind === "lit" } : null;
  }

  /** The table was set for someone who looks and holds, and a hand took over. Before a look has pressed anything, that makes it
   *  a round played by hand, and the record should say so. */
  byHand() { if (!this.looks) this.e.settings.input = "pinch"; }

  /** Tells the engine the time and where the head points, and passes on its hints. `say` shows a line for a moment, `rang` tells
   *  whoever watches along. True once the round has ended by itself. */
  tick(t: number, yaw: number, say: (words: string) => void, rang?: (by: "bell" | "light", from: Side | "C") => void): boolean {
    if (this.over >= 0) return false;
    const { e, set, p: { s } } = this, w = s.words, f = e.tick(t, yaw), from: Side = f.cueSide === "R" ? "R" : "L", lit = e.settings.cueMode !== "sound", gain = BELL_GAIN[set.bellVolume] * (set.large ? 1.7 : 1);
    if (f.cue === "hint1" && f.cueCentre) { s.sound.bell(null, gain); say(w.bellAhead); rang?.("bell", "C"); }        // only an alert, with no side
    else if (f.cue !== "none") {
      const first = f.cue === "hint1", bell = first ? f.cueSound : !f.cueLight;
      if (bell) s.sound.bell(from, gain);
      s.table.cue = lit ? f.cue : "none";
      s.table.cueAt = t;
      this.cueUntil = t + (first ? 1.4 : 3);
      say(bell ? w.bell(from) : w.light(from));
      rang?.(bell ? "bell" : "light", from);
    }
    if (t > this.cueUntil) s.table.cue = "none";
    s.table.beam = lit ? f.beamLevel : 0;
    return e.phase === "replay" || e.phase === "report";
  }

  /** The round is over: a no-op for the engine when it ended by itself. */
  end(t: number) { this.e.finish(t); this.over = t; this.p.s.table.cue = "none"; this.p.s.table.beam = 0; }

  /** `going`: seconds since what's left on the table began to sink away, or -1. True once it's gone. */
  update(t: number, dt: number, going: number, pointed: ReadonlySet<string> | null): boolean {
    const { calm } = this.p.s, lamps = this.set.theme === "lamps";
    for (let i = 0; i < this.things.length; i++) {
      const it = this.things[i];
      it.lit = this.litAt[i] < 0 ? 0 : calm ? 1 : catching(t - this.litAt[i] + 0.02);
      it.over = !!pointed?.has(this.ids[i]);
      if (calm) it.seen = toward(it.seen, going < 0 ? 1 : 0, dt / 0.35);
      else it.lift = going < 0 ? -it.size * (1 - settle((t - this.from) / 0.42)) : -(it.size + 1) * smooth(going / 0.5);
      if (!lamps && i < GLOWS) this.p.glow(i, it, going < 0 && !this.gone ? Math.min(1, it.lit) * 0.5 : 0, dt);
    }
    if (going < 0.6) return false;
    this.p.s.table.stand("round", []);
    return true;
  }
}

/** What rounds share: the Finish pill, the warm glow under a found thing, and the petal of light that rises from it. */
export class Play {
  readonly finish: Pill;
  /** The pill's frame, in room centimetres. */
  readonly frame = new Matrix4();
  private lies = ""; private glows: Mark[]; private petals: { mark: Mark; at: number; x: number; z: number }[];

  constructor(readonly s: Stage) {
    this.finish = new Pill(s.slabs, s.over);
    this.glows = Array.from({ length: GLOWS }, () => s.flat.take().cut(soft(s.sheet)).ink(GLASS.marigold).glow(1));
    this.petals = Array.from({ length: 4 }, () => ({ mark: s.flat.take().cut(petal(s.sheet)).ink([1, 0.78, 0.36]).glow(0.7), at: -9, x: 0, z: 0 }));
  }
  /** Lays Finish at the near corner on the side they notice, just off the practice area, tilted up to face them. `above`: a
   *  small sign on it, over the word. */
  place(table: Matrix4, side: Side, label: string, above?: string, choosing = false) {
    const { s } = this, lies = choosing ? CHOOSING : FINISH, at = lies.clone().setX(lies.x * noticed(side)).applyMatrix4(table);
    const to = s.eye.clone().lerp(at, 0).sub(at), lean = new Vector3(to.x * 0.6, to.y, to.z).normalize();
    const x = new Vector3(lean.z, 0, -lean.x).normalize(), y = lean.clone().cross(x);
    this.frame.makeBasis(x.multiplyScalar(FINISH_SCALE), y.multiplyScalar(FINISH_SCALE), lean.multiplyScalar(FINISH_SCALE)).setPosition(at);
    const now = `${side} ${label} ${choosing}`;
    if (this.lies !== now) { this.lies = now; this.finish.seen = 0; }     // another word, or somewhere else: it comes there anew
    this.finish.set({ id: "finish", label, above }, { id: "finish", x: 0, y: 0, w: 19.5, h: above ? 9.8 : 8.4, r: above ? 4.9 : 4.2 }, s.sheet);
  }
  rise(x: number, z: number, t: number) { const p = this.petals.reduce((a, b) => (b.at < a.at ? b : a)); Object.assign(p, { at: t, x, z }); }
  glow(i: number, it: Thing, to: number, dt: number) { const g = this.glows[i].fade(to, dt); if (to > 0) g.at(LIE, it.x, -it.z, 0.05, it.size * 3, it.size * 3); }

  update(t: number, dt: number, on: boolean) {
    this.finish.live = on;
    this.finish.seen = toward(this.finish.seen, on ? 1 : 0, dt / 0.25);
    this.finish.step(dt);
    this.finish.draw(this.frame);
    for (const p of this.petals) {
      const k = (t - p.at) / 0.9, up = k >= 0 && k < 1 && !this.s.calm;
      p.mark.alpha(up ? Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.08)) * 0.8 : 0);
      if (up) p.mark.at(UPRIGHT, p.x, 5 + 6 * settle(k), p.z, 1.9, 3.4);
    }
  }
}
const LIE = lying(), UPRIGHT = lying(0, 0, 0, Math.PI / 2);
