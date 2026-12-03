// DiyaView: one clay diya on the table (whole, or chipped on its left or right).
// Built from real geometry (DiyaMesh): a lathe-turned bowl with a pinched spout, an oil surface, and for the
// chipped ones a clean notch in the same clay (shape only, no colour cue). Lit: a teardrop flame with a hot core,
// glowing oil and a soft halo on the table. Pure view: the engine decides what a pinch means; this class only
// draws and sounds the result.

import { Interactable } from "SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { Hand, Item, Side } from "./Core/PurnaTypes";
import { DiyaMeshes } from "./DiyaMesh";

export interface DiyaAssets {
  /** Meshes built once by buildDiyaMeshes() and shared by every diya. */
  meshes: DiyaMeshes;
  /** UberUnlit with Vertex Color = Base Color: the baked shading comes from the vertices, baseColor tints and fades. */
  body: Material;
  /** Shared spatial sources: they move to the diya, then play. */
  playLight: (at: vec3) => void;
  playTick: (at: vec3) => void;
}

const MISSED = [1, 0.62, 0.369]; // missed #FF9E5E
const MISSED_PERIOD_S = 1.2; // pulse loop, opacity 0.35 <-> 0.9 (docs/02-DESIGN.md section 5)
const HALO_ALPHA = 0.85;
/** The diya is drawn smaller than its layout size (6 cm looked huge in a Spectacles-sized view); the pinch target keeps the full size. */
const VISUAL_SCALE = 0.68;

interface Part {
  mat: Material;
  solid: boolean; // solid parts write depth when fully visible; glows never do
  half: Side | null;
  base: number[]; // colour multiplier when unlit
  lit: number[]; // colour multiplier when lit
  alphaScale: number; // 1, or less for soft glows
}

export class DiyaView {
  readonly root: SceneObject;
  readonly item: Item;
  lit = false;
  private flame: SceneObject;
  private core: SceneObject;
  private halo: SceneObject;
  private missedGlow: SceneObject;
  private missedMat: Material;
  private missed = false;
  private parts: Part[] = [];
  private haloPart: Part;
  private flamePart: Part;
  private corePart: Part;
  private vis = 1;
  private floor = 0;
  private hiddenHalf: Side | null = null;
  private missedT = 0;
  private flameScale = 0;
  private flameTarget = 0;
  private assets: DiyaAssets;
  private phase: number;
  private size: number;

  constructor(parent: SceneObject, item: Item, a: DiyaAssets, onPinch: (item: Item, hand?: Hand) => void) {
    this.item = item;
    this.assets = a;
    this.phase = item.id * 0.7;
    const hit = item.sizeCm; // layout and pinch-target size
    const s = hit * VISUAL_SCALE; // drawn size
    this.size = s;
    this.root = global.scene.createSceneObject("Diya " + item.id + (item.kind === "chipped" ? " (chipped " + item.chip + ")" : ""));
    this.root.setParent(parent);
    this.root.getTransform().setLocalPosition(new vec3(item.x, 0, item.u));

    const chipL = item.kind === "chipped" && item.chip === "L";
    const chipR = item.kind === "chipped" && item.chip === "R";
    const m = a.meshes;

    // Halo: a soft pool of light on the table, only once lit.
    this.haloPart = this.glowPart("Halo", m.halo, [1, 1, 1], [1, 1, 1], HALO_ALPHA);
    this.halo = this.haloPart.mat ? this.partObj : null;
    this.halo.getTransform().setLocalPosition(new vec3(0, 0.03, 0));
    this.halo.getTransform().setLocalScale(new vec3(s * 1.9, 1, s * 1.9));
    this.halo.enabled = false;

    // Body: two halves, so the feel-neglect view can drop one.
    this.solidPart("BodyL", chipL ? m.halfLChip : m.halfL, "L", s, [1, 1, 1], [1.1, 1.04, 0.97]);
    this.solidPart("BodyR", chipR ? m.halfRChip : m.halfR, "R", s, [1, 1, 1], [1.1, 1.04, 0.97]);
    // Oil surface: dark and still until lit, then it glows.
    this.solidPart("Oil", m.oil, null, s, [1, 1, 1], [1.9, 1.7, 1.3]);

    // Flame and its hot core: off until lit, then they grow in over a moment (no flash).
    this.flamePart = this.glowPart("Flame", m.flame, [1, 1, 1], [1, 1, 1], 1);
    this.flame = this.partObj;
    this.flame.getTransform().setLocalPosition(new vec3(s * 0.12, s * 0.15, 0));
    this.flame.getTransform().setLocalScale(vec3.zero());
    this.flame.enabled = false;
    this.corePart = this.glowPart("FlameCore", m.core, [1, 1, 1], [1, 1, 1], 1);
    this.core = this.partObj;
    this.core.getTransform().setLocalPosition(new vec3(s * 0.12, s * 0.15, 0));
    this.core.getTransform().setLocalScale(vec3.zero());
    this.core.enabled = false;

    // Missed-diya glow: hidden until the replay says this whole diya was skipped, then a slow 1.2 s swell.
    this.missedGlow = global.scene.createSceneObject("MissedGlow");
    this.missedGlow.setParent(this.root);
    const gv = this.missedGlow.createComponent("Component.RenderMeshVisual");
    gv.mesh = m.halo;
    this.missedMat = a.body.clone();
    this.missedMat.mainPass.blendMode = BlendMode.Normal;
    this.missedMat.mainPass.depthWrite = false;
    this.missedMat.mainPass.baseColor = new vec4(MISSED[0], MISSED[1], MISSED[2], 0);
    gv.mainMaterial = this.missedMat;
    this.missedGlow.getTransform().setLocalPosition(new vec3(0, 0.05, 0));
    this.missedGlow.getTransform().setLocalScale(new vec3(s * 1.6, 1, s * 1.6));
    this.missedGlow.enabled = false;

    // Pinch target: touch and SIK's ray both reach the collider, so nothing needs reaching across the body.
    const col = this.root.createComponent("Physics.ColliderComponent");
    const shape = Shape.createBoxShape();
    shape.size = new vec3(Math.max(hit * 1.1, 5), Math.max(hit * 0.9, 4.5), Math.max(hit, 5));
    col.shape = shape;
    col.fitVisual = false;
    const it = this.root.createComponent(Interactable.getTypeName()) as Interactable;
    it.targetingMode = 3; // direct (touch) and indirect (ray)
    // SIK says which hand pinched (InteractorInputType: LeftHand = 1, RightHand = 2); each hand can perform differently.
    it.onTriggerStart.add((e) => {
      const type = e && e.interactor ? e.interactor.inputType : 0;
      onPinch(this.item, type === 1 ? "L" : type === 2 ? "R" : undefined);
    });

    this.applyColors();
  }

