// DiyaView: one clay diya on the table (whole, chipped on its left, or chipped on its right).
// Built from the project's primitive meshes so it needs no imported model. Pure view: the
// engine decides what a pinch means; this class only draws and sounds the result.

import { Interactable } from "SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { Item } from "./Core/PurnaTypes";

export interface DiyaAssets {
  sphere: RenderMesh;
  box: RenderMesh;
  clay: Material;
  flame: Material;
  /** Shared spatial sources: they move to the diya, then play. */
  playLight: (at: vec3) => void;
  playTick: (at: vec3) => void;
}

const CLAY = new vec4(0.914, 0.639, 0.42, 1); // clay #E9A36B (docs/02-DESIGN.md section 3)
const CLAY_EDGE = new vec4(1, 0.851, 0.69, 1); // clayRim #FFD9B0: the broken edge
const FLAME = new vec4(1, 0.725, 0.22, 1); // flame #FFB938, never white or black

export class DiyaView {
  readonly root: SceneObject;
  readonly item: Item;
  lit = false;
  private flame: SceneObject;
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
    fv.mainMaterial = fm;
    this.flame.getTransform().setLocalPosition(new vec3(0, s * 0.62, 0));
    this.flame.getTransform().setLocalScale(vec3.zero());
    this.flame.enabled = false;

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
    m.mainPass.baseColor = broken ? CLAY_EDGE : CLAY;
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

  /** Smooth flame: fades in, then sways slowly (about 1 Hz, never flashing). */
  update(dt: number, t: number): void {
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
