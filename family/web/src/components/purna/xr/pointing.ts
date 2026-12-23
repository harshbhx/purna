// How a person points and presses, with whatever the headset offers: a hand (pinch from afar, pinch the thing itself, or
// touch a button), a controller, eyes with a pinch, a tap on a phone's screen, or the head alone (look and hold). All of
// them end in the same two questions: what is it on, and was it pressed.
//
// A pinch moves the hand a little, more so for a hand that shakes. So what counts is what the ray was on when the pinch
// began, not where it had slid to by the time it ended.
import {
  BufferAttribute, CylinderGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3,
  type Group, type Object3D, type WebGLRenderer, type XRTargetRaySpace,
} from "three";
import { handOf } from "@/lib/xr-math";
import type { InputSeen } from "@/lib/xr-report";
import type { Hand } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { toward } from "./ease";
import type { Mark, Marks } from "./marks";
import { dot, gauge, ring } from "./pieces";
import type { Sheet } from "./sheet";
import { GLASS } from "./slabs";

/** What a ray found: a button's or a thing's name (empty for nothing), how far it is (cm), and whether it's a button. */
export interface Hit { id: string; far: number; button: boolean }
export interface Aim {
  /** Fills in what a ray meets first. Room centimetres. */
  find: (from: Vector3, way: Vector3, hit: Hit) => void;
  /** What a pair of fingers is closed round, if anything. */
  within: (at: Vector3, hit: Hit) => void;
  /** The button a fingertip is over, and how far in front of its face the tip is (cm). */
  under: (tip: Vector3, hit: Hit) => void;
  /** Something was pressed. `hand` when it's known; `by`: what with, in a few words, for a test of the headset. */
  press: (id: string, button: boolean, hand?: Hand, by?: string) => void;
  /** Pressed down on (or let go, with an empty name). */
  down: (id: string) => void;
}

const COUNT = 4, CM = 100, ARM = 10;
type Joint = Group & { jointRadius?: number };
/** One hand, controller, pair of eyes or finger on a screen: where it points, its joints when it's a hand, and what it is. */
export interface Input {
  space: XRTargetRaySpace; hand: Group & { joints?: Record<string, Joint> }; source: XRInputSource | null;
  /** Everything it has been so far. */
  seen: InputSeen[];
}
interface Pointer extends Input { hit: Hit; began: Hit; down: boolean; tip: number }

/** The headset says what it has only once, as the session opens, so somebody has to be listening before it does. There's room
 *  for four at a time: two hands, and beside them a phone's tap or eyes with a pinch, which come and go. */
export function listen(renderer: WebGLRenderer): Input[] {
  return Array.from({ length: COUNT }, (_, i) => {
    const p: Input = { space: renderer.xr.getController(i), hand: renderer.xr.getHand(i) as Input["hand"], source: null, seen: [] };
    p.space.addEventListener("connected", (ev) => {
      const s = (p.source = (ev as unknown as { data: XRInputSource }).data), was: InputSeen = { way: s.targetRayMode, hand: s.handedness, profiles: [...(s.profiles ?? [])], joints: !!s.hand };
      if (!p.seen.some((q) => q.way === was.way && q.hand === was.hand && q.joints === was.joints)) p.seen.push(was);
    });
    p.space.addEventListener("disconnected", () => { p.source = null; });
    return p;
  });
}

/** How something was pressed, in a few words. */
const wayOf = (s: XRInputSource | null): string => (!s ? "" : s.targetRayMode === "transient-pointer" ? "eyes and a pinch" : s.targetRayMode === "screen" ? "a tap" : s.targetRayMode === "gaze" ? "the head and a press" : s.hand ? "a hand" : "a controller");

export class Pointing {
  /** It follows the eyes (Vision Pro): what someone looks at when they pinch is what they mean, and the browser says what
   *  that was only at the pinch. Where a hand points means nothing there, so it gets no ray. */
  eyes = false;
  /** When somebody last pressed, with anything but a look (seconds, by the page's clock; -1: never). */
  pressed = -1;
  private pointers: Pointer[] = [];
  private rays: InstancedMesh;
  private rings: Mark[] = [];
  private from = new Vector3(); private way = new Vector3(); private m = new Matrix4(); private q = new Quaternion(); private one = new Vector3(1, 1, 1);
  private right = new Vector3(); private up = new Vector3();
  private none = new Matrix4().makeScale(0, 0, 0);
  /** What anything points at this frame. */
  readonly on = new Set<string>();

