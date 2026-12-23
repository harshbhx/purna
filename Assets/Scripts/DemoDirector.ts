// DemoDirector: performs a whole believable round on the Lens's own clock, so a video shows it hands-free.
// A person searches the table: the right half first, then a pause, the bell and the light from the left, a head turn
// to the left, the left half, where they looked, "Good", and the flower. A stylised hand rests near the lap and pinches
// with a ray (nothing reaches across the body). Everything is keyed to the controller's clock, so with
// clockFromCamera on, the recorder steps time exactly one frame at a time and the result is frame-accurate.
//
// Its object is switched off in the scene; never referenced by PurnaController. The person's head yaw is driven from here (the
// controller's yaw override), so the preview camera can be anywhere: the person's own eyes, or a seat across the table.

import { PurnaController } from "./PurnaController";
import { DemoHand } from "./DemoHand";
import { DemoBitmoji } from "./DemoBitmoji";
import { WHITE } from "./Brand";
import { Item } from "./Core/PurnaTypes";
import { Words } from "./Kit";
import { SAY, THINGS } from "./Things";

const YAW_MAX = 33; // degrees to the left
const TURN_S = 0.95; // about 35 degrees a second on average, eased in and out
const BACK_S = 1.2;
const YAW_BACK = 4; // looks back at the middle afterwards
const HAND_REST_PINCH = new vec3(16, -44, -36); // where the pinch point rests, relative to the eyes looking straight ahead (below the view)
const SHOULDER = new vec3(18, -37, 0); // right shoulder, relative to the eyes
const REACH_MAX_CM = 50; // how far the hand can go from the shoulder; beyond that SPECS's pointer ray carries on to the target
const PINCH_UP_CM = 2.6; // the pinch is a little above the table
const REACH_S = 1.5; // hand rises from the lap to the lamp
const CLOSE_S = 0.25; // thumb and index close
const HOLD_S = 0.3; // held closed on the lamp
const OPEN_S = 0.2; // open again
const BACK_HAND_S = 1.4; // lowered back to the lap
const LOOK_S = [0.9, 0.7, 1.1, 0.8, 1.0, 0.65, 0.95, 0.75]; // looks at the lamp first: 0.6 to 1.2 s, a little different each time

/** Head yaw over time: eased between keyframes [seconds, degrees] (shared with the recorder, which prints the same keys). */
export function yawAt(t: number, keys: number[][]): number {
  if (!keys.length || t <= keys[0][0]) return keys.length ? keys[0][1] : 0;
  for (let k = 1; k < keys.length; k++) {
    if (t < keys[k][0]) {
      const x = (t - keys[k - 1][0]) / Math.max(1e-6, keys[k][0] - keys[k - 1][0]);
      const s = x * x * (3 - 2 * x);
      return keys[k - 1][1] + (keys[k][1] - keys[k - 1][1]) * s;
    }
  }
  return keys[keys.length - 1][1];
}

function minJerk(x: number): number {
  const k = Math.max(0, Math.min(1, x));
  return k * k * k * (10 - 15 * k + 6 * k * k);
}

/**
 * Narrator (docs/12-LENS-REDESIGN.md section 5C): the live review couldn't tell what was happening in the Preview, so the demo says it,
 * one plain line at a time, at the top of the view. Demo only, and the one thing that moves with the head: a film's captions.
 */
interface Line { from: number; to: number; text: string }
const CAPTION_CM = 58, CAPTION_UP_CM = 18.5; // in front of the eyes, and above everything on the shelf
const CAPTION_FADE_S = 0.35;

