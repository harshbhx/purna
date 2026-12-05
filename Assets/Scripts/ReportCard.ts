// ReportCard: the card that lies on the table after the replay (docs/02-DESIGN.md §8, strings from docs/01-PRD.md §9).
// First "How did that feel?" (Fine / Tired / Dizzy), then four tiles in plain words, then Replay / Send to family / Done.
// Buttons are the UI Kit LabelledButton prefab, so touch and SIK's ray both work. The card never scores or judges.

import { RectangleButton } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/RectangleButton";
import { Comfort } from "./Core/PurnaTypes";
import { SessionJson, simpleLine } from "./Core/Report";

const TEXT = new vec4(1, 0.973, 0.933, 1); // text #FFF8EE
const TEXT_SOFT = new vec4(0.953, 0.851, 0.741, 1); // textSoft #F3D9BD
// The Preview (like the glasses) adds light to the room: a dark panel is invisible, so the card is a faint warm fill with a bright cream border.
const PANEL = new vec4(0.55, 0.33, 0.15, 0.55);
const EDGE = new vec4(0.965, 0.937, 0.902, 0.9);
const BAR_LEFT = new vec4(1, 0.725, 0.22, 1); // flame
const BAR_BACK = new vec4(0.2, 0.12, 0.05, 0.7);

/** Text sizes are Text3D units: about 0.01 cm of letter width per unit, so 50 is about 1 cm tall and readable at table distance. */
const TEXT_SCALE = 1.0;

const CARD_SCALE = 1.3;
const CARD_ABOVE_CM = 12;
const CARD_TILT_DEG = 15;
const TABLE_DEPTH_HALF_CM = 22.5;
const BAR_RIGHT = new vec4(0.45, 0.72, 1, 1); // blue, as on the family site
export const CARD_W_CM = 28;
export const CARD_H_CM = 18;

export const STR = {
  left: "Left vs right",
  chipped: "Broken lamps touched", // plain word for the person; the therapist's report keeps "chipped"
  order: "Search order",
  head: "Head turn",
  disclaimer: "Practice result, not a diagnosis. Share it with your therapist.",
  replay: "Replay",
  send: "Send to family",
  done: "Done",
  sent: "Sent to family ✓",
  pair: "Ask your family to enter this code at purna.byharsh.cv",
  failed: "Couldn't send. Saved to the Logger.",
  feel: "How did that feel?",
  dizzy: "Stop for today. Take the glasses off and sit quietly. If it's sudden or comes with a stroke sign, call your emergency number.",
};

export interface CardAssets {
  box: RenderMesh;
  panelMaterial: Material;
  textMaterial: Material;
  buttonPrefab: ObjectPrefab;
}

export interface CardHandlers {
  onComfort: (c: Comfort) => void;
  onReplay: () => void;
  onSend: () => void;
  onDone: () => void;
}

type Mode = "hidden" | "comfort" | "report";

export class ReportCard {
  readonly root: SceneObject;
  private content: SceneObject;
  private assets: CardAssets;
  private handlers: CardHandlers;
  private mode: Mode = "hidden";
  private texts: { [key: string]: Text } = {};
  private buttons: { [label: string]: { obj: SceneObject; fire: () => void } } = {};
  private fadeT = 1;
  private panelMat: Material;

