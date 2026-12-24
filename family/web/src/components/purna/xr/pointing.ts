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

/** What a ray found: a button's or a thing's name (empty for nothing), how far it is (cm), and whether it's a button.
 *  `lying`: a button that lies on the table, where hands rest and heads turn, so it asks for more than the others: a tap, or
 *  a longer look. */
export interface Hit { id: string; far: number; button: boolean; lying: boolean }
const nothing = (): Hit => ({ id: "", far: 0, button: false, lying: false });
export interface Aim {
  /** Fills in what a ray means. Room centimetres. `held`: what a look is on already, which it may slip off a little. */
  find: (from: Vector3, way: Vector3, hit: Hit, held?: string) => void;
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
/** A hand that hasn't moved this far (cm) or turned this much for this long (seconds) is resting. */
const REST_CM = 2, REST_COS = Math.cos((5 * Math.PI) / 180), REST_S = 3;
/** A weak hand lies there, half closed, and its thumb and finger touch by themselves. So a hand that isn't the one at work has to
 *  be moved this far (cm), or turned this much, before a pinch of it counts, and in a round the pinch has to come within this long
 *  after it moved (seconds). On a button, somebody who means it and gets no answer pinches again at once, and that counts. */
const LIFT_CM = 3, LIFT_COS = Math.cos((7 * Math.PI) / 180), MEANT_S = 1.5, AGAIN_S = 1.2;
/** The hand at work may drop out for this long (seconds) and still be that when it's back. */
const BACK_S = 3;
/** A tap: through the face and out again within this long (seconds), and without sliding away (cm). */
const TAP_S = 0.9, TAP_CM = 3;
type Joint = Group & { jointRadius?: number };
/** One hand, controller, pair of eyes or finger on a screen: where it points, its joints when it's a hand, and what it is. */
export interface Input {
  space: XRTargetRaySpace; hand: Group & { joints?: Record<string, Joint> }; source: XRInputSource | null;
  /** Everything it has been so far. */
  seen: InputSeen[];
}
interface Pointer extends Input { hit: Hit; began: Hit; down: boolean; tip: number; /** Where it was when it last moved, and when that was. */ at: Vector3; way: Vector3; moved: number; rests: boolean; /** Where it lay when it last came to rest or into sight; whether it has been moved since; and when it last pinched for nothing. */ bed: Vector3; bedWay: Vector3; up: boolean; lost: boolean; tried: number; /** Where and when a fingertip went into a button that lies on the table. */ tapped: Vector3; tapAt: number }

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

/** A hand with nothing in it, that points by itself. Its joints don't tell: some controllers have them too, worked out from where the
 *  fingers lie (Steam Frame, Index), and a hand has none where nobody allowed the headset to follow it. Its name does: every hand's
 *  list of names has "generic-hand-select" on it (W3C, WebXR Hand Input). So has the pinch that comes with somebody's eyes, and that
 *  isn't a hand lying anywhere. */
const bare = (s: XRInputSource | null): boolean => s?.targetRayMode === "tracked-pointer" && (s.profiles?.length ? s.profiles.some((p) => p.includes("hand")) : !!s.hand);
/** How something was pressed, in a few words. */
const wayOf = (s: XRInputSource | null): string => (!s ? "" : s.targetRayMode === "transient-pointer" ? "eyes and a pinch" : s.targetRayMode === "screen" ? "a tap" : s.targetRayMode === "gaze" ? "the head and a press" : bare(s) ? "a hand" : "a controller");

export class Pointing {
  /** It follows the eyes (Vision Pro): what someone looks at when they pinch is what they mean, and the browser says what
   *  that was only at the pinch. Where a hand points means nothing there, so it gets no ray. */
  eyes = false;
  /** When somebody last pressed, with anything but a look (seconds, by the page's clock; -1: never). */
  pressed = -1;
  /** The one hand they use, where that has been said: the other one points at nothing, and nothing it does counts. */
  only: Hand | undefined;
  /** Any pinch will do, also from a hand that only lies there: what counts is where they look (finding the table). */
  easy = false;
  private pointers: Pointer[] = [];
  private rays: InstancedMesh;
  private rings: Mark[] = [];
  private from = new Vector3(); private way = new Vector3(); private m = new Matrix4(); private q = new Quaternion(); private one = new Vector3(1, 1, 1);
  private right = new Vector3(); private up = new Vector3();
  private none = new Matrix4().makeScale(0, 0, 0);
  /** Whichever pressed last, while it can be seen; and the hand at work, wherever it is. */
  private last: Pointer | null = null; private worker: Pointer | null = null; private left = { hand: "", at: -9 };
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
      const p: Pointer = Object.assign(input, { hit: nothing(), began: nothing(), down: false, tip: Infinity, at: new Vector3(), way: new Vector3(), moved: 0, rests: false, bed: new Vector3(), bedWay: new Vector3(), up: false, lost: true, tried: -9, tapped: new Vector3(), tapAt: -9 }), { space, hand } = p;
      space.addEventListener("connected", () => {
        if (p.source?.targetRayMode === "transient-pointer") this.eyes = true;
        p.up = false;
        p.lost = true;
        if (bare(p.source) && p.source!.handedness === this.left.hand && performance.now() / 1000 - this.left.at < BACK_S) this.worker = p;
      });
      space.addEventListener("disconnected", (ev) => {
        p.down = false;
        p.hit.id = p.began.id = "";
        if (this.worker === p) { this.worker = null; this.left = { hand: (ev as { data?: XRInputSource }).data?.handedness ?? "", at: performance.now() / 1000 }; }
      });
      space.addEventListener("selectstart", () => this.begin(p));
      space.addEventListener("select", () => this.act(p));
      space.addEventListener("selectend", () => { if (!p.down) return; p.down = false; this.aim.down(""); });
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
  /** The headset goes on listing a hand it has lost sight of, or a controller that's out of view, only without a place. That's
   *  no hand at all: nothing may stay pointed at, frozen where it last was. Neither is the one they don't use. */
  private here(p: Pointer): boolean { return !!p.source && p.space.visible && this.mine(p); }
  private mine(p: Pointer): boolean { const h = handOf(p.source?.handedness); return !this.only || !h || h === this.only; }
  /** Whether it may press, and so points at things: the hand at work, or one that has been lifted since it lay down. */
  private may(p: Pointer): boolean { return !bare(p.source) || this.easy || p === this.worker || p.up; }
  /** Whether a pinch of it is meant (LIFT_CM). */
  private meant(p: Pointer, t: number): boolean {
    if (this.may(p) && (!this.round || !bare(p.source) || p === this.worker || t - p.moved < MEANT_S)) return true;
    const again = !this.round && t - p.tried < AGAIN_S;
    p.tried = t;
    return again;
  }
  private round = false;
  private works(p: Pointer) {
    if (this.easy) return;
    this.worker = p;
    for (const q of this.pointers) if (q !== p && q.rests) this.lie(q);
  }
  /** It lies where it is now. */
  private lie(p: Pointer) { p.up = false; p.bed.copy(p.at); p.bedWay.copy(p.way); }
  /** Whether there's anything to press with just now. A pointer that comes only with the pinch isn't there before it. */
  get any(): boolean { return this.pointers.some((p) => this.here(p) && p.source!.targetRayMode !== "gaze"); }
  /** Whether what they press with has a trigger: a controller, and not a hand, eyes or a finger. What pressed last says it, or
   *  what's there while nothing has. */
  get trigger(): boolean {
    const held = (p: Pointer) => this.here(p) && p.source!.targetRayMode === "tracked-pointer", p = this.last && this.here(this.last) ? this.last : this.pointers.find(held);
    return !!p && held(p) && !bare(p.source);
  }

