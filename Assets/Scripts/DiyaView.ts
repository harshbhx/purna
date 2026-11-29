// DiyaView: one clay diya on the table (whole, chipped on its left, or chipped on its right).
// Built from the project's primitive meshes so it needs no imported model. Pure view: the
// engine decides what a pinch means; this class only draws and sounds the result.

import { Interactable } from "SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { Item, Side } from "./Core/PurnaTypes";

export interface DiyaAssets {
  sphere: RenderMesh;
  box: RenderMesh;
  clay: Material;
  flame: Material;
  /** Transparent unlit material for glows (the missed-diya pulse). */
  glow: Material;
  /** Shared spatial sources: they move to the diya, then play. */
  playLight: (at: vec3) => void;
  playTick: (at: vec3) => void;
}

const CLAY = new vec4(0.914, 0.639, 0.42, 1); // clay #E9A36B (docs/02-DESIGN.md section 3)
const CLAY_EDGE = new vec4(1, 0.851, 0.69, 1); // clayRim #FFD9B0: the broken edge
const MISSED = new vec3(1, 0.62, 0.369); // missed #FF9E5E
const MISSED_PERIOD_S = 1.2; // pulse loop, opacity 0.35 <-> 0.9 (docs/02-DESIGN.md section 5)

const FLAME = new vec4(1, 0.725, 0.22, 1); // flame #FFB938, never white or black

export class DiyaView {
  readonly root: SceneObject;
  readonly item: Item;
  lit = false;
  private flame: SceneObject;
  private missedGlow: SceneObject;
  private missedMat: Material;
  private missed = false;
  private parts: { mat: Material; base: vec4; half: Side | null }[] = [];
  private vis = 1;
  private hiddenHalf: Side | null = null;
  private missedT = 0;
  private flameScale = 0;
  private flameTarget = 0;
  private assets: DiyaAssets;
  private phase: number;

  constructor(parent: SceneObject, item: Item, a: DiyaAssets, onPinch: (item: Item) => void) {
    this.item = item;
    this.assets = a;
    this.phase = item.id * 0.7;
    const s = item.sizeCm;
    this.root = global.scene.createSceneObject("Diya " + item.id + (item.kind === "chipped" ? " (chipped " + item.chip + ")" : ""));
    this.root.setParent(parent);
    this.root.getTransform().setLocalPosition(new vec3(item.x, 0, item.u));

    // Body: two half-bowls side by side so one half can be the broken one.
    const half = s / 2;
    this.bowl(a, "BodyL", -half / 2, half + 0.4, item.kind === "chipped" && item.chip === "L");
    this.bowl(a, "BodyR", half / 2, half + 0.4, item.kind === "chipped" && item.chip === "R");

    // Flame: off until lit, then fades in over a moment (no flash).
    this.flame = global.scene.createSceneObject("Flame");
    this.flame.setParent(this.root);
    const fv = this.flame.createComponent("Component.RenderMeshVisual");
    fv.mesh = a.sphere;
    const fm = a.flame.clone();
    fm.mainPass.baseColor = FLAME;
    fm.mainPass.blendMode = BlendMode.Normal;
    fm.mainPass.depthWrite = false;
    this.parts.push({ mat: fm, base: FLAME, half: null });
    fv.mainMaterial = fm;
    this.flame.getTransform().setLocalPosition(new vec3(0, s * 0.62, 0));
    this.flame.getTransform().setLocalScale(vec3.zero());
    this.flame.enabled = false;

    // Missed-diya glow: hidden until the replay says this whole diya was skipped, then a slow 1.2 s swell.
    this.missedGlow = global.scene.createSceneObject("MissedGlow");
    this.missedGlow.setParent(this.root);
    const gv = this.missedGlow.createComponent("Component.RenderMeshVisual");
    gv.mesh = a.sphere;
    this.missedMat = a.glow.clone();
    this.missedMat.mainPass.blendMode = BlendMode.Normal;
    this.missedMat.mainPass.depthWrite = false;
    this.missedMat.mainPass.baseColor = new vec4(MISSED.x, MISSED.y, MISSED.z, 0);
    gv.mainMaterial = this.missedMat;
    this.missedGlow.getTransform().setLocalPosition(new vec3(0, 0.15, 0));
    this.missedGlow.getTransform().setLocalScale(new vec3(s * 1.7, 0.2, s * 1.7));
    this.missedGlow.enabled = false;

    // Pinch target: touch and SIK's ray both reach the collider, so nothing needs reaching across the body.
    const col = this.root.createComponent("Physics.ColliderComponent");
    const shape = Shape.createBoxShape();
    shape.size = new vec3(Math.max(s, 5), Math.max(s * 0.9, 4.5), Math.max(s, 5));
    col.shape = shape;
    col.fitVisual = false;
    const it = this.root.createComponent(Interactable.getTypeName()) as Interactable;
    it.targetingMode = 3; // direct (touch) and indirect (ray)
    it.onTriggerStart.add(() => onPinch(this.item));

  }

