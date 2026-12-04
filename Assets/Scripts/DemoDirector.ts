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

/**
 * Narrator (docs/12-LENS-REDESIGN.md section 5C): the live review couldn't tell what was happening in the Preview,
 * so the demo says it, one plain line at a time, in a band low in the view. Demo only: it is part of DemoDirector,
 * which does nothing unless autoRun is on, so the real task never shows it.
 */
interface Line {
  from: number;
  to: number;
  text: string;
}
const CAPTION_CM = 58; // how far in front of the eyes the caption floats
const CAPTION_DROP_CM = 12; // how far below the line of sight
const CAPTION_SIZE = 62; // Text units: about 1.2 cm letters at 58 cm
const CAPTION_FADE_S = 0.35;

class Narrator {
  private obj: SceneObject;
  private text: Text;
  private lines: Line[] = [];
  constructor(camera: SceneObject) {
    this.obj = global.scene.createSceneObject("Narrator");
    this.obj.setParent(camera);
    // The camera looks along its local -z (its `back` vector), so the band sits in front of it and a little low.
    this.obj.getTransform().setLocalPosition(new vec3(0, -CAPTION_DROP_CM, -CAPTION_CM));
    this.text = this.obj.createComponent("Component.Text") as Text;
    this.text.size = CAPTION_SIZE;
    this.text.horizontalAlignment = HorizontalAlignment.Center;
    this.text.verticalAlignment = VerticalAlignment.Center;
    this.text.horizontalOverflow = HorizontalOverflow.Wrap;
    this.text.verticalOverflow = VerticalOverflow.Overflow;
    this.text.layoutRect = Rect.create(-24, 24, -3, 3);
    this.text.textFill.color = new vec4(1, 0.96, 0.9, 0);
    this.text.setRenderOrder(20);
    // A dark band behind the words, so they read over a bright room. Older Lens Studio versions may lack it.
    try {
      this.text.backgroundSettings.enabled = true;
      this.text.backgroundSettings.fill.color = new vec4(0.06, 0.04, 0.03, 0);
      this.text.backgroundSettings.margins = Rect.create(1.2, 1.2, 0.6, 0.6);
    } catch (e) {
      print("[Demo] narrator: no text background in this Lens Studio version");
    }
    this.text.text = "";
  }
  setLines(lines: Line[]) {
    this.lines = lines;
  }
  /** Show the line for time t, fading in and out (one slow fade, never a flash). */
  update(t: number) {
    let line: Line | null = null;
    for (const l of this.lines) if (t >= l.from && t < l.to) line = l;
    if (!line) {
      this.setAlpha(0);
      return;
    }
    if (this.text.text !== line.text) this.text.text = line.text;
    const k = Math.min(1, (t - line.from) / CAPTION_FADE_S, (line.to - t) / CAPTION_FADE_S);
    this.setAlpha(Math.max(0, k));
  }
  private setAlpha(a: number) {
    this.text.textFill.color = new vec4(1, 0.96, 0.9, a);
    try {
      this.text.backgroundSettings.fill.color = new vec4(0.06, 0.04, 0.03, 0.72 * a);
    } catch (e) {
      // no background in this version
    }
  }
  destroy() {
    this.obj.destroy();
  }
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
  /** Plain-English captions that say what is happening (for judges and videos). Only ever shown in the demo. */
  @input narrate: boolean = true;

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
  private narrator: Narrator | null = null;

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

    if (this.narrate && c.camera) {
      // Times follow the schedule above, so the words always match what is on screen.
      const bell = this.lastPinchT + 6;
      this.narrator = new Narrator(c.camera);
      this.narrator.setLines([
        { from: 0.2, to: 3.6, text: "This is a person's own table, seen through Snap Spectacles." },
        { from: 3.6, to: 7.0, text: "Clay lamps sit on it. Some are whole, some are broken." },
        { from: 7.0, to: Math.max(10.4, this.lastPinchT + 0.8), text: "The task: pinch every whole lamp to light it. Leave the broken ones." },
        { from: Math.max(10.4, this.lastPinchT + 0.8), to: bell - 0.2, text: "After a stroke, many people miss things on their left. The left side is still dark." },
        { from: bell - 0.2, to: this.tTurn + TURN_S + 0.6, text: "Stuck? A bell rings from the left, and a soft light glows at the table's left edge." },
        { from: this.tTurn + TURN_S + 0.6, to: this.tFin, text: "They turn their head left, and find the rest." },
        { from: this.tFin + 0.3, to: this.tFin + 6.5, text: "A thread of light replays their search, so the half they skipped shows." },
        { from: this.tFin + 6.5, to: this.endAt, text: "Then a short summary for them, and a private link for their therapist." },
      ]);
    }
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
    if (this.narrator) this.narrator.update(t);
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
      if (this.narrator) this.narrator.update(t);
      print("[Demo] end " + t.toFixed(2));
    }
  }
}
