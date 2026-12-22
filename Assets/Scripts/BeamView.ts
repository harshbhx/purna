// The marigold light standing on the edge of the table, on the side that's harder to notice. It points to the SIDE, never to a
// thing on the table. Levels 3 to 0 are full, medium, faint and off (docs/02-DESIGN.md section 3).
// Safety (design brief): nothing changes brightness more than three times a second and nothing flicks fully on and off, so every
// change here is a smooth ease, and a pulse is one slow swell a second.

import { MARIGOLD, smooth } from "./Brand";
import { Side } from "./Core/PurnaTypes";
import { draw, mesh, ownPaint, tint } from "./Meshes";
import { pool, shaft } from "./Shapes";

const LEVEL_OPACITY = [0, 0.35, 0.6, 0.9]; // level 0..3
const FADE_PER_S = 2; // how fast it eases toward its level
const PULSE_S = 1; // one swell a second
export const BEAM_HEIGHT_CM = 25;
const BEAM_WIDTH_CM = 11; // glow and all; its bright middle is about 1.5
export const TABLE_HALF_WIDTH_CM = 35;

export class BeamView {
  readonly root: SceneObject;
  private paint: Material;
  private side: Side = "L";
  private level = 3;
  private opacity = 0;
  private pulseLeft = 0; // swells still to come
  private pulseT = 0;
  private sweepT = -1; // below 0: not sweeping
  private sweepTotal = 0;
  private visible = true;
  private vis = 1; // Feel neglect hides it too

  constructor(parent: SceneObject, base: Material, private still = false) {
    this.root = global.scene.createSceneObject("Beam");
    this.root.setParent(parent);
    this.paint = ownPaint(base, MARIGOLD, 0, false);
    const s = draw(this.root, "Shaft", mesh("shaft", shaft), this.paint, 8), f = draw(this.root, "Foot", mesh("pool", () => pool()), this.paint, 7);
    s.obj.getTransform().setLocalScale(new vec3(BEAM_WIDTH_CM, BEAM_HEIGHT_CM, 1));
    f.obj.getTransform().setLocalPosition(new vec3(0, 0.08, 0));
    f.obj.getTransform().setLocalScale(new vec3(8, 1, 8));
    this.place("L");
  }

  /** The edge it stands on, in cm from the middle of the table. */
  edgeX(): number { return this.side === "L" ? -TABLE_HALF_WIDTH_CM : TABLE_HALF_WIDTH_CM; }
  place(side: Side) {
    this.side = side;
    this.setX(this.edgeX());
  }
  private setX(x: number) { this.root.getTransform().setLocalPosition(new vec3(x, 0, 0)); }
  currentX(): number { return this.root.getTransform().getLocalPosition().x; }
  setVisible(v: boolean) {
    this.visible = v;
    this.root.enabled = v;
  }
  /** Feel neglect: how much of it is seen (1 = all). */
  setVisibility(a: number) { this.vis = Math.max(0, Math.min(1, a)); }
  /** 0 to 3, from the engine. */
  setLevel(level: number) { this.level = Math.max(0, Math.min(3, Math.round(level))); }
  /** The hint's light: slow swells where it stands. */
  pulse(n: number) {
    this.pulseLeft = Math.max(this.pulseLeft, n);
    this.pulseT = 0;
  }
  /** The stronger hint: slowly from the edge to the middle and back. Where nothing may move, it swells instead. */
  sweep(seconds: number) {
    if (this.still) { this.pulse(3); return; }
    this.sweepTotal = Math.max(0.5, seconds);
    this.sweepT = 0;
  }
  currentOpacity(): number { return this.opacity; }
  isSweeping(): boolean { return this.sweepT >= 0; }

  update(dt: number) {
    if (!this.visible) return;
    let target = LEVEL_OPACITY[this.level], swell = 0;
    if (this.pulseLeft > 0) {
      this.pulseT += dt;
      swell = Math.sin(Math.min(1, this.pulseT / PULSE_S) * Math.PI);
      if (this.pulseT >= PULSE_S) { this.pulseLeft--; this.pulseT = 0; }
    }
    // A hint always shows, even when the light has faded off.
    if (this.sweepT >= 0 || this.pulseLeft > 0) target = Math.max(target, 0.6);
    this.opacity += (target - this.opacity) * Math.min(1, dt * FADE_PER_S);
    tint(this.paint, MARIGOLD, Math.min(1, this.opacity + 0.3 * swell) * this.vis);
    if (this.sweepT < 0) return;
    this.sweepT += dt;
    const leg = this.sweepTotal / 2, f = this.sweepT < leg ? this.sweepT / leg : 1 - Math.min(1, (this.sweepT - leg) / leg);
    this.setX(this.edgeX() * (1 - smooth(f)));
    if (this.sweepT >= this.sweepTotal) {
      this.sweepT = -1;
      this.setX(this.edgeX());
    }
  }
}
