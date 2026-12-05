// IntroView: what the person (and the carer beside them) sees before the task (docs/12-LENS-REDESIGN.md section 3.5 and 5B).
//   1. A start card above the table: "Purna", who it is for, what to do, and one big Start button.
//   2. A short practice: one whole lamp and one broken lamp side by side, each with a label and an arrow
//      ("Whole: light it" / "Broken: leave it"). Pinching the whole one shows "That's it. Now find all of them."
// The labels exist only here: during the task nothing explains, nothing scores. Buttons are the UI Kit button prefab,
// so touch and SIK's ray both work.

import { RectangleButton } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/RectangleButton";
import { Hand, Item } from "./Core/PurnaTypes";
import { DiyaAssets, DiyaView } from "./DiyaView";

const TEXT = new vec4(1, 0.973, 0.933, 1);
const TEXT_SOFT = new vec4(0.953, 0.851, 0.741, 1);
// The Preview (like the glasses) adds light to the room: a dark panel is invisible, so the card is a faint warm fill with a bright cream border.
const PANEL = new vec4(0.55, 0.33, 0.15, 0.55);
const EDGE = new vec4(0.965, 0.937, 0.902, 0.9);
const ARROW = new vec4(1, 0.78, 0.34, 1);

const CARD_W_CM = 28;
const CARD_H_CM = 15;
const CARD_SCALE = 1.3;
const CARD_ABOVE_CM = 12;
const CARD_TILT_DEG = 15;
const FAR_EDGE_CM = 22.5;
/** The practice lamps sit side by side on the table's near-middle, well apart so the shapes read. */
const PRACTICE_X = 12;
const PRACTICE_U = 14;
const PRACTICE_SIZE_CM = 9; // bigger than in the task, so the shape difference reads at once
const THANKS_S = 2.6; // how long "That's it" stays before the task starts

export const INTRO_STR = {
  title: "Purna",
  who: "For practice after a stroke, with someone beside you.",
  task: "Light every whole lamp. Leave the broken ones.",
  start: "Start",
  tryIt: "First, a quick try: pinch the whole lamp.",
  whole: "Whole: light it",
  broken: "Broken: leave it",
  thatsIt: "That's it. Now find all of them.",
};

export interface IntroAssets {
  box: RenderMesh;
  panelMaterial: Material;
  buttonPrefab: ObjectPrefab;
  diya: DiyaAssets;
}

type Mode = "hidden" | "start" | "practice" | "done";

export class IntroView {
  readonly root: SceneObject;
  private card: SceneObject;
  private content: SceneObject;
  private practice: SceneObject | null = null;
  private mode: Mode = "hidden";
  private texts: { [key: string]: Text } = {};
  private buttons: { [label: string]: () => void } = {};
  private lamps: { whole: DiyaView | null; broken: DiyaView | null } = { whole: null, broken: null };
  private doneAt = -1;
  private fadeT = 1;
  private panelMat: Material;
  private clock = 0;

  constructor(private assets: IntroAssets, tableCentre: vec3, private onBegin: () => void) {
    this.root = global.scene.createSceneObject("Intro");
    this.root.getTransform().setWorldPosition(tableCentre);
    this.card = global.scene.createSceneObject("IntroCard");
    this.card.setParent(this.root);
    this.card.getTransform().setLocalScale(new vec3(CARD_SCALE, CARD_SCALE, CARD_SCALE));
    this.card.getTransform().setLocalPosition(new vec3(0, CARD_ABOVE_CM + (CARD_H_CM * CARD_SCALE) / 2, -FAR_EDGE_CM));
    this.card.getTransform().setLocalRotation(quat.angleAxis((-CARD_TILT_DEG * Math.PI) / 180, vec3.right()));
    const bg = global.scene.createSceneObject("Panel");
    bg.setParent(this.card);
    const v = bg.createComponent("Component.RenderMeshVisual");
    v.mesh = assets.box;
    this.panelMat = assets.panelMaterial.clone();
    this.panelMat.mainPass.blendMode = BlendMode.Normal;
    this.panelMat.mainPass.depthWrite = false;
    this.panelMat.mainPass.depthTest = false;
    this.panelMat.mainPass.baseColor = new vec4(PANEL.x, PANEL.y, PANEL.z, 0);
    v.mainMaterial = this.panelMat;
    v.setRenderOrder(0);
    bg.getTransform().setLocalScale(new vec3(CARD_W_CM, CARD_H_CM, 0.4));
    bg.getTransform().setLocalPosition(new vec3(0, 0, -0.4));
    const frame = global.scene.createSceneObject("Border");
    frame.setParent(this.card);
    this.frameOf(frame, 0, 0, CARD_W_CM, CARD_H_CM, 0.35);
    this.content = global.scene.createSceneObject("Content");
    this.content.setParent(this.card);
    this.root.enabled = false;
  }

