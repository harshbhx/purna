// DemoHand: a stylised right hand for the demo video and the Preview, where there are no real hands to track.
// It rests near the lap and does what SPECS does: a ray from the index finger reaches the target, and the thumb and
// index close in a pinch, so nothing ever reaches across the body (a weak left arm is common after a right-sided stroke).
// Thumb and index are two-bone fingers solved so their tips really meet when the pinch closes.

import { mesh } from "./Meshes";
import { ball, bone } from "./Shapes";

const HAND_SCALE = 0.62;
const skin = () => mesh("demo skin", () => ball([0.93, 0.74, 0.62])), knuckle = () => mesh("demo knuckle", () => ball([0.86, 0.64, 0.52]));
const finger = () => mesh("demo finger", () => bone([0.93, 0.74, 0.62])), ray = () => mesh("demo ray", () => bone([1, 0.78, 0.34], 1));

// Hand-local space: fingers point to -z, palm faces down (-y), a right hand seen from behind has its thumb on -x.
const B_INDEX = new vec3(-1.4, 0.2, -3.9);
const B_THUMB = new vec3(-3.3, -0.1, -1.6);
const L_INDEX = [3.3, 2.5];
const L_THUMB = [3.4, 2.8];
const PINCH_AT = new vec3(-1.8, -0.5, -6.6);
const INDEX_OPEN = new vec3(-1.5, 1.6, -8.0);
const THUMB_OPEN = new vec3(-5.2, -0.6, -5.0);

/** Two-bone solve: the middle joint for a finger from `base` reaching `target`, bending toward `pole`. */
function joint(base: vec3, target: vec3, a: number, b: number, pole: vec3): { mid: vec3; tip: vec3 } {
  const d = target.sub(base);
  const len = d.length;
  const dist = Math.max(Math.abs(a - b) + 0.01, Math.min(a + b - 0.01, len));
  const dir = len > 1e-6 ? d.uniformScale(1 / len) : new vec3(0, 0, -1);
  const x = (dist * dist + a * a - b * b) / (2 * dist);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  let pp = pole.sub(dir.uniformScale(pole.dot(dir)));
  pp = pp.length > 1e-6 ? pp.uniformScale(1 / pp.length) : new vec3(0, 1, 0);
  const mid = base.add(dir.uniformScale(x)).add(pp.uniformScale(h));
  const tip = base.add(dir.uniformScale(dist));
  return { mid, tip };
}

function ease(p: number): number {
  const k = Math.max(0, Math.min(1, p));
  return k * k * (3 - 2 * k);
}

export class DemoHand {
  readonly root: SceneObject;
  private bones: SceneObject[] = [];
  private ray: SceneObject;
  private rayMat: Material;
  private pinch = 0;
  private target: vec3 | null = null;
  private rayAlpha = 0;
  private body: Material;
  private baseYawDeg: number;

  constructor(parent: SceneObject, body: Material, restWorld: vec3, yawDeg: number) {
    this.body = body;
    this.baseYawDeg = yawDeg;
    this.root = global.scene.createSceneObject("DemoHand");
    this.root.setParent(parent);
    this.root.getTransform().setWorldPosition(restWorld);
    this.root.getTransform().setLocalRotation(quat.angleAxis((yawDeg * Math.PI) / 180, vec3.up()));
    this.root.getTransform().setLocalScale(new vec3(HAND_SCALE, HAND_SCALE, HAND_SCALE)); // a real hand is about 10 cm from the wrist to the fingertips

    // Palm, knuckles and a stub of forearm.
    this.blob("Palm", skin(), new vec3(-0.3, 0, 0.2), new vec3(6.4, 2.2, 8.0));
    this.blob("Knuckle1", knuckle(), new vec3(0.5, -0.5, -4.3), new vec3(2.6, 2.4, 2.8));
    this.blob("Knuckle2", knuckle(), new vec3(2.5, -0.5, -4.0), new vec3(2.6, 2.4, 2.8));
    this.blob("Knuckle3", knuckle(), new vec3(4.2, -0.4, -3.3), new vec3(2.4, 2.2, 2.6));
    const arm = this.part("Forearm", finger());
    arm.getTransform().setLocalPosition(new vec3(0.4, -0.3, 3.0));
    arm.getTransform().setLocalRotation(quat.rotationFromTo(vec3.up(), new vec3(0.0, -0.08, 1)));
    arm.getTransform().setLocalScale(new vec3(4.4, 16, 4.4));

    // Four bones: index (2), thumb (2).
    for (let i = 0; i < 4; i++) this.bones.push(this.part("Bone" + i, finger()));

    // The pointer ray: a thin amber capsule from the index tip to the target.
    this.ray = global.scene.createSceneObject("DemoRay");
    this.ray.setParent(parent);
    const v = this.ray.createComponent("Component.RenderMeshVisual");
    v.mesh = ray();
    this.rayMat = body.clone();
    this.rayMat.mainPass.blendMode = BlendMode.Normal;
    this.rayMat.mainPass.depthWrite = false;
    this.rayMat.mainPass.baseColor = new vec4(1, 1, 1, 0);
    v.mainMaterial = this.rayMat;
    this.ray.enabled = false;
    this.applyPose();
  }

