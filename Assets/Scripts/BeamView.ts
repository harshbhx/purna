// BeamView: the amber anchor beam standing on the table's neglected-side edge.
// It points to the SIDE, never to a diya. Levels 3..0 are full, medium, faint, off (docs/02-DESIGN.md §3).
// Safety (design brief): nothing changes brightness more than three times a second and nothing flicks
// fully on and off, so every change here is a smooth ease; a pulse is one slow swell per second.

import { Side } from "./Core/PurnaTypes";

const BEAM = new vec3(1, 0.702, 0.278); // #FFB347
const LEVEL_OPACITY = [0, 0.35, 0.6, 0.9]; // level 0..3
const BASE_FADE_PER_S = 2.0; // how fast opacity eases toward its target
const PULSE_S = 1.0; // one swell = one second (1 Hz, under the 3 Hz limit)

export const BEAM_WIDTH_CM = 1.4;
export const BEAM_HEIGHT_CM = 25;
// A thin post of light at the table's edge (was a 45 cm deep wedge, which the live review read as a glitch).
export const BEAM_DEPTH_CM = 4;
export const TABLE_HALF_WIDTH_CM = 35;

export class BeamView {
  readonly root: SceneObject;
  private mat: Material;
  private side: Side = "L";
  private level = 3;
  private opacity = 0;
  private pulseLeft = 0; // swells still to play
  private pulseT = 0;
  private sweepT = -1; // < 0 = not sweeping
  private sweepTotal = 0;
  private visible = true;
  private vis = 1; // feel-neglect mode scales the beam too

  constructor(parent: SceneObject, box: RenderMesh, material: Material) {
    this.root = global.scene.createSceneObject("Beam");
    this.root.setParent(parent);
    const v = this.root.createComponent("Component.RenderMeshVisual");
    v.mesh = box;
    this.mat = material.clone();
    this.mat.mainPass.blendMode = BlendMode.Normal;
    this.mat.mainPass.depthWrite = false;
    this.mat.mainPass.baseColor = new vec4(1, 1, 1, 0); // the amber and the fade are in the mesh's vertex colours
    v.mainMaterial = this.mat;
    this.root.getTransform().setLocalScale(new vec3(BEAM_WIDTH_CM, BEAM_HEIGHT_CM, BEAM_DEPTH_CM));
    this.place("L");
  }

  /** Local x of the edge this beam stands on (field-relative, centimetres). */
  edgeX(): number {
    return this.side === "L" ? -TABLE_HALF_WIDTH_CM : TABLE_HALF_WIDTH_CM;
  }

  /** Put the beam on the left or right edge of the table. */
  place(side: Side) {
    this.side = side;
    this.setX(this.edgeX());
  }

  private setX(x: number) {
    this.root.getTransform().setLocalPosition(new vec3(x, BEAM_HEIGHT_CM / 2, 0));
  }

  setVisible(v: boolean) {
    this.visible = v;
    this.root.enabled = v;
  }

  /** Feel-neglect mode: scale how much of the beam is seen (1 = all). */
  setVisibility(a: number) {
    this.vis = Math.max(0, Math.min(1, a));
  }

  /** Where the beam stands now, in field-relative cm. */
  currentX(): number {
    return this.root.getTransform().getLocalPosition().x;
  }

  /** Beam level 0..3 from the engine (3 = full). */
  setLevel(level: number) {
    this.level = Math.max(0, Math.min(3, Math.round(level)));
  }

  /** Two slow swells (default) on the beam: the "pulse" hint. */
  pulse(n: number) {
    this.pulseLeft = Math.max(this.pulseLeft, n);
    this.pulseT = 0;
  }

  /** Slow lighthouse sweep from the edge to the centre and back. */
  sweep(seconds: number) {
    this.sweepTotal = Math.max(0.5, seconds);
    this.sweepT = 0;
  }

  /** Current drawn opacity (for tests). */
  currentOpacity(): number {
    return this.opacity;
  }

  isSweeping(): boolean {
    return this.sweepT >= 0;
  }

  update(dt: number) {
    if (!this.visible) return;
    // Ease the opacity toward the level's target; a hint always shows at least a faint beam.
    let target = LEVEL_OPACITY[this.level];
    let swell = 0;
    if (this.pulseLeft > 0) {
      this.pulseT += dt;
      const k = Math.min(1, this.pulseT / PULSE_S);
      swell = Math.sin(k * Math.PI); // 0 -> 1 -> 0, smooth
      if (this.pulseT >= PULSE_S) {
        this.pulseLeft -= 1;
        this.pulseT = 0;
      }
    }
    if (this.sweepT >= 0 || this.pulseLeft > 0) target = Math.max(target, 0.6);
    const step = Math.min(1, dt * BASE_FADE_PER_S);
    this.opacity += (target - this.opacity) * step;
    const shown = Math.min(1, this.opacity + 0.3 * swell) * this.vis;
    this.mat.mainPass.baseColor = new vec4(1, 1, 1, shown);

    // Sweep: edge -> centre -> edge, eased.
    if (this.sweepT >= 0) {
      this.sweepT += dt;
      const leg = this.sweepTotal / 2;
      const u = Math.min(1, this.sweepT / leg);
      const toCentre = this.sweepT < leg;
      const f = toCentre ? u : 1 - Math.min(1, (this.sweepT - leg) / leg);
      const eased = f * f * (3 - 2 * f);
      this.setX(this.edgeX() * (1 - eased));
      if (this.sweepT >= this.sweepTotal) {
        this.sweepT = -1;
        this.setX(this.edgeX());
      }
    }
  }
}
