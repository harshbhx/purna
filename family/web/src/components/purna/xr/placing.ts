// Finding the table: the corners of the practice area lie on it, with the mark in the middle, wherever the person looks.
// Set down, the eight petals open outward one by one, from the side they notice to the side they miss.
import { Quaternion, Vector3 } from "three";
import type { Side } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { couldBeTable, headingOf, placeByLook, placeOnSurface, Stillness, wrap, type Placement } from "@/lib/xr-math";
import { smooth } from "./ease";
import { lying } from "./flower";
import type { Mark } from "./marks";
import { corner, petal } from "./pieces";
import { GLASS } from "./slabs";
import type { Stage } from "./stage";

/** The order the mark's eight petals open in, from its right to its left. */
const FROM_RIGHT = [2, 0, 1, 3, 5, 7, 6, 4];
/** Look and hold: it's set once the head has stayed on one place for this long (seconds). */
const HOLD_S = 2.5;

export class Placing {
  private corners: Mark[]; private petals: Mark[];
  private surface = new Vector3(); private foundAt = -9; private hit = new Vector3();
  private held = new Stillness();
  private set = -1;

  constructor(private s: Stage) {
    const c = corner(s.sheet), p = petal(s.sheet);
    this.corners = Array.from({ length: 4 }, () => s.flat.take().cut(c).ink(GLASS.marigold));
    this.petals = Array.from({ length: 8 }, (_, i) => s.flat.take().cut(p).ink(i < 4 ? GLASS.white : GLASS.marigold));
  }

  /** Where the table would go now. `found`: the level surface they're looking at, if the headset knows of one. If it doesn't,
   *  the outline goes where they look, up and down as well, so it can be laid on a table by eye. */
  follow(t: number, dt: number, was: Placement | null, found: Float32Array | undefined, head: Vector3, q: Quaternion): Placement {
    if (found && found[5] > 0.85 && couldBeTable(this.hit.set(found[12], found[13], found[14]), head)) { this.surface.copy(this.hit); this.foundAt = t; }
    const want = t - this.foundAt < 1 ? placeOnSurface(this.surface, head) : placeByLook(head, q);
    // Softly, so a small shake of the head doesn't shake the table.
    if (was && !this.s.calm) { const k = 1 - Math.exp(-dt * 9); want.origin.lerpVectors(was.origin, want.origin, k); want.yaw = was.yaw + wrap(want.yaw - was.yaw) * k; }
    return want;
  }
  /** Look and hold: true once the head has stayed where it is for a moment. `looking`: the headset can find surfaces and is
   *  still at it, so the wait only starts when there's a table to hold still on. A phone can need a few seconds for that. */
  still(t: number, ahead: Vector3, q: Quaternion, looking: boolean): boolean {
    if (looking && t - this.foundAt > 1) { this.held.again(); return false; }
    return this.held.seconds(t, headingOf(q), Math.asin(Math.max(-1, Math.min(1, ahead.y)))) > HOLD_S;
  }
  /** Holding still begins anew. */
  again() { this.held.again(); }
  /** Set down. */
  open(t: number) { this.set = t; this.s.sound.light(0, 0, 0.7); }

  /** `on`: still being placed. `faint`: a round is on, and the corners show where it ends. */
  update(t: number, dt: number, on: boolean, faint: boolean, side: Side) {
    const { calm } = this.s, breathe = calm ? 1 : 1 + 0.045 * Math.sin(t * 2.1), since = this.set < 0 ? -1 : t - this.set;
    for (let i = 0; i < 4; i++) { const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1; this.corners[i].at(LIE, x * (35 - 4.5), y * (22.5 - 4.5), 0.1, 9 * x, 9 * y).fade(on ? 1 : faint ? 0.34 : 0, dt); }
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * Math.PI) / 4, nth = side === "R" ? 7 - FROM_RIGHT[i] : FROM_RIGHT[i], k = since < 0 ? 0 : smooth((since - nth * 0.065) / 0.44);
      const r = 4.05 * breathe + (calm ? 0 : k * 7), size = breathe * (calm ? 1 : 1 + k * 0.35);
      this.petals[i].at(LIE, Math.sin(a) * r, Math.cos(a) * r, 0.12, 4.05 * size, 6.5 * size, a);
      if (since < 0) this.petals[i].fade(on ? 1 : 0, dt); else this.petals[i].alpha(1 - k);
    }
  }
}
const LIE = lying();