  private part(name: string, mesh: RenderMesh): SceneObject {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.root);
    const v = o.createComponent("Component.RenderMeshVisual");
    v.mesh = mesh;
    const m = this.body.clone();
    m.mainPass.blendMode = BlendMode.Disabled; // fully solid
    m.mainPass.depthWrite = true;
    m.mainPass.baseColor = new vec4(1, 1, 1, 1);
    v.mainMaterial = m;
    return o;
  }

  private blob(name: string, mesh: RenderMesh, pos: vec3, scale: vec3) {
    const o = this.part(name, mesh);
    o.getTransform().setLocalPosition(pos);
    o.getTransform().setLocalScale(scale);
  }

  private place(o: SceneObject, from: vec3, to: vec3, dia: number) {
    const d = to.sub(from);
    const len = Math.max(0.01, d.length);
    const t = o.getTransform();
    t.setLocalPosition(from);
    t.setLocalRotation(quat.rotationFromTo(vec3.up(), d.uniformScale(1 / len)));
    t.setLocalScale(new vec3(dia, len, dia));
  }

  private applyPose() {
    const k = ease(this.pinch);
    const iTarget = vec3.lerp(INDEX_OPEN, PINCH_AT, k);
    const tTarget = vec3.lerp(THUMB_OPEN, PINCH_AT, k);
    const i = joint(B_INDEX, iTarget, L_INDEX[0], L_INDEX[1], new vec3(0, 1, 0));
    const t = joint(B_THUMB, tTarget, L_THUMB[0], L_THUMB[1], new vec3(-0.5, 0.8, 0.2));
    this.place(this.bones[0], B_INDEX, i.mid, 1.5);
    this.place(this.bones[1], i.mid, i.tip, 1.3);
    this.place(this.bones[2], B_THUMB, t.mid, 1.9);
    this.place(this.bones[3], t.mid, t.tip, 1.6);
  }

  /** Move the whole hand: a person turning to look keeps their hand in front of them, so the hand follows the gaze. */
  setPose(world: vec3, extraYawDeg: number) {
    this.root.getTransform().setWorldPosition(world);
    this.root.getTransform().setLocalRotation(quat.angleAxis(((this.baseYawDeg + extraYawDeg) * Math.PI) / 180, vec3.up()));
  }

  /** Put the hand so its pinch point (where the fingertips meet) is at `p`, the hand turned by `yawDeg` about the vertical. */
  placePinchAt(p: vec3, yawDeg: number) {
    const q = quat.angleAxis(((this.baseYawDeg + yawDeg) * Math.PI) / 180, vec3.up());
    this.root.getTransform().setLocalRotation(q);
    const off = q.multiplyVec3(PINCH_AT.uniformScale(HAND_SCALE));
    this.root.getTransform().setWorldPosition(p.sub(off));
  }

  /** 0 = open, 1 = thumb and index touching. */
  setPinch(p: number) {
    this.pinch = Math.max(0, Math.min(1, p));
    this.applyPose();
  }

  /** The world position the ray points at; null = no ray. */
  setTarget(p: vec3 | null) {
    this.target = p;
  }

  /** Hide the stand-in fingers and keep only the pointer ray (a rigged hand is drawn instead). */
  hideMesh() {
    for (const ch of this.root.children) ch.enabled = false;
  }

  show(on: boolean) {
    this.root.enabled = on;
    if (!on) this.ray.enabled = false;
  }

  /** World position of the pinch point (where the fingertips meet). */
  pinchPointWorld(): vec3 {
    return this.root.getTransform().getWorldTransform().multiplyPoint(PINCH_AT);
  }

  update(dt: number) {
    const goal = this.target ? 1 : 0;
    this.rayAlpha += (goal - this.rayAlpha) * Math.min(1, dt * 8);
    const to = this.target, showRay = this.rayAlpha > 0.02 && to !== null;
    this.ray.enabled = showRay && this.root.enabled;
    if (!showRay || !to) return;
    const tip = this.root.getTransform().getWorldTransform().multiplyPoint(vec3.lerp(INDEX_OPEN, PINCH_AT, ease(this.pinch)));
    const d = to.sub(tip);
    const len = Math.max(0.01, d.length);
    const t = this.ray.getTransform();
    t.setWorldPosition(tip);
    t.setWorldRotation(quat.rotationFromTo(vec3.up(), d.uniformScale(1 / len)));
    t.setLocalScale(new vec3(0.22, len, 0.22));
    this.rayMat.mainPass.baseColor = new vec4(1, 1, 1, 0.75 * this.rayAlpha);
  }
}
