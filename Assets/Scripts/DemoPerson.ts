// DemoPerson: a simple seated person (head with glasses, shoulders, torso, right arm) for the family member's point of view.
// The eyes are at the origin, looking down -z, like the patient's head in the Lens. The head turns with the patient's yaw,
// so a family member sees the head swing left toward the neglected side when the bell rings.
// Pure stand-in geometry from primitives: hidden in the patient's own point of view.

import { coloredBox, coloredCapsule, coloredSphere } from "./DiyaMesh";

// Light colours on purpose: the Preview simulates SPECS's additive display, where dark colours turn transparent.
const SKIN = [0.97, 0.8, 0.68, 1];
const HAIR = [0.62, 0.45, 0.33, 1];
const SHIRT = [0.66, 0.76, 0.95, 1];
const GLASS = [0.55, 0.55, 0.62, 1];
const LENS = [1, 0.74, 0.3, 1];

export class DemoPerson {
  readonly root: SceneObject;
  private head: SceneObject;
  private body: Material;

  constructor(parent: SceneObject, body: Material) {
    this.body = body;
    this.root = global.scene.createSceneObject("DemoPerson");
    this.root.setParent(parent);

    // Torso and shoulders (they do not turn).
    this.shape("Torso", coloredBox(SHIRT), this.root, new vec3(0, -31, 17), new vec3(36, 40, 17));
    this.shape("ShoulderL", coloredSphere(SHIRT), this.root, new vec3(-17.5, -14, 16), new vec3(11, 11, 11));
    this.shape("ShoulderR", coloredSphere(SHIRT), this.root, new vec3(17.5, -14, 16), new vec3(11, 11, 11));
    this.shape("Neck", coloredCapsule(SKIN), this.root, new vec3(0, -15, 12), new vec3(7, 9, 7));

    // Right arm: from the shoulder down and forward to the hand's resting place.
    this.limb("UpperArmR", new vec3(17.5, -14, 16), new vec3(19, -29, 9), 7.2);
    this.limb("ForearmR", new vec3(19, -29, 9), new vec3(16, -25, -6), 6.2);
    // Left arm rests in the lap.
    this.limb("UpperArmL", new vec3(-17.5, -14, 16), new vec3(-19, -30, 10), 7.2);
    this.limb("ForearmL", new vec3(-19, -30, 10), new vec3(-12, -37, -2), 6.2);

    // The head pivots about the neck.
    this.head = global.scene.createSceneObject("Head");
    this.head.setParent(this.root);
    this.head.getTransform().setLocalPosition(new vec3(0, -4, 12));
    this.shape("Skull", coloredSphere(SKIN), this.head, new vec3(0, 4.5, -3.5), new vec3(17, 22, 20));
    this.shape("Hair", coloredSphere(HAIR), this.head, new vec3(0, 7.5, -1.5), new vec3(17.8, 17, 20.5));
    this.shape("Nose", coloredSphere(SKIN), this.head, new vec3(0, 3.5, -13.4), new vec3(3, 5, 4));
    // Glasses: a dark band across the eyes with an amber lens tint, and two temples.
    this.shape("GlassesFrame", coloredBox(GLASS), this.head, new vec3(0, 4.6, -13.6), new vec3(15.5, 3.6, 2.6));
    this.shape("GlassesLens", coloredBox(LENS), this.head, new vec3(0, 4.6, -15), new vec3(13.6, 2.4, 0.5));
    this.shape("TempleL", coloredBox(GLASS), this.head, new vec3(-8, 4.6, -7.5), new vec3(0.8, 0.9, 11));
    this.shape("TempleR", coloredBox(GLASS), this.head, new vec3(8, 4.6, -7.5), new vec3(0.8, 0.9, 11));
  }

  private shape(name: string, mesh: RenderMesh, parent: SceneObject, pos: vec3, scale: vec3): SceneObject {
    const o = global.scene.createSceneObject(name);
    o.setParent(parent);
    const v = o.createComponent("Component.RenderMeshVisual");
    v.mesh = mesh;
    const m = this.body.clone();
    m.mainPass.blendMode = BlendMode.Disabled; // fully solid
    m.mainPass.depthWrite = true;
    m.mainPass.baseColor = new vec4(1, 1, 1, 1);
    v.mainMaterial = m;
    o.getTransform().setLocalPosition(pos);
    o.getTransform().setLocalScale(scale);
    return o;
  }

  private limb(name: string, from: vec3, to: vec3, dia: number) {
    const o = this.shape(name, coloredCapsule(SHIRT), this.root, from, new vec3(dia, 1, dia));
    const d = to.sub(from);
    const len = Math.max(0.01, d.length);
    const t = o.getTransform();
    t.setLocalRotation(quat.rotationFromTo(vec3.up(), d.uniformScale(1 / len)));
    t.setLocalScale(new vec3(dia, len, dia));
  }

  /** The head turns with the patient's yaw (positive = left, a counter-clockwise turn seen from above). */
  setYaw(deg: number) {
    this.head.getTransform().setLocalRotation(quat.angleAxis((deg * Math.PI) / 180, vec3.up()));
  }

  show(on: boolean) {
    this.root.enabled = on;
  }
}