  constructor(parent: SceneObject, assets: CardAssets, handlers: CardHandlers) {
    this.assets = assets;
    this.handlers = handlers;
    this.root = global.scene.createSceneObject("ReportCard");
    this.root.setParent(parent);
    // Lying at the centre of the table, tilted toward the person (top edge away).
    // Floating 12 cm above the far edge of the table (so it never covers the lamps), tilted a little toward the eyes.
    // Drawn 1.6 times the size so the numbers read from the seat.
    this.root.getTransform().setLocalScale(new vec3(CARD_SCALE, CARD_SCALE, CARD_SCALE));
    this.root.getTransform().setLocalPosition(new vec3(0, CARD_ABOVE_CM + (CARD_H_CM * CARD_SCALE) / 2, -TABLE_DEPTH_HALF_CM));
    this.root.getTransform().setLocalRotation(quat.angleAxis((-CARD_TILT_DEG * Math.PI) / 180, vec3.right()));
    this.root.enabled = false;

    const bg = global.scene.createSceneObject("Panel");
    bg.setParent(this.root);
    const v = bg.createComponent("Component.RenderMeshVisual");
    v.mesh = assets.box;
    this.panelMat = assets.panelMaterial.clone();
    this.panelMat.mainPass.blendMode = BlendMode.Normal;
    this.panelMat.mainPass.depthWrite = false;
    this.panelMat.mainPass.depthTest = false; // a UI card on the real world is never occluded by what is behind it
    this.panelMat.mainPass.baseColor = PANEL;
    v.mainMaterial = this.panelMat;
    v.setRenderOrder(0); // drawn first, so the bars and text on it are never covered (transparent things sort by distance)
    bg.getTransform().setLocalScale(new vec3(CARD_W_CM, CARD_H_CM, 0.4));
    bg.getTransform().setLocalPosition(new vec3(0, 0, -0.4));

    const frame = global.scene.createSceneObject("Border");
    frame.setParent(this.root);
    this.frameOf(frame, 0, 0, CARD_W_CM, CARD_H_CM, 0.35);
    this.content = global.scene.createSceneObject("Content");
    this.content.setParent(this.root);
  }

  /** Four thin bright bars round a rectangle (the card or a button), so it reads on an additive display. */
  private frameOf(parent: SceneObject, x: number, y: number, w: number, h: number, t: number) {
    this.bar(parent, x, y + h / 2, w + t, t, EDGE);
    this.bar(parent, x, y - h / 2, w + t, t, EDGE);
    this.bar(parent, x - w / 2, y, t, h, EDGE);
    this.bar(parent, x + w / 2, y, t, h, EDGE);
  }

  // ---- building blocks ----

  private clearContent() {
    this.content.destroy();
    this.content = global.scene.createSceneObject("Content");
    this.content.setParent(this.root);
    this.texts = {};
    this.buttons = {};
  }

  /**
   * Crisp 2D text placed in world space (the same Text component the UI Kit button labels use; Text3D looked mushy).
   * The layout rectangle is in centimetres around the anchor, and the text is centred in it.
   */
  private text(key: string, str: string, x: number, y: number, size: number, color: vec4, align: HorizontalAlignment = HorizontalAlignment.Left) {
    const o = global.scene.createSceneObject("T " + key);
    o.setParent(this.content);
    const t = o.createComponent("Component.Text") as Text;
    t.text = str;
    t.size = Math.round(size * TEXT_SCALE);
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Overflow;
    t.verticalOverflow = VerticalOverflow.Overflow;
    t.textFill.color = color;
    t.setRenderOrder(10);
    const lines = str.split("\n").length;
    t.layoutRect = Rect.create(-14, 14, -0.6 * lines - 0.4, 0.6 * lines + 0.4);
    o.getTransform().setLocalPosition(new vec3(x, y, 0.3));
    this.texts[key] = t;
    return t;
  }

  private bar(parent: SceneObject, x: number, y: number, w: number, h: number, color: vec4) {
    const o = global.scene.createSceneObject("Bar");
    o.setParent(parent);
    const v = o.createComponent("Component.RenderMeshVisual");
    v.mesh = this.assets.box;
    const m = this.assets.panelMaterial.clone();
    m.mainPass.blendMode = BlendMode.Normal;
    m.mainPass.depthWrite = false;
    m.mainPass.depthTest = false;
    m.mainPass.baseColor = color;
    v.mainMaterial = m;
    v.setRenderOrder(5);
    o.getTransform().setLocalPosition(new vec3(x + w / 2, y, 0.15));
    o.getTransform().setLocalScale(new vec3(Math.max(0.05, w), h, 0.2));
  }