class Narrator {
  private words: Words;
  private lines: Line[] = [];
  constructor(camera: SceneObject, base: Material) {
    this.words = new Words(camera, "Narrator", { base, click: () => {}, still: false }, "text", 1.15, WHITE, 60);
    this.words.obj.getTransform().setLocalPosition(new vec3(0, CAPTION_UP_CM, -CAPTION_CM)); // the camera looks along its own -z
  }
  setLines(lines: Line[]) { this.lines = lines; }
  /** The line for this moment, fading in and out (one slow fade, never a flash). */
  update(t: number) {
    for (const l of this.lines) if (t >= l.from && t < l.to) {
      this.words.sayWithin(l.text, 27);
      this.words.fade(Math.max(0, Math.min(1, (t - l.from) / CAPTION_FADE_S, (l.to - t) / CAPTION_FADE_S)));
      return;
    }
    this.words.say("");
  }
}

/** One reach: look at the target, raise the hand, close thumb and index, hold, open, lower. */
interface Action {
  t0: number;
  look: number;
  target: () => vec3 | null;
  fire: () => void;
  fired: boolean;
  /** The previous lamp in the same run: the hand stays near the table and moves straight from one lamp to the next. */
  prev?: () => vec3 | null;
  /** True for the last action of a run: only then does the hand go back down to the lap. */
  lower?: boolean;
}
const LOWER_DEFAULT = true;
function actionEnd(a: Action): number {
  const low = a.lower === undefined ? LOWER_DEFAULT : a.lower;
  return a.t0 + a.look + REACH_S + CLOSE_S + HOLD_S + OPEN_S + (low ? BACK_HAND_S : 0);
}

@component
export class DemoDirector extends BaseScriptComponent {
  @input controller: PurnaController;
  /** "patient": the patient's own view (neglect shown). "family": seen from in front, the person only (no Lens content: a person without glasses sees none). */
  @input pov: string = "patient";
  @input autoRun: boolean = true;
  /** "session": a whole round, then the flower. "intro": placing the table, choosing and the first lesson. */
  @input mode: string = "session";
  /** Plain-English captions that say what is happening (for judges and videos). Only ever shown in the demo. */
  @input narrate: boolean = true;

  private hand: DemoHand | null = null;
  private bm: DemoBitmoji | null = null;
  private waitReady = false;
  private wristW = new vec3(0, 0, 0);
  private pinchV = 0;
  private yawV = 0;
  private actions: Action[] = [];
  private yawKeys: number[][] = [[0, 0]];
  private tTurn = 0;
  private tFin = 0;
  private finished = false;
  private goodAction: Action | null = null;
  private lastT = 0;
  private running = false;
  private endAt = 0;
  private narrator: Narrator | null = null;
  private placeAt = -1;
  private smoothPos: vec3 | null = null;

  onAwake() {
    // Take the head direction from the script from the very first frame, so the Lens never samples the preview camera's own direction.
    if (this.autoRun && this.controller) {
      this.controller.useYawOverride = true;
      this.controller.yawOverrideDeg = 0;
      // The session needs the round running at once; the intro mode wants the first screens.
      this.controller.showIntro = this.mode === "intro";
    }
    this.createEvent("OnStartEvent").bind(() => {
      const d = this.createEvent("DelayedCallbackEvent");
      d.bind(() => this.begin());
      d.reset(0.6); // let the controller build the table first
    });
    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("LateUpdateEvent").bind(() => {
      if (this.bm) this.bm.apply(this.yawV, this.wristW, this.pinchV);
    });
  }

  private begin() {
    if (!this.autoRun || !this.controller) return;
    const c = this.controller;
    const family = this.pov === "family";
    c.useYawOverride = true;
    c.yawOverrideDeg = 0;
    if (family) c.setContentHidden(true); // the person across the table wears no glasses: they see none of the Lens

    const parent = c.getSceneObject();
    const assets = c.getAssets();
    this.hand = new DemoHand(parent, assets.base, HAND_REST_PINCH, 0);
    this.hand.hideMesh();
    this.bm = new DemoBitmoji(assets.base);
    this.bm.setVisible(family);
    if (this.mode === "intro") this.planIntro(c);
    else this.planSession(c);
    this.waitReady = true; // the person downloads first; the schedule line below tells the recorder to start
  }

