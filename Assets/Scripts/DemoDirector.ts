// DemoDirector: performs a whole believable session on the Lens's own clock, so the video shows it hands-free.
// A person searches the table: the right half first, then a pause, the bell and the beam from the left, a head turn
// to the left, the left half, the replay, "Fine", and the report card. A stylised hand rests near the lap and pinches
// with a ray (nothing reaches across the body). Everything is keyed to the controller's clock, so with
// clockFromCamera on, the recorder steps time exactly one frame at a time and the result is frame-accurate.
//
// Off by default; never referenced by PurnaController. The patient's head yaw is driven from here (the controller's
// yaw override), so the preview camera can be anywhere: the patient's eyes, or a family member's seat.

import { PurnaController } from "./PurnaController";
import { DemoHand } from "./DemoHand";
import { DemoBitmoji } from "./DemoBitmoji";
import { Item } from "./Core/PurnaTypes";

const YAW_MAX = 32; // degrees to the left
const TURN_S = 1.6;
const BACK_S = 1.0;
const YAW_BACK = 4; // looks down at the card afterwards
const HAND_REST = new vec3(16, -37, -34); // where the right hand floats, relative to the eyes, looking straight ahead

/** The patient's head yaw over time, from the schedule (shared with the recorder so the camera matches). */
export function yawAt(t: number, s: { tTurn: number; tFin: number }): number {
  const sm = (x: number) => {
    const k = Math.max(0, Math.min(1, x));
    return k * k * (3 - 2 * k);
  };
  if (t < s.tTurn) return 0;
  if (t < s.tFin) return YAW_MAX * sm((t - s.tTurn) / TURN_S);
  return YAW_MAX + (YAW_BACK - YAW_MAX) * sm((t - s.tFin) / BACK_S);
}

interface Action {
  t0: number;
  id: number | null; // diya id, or null for a button press
  label: string;
  fired: boolean;
}

@component
export class DemoDirector extends BaseScriptComponent {
  @input controller: PurnaController;
  /** "patient": the patient's own view (neglect shown). "family": a family member's view (the missed part as a ghost, the person visible). */
  @input pov: string = "patient";
  @input autoRun: boolean = true;

  private hand: DemoHand | null = null;
  private bm: DemoBitmoji | null = null;
  private waitReady = false;
  private wristW = new vec3(0, 0, 0);
  private pinchV = 0;
  private yawV = 0;
  private actions: Action[] = [];
  private tTurn = 0;
  private tFin = 0;
  private finished = false;
  private cardSeenAt = -1;
  private pressedFine = false;
  private lastT = 0;
  private running = false;
  private endAt = 0;
  private lastPinchT = 0;
  private schedule: { tTurn: number; tFin: number } = { tTurn: 0, tFin: 0 };

  onAwake() {
    // Take the head direction from the script from the very first frame, so the Lens never samples the preview camera's own direction.
    if (this.autoRun && this.controller) {
      this.controller.useYawOverride = true;
      this.controller.yawOverrideDeg = 0;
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
    const s = c.getState();
    const family = this.pov === "family";
    c.setNeglect(2);
    c.setFamilyView(family);
    c.useYawOverride = true;
    c.yawOverrideDeg = 0;

    const parent = c.getSceneObject();
    const assets = c.getAssets();
    this.hand = new DemoHand(parent, assets.body, HAND_REST, 0);
    this.hand.hideMesh();
    this.bm = new DemoBitmoji(assets.body);
    this.bm.setVisible(family);

    // The search order: right half nearest-first, then (after the turn) the left half from the centre outward.
    const whole = s.items.filter((i: Item) => i.kind === "whole");
    const right = whole.filter((i: Item) => i.side === "R").sort((a: Item, b: Item) => b.u - a.u);
    const left = whole.filter((i: Item) => i.side === "L").sort((a: Item, b: Item) => b.x - a.x).slice(0, 5); // misses one, on purpose
    let t = 1.5;
    for (const it of right) {
      this.actions.push({ t0: t, id: it.id, label: "diya", fired: false });
      t += 1.6;
    }
    this.lastPinchT = t - 1.6 + 0.75;
    this.tTurn = this.lastPinchT + 7.2; // the bell rings 6 s after the last pinch; the head turns just after
    t = this.tTurn + TURN_S + 0.7;
    for (const it of left) {
      this.actions.push({ t0: t, id: it.id, label: "diya", fired: false });
      t += 1.5;
    }
    this.tFin = t + 0.2;
    this.endAt = this.tFin + 18;
    this.schedule = { tTurn: this.tTurn, tFin: this.tFin };
    this.waitReady = true; // the person downloads first; the schedule line below tells the recorder to start
  }

  private start() {
    const c = this.controller;
    this.lastT = c.now();
    this.running = true;
    // The recorder reads this line to build the matching camera path.
    print("[Demo] schedule " + JSON.stringify({ pov: this.pov, tTurn: this.tTurn, tFin: this.tFin, endAt: this.endAt, turnS: TURN_S, backS: BACK_S, yawMax: YAW_MAX, yawBack: YAW_BACK }));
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
    const yaw = yawAt(t, this.schedule);
    c.useYawOverride = true;
    c.yawOverrideDeg = yaw;
    this.yawV = yaw;

    // Keyed actions: aim the ray, close the pinch, light the diya at the pinch moment.
    let pinch = 0;
    let target: vec3 | null = null;
    let current: Action | null = null;
    for (const a of this.actions) if (a.t0 <= t) current = a;
    if (current && current.id !== null && !this.finished) {
      const dtp = t - current.t0;
      const w = c.diyaWorldPosition(current.id);
      if (w) target = new vec3(w.x, w.y + 1.2, w.z);
      pinch = dtp < 0.5 ? 0 : dtp < 0.75 ? (dtp - 0.5) / 0.25 : dtp < 0.9 ? 1 : dtp < 1.15 ? 1 - (dtp - 0.9) / 0.25 : 0;
      if (!current.fired && dtp >= 0.75) {
        current.fired = true;
        c.pinchItem(current.id);
      }
    }
    // End of the search: finish, then press Fine when the question shows.
    if (!this.finished && t >= this.tFin) {
      this.finished = true;
      c.finishTask();
    }
    const st = c.getState();
    if (this.finished && st.cardMode === "comfort" && !this.pressedFine) {
      if (this.cardSeenAt < 0) this.cardSeenAt = t;
      target = c.cardWorldPosition();
      const dtp = t - this.cardSeenAt;
      pinch = dtp < 1.2 ? 0 : dtp < 1.45 ? (dtp - 1.2) / 0.25 : 1;
      if (dtp >= 1.45) {
        this.pressedFine = true;
        c.pressCard("Fine");
      }
    }
    if (this.hand) {
      // The hand turns with the head about the body's axis.
      const th = (yaw * Math.PI) / 180;
      this.hand.setPose(new vec3(HAND_REST.x * Math.cos(th) + HAND_REST.z * Math.sin(th), HAND_REST.y, -HAND_REST.x * Math.sin(th) + HAND_REST.z * Math.cos(th)), yaw);
      this.hand.setTarget(target);
      this.hand.setPinch(pinch);
      this.hand.update(dt);
      this.pinchV = pinch;
      // The wrist sits a hand's length behind the pinch point, on the hand's own axis.
      const hp = this.hand.pinchPointWorld();
      const back = this.hand.root.getTransform().getWorldRotation().multiplyVec3(new vec3(0, 0, 1));
      this.wristW = hp.add(back.uniformScale(11));
    }
    if (t >= this.endAt && this.running) {
      this.running = false;
      print("[Demo] end " + t.toFixed(2));
    }
  }
}