  private button(label: string, x: number, y: number, w: number, fire: () => void) {
    const obj = this.assets.buttonPrefab.instantiate(this.content);
    obj.name = "Button " + label;
    obj.getTransform().setLocalPosition(new vec3(x, y, 0.4));
    const btn = obj.getComponent(RectangleButton.getTypeName()) as RectangleButton;
    if (btn) {
      btn.size = new vec3(w, 3.2, 1); // 4.2 cm tall once the card is scaled
      btn.onTriggerUp.add(() => fire());
    }
    // Set the label on the prefab's Text child.
    for (let i = 0; i < obj.getChildrenCount(); i++) {
      const c = obj.getChild(i);
      const tx = c.getComponent("Component.Text") as Text;
      if (tx) {
        tx.text = label;
        tx.size = 38;
      }
    }
    this.frameOf(obj, 0, 0, w, 3.2, 0.25);
    this.buttons[label] = { obj, fire };
  }

  private fadeIn() {
    this.root.enabled = true;
    this.fadeT = 0;
  }

  update(dt: number) {
    if (this.mode === "hidden") return;
    if (this.fadeT < 1) {
      this.fadeT = Math.min(1, this.fadeT + dt / 0.5); // fades in over 0.5 s
      const k = this.fadeT * this.fadeT * (3 - 2 * this.fadeT);
      this.panelMat.mainPass.baseColor = new vec4(PANEL.x, PANEL.y, PANEL.z, PANEL.w * k);
    }
  }

  // ---- the two screens ----

  /** "How did that feel?" with three big buttons. */
  showComfort() {
    this.clearContent();
    this.mode = "comfort";
    this.text("title", STR.feel, 0, 5, 84, TEXT, HorizontalAlignment.Center);
    this.button("Fine", -9, -2, 8, () => this.handlers.onComfort("fine"));
    this.button("Tired", 0, -2, 8, () => this.handlers.onComfort("tired"));
    this.button("Dizzy", 9, -2, 8, () => this.handlers.onComfort("dizzy"));
    this.fadeIn();
  }

  /** Simple feedback: one plain line, then Send to family and Done. No tiles, no replay. */
  showSimple(s: SessionJson, share: boolean) {
    this.clearContent();
    this.mode = "report";
    const C = HorizontalAlignment.Center;
    if (s.comfort === "dizzy") {
      this.text("dizzy", "Stop for today.\nTake the glasses off and sit quietly.\nIf it's sudden or comes with a stroke sign,\ncall your emergency number.", 0, 2, 44, TEXT, C);
    } else {
      this.text("simple", simpleLine(s), 0, 2.5, 72, TEXT, C);
    }
    const by = -7.6;
    if (share) this.button(STR.send, -6, by, 10, () => this.handlers.onSend());
    this.button(STR.done, share ? 6 : 0, by, 8, () => this.handlers.onDone());
    this.fadeIn();
  }