  /** Four thin bright bars round a rectangle (a button or the card), so it reads on an additive display. */
  private frameOf(parent: SceneObject, x: number, y: number, w: number, h: number, t: number) {
    this.bar(parent, x, y + h / 2, w + t, t, 0, EDGE);
    this.bar(parent, x, y - h / 2, w + t, t, 0, EDGE);
    this.bar(parent, x - w / 2, y, t, h, 0, EDGE);
    this.bar(parent, x + w / 2, y, t, h, 0, EDGE);
  }

  // ---- building blocks ----

  private clearContent() {
    this.content.destroy();
    this.content = global.scene.createSceneObject("Content");
    this.content.setParent(this.card);
    this.texts = {};
    this.buttons = {};
  }

  private text(parent: SceneObject, key: string, str: string, x: number, y: number, size: number, color: vec4, order = 10) {
    const o = global.scene.createSceneObject("T " + key);
    o.setParent(parent);
    const t = o.createComponent("Component.Text") as Text;
    t.text = str;
    t.size = size;
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Overflow;
    t.verticalOverflow = VerticalOverflow.Overflow;
    t.textFill.color = color;
    t.setRenderOrder(order);
    t.layoutRect = Rect.create(-14, 14, -0.7, 0.7);
    o.getTransform().setLocalPosition(new vec3(x, y, 0.3));
    this.texts[key] = t;
    return t;
  }

  private button(label: string, x: number, y: number, w: number, h: number, fire: () => void) {
    const obj = this.assets.buttonPrefab.instantiate(this.content);
    obj.name = "Button " + label;
    obj.getTransform().setLocalPosition(new vec3(x, y, 0.4));
    const btn = obj.getComponent(RectangleButton.getTypeName()) as RectangleButton;
    if (btn) {
      btn.size = new vec3(w, h, 1);
      btn.onTriggerUp.add(() => fire());
    }
    for (let i = 0; i < obj.getChildrenCount(); i++) {
      const tx = obj.getChild(i).getComponent("Component.Text") as Text;
      if (tx) {
        tx.text = label;
        tx.size = 64;
      }
    }
    this.frameOf(obj, 0, 0, w, h, 0.3);
    this.buttons[label] = fire;
  }

  private bar(parent: SceneObject, x: number, y: number, w: number, h: number, rotDeg: number, color: vec4) {
    const o = global.scene.createSceneObject("Bar");
    o.setParent(parent);
    const rv = o.createComponent("Component.RenderMeshVisual");
    rv.mesh = this.assets.box;
    const m = this.assets.panelMaterial.clone();
    m.mainPass.blendMode = BlendMode.Normal;
    m.mainPass.depthWrite = false;
    m.mainPass.depthTest = false;
    m.mainPass.baseColor = color;
    rv.mainMaterial = m;
    rv.setRenderOrder(6);
    o.getTransform().setLocalPosition(new vec3(x, y, 0));
    o.getTransform().setLocalRotation(quat.angleAxis((rotDeg * Math.PI) / 180, vec3.forward()));
    o.getTransform().setLocalScale(new vec3(w, h, 0.2));
  }

  private fadeIn() {
    this.root.enabled = true;
    this.fadeT = 0;
  }

  // ---- the two screens ----

  /** The start card. */
  showStart() {
    this.clearContent();
    this.mode = "start";
    this.text(this.content, "title", INTRO_STR.title, 0, 4.9, 130, TEXT);
    this.text(this.content, "who", INTRO_STR.who, 0, 1.8, 46, TEXT_SOFT);
    this.text(this.content, "task", INTRO_STR.task, 0, -0.6, 50, TEXT);
    this.button(INTRO_STR.start, 0, -5, 13, 5.2, () => this.showPractice());
    this.fadeIn();
  }

