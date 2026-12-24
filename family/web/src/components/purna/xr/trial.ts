// A test of the headset itself: three lamps to light, one at each end of the table and one in the middle, then a bell from
// one side and from the other. It's as short as it can be and still touch every part a round needs: words, pointing,
// pressing, the table, the light, where sound comes from, and how far the head has to turn.
import type { Side } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import type { HeadsetReport } from "@/lib/xr-report";
import { catching } from "../table/motion";
import { settle, toward } from "./ease";
import { moodFor, type Stage, type Touch } from "./stage";
import { thing, type Thing } from "./table";

/** Where they stand (cm from the table's middle): as far apart as anything in a round. */
const AT = [{ at: "left", x: -31, z: 11 }, { at: "middle", x: 0, z: -13 }, { at: "right", x: 31, z: 11 }] as const, SIZE = 8.5;
/** The bell comes this long after the question (seconds). */
const RINGS_AFTER = 1;

export class Trial {
  readonly reached: HeadsetReport["reached"] = [];
  readonly heard: HeadsetReport["heard"] = [];
  private things: Thing[] = []; private litAt = [-1, -1, -1];
  private on = false; private since = 0; private last = 0; private misses = 0;
  private bells: [Side, Side]; private ringAt = -1;

  constructor(private s: Stage) { const first: Side = Math.random() < 0.5 ? "L" : "R"; this.bells = [first, first === "L" ? "R" : "L"]; }

  show(t: number) {
    const up = this.s.calm ? 0 : -SIZE;
    this.things = AT.map(({ x, z }) => ({ ...thing("lamps", null, x, z, SIZE), lift: up, seen: this.s.calm ? 0 : 1 }));
    this.s.table.stand("trial", this.things);
    this.s.table.dress(moodFor("lamps", this.s, false));
    this.on = true;
    this.since = this.last = t;
  }
  hide(t: number) { if (this.on) { this.on = false; this.since = t; } }
  reach(each: Touch) { if (this.on) this.things.forEach((it, i) => { if (this.litAt[i] < 0) each(`try:${i}`, it.x, 1.2, it.z, SIZE / 2 + 1.2); }); }

  /** A pinch on one of them; true once all three are lit. `head`: which way it was turned (degrees, left is positive). */
  press(id: string, t: number, head: number, by: string): boolean {
    const i = Number(id.slice(4)), it = this.things[i];
    if (it && this.litAt[i] < 0) {
      this.litAt[i] = t;
      this.s.sound.light(it.x, it.z);
      this.reached.push({ at: AT[i].at, seconds: t - this.last, misses: this.misses, head, by });
      this.last = t;
      this.misses = 0;
    }
    return this.reached.length === AT.length;
  }
  /** A pinch that landed on nothing. */
  miss() { this.misses++; }

  /** Asks about the next bell. */
  ask(t: number) { this.rang = null; this.ringAt = t + RINGS_AFTER; }
  /** Which side they heard it from, or null for not at all. True after the last one. */
  said(side: Side | null): boolean { this.heard.push({ rang: this.bells[this.heard.length], said: side }); return this.heard.length >= this.bells.length; }

  /** The side the last bell came from, for whoever plays this without ears (e2e/xr.spec.ts). */
  rang: Side | null = null;

  update(t: number, dt: number, pointed: ReadonlySet<string>) {
    if (this.ringAt > 0 && t > this.ringAt) { this.ringAt = -1; this.s.sound.bell((this.rang = this.bells[Math.min(this.heard.length, 1)]), 1); }
    if (!this.things.length) return;
    const s = t - this.since, { calm } = this.s;
    this.things.forEach((it, i) => {
      it.lit = this.litAt[i] < 0 ? 0 : calm ? 1 : catching(t - this.litAt[i] + 0.02);
      it.over = this.on && pointed.has(`try:${i}`);
      if (calm) it.seen = toward(it.seen, this.on ? 1 : 0, dt / 0.35);
      else it.lift = this.on ? -SIZE * (1 - settle(s / 0.42)) : toward(it.lift, -SIZE * 1.2, dt * 40);
    });
    if (!this.on && s > 0.6) { this.things = []; this.s.table.stand("trial", []); }
  }
}