  private thingTarget(c: PurnaController, id: number): () => vec3 | null {
    return () => {
      const w = c.thingWorldPosition(id);
      return w ? new vec3(w.x, w.y + PINCH_UP_CM, w.z + 0.8) : null;
    };
  }

  private planSession(c: PurnaController) {
    const s = c.getState();
    c.setNeglect(this.pov === "family" ? 0 : 2); // the front view shows the person, not the Lens
    c.setFamilyView(false);
    // The search order: the right half nearest-first, then (after the turn) the left half from the centre outward.
    const whole = s.items.filter((i: Item) => i.kind === "whole");
    // The first pinches are the right-hand lamps nearest the middle, so the hand and the pinch are in view (not at the edge of the picture).
    const right = whole.filter((i: Item) => i.side === "R").sort((a: Item, b: Item) => a.x - b.x).slice(0, 3);
    const left = whole.filter((i: Item) => i.side === "L").sort((a: Item, b: Item) => b.x - a.x).slice(0, 3); // misses the rest, on purpose
    let t = 1.5;
    let n = 0;
    let lastFire = 0;
    let prev: Action | null = null;
    const add = (it: Item, last: boolean) => {
      const a: Action = { t0: t, look: LOOK_S[n % LOOK_S.length], target: this.thingTarget(c, it.id), fire: () => c.pinchItem(it.id), fired: false, lower: last };
      if (prev) {
        a.prev = prev.target; // keep the hand up and go straight from the last lamp
        prev.lower = false;
      }
      this.actions.push(a);
      prev = last ? null : a;
      lastFire = a.t0 + a.look + REACH_S + CLOSE_S;
      t = actionEnd(a) + (last ? 0.25 : 0);
      n++;
    };
    right.forEach((it, i) => add(it, i === right.length - 1));
    this.tTurn = lastFire + 7.2; // the bell rings 6 s after the last pinch; the head turns just after
    // A real hesitation: a small start toward the left, a stop, back, and only then the turn.
    const hes = this.tTurn - 2.0;
    this.yawKeys = [[0, 0], [hes, 0], [hes + 0.5, 6], [hes + 1.1, 6], [hes + 1.5, 1], [this.tTurn, 1], [this.tTurn + TURN_S, YAW_MAX]];
    t = this.tTurn + TURN_S + 0.6;
    left.forEach((it, i) => add(it, i === left.length - 1));
    this.tFin = t;
    this.yawKeys.push([this.tFin, YAW_MAX], [this.tFin + BACK_S, YAW_BACK]);
    this.endAt = Math.min(this.tFin + 18, 49); // the recorder's clock runs out at 50 seconds
    if (this.narrate && this.pov !== "family") this.setNarration(c, lastFire); // captions ride on the wearer's camera: the front view has none
  }

  private planIntro(c: PurnaController) {
    c.setNeglect(0);
    c.setFamilyView(false);
    this.yawKeys = [[0, 0]];
    c.teach = true;
    // The name shows, the table is placed, then two pinches: Start, and Got it.
    const button = (label: string) => () => c.buttonWorld(label), placeAt = 6.4;
    const start: Action = { t0: placeAt + 3.2, look: 1.4, target: button(SAY.start), fire: () => c.press(SAY.start), fired: false };
    const gotIt: Action = { t0: actionEnd(start) + 2.6, look: 1.2, target: button(SAY.gotIt), fire: () => c.press(SAY.gotIt), fired: false };
    this.placeAt = placeAt;
    this.actions = [start, gotIt];
    this.endAt = actionEnd(gotIt) + 3;
    if (this.narrate && c.camera) {
      this.narrator = new Narrator(c.camera, c.getAssets().base);
      this.narrator.setLines([
        { from: 0.3, to: 3.6, text: "Purna opens on the person's own table." },
        { from: 3.9, to: placeAt, text: "First, the glasses ask where the table is. Look at it, and pinch." },
        { from: placeAt + 1.2, to: start.t0 + 2.4, text: "Then somebody chooses what stands on it." },
        { from: start.t0 + 3.4, to: gotIt.t0 + 1.6, text: "The first time, two of them show the rule: find the whole ones, leave the broken ones." },
      ]);
    }
  }