  private begin(p: Pointer) {
    p.began.id = "";
    const t = performance.now() / 1000;
    if (!this.here(p) || !this.meant(p, t)) return;
    this.works(p);
    this.pressed = t;
    this.last = p;
    p.moved = this.pressed;
    p.down = true;
    this.look(p, p.began);
    this.aim.down(p.began.id);
  }
  private act(p: Pointer) {
    if (bare(p.source) && !p.down) return;                                 // that pinch wasn't meant
    if (this.here(p)) this.look(p, p.hit); else if (p.began.id) Object.assign(p.hit, p.began); else return;   // lost from sight in the middle of a pinch
    // A button can be let go of by moving well away from it first. A thing on the table can't: the pinch was the answer.
    const it = p.began.id ? (p.began.button && p.hit.id !== p.began.id ? null : p.began) : p.hit;
    this.aim.down("");
    if (it) this.aim.press(it.id, it.button, handOf(p.source?.handedness), wayOf(p.source));
    p.began.id = "";
  }

  /** Whether a hand is only lying there. A look at it tells people nothing, and its ray would mark one thing on the table all
   *  through a round, often on the side they miss. */
  private resting(p: Pointer, t: number): boolean {
    this.read(p.space);
    if (p.lost || this.from.distanceTo(p.at) > REST_CM || this.way.dot(p.way) < REST_COS) { p.at.copy(this.from); p.way.copy(this.way); p.moved = t; }
    const rests = t - p.moved > REST_S;
    // One that has come into sight lies there, for all we know. And once one is at work, the other lies wherever it comes to rest.
    if ((p.lost && !p.up) || (rests && this.worker && p !== this.worker)) this.lie(p);
    else if (!p.up && (this.from.distanceTo(p.bed) > LIFT_CM || this.way.dot(p.bedWay) < LIFT_COS)) p.up = true;
    p.lost = false;
    return rests;
  }