  /** The practice: a whole and a broken lamp, labelled. */
  showPractice() {
    if (this.mode === "practice") return;
    this.clearContent();
    this.mode = "practice";
    this.text(this.content, "try", INTRO_STR.tryIt, 0, 0, 56, TEXT);
    this.practice = global.scene.createSceneObject("Practice");
    this.practice.setParent(this.root);
    const mk = (id: number, kind: "whole" | "chipped", x: number): DiyaView => {
      const item: Item = { id, space: "near", x, u: PRACTICE_U, kind, chip: kind === "chipped" ? "L" : null, side: x < 0 ? "L" : "R", sizeCm: PRACTICE_SIZE_CM };
      return new DiyaView(this.practice, item, this.assets.diya, (it, hand) => this.pinched(it.id, hand));
    };
    this.lamps.whole = mk(9001, "whole", -PRACTICE_X);
    this.lamps.broken = mk(9002, "chipped", PRACTICE_X);
    // Labels float above the lamps, tilted toward the eyes, each with an arrow pointing down at its lamp.
    const label = (key: string, str: string, x: number) => {
      const l = global.scene.createSceneObject("Label " + key);
      l.setParent(this.practice);
      l.getTransform().setLocalPosition(new vec3(x, 12.5, PRACTICE_U));
      l.getTransform().setLocalRotation(quat.angleAxis((-25 * Math.PI) / 180, vec3.right()));
      l.getTransform().setLocalScale(new vec3(1.3, 1.3, 1.3));
      this.text(l, key, str, 0, 0, 56, TEXT, 12);
      this.bar(l, 0, -3.4, 0.45, 3.6, 0, ARROW); // shaft
      this.bar(l, -0.75, -5.4, 0.45, 1.8, -45, ARROW); // head
      this.bar(l, 0.75, -5.4, 0.45, 1.8, 45, ARROW);
    };
    label("whole", INTRO_STR.whole, -PRACTICE_X);
    label("broken", INTRO_STR.broken, PRACTICE_X);
    this.doneAt = -1;
    this.fadeIn();
  }

  /** A pinch on a practice lamp (SIK trigger, or the demo). Only the whole lamp counts. */
  pinched(id: number, hand?: Hand) {
    if (this.mode !== "practice") return;
    if (id === 9001 && this.lamps.whole) {
      this.lamps.whole.light();
      this.mode = "done";
      this.doneAt = this.clock;
      this.clearContent();
      this.text(this.content, "thatsit", INTRO_STR.thatsIt, 0, 0, 62, TEXT);
    } else if (id === 9002 && this.lamps.broken) {
      this.lamps.broken.tick(); // a quiet tick, nothing more
    }
  }

  update(dt: number, t: number) {
    this.clock = t;
    if (this.mode === "hidden") return;
    if (this.fadeT < 1) {
      this.fadeT = Math.min(1, this.fadeT + dt / 0.5);
      const k = this.fadeT * this.fadeT * (3 - 2 * this.fadeT);
      this.panelMat.mainPass.baseColor = new vec4(PANEL.x, PANEL.y, PANEL.z, PANEL.w * k);
    }
    if (this.lamps.whole) this.lamps.whole.update(dt, t);
    if (this.lamps.broken) this.lamps.broken.update(dt, t);
    if (this.mode === "done" && this.doneAt >= 0 && t - this.doneAt >= THANKS_S) {
      this.mode = "hidden";
      this.hide();
      this.onBegin();
    }
  }

  hide() {
    this.mode = "hidden";
    this.root.enabled = false;
    if (this.lamps.whole) this.lamps.whole.destroy();
    if (this.lamps.broken) this.lamps.broken.destroy();
    this.lamps = { whole: null, broken: null };
    if (this.practice) this.practice.destroy();
    this.practice = null;
  }

  // ---- for tests and the demo director ----
  currentMode(): Mode {
    return this.mode;
  }

  allText(): { [key: string]: string } {
    const out: { [key: string]: string } = {};
    for (const k in this.texts) out[k] = this.texts[k].text;
    return out;
  }

  buttonLabels(): string[] {
    return Object.keys(this.buttons);
  }

  press(label: string): boolean {
    const f = this.buttons[label];
    if (!f) return false;
    f();
    return true;
  }

  /** World position of the practice lamp ("whole" or "broken"), for the demo hand. */
  lampWorld(which: "whole" | "broken"): vec3 | null {
    const v = this.lamps[which];
    return v ? v.root.getTransform().getWorldPosition() : null;
  }

  /** World position of the Start button, for the demo hand. */
  startButtonWorld(): vec3 {
    return this.card.getTransform().getWorldPosition();
  }
}