  private setNarration(c: PurnaController, lastFire: number) {
    if (!c.camera) return;
    // Times follow the schedule above, so the words always match what's on screen.
    const bell = lastFire + 6, words = THINGS[c.getState().theme];
    this.narrator = new Narrator(c.camera, c.getAssets().base);
    this.narrator.setLines([
      { from: 0.2, to: 3.6, text: "This is a person's own table, seen through Snap's glasses." },
      { from: 3.6, to: 7.0, text: words.many + " stand on it. Some are whole, and some have a piece missing." },
      { from: 7.0, to: Math.max(10.4, lastFire + 0.8), text: "The round: pinch every whole one. Leave the rest." },
      { from: Math.max(10.4, lastFire + 0.8), to: bell - 0.2, text: "After a stroke, many people miss one side. Here, the left is still waiting." },
      { from: bell - 0.2, to: this.tTurn + TURN_S + 0.4, text: "Stuck? A bell rings from the left, and a soft light glows at that edge." },
      { from: this.tTurn + TURN_S + 0.4, to: this.tFin, text: "They turn their head, and find the rest." },
      { from: this.tFin + 0.3, to: this.tFin + 5.4, text: "A line of light plays their search back." },
      { from: this.tFin + 9.4, to: this.endAt, text: "Then the round grows into a flower: a petal for each one, lit if they found it." },
    ]);
  }

  private start() {
    const c = this.controller;
    this.lastT = c.now();
    this.running = true;
    // The recorder reads this line to build the matching camera path.
    print("[Demo] schedule " + JSON.stringify({ pov: this.pov, mode: this.mode, tTurn: this.tTurn, tFin: this.tFin, endAt: this.endAt, yawKeys: this.yawKeys }));
  }

  private restPinch(yawDeg: number): vec3 {
    // The resting hand turns with the head about the body's axis.
    const th = (yawDeg * Math.PI) / 180;
    return new vec3(
      HAND_REST_PINCH.x * Math.cos(th) + HAND_REST_PINCH.z * Math.sin(th),
      HAND_REST_PINCH.y,
      -HAND_REST_PINCH.x * Math.sin(th) + HAND_REST_PINCH.z * Math.cos(th)
    );
  }

  /** Where the pinch point is, and how closed the fingers are, at time t for one action. */
  private clampToArm(full: vec3): vec3 {
    const v = full.sub(SHOULDER);
    return v.length > REACH_MAX_CM ? SHOULDER.add(v.uniformScale(REACH_MAX_CM / v.length)) : full;
  }

