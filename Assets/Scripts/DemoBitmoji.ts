// DemoBitmoji: a real rigged person for the demo video, in place of the box figure and the robot arm.
// It uses the avatar and the two-bone arm solver that ship in the Leaf package (a stock Bitmoji, not anyone's own).
// The pose is computed from the demo clock each frame, so a recording is exact and repeatable.
// The eyes are at the origin, looking down -z, like the patient's head in the Lens.

import { BitmojiProvider } from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiProvider";
import { BitmojiBodyVisualizer } from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiBodyVisualizer";
import { BodyPose } from "Leaf.lspkg/IKSolver/BodyController";
import { coloredBox } from "./DiyaMesh";

const SCALE = 1.75; // an adult at the Lens scale (cm); Leaf draws 2.37 for a longer reach
const GLASSES_X = 0;
const GLASSES_Y = 12;
const GLASSES_Z = 13;
const BODY_TURN = 0.35; // the shoulders follow part of the head turn

interface Character extends BaseScriptComponent {
  download(): Promise<SceneObject>;
}

export class DemoBitmoji {
  ready = false;
  private root: SceneObject;
  private provider: BitmojiProvider | null = null;
  private vis: BitmojiBodyVisualizer | null = null;
  private failed = false;
  private heads: SceneObject[] = [];
  private showHead = true;

  private glasses: SceneObject;

  constructor(body: Material) {
    this.root = global.scene.createSceneObject("DemoBitmoji");
    const t = this.root.getTransform();
    t.setLocalScale(vec3.one().uniformScale(SCALE));
    t.setLocalRotation(quat.fromEulerAngles(0, Math.PI, 0)); // the rig faces +z at rest; the patient looks down -z
    this.glasses = this.makeGlasses(body);
    requireAsset("Leaf.lspkg/Interactors/interactor/ik/visualizer/bitmoji/BitmojiCharacter.lsc");
    const mod = require("Leaf.lspkg/Interactors/interactor/ik/visualizer/bitmoji/BitmojiCharacter.lsc/BitmojiCharacter") as {
      BitmojiCharacter: { getTypeName(): TypeName<Character> };
    };
    const rig = this.root.createComponent(mod.BitmojiCharacter.getTypeName()) as Character;
    rig
      .download()
      .then(() => {
        this.provider = BitmojiProvider.load(this.root);
        this.vis = new BitmojiBodyVisualizer(this.provider, 0);
        this.collectHeads(this.root);
        this.syncHead();
        this.ready = true;
        print("[Demo] person ready");
      })
      .catch((e: unknown) => {
        this.failed = true;
        print("[Demo] person failed: " + e);
      });
  }

  /** A pair of SPECS on the face: a light frame and amber lenses (light colours: the Preview treats dark as transparent). */
  private makeGlasses(body: Material): SceneObject {
    const g = global.scene.createSceneObject("DemoSpecs");
    const add = (name: string, col: number[], pos: vec3, scale: vec3) => {
      const o = global.scene.createSceneObject(name);
      o.setParent(g);
      const v = o.createComponent("Component.RenderMeshVisual");
      v.mesh = coloredBox(col);
      const m = body.clone();
      m.mainPass.blendMode = BlendMode.Disabled;
      m.mainPass.depthWrite = false;
      m.mainPass.depthTest = false;
      m.mainPass.baseColor = new vec4(1, 1, 1, 1);
      v.mainMaterial = m;
      v.setRenderOrder(20000);
      o.getTransform().setLocalPosition(pos);
      o.getTransform().setLocalScale(scale);
    };
    add("Bar", [0.86, 0.86, 0.9, 1], new vec3(0, 1.2, 0), new vec3(17, 1.4, 1.4));
    add("LensL", [1, 0.74, 0.3, 1], new vec3(-4.2, 0.4, 0.2), new vec3(6.4, 3.6, 0.8));
    add("LensR", [1, 0.74, 0.3, 1], new vec3(4.2, 0.4, 0.2), new vec3(6.4, 3.6, 0.8));
    return g;
  }

  isFailed(): boolean {
    return this.failed;
  }

  /** Show the person (a family member's view) or hide it (the patient's own eyes would sit inside the head). */
  setVisible(on: boolean) {
    this.glasses.enabled = on;
    this.showHead = on; // the patient's own eyes sit inside the head: hide it, keep the arms and hands
    this.syncHead();
  }

  private collectHeads(o: SceneObject) {
    if (o.name.indexOf("universal_head_") === 0) {
      this.heads.push(o);
      return;
    }
    for (const ch of o.children) this.collectHeads(ch);
  }

  private syncHead() {
    for (const h of this.heads) h.enabled = this.showHead;
  }

  /**
   * Pose the person. `wrist` is where the right wrist is, `pinch` closes thumb and index.
   * Call from LateUpdate: the idle animation writes the bones first.
   */
  apply(yawDeg: number, wrist: vec3, pinch: number) {
    if (!this.ready || !this.provider || !this.vis) return;
    const yaw = (yawDeg * Math.PI) / 180;
    const bodyYaw = quat.angleAxis(yaw * BODY_TURN, vec3.up());
    const headYaw = quat.angleAxis(yaw, vec3.up());

    // Seat: the head bone sits at the origin, and the shoulders turn a little with the head.
    const { root, headOffset } = this.provider.rootAnchor;
    root.getTransform().setWorldRotation(bodyYaw.multiply(quat.fromEulerAngles(0, Math.PI, 0)));
    root.getTransform().setWorldPosition(bodyYaw.multiplyVec3(headOffset).uniformScale(-1));

    const fwd = headYaw.multiplyVec3(new vec3(0, 0, -1));
    const right = headYaw.multiplyVec3(new vec3(1, 0, 0));
    const shoulder = new vec3(18, -37, 0);
    const pose: BodyPose = {
      head: { position: vec3.zero(), rotation: headYaw },
      rightArm: {
        neck: new vec3(0, -37, 0),
        shoulder,
        restWrist: wrist,
        headPosition: vec3.zero(),
        bodyForward: fwd,
        bodyDown: new vec3(0, -1, 0),
        bodyRight: right,
        wrist: { position: wrist, rotation: headYaw },
        elbow: new vec3(25, -60, -10),
      },
      rightFingers: { pinchStrength: pinch },
    };
    this.vis.apply(pose);
    const headNode = this.provider.getJoint("head");
    const hp = headNode && !isNull(headNode) ? headNode.getTransform().getWorldPosition() : vec3.zero();
    this.glasses.getTransform().setLocalScale(vec3.one().uniformScale(2.3));
    this.glasses.getTransform().setWorldRotation(headYaw);
    this.glasses.getTransform().setWorldPosition(hp.add(headYaw.multiplyVec3(new vec3(GLASSES_X, GLASSES_Y, -GLASSES_Z))));
    // The visualizer collapses the avatar's wrist because the Lens hand mesh normally stands in. Here the avatar's own hand is the hand.
    for (const j of ["leftWrist", "rightWrist"] as const) {
      const n = this.provider.getJoint(j);
      if (n && !isNull(n)) n.getTransform().setLocalScale(vec3.one());
    }
  }
}