  constructor(inputs: Input[], scene: Object3D, room: Object3D, sheet: Sheet, cursors: Marks, private aim: Aim) {
    const tube = new CylinderGeometry(0.07, 0.2, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2), z = tube.attributes.position, fade = new Float32Array(z.count * 4);
    for (let i = 0; i < z.count; i++) fade.set([1, 0.97, 0.93, z.getZ(i) < -0.5 ? 0 : 0.8], i * 4);
    tube.setAttribute("color", new BufferAttribute(fade, 4));
    this.rays = new InstancedMesh(tube, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), COUNT);
    this.rays.instanceMatrix.setUsage(DynamicDrawUsage);
    this.rays.frustumCulled = false;
    this.rays.renderOrder = 8;
    room.add(this.rays);
    for (const input of inputs) {
      const p: Pointer = Object.assign(input, { hit: { id: "", far: 0, button: false }, began: { id: "", far: 0, button: false }, down: false, tip: Infinity }), { space, hand } = p;
      space.addEventListener("connected", () => { if (p.source?.targetRayMode === "transient-pointer") this.eyes = true; });
      space.addEventListener("disconnected", () => { p.down = false; p.hit.id = p.began.id = ""; });
      space.addEventListener("selectstart", () => this.begin(p));
      space.addEventListener("select", () => this.act(p));
      space.addEventListener("selectend", () => { p.down = false; this.aim.down(""); });
      scene.add(space, hand);
      this.pointers.push(p);
      this.rings.push(cursors.take().cut(ring(sheet)).ink(GLASS.white));
    }
  }

  /** Reads where a pointer is, in room centimetres. */
  private read(s: XRTargetRaySpace) {
    const e = s.matrix.elements;
    this.from.set(e[12] * CM, e[13] * CM, e[14] * CM);
    this.way.set(-e[8], -e[9], -e[10]).normalize();
  }
  private look(p: Pointer, into: Hit) {
    into.id = "";
    const j = p.hand.joints, a = j?.["thumb-tip"], b = j?.["index-finger-tip"];
    // Fingers closed round the thing itself: that's the one they mean, wherever the ray goes on to.
    if (p.source?.hand && a?.visible && b?.visible) { this.up.addVectors(a.position, b.position).multiplyScalar(CM / 2); this.aim.within(this.up, into); if (into.id) return; }
    this.read(p.space);
    this.aim.find(this.from, this.way, into);
  }
  /** Whether there's anything at all to press with. A pointer that comes only with the pinch isn't there before it. */
  get any(): boolean { return this.pointers.some((p) => !!p.source && p.source.targetRayMode !== "gaze"); }

  private begin(p: Pointer) {
    this.pressed = performance.now() / 1000;
    p.down = true;
    this.look(p, p.began);
    this.aim.down(p.began.id);
  }
  private act(p: Pointer) {
    this.look(p, p.hit);
    // A button can be let go of by moving well away from it first. A thing on the table can't: the pinch was the answer.
    const it = p.began.id ? (p.began.button && p.hit.id !== p.began.id ? null : p.began) : p.hit;
    this.aim.down("");
    if (it) this.aim.press(it.id, it.button, handOf(p.source?.handedness), wayOf(p.source));
    p.began.id = "";
  }

  /** Once a frame. `show`: whether rays and cursors may be seen; `eye` in room centimetres. */
  update(eye: Vector3, show: boolean) {
    this.on.clear();
    for (let i = 0; i < COUNT; i++) {
      const p = this.pointers[i], ring = this.rings[i];
      const ray = !!p.source && p.source.targetRayMode === "tracked-pointer";
      if (!p.source || (this.eyes && p.source.hand)) { if (p.source) this.touch(p); this.rays.setMatrixAt(i, this.none); ring.alpha(0); continue; }
      this.look(p, p.hit);
      if (p.hit.id) this.on.add(p.hit.id);
      if (p.down && p.began.id) this.on.add(p.began.id);
      if (p.source.hand) this.touch(p);
      if (!ray || !show) { this.rays.setMatrixAt(i, this.none); ring.alpha(0); continue; }
      this.read(p.space);
      const far = p.hit.id ? p.hit.far : 55;
      this.q.setFromRotationMatrix(p.space.matrix);
      this.one.set(1, 1, Math.max(ARM, far - 1));
      this.rays.setMatrixAt(i, this.m.compose(this.from, this.q, this.one));
      if (p.hit.id) { this.from.addScaledVector(this.way, far - 0.6); this.dot(ring, eye, p.down ? 1.1 : 1.5, 0.95); } else ring.alpha(0);
    }
    this.rays.instanceMatrix.needsUpdate = true;
  }

  /** A mark at `from`, facing the eyes. */
  private frame = new Matrix4();
  dot(mark: Mark, eye: Vector3, size: number, alpha: number, at = this.from) {
    this.way.subVectors(eye, at).normalize();
    this.right.set(this.way.z, 0, -this.way.x).normalize();
    this.up.crossVectors(this.way, this.right);
    this.frame.makeBasis(this.right, this.up, this.way).setPosition(at);
    mark.at(this.frame, 0, 0, 0, size, size).alpha(alpha);
  }

  /** A fingertip that goes through the face of a button presses it. */
  private felt: Hit = { id: "", far: Infinity, button: true };
  private touch(p: Pointer) {
    const tip = p.hand.joints?.["index-finger-tip"];
    if (!tip?.visible) { p.tip = Infinity; return; }
    this.up.copy(tip.position).multiplyScalar(CM);
    this.felt.id = "";
    this.felt.far = Infinity;
    this.aim.under(this.up, this.felt);
    const d = this.felt.id ? this.felt.far : Infinity;
    if (d < 4 && d > -2) this.on.add(this.felt.id);
    if (p.tip > 0.3 && p.tip < 6 && d <= 0.3 && d > -3) { this.pressed = performance.now() / 1000; this.aim.press(this.felt.id, true, handOf(p.source?.handedness), "a fingertip"); }
    p.tip = d;
  }

  dispose() { this.rays.geometry.dispose(); (this.rays.material as MeshBasicMaterial).dispose(); this.rays.dispose(); }
}