  /** The four tiles, the disclaimer and the buttons. `share` shows Send to family. */
  showReport(s: SessionJson, share: boolean) {
    if (s.settings.feedback === "simple") return this.showSimple(s, share);
    this.clearContent();
    this.mode = "report";
    const n = s.near;
    const side = s.settings.side === "R" ? "R" : "L";
    const neglectName = side === "R" ? "right" : "left";
    const dizzy = s.comfort === "dizzy";

    // Two centred columns (Text3D centres its text on the anchor, whatever the alignment says).
    const cl = -7;
    const cr = 7;
    const C = HorizontalAlignment.Center;

    // Tile 1: Left vs right (a number and a bar for each side).
    this.text("t1", STR.left, cl, 7.9, 36, TEXT_SOFT, C);
    const ratioL = n.leftTotal > 0 ? n.leftHits / n.leftTotal : 0;
    const ratioR = n.rightTotal > 0 ? n.rightHits / n.rightTotal : 0;
    this.text("t1l", n.leftHits + " / " + n.leftTotal + " left", cl, 6.2, 54, TEXT, C);
    this.bar(this.content, cl - 5, 5.0, 10, 0.55, BAR_BACK);
    this.bar(this.content, cl - 5, 5.0, 10 * ratioL, 0.55, BAR_LEFT);
    this.text("t1r", n.rightHits + " / " + n.rightTotal + " right", cl, 3.7, 54, TEXT, C);
    this.bar(this.content, cl - 5, 2.5, 10, 0.55, BAR_BACK);
    this.bar(this.content, cl - 5, 2.5, 10 * ratioR, 0.55, BAR_RIGHT);

    // Tile 2: broken (chipped) lamps touched.
    this.text("t2", STR.chipped, cr, 7.9, 36, TEXT_SOFT, C);
    this.text("t2l", "Gap on left   " + n.fpChipLeft, cr, 5.9, 50, TEXT, C);
    this.text("t2r", "Gap on right   " + n.fpChipRight, cr, 3.9, 50, TEXT, C);

    if (!dizzy) {
      // Tile 3: Search order.
      this.text("t3", STR.order, cl, 0.6, 36, TEXT_SOFT, C);
      const r = n.bestR;
      const word = r === null ? "Too few to tell" : r >= 0.7 ? "Orderly " + r.toFixed(2) : r >= 0.4 ? "Partly orderly " + r.toFixed(2) : "Scattered " + r.toFixed(2);
      this.text("t3a", word, cl, -1.2, 48, TEXT, C);
      this.text("t3b", n.crossings + (n.crossings === 1 ? " crossing" : " crossings") + " · " + n.revisits + (n.revisits === 1 ? " revisit" : " revisits"), cl, -2.7, 34, TEXT_SOFT, C);

      // Tile 4: Head turn (towards the neglected side).
      this.text("t4", STR.head, cr, 0.6, 36, TEXT_SOFT, C);
      const deg = Math.round(side === "R" ? s.head.maxRightDeg : s.head.maxLeftDeg);
      this.text("t4a", deg + "° " + neglectName, cr, -1.2, 54, TEXT, C);
    } else {
      // Dizzy: the safety advice takes the place of the second row, large and in short lines.
      this.text("dizzy", "Stop for today.\nTake the glasses off and sit quietly.\nIf it's sudden or comes with a stroke sign,\ncall your emergency number.", 0, -0.9, 44, TEXT, C);
    }

    this.text("disc", STR.disclaimer, 0, -4.7, 30, TEXT_SOFT, C);

    // Buttons.
    const by = -7.6;
    this.button(STR.replay, share ? -9 : -5, by, 8, () => this.handlers.onReplay());
    if (share) this.button(STR.send, 0, by, 10, () => this.handlers.onSend());
    this.button(STR.done, share ? 9 : 5, by, 8, () => this.handlers.onDone());
    this.fadeIn();
  }

  /** After Send: change the button label, or show the pairing code in large letters. */
  setSendState(state: "sent" | "pair" | "failed", code?: string) {
    const b = this.buttons[STR.send];
    if (b) {
      const label = state === "sent" ? STR.sent : STR.send;
      for (let i = 0; i < b.obj.getChildrenCount(); i++) {
        const tx = b.obj.getChild(i).getComponent("Component.Text") as Text;
        if (tx) tx.text = label;
      }
    }
    if (state === "pair" && code) {
      this.text("code", code, 0, -2.3, 110, TEXT, HorizontalAlignment.Center);
      this.text("pairline", STR.pair, 0, -4.1, 30, TEXT_SOFT, HorizontalAlignment.Center);
    } else if (state === "failed") {
      this.text("fail", STR.failed, 0, -5.6, 36, TEXT, HorizontalAlignment.Center);
    } else if (state === "sent") {
      this.text("sentline", STR.sent, 0, -5.6, 40, TEXT, HorizontalAlignment.Center);
    }
  }

  hide() {
    this.mode = "hidden";
    this.root.enabled = false;
  }

  // ---- for tests ----
  currentMode(): Mode {
    return this.mode;
  }

  /** Every string currently on the card, by key. */
  allText(): { [key: string]: string } {
    const out: { [key: string]: string } = {};
    for (const k in this.texts) out[k] = this.texts[k].text;
    return out;
  }

  buttonLabels(): string[] {
    return Object.keys(this.buttons);
  }

  /** Press a button the way a pinch would: runs the same handler. */
  press(label: string): boolean {
    const b = this.buttons[label];
    if (!b) return false;
    b.fire();
    return true;
  }
}