  private partObj: SceneObject;

  private makePart(name: string, mesh: RenderMesh, solid: boolean, half: Side | null, base: number[], lit: number[], alphaScale: number): Part {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.root);
    const v = o.createComponent("Component.RenderMeshVisual");
    v.mesh = mesh;
    const mat = this.assets.body.clone();
    mat.mainPass.blendMode = BlendMode.Normal;
    mat.mainPass.depthWrite = solid;
    v.mainMaterial = mat;
    this.partObj = o;
    const p: Part = { mat, solid, half, base, lit, alphaScale };
    this.parts.push(p);
    return p;
  }

  private solidPart(name: string, mesh: RenderMesh, half: Side | null, s: number, base: number[], lit: number[]) {
    const p = this.makePart(name, mesh, true, half, base, lit, 1);
    this.partObj.getTransform().setLocalScale(new vec3(s, s, s));
    return p;
  }

  private glowPart(name: string, mesh: RenderMesh, base: number[], lit: number[], alphaScale: number): Part {
    return this.makePart(name, mesh, false, null, base, lit, alphaScale);
  }

  private applyColors() {
    for (const p of this.parts) {
      const dropped = p.half !== null && p.half === this.hiddenHalf;
      const alpha = (dropped ? this.floor : this.vis) * p.alphaScale;
      const c = this.lit ? p.lit : p.base;
      p.mat.mainPass.baseColor = new vec4(c[0], c[1], c[2], alpha);
      p.mat.mainPass.depthWrite = p.solid && alpha > 0.98;
    }
  }

  flameOn(): boolean {
    return this.flame.enabled;
  }

  /** Pinched whole diya: the flame grows in, the oil glows, a halo spreads, a warm tone. */
  light(): void {
    if (this.lit) return;
    this.lit = true;
    this.flame.enabled = true;
    this.core.enabled = true;
    this.halo.enabled = true;
    this.flameTarget = 1;
    this.applyColors();
    this.assets.playLight(this.root.getTransform().getWorldPosition());
  }

  /** Pinched chipped diya: a quiet tick, nothing else. */
  tick(): void {
    this.assets.playTick(this.root.getTransform().getWorldPosition());
  }

  /**
   * Feel-neglect mode: fade this diya (0 = gone, 1 = seen) and, in the strong mode, drop the half of it on the
   * neglected side (a person with object-centred neglect misses that side of every object).
   * `floor` is the family view: what the patient misses stays on screen as a faint ghost.
   */
  setVisibility(a: number, hideHalf: Side | null, floor: number = 0) {
    this.vis = Math.max(floor, Math.min(1, a));
    this.floor = floor;
    this.hiddenHalf = hideHalf;
    this.applyColors();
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
    if (!on) this.missedMat.mainPass.baseColor = new vec4(MISSED[0], MISSED[1], MISSED[2], 0);
  }

  isMissed(): boolean {
    return this.missed;
  }

  /** Smooth flame: grows in, then sways slowly (under 1 Hz, never flashing). */
  update(dt: number, t: number): void {
    if (this.missed) {
      this.missedT += dt;
      const swell = 0.5 - 0.5 * Math.cos((this.missedT / MISSED_PERIOD_S) * Math.PI * 2); // 0 -> 1 -> 0, smooth
      this.missedMat.mainPass.baseColor = new vec4(MISSED[0], MISSED[1], MISSED[2], (0.4 + 0.6 * swell) * this.vis);
    }
    if (this.flameTarget === 0 && this.flameScale === 0) return;
    this.flameScale += (this.flameTarget - this.flameScale) * Math.min(1, dt * 4);
    const sway = Math.sin((t + this.phase) * Math.PI * 2 * 0.7);
    const breathe = 1 + 0.05 * Math.sin((t + this.phase) * Math.PI * 2 * 0.9);
    const k = this.size * 1.15 * this.flameScale * breathe;
    const ft = this.flame.getTransform();
    ft.setLocalScale(new vec3(k, k, k));
    ft.setLocalRotation(quat.angleAxis(0.08 * sway, vec3.forward()));
    const ct = this.core.getTransform();
    ct.setLocalScale(new vec3(k, k, k));
    ct.setLocalRotation(quat.angleAxis(0.08 * sway, vec3.forward()));
    // The halo breathes very slowly with the flame.
    const h = this.size * 1.9 * (0.96 + 0.04 * breathe) * Math.max(0.001, this.flameScale);
    this.halo.getTransform().setLocalScale(new vec3(h, 1, h));
  }

  destroy(): void {
    this.root.destroy();
  }
}