  private reach(a: Action, t: number, rest: vec3): { pos: vec3; pinch: number; active: boolean; ray: vec3 | null } {
    const full = a.target();
    let target = full;
    let ray: vec3 | null = null;
    if (full) {
      const v = full.sub(SHOULDER);
      if (v.length > REACH_MAX_CM) {
        target = SHOULDER.add(v.uniformScale(REACH_MAX_CM / v.length)); // the hand goes as far as the arm allows
        ray = full; // and the pointer ray reaches the rest of the way, as it does on SPECS
      }
    }
    const tR0 = a.t0 + a.look;
    const tC0 = tR0 + REACH_S;
    const tH0 = tC0 + CLOSE_S;
    const tO0 = tH0 + HOLD_S;
    const tB0 = tO0 + OPEN_S;
    const low = a.lower === undefined ? LOWER_DEFAULT : a.lower;
    const end = tB0 + (low ? BACK_HAND_S : 0);
    if (a.prev) {
      const pv = a.prev();
      if (pv) rest = this.clampToArm(pv); // the hand is still near the last lamp while it looks at the next
    }
    if (!a.fired && target && t >= tH0) {
      a.fired = true; // never skip a press, even if a frame jump went past the whole reach
      a.fire();
    }
    if (!target || t < a.t0 || t >= end) return { pos: rest, pinch: 0, active: false, ray: null };
    let p = 0;
    let pinch = 0;
    if (t < tR0) p = 0; // looking at the lamp, the hand still in the lap
    else if (t < tC0) p = minJerk((t - tR0) / REACH_S);
    else if (t < tB0 || !low) p = 1;
    else p = 1 - minJerk((t - tB0) / BACK_HAND_S);
    if (t >= tC0 && t < tH0) pinch = (t - tC0) / CLOSE_S;
    else if (t >= tH0 && t < tO0) pinch = 1;
    else if (t >= tO0 && t < tB0) pinch = 1 - (t - tO0) / OPEN_S;
    if (!a.fired && t >= tH0) {
      a.fired = true;
      a.fire();
    }
    const arc = (low ? 0.7 : 0.3) * Math.sin(Math.PI * Math.min(1, p)); // the hand rises a little on its way, as a real one does
    const wob = (1 - Math.abs(2 * p - 1)) * 0.12 * Math.sin(t * 5.1 + a.t0); // a small natural drift in mid-reach
    const pos = vec3.lerp(rest, target, p).add(new vec3(wob, arc, 0));
    return { pos, pinch, active: true, ray: ray && p > 0.3 ? ray : null };
  }

  private update() {
    if (this.waitReady && this.bm && (this.bm.ready || this.bm.isFailed())) {
      this.waitReady = false;
      this.start();
    }
    if (!this.running) return;
    const c = this.controller;
    const t = c.now();
    const dt = Math.max(0, t - this.lastT);
    this.lastT = t;
    if (this.narrator) this.narrator.update(t);
    const yaw = yawAt(t, this.yawKeys);
    c.useYawOverride = true;
    c.yawOverrideDeg = yaw;
    this.yawV = yaw;

    if (this.placeAt >= 0 && t >= this.placeAt) {
      this.placeAt = -1;
      c.fixPlace(false);
    }
    // End of the search: finish, then press Good when the question shows.
    if (this.mode === "session" && !this.finished && t >= this.tFin) {
      this.finished = true;
      c.finishTask();
    }
    if (this.mode === "session" && this.finished && !this.goodAction && c.getState().screen === "feel") {
      this.goodAction = { t0: t + 0.3, look: 0.8, target: () => c.buttonWorld(SAY.good), fire: () => c.press(SAY.good), fired: false };
      this.actions.push(this.goodAction);
    }

    const rest = this.restPinch(yaw);
    let pos = rest;
    let pinch = 0;
    let ray: vec3 | null = null;
    for (const a of this.actions) {
      const r = this.reach(a, t, rest);
      if (r.active) {
        pos = r.pos;
        pinch = r.pinch;
        ray = r.ray;
      }
    }
    // A light low-pass so the hand never jerks: it follows the plan with a short lag (snaps after a big time jump).
    if (!this.smoothPos || dt > 0.4) this.smoothPos = pos;
    else this.smoothPos = vec3.lerp(this.smoothPos, pos, 1 - Math.exp(-dt / 0.15));
    pos = this.smoothPos;
    if (this.hand) {
      this.hand.placePinchAt(pos, yaw);
      this.hand.setTarget(ray); // near targets: a direct pinch, no ray; far ones: the ray finishes the reach
      this.hand.setPinch(pinch);
      this.hand.update(dt);
      this.pinchV = pinch;
      // The wrist sits a hand's length behind the pinch point, on the hand's own axis.
      const back = this.hand.root.getTransform().getWorldRotation().multiplyVec3(new vec3(0, 0, 1));
      this.wristW = pos.add(back.uniformScale(11));
    }
    if (t >= this.endAt && this.running) {
      this.running = false;
      if (this.narrator) this.narrator.update(t);
      print("[Demo] end " + t.toFixed(2));
    }
  }
}