/** Look and hold: the head points, and staying on something for a moment presses it. A ring round the dot fills up
 *  meanwhile, so it's never a surprise. */
export class Gaze {
  private hit: Hit = { id: "", far: 0, button: false };
  private id = ""; private since = 0; private spent = false; private slow = false;
  private far = 90;
  private dot: Mark; private track: Mark; private fill: Mark;
  private at = new Vector3();
  private held = 0;

  /** `adds`: through clear lenses, where a dark ring wouldn't be there at all. */
  constructor(sheet: Sheet, cursors: Marks, private pointing: Pointing, private aim: Aim, private how: { button: number; thing: number }, adds = false) {
    this.track = cursors.take().cut(gauge(sheet)).ink(adds ? GLASS.lilac.map((c) => c * 0.6) : [0.12, 0.05, 0.19]);
    this.fill = cursors.take().cut(gauge(sheet)).ink(GLASS.marigold);
    this.dot = cursors.take().cut(dot(sheet)).ink(GLASS.white);
  }
  /** A new screen has come up: whatever the head already points at needs a longer look, so nothing is pressed by accident. */
  fresh(t: number) { this.spent = false; this.slow = !!this.id; this.since = t; }
  /** The button being held, for its edge. */
  get on() { return this.id; }

  /** `room`: the head's place and way in room centimetres. `paused`: nothing to press just now. */
  update(t: number, dt: number, eye: Vector3, way: Vector3, live: boolean) {
    this.hit.id = "";
    if (live) this.aim.find(eye, way, this.hit);
    if (this.hit.id !== this.id) { this.id = this.hit.id; this.since = t; this.spent = false; this.slow = false; }
    this.far = toward(this.far, this.hit.id ? this.hit.far - 1 : 90, dt * 400);
    const need = (this.hit.button ? this.how.button : this.how.thing) * (this.slow ? 1.75 : 1), k = this.id && !this.spent ? Math.min(1, Math.max(0, (t - this.since - 0.15) / need)) : 0;
    this.held = k > 0 ? k : toward(this.held, 0, dt / 0.15);
    this.at.copy(eye).addScaledVector(way, this.far);
    const s = this.far / 100, show = live ? 1 : 0;
    this.pointing.dot(this.track, eye, 4.4 * s, this.id && !this.spent ? 0.55 * show : 0, this.at);
    this.fill.sweep(Math.max(0.001, this.held));
    this.pointing.dot(this.fill, eye, 4.4 * s, this.held > 0 ? show : 0, this.at);
    this.pointing.dot(this.dot, eye, 0.75 * s, 0.9 * show, this.at);
    if (k >= 1) { this.spent = true; this.aim.press(this.id, this.hit.button, undefined, "a look"); }
  }
}