  private bowl(a: DiyaAssets, name: string, dx: number, w: number, broken: boolean) {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.root);
    const v = o.createComponent("Component.RenderMeshVisual");
    v.mesh = a.sphere;
    const m = a.clay.clone();
    m.mainPass.blendMode = BlendMode.Normal;
    m.mainPass.depthWrite = false;
    m.mainPass.baseColor = broken ? CLAY_EDGE : CLAY;
    this.parts.push({ mat: m, base: broken ? CLAY_EDGE : CLAY, half: dx < 0 ? "L" : "R" });
    v.mainMaterial = m;
    // A whole half is a rounded bowl; a broken half is cut down to a low stump (a clean, readable gap).
    const h = broken ? 0.35 : w * 0.55;
    o.getTransform().setLocalScale(new vec3(w, h, w));
    o.getTransform().setLocalPosition(new vec3(dx, h / 2, 0));
  }

  flameOn(): boolean {
    return this.flame.enabled;
  }

  /** Pinched whole diya: flame fades in, warm tone. */
  light(): void {
    if (this.lit) return;
    this.lit = true;
    this.flame.enabled = true;
    this.flameTarget = 1;
    this.assets.playLight(this.root.getTransform().getWorldPosition());
  }

  /** Pinched chipped diya: a quiet tick, nothing else. */
  tick(): void {
    this.assets.playTick(this.root.getTransform().getWorldPosition());
  }

  /**
   * Feel-neglect mode: fade this diya (0 = gone, 1 = seen) and, in the strong mode, drop the half of it on the
   * neglected side (a person with object-centred neglect misses that side of every object).
   */
  setVisibility(a: number, hideHalf: Side | null, floor: number = 0) {
    // `floor` is the family view: what the patient misses stays on screen as a faint ghost.
    this.vis = Math.max(floor, Math.min(1, a));
    this.hiddenHalf = hideHalf;
    for (const p of this.parts) {
      const droppedHalf = p.half !== null && p.half === hideHalf;
      const alpha = droppedHalf ? floor : this.vis;
      p.mat.mainPass.baseColor = new vec4(p.base.x, p.base.y, p.base.z, p.base.w * alpha);
    }
  }

  visibility(): number {
    return this.vis;
  }

  hiddenSide(): Side | null {
    return this.hiddenHalf;
  }

  /** Replay: this whole diya was never lit, so it pulses softly (0.35 <-> 0.9, 1.2 s loop). */
  setMissed(on: boolean) {
    this.missed = on;
    this.missedT = 0;
    this.missedGlow.enabled = on;
    if (!on) this.missedMat.mainPass.baseColor = new vec4(MISSED.x, MISSED.y, MISSED.z, 0);
  }

  isMissed(): boolean {
    return this.missed;
  }

  /** Smooth flame: fades in, then sways slowly (about 1 Hz, never flashing). */
  update(dt: number, t: number): void {
    if (this.missed) {
      this.missedT += dt;
      const swell = 0.5 - 0.5 * Math.cos((this.missedT / MISSED_PERIOD_S) * Math.PI * 2); // 0 -> 1 -> 0, smooth
      this.missedMat.mainPass.baseColor = new vec4(MISSED.x, MISSED.y, MISSED.z, (0.35 + 0.55 * swell) * this.vis);
    }
    if (this.flameTarget === 0 && this.flameScale === 0) return;
    this.flameScale += (this.flameTarget - this.flameScale) * Math.min(1, dt * 4);
    const sway = 1 + 0.08 * Math.sin((t + this.phase) * Math.PI * 2 * 0.8);
    const s = this.item.sizeCm * 0.26 * this.flameScale * sway;
    this.flame.getTransform().setLocalScale(new vec3(s * 0.8, s * 1.3, s * 0.8));
  }

  destroy(): void {
    this.root.destroy();
  }
}