  /** Once a frame. `show`: whether rays and cursors may be seen; `eye` in room centimetres. `round`: things on the table are
   *  being searched for, so only the hand that's at it points: the one that pressed last, until it comes to rest and the
   *  other one takes over. */
  update(eye: Vector3, show: boolean, round = false) {
    this.on.clear();
    const t = performance.now() / 1000;
    this.round = round;
    for (const p of this.pointers) { p.rests = this.here(p) && this.resting(p, t); if (!this.here(p)) p.lost = true; }
    if (this.last && !this.here(this.last)) this.last = null;
    const at = this.last && !this.last.rests ? this.last : null;
    for (let i = 0; i < this.pointers.length; i++) {
      const p = this.pointers[i], ring = this.rings[i];
      const ray = !!p.source && p.source.targetRayMode === "tracked-pointer";
      if (!this.here(p) || (this.eyes && bare(p.source)) || !this.may(p)) { if (p.source) this.touch(p); this.rays.setMatrixAt(i, this.none); ring.alpha(0); continue; }
      if (round && ray && !p.down && (p.rests || (at && at !== p))) { this.touch(p); this.rays.setMatrixAt(i, this.none); ring.alpha(0); continue; }
      this.look(p, p.hit);
      if (p.hit.id) this.on.add(p.hit.id);
      if (p.down && p.began.id) this.on.add(p.began.id);
      this.touch(p);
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

  /** A fingertip that goes through the face of a button presses it. One that lies on the table takes a tap: in and out again,
   *  in one place. A hand that comes to rest on it stays, and a sleeve or an arm passes over. */
  private felt: Hit = nothing();
  private touch(p: Pointer) {
    const tip = p.source?.hand && this.mine(p) && this.may(p) ? p.hand.joints?.["index-finger-tip"] : undefined;
    if (!tip?.visible) { p.tip = Infinity; p.tapAt = -9; return; }
    this.up.copy(tip.position).multiplyScalar(CM);
    this.felt.id = "";
    this.felt.far = Infinity;
    this.aim.under(this.up, this.felt);
    const d = this.felt.id ? this.felt.far : Infinity, t = performance.now() / 1000, into = p.tip > 0.3 && p.tip < 6 && d <= 0.3 && d > -3;
    if (d < 4 && d > (this.felt.lying ? -8 : -2)) this.on.add(this.felt.id);
    let pressed = into;
    if (this.felt.lying) {
      if (into) { p.tapAt = t; p.tapped.copy(this.up); this.aim.down(this.felt.id); }
      const out = p.tip <= 0.3 && d > 0.3;
      pressed = out && d < 6 && t - p.tapAt < TAP_S && p.tapped.distanceTo(this.up) < TAP_CM;
      if (out) { p.tapAt = -9; this.aim.down(""); }
    } else if (p.tapAt >= 0) { p.tapAt = -9; this.aim.down(""); }
    if (pressed) { this.works(p); this.pressed = t; this.last = p; this.aim.press(this.felt.id, true, handOf(p.source?.handedness), "a fingertip"); }
    p.tip = d;
  }

  dispose() { this.rays.geometry.dispose(); (this.rays.material as MeshBasicMaterial).dispose(); this.rays.dispose(); }
}

/** The time words need before a button under them may be pressed by a look: so much, and so much for each (seconds). */
const READ_S = 0.6, WORD_S = 0.3, READ_MOST_S = 5;
/** How much longer it takes on a button the head was on already when the words came up, and on one that lies on the table, at
 *  the end where heads come to rest. */
const RESTED = 1.75, LYING = 2;

/** Look and hold: the head points, and staying on something for a moment presses it. A ring round the dot fills up
 *  meanwhile, so it's never a surprise. */
export class Gaze {
  private hit: Hit = nothing();
  private id = ""; private since = 0; private spent = false; private open = 0;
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
  /** New words have come up, so many of them. Reading them means looking at them, and the buttons stand right below. So a
   *  button waits until they can have been read, and one that was looked at all along then takes longer. Finish isn't among
   *  them: it lies on the table, a long way from the words, and a hint's words would keep it waiting again and again. */
  fresh(t: number, words: number) { this.open = t + Math.min(READ_MOST_S, READ_S + words * WORD_S); }
  /** No pictures came for a while, or the headset's menu was open: whatever it's on now is a new look. */
  again(t: number) { this.since = t; }
  /** A hand or a tap has pressed this. If it's what they're looking at, that look doesn't press it once more. */
  done(id: string) { if (id && id === this.id) this.spent = true; }
  /** The button being held, for its edge. */
  get on() { return this.id; }

  /** `room`: the head's place and way in room centimetres. `paused`: nothing to press just now. */
  update(t: number, dt: number, eye: Vector3, way: Vector3, live: boolean) {
    this.hit.id = "";
    if (live) this.aim.find(eye, way, this.hit, this.id);          // heads are never quite still
    if (this.hit.id !== this.id) { this.id = this.hit.id; this.since = t; this.spent = false; }      // pressed once, a button has to be left before it can be pressed again
    this.far = toward(this.far, this.hit.id ? this.hit.far - 1 : 90, dt * 400);
    const { button, lying } = this.hit, early = button && !lying && this.since < this.open, need = (button ? this.how.button : this.how.thing) * (early ? RESTED : 1) * (lying ? LYING : 1);
    const k = this.id && !this.spent ? Math.min(1, Math.max(0, (t - (early ? this.open : this.since) - 0.15) / need)) : 0;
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
