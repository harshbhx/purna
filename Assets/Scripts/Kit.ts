// The Lens's own small set of controls, in one place: words, buttons, the shelf they stand on, and the ring that fills while
// somebody looks and holds. Made of light, because the glasses only add light: no dark panels, no boxes round words.
//
// Hands, the mouse in the Preview and controllers all arrive through Snap's Interaction Kit: a button is a collider with an
// Interactable, and the kit says when it's pointed at and pinched. Nothing here follows the head.

import { Interactable } from "SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { BIG_DEG, CALM, LILAC, LINE_DEG, MARIGOLD, NIGHT, PILL_DEG, QUICK, Rgb, SHELF_CM, TITLE_DEG, VIOLET, WHITE, WIDE_DEG, cm, ease, smooth } from "./Brand";
import { Target } from "./Core/Look";
import { Face, LINE, widthOf, words, wrap } from "./Letters";
import { draw, mesh, moveTo, ownPaint, sizeTo, tint, toMesh } from "./Meshes";
import { halo, petal, petalOutline, rim, slab } from "./Shapes";

export interface KitAssets {
  /** UberUnlit with vertex colours: every drawing's paint is made from it. */
  base: Material;
  /** A small sound where something was pressed. */
  click: (at: vec3) => void;
  /** Fades only, for people who feel unwell when things move. */
  still: boolean;
}

/** Words that stand in the room, centred on their object, facing its +z. `cap` is a capital's height in cm. */
export class Words {
  readonly obj: SceneObject;
  private visual: RenderMeshVisual;
  private paint: Material;
  private said = "";
  constructor(parent: SceneObject, name: string, kit: KitAssets, private face: Face, readonly cap: number, private colour: Rgb = WHITE, order = 40) {
    this.paint = ownPaint(kit.base, colour, 1, false);
    const d = draw(parent, name, mesh("dot", () => words(".", "text")), this.paint, order);
    this.obj = d.obj;
    this.visual = d.visual;
    this.obj.getTransform().setLocalScale(new vec3(cap, cap, cap));
    this.obj.enabled = false;
  }
  say(text: string) {
    if (text === this.said) return;
    this.said = text;
    this.obj.enabled = text.trim() !== "";
    if (this.obj.enabled) this.visual.mesh = toMesh(words(text, this.face));
  }
  /** The same, broken into lines that stay inside `wide` cm. */
  sayWithin(text: string, wide: number) { this.say(wrap(text, this.face, wide / this.cap)); }
  get text(): string { return this.said; }
  /** From the top of the first line's capitals to the foot of the last line. */
  get height(): number { return this.said ? this.cap * (1 + (this.said.split("\n").length - 1) * LINE) : 0; }
  get width(): number {
    let w = 0;
    for (const l of this.said.split("\n")) w = Math.max(w, widthOf(l, this.face));
    return w * this.cap;
  }
  fade(alpha: number, colour: Rgb = this.colour) {
    this.colour = colour;
    tint(this.paint, colour, alpha);
  }
}

export interface PillSpec {
  label: string;
  /** The one thing most people press next: a marigold slab. The rest are a lilac line with a faint fill. */
  main?: boolean;
  /** A word or two above it, when the label needs them. */
  caption?: string;
  disabled?: boolean;
  /** Dimmer until somebody points at it: for a button that stays in view while people do something else. */
  quiet?: boolean;
  press: () => void;
}
export type PillState = "rest" | "pointed at" | "pressed" | "disabled";
const PRESS_S = 0.14;
const HALO_CM = 2.4;
const between = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/**
 * A button. Light on glass can't get darker than the room, so its four states differ in what's drawn and not only in how bright it is:
 *   rest        a marigold slab, or a lilac line with a faint fill
 *   pointed at  it stands out 4 mm, its line turns white and light spills past its edge
 *   pressed     it goes in, a little smaller, and fills with pale light behind dark words
 *   disabled    no slab and no fill: a thin dim line and dim words
 */
export class Pill {
  readonly obj: SceneObject;
  readonly width: number;
  readonly height: number;
  /** What a look calls it. */
  readonly key: string;
  private body: SceneObject;
  private slabPaint: Material;
  private rimPaint: Material;
  private haloPaint: Material;
  private label: Words;
  private caption: Words | null = null;
  private over = 0; // hands on it
  private looked = false; // or a look that rests on it
  private pressedFor = -1;
  private out = 0; // how far it stands out, cm
  private light = 0; // 0 at rest, 1 pointed at
  private down = 0; // 1 pressed
  private shown = 1;

  constructor(parent: SceneObject, private kit: KitAssets, readonly spec: PillSpec, distance = SHELF_CM, minWidth = 0) {
    const cap = cm(PILL_DEG, distance), k = distance / 100;
    this.height = 7.2 * k;
    this.width = Math.max(16 * k, minWidth, widthOf(spec.label, "bold") * cap + this.height * 0.82);
    this.key = "button " + spec.label;
    this.obj = global.scene.createSceneObject("Button " + spec.label);
    this.obj.setParent(parent);
    this.body = global.scene.createSceneObject("Body");
    this.body.setParent(this.obj);
    const w = this.width, h = this.height, d = 1.2 * k, size = w.toFixed(1) + "x" + h.toFixed(1);
    this.haloPaint = ownPaint(kit.base, WHITE, 0, false);
    draw(this.body, "Halo", mesh("halo " + size, () => halo(w, h, HALO_CM * k)), this.haloPaint, 29);
    this.slabPaint = ownPaint(kit.base, spec.main ? MARIGOLD : VIOLET, 1, false);
    draw(this.body, "Slab", mesh("slab " + size, () => slab(w, h, d)), this.slabPaint, 30);
    this.rimPaint = ownPaint(kit.base, LILAC, 1, false);
    const edge = draw(this.body, "Edge", mesh("rim " + size, () => rim(w, h, 0.36 * k)), this.rimPaint, 31);
    edge.obj.getTransform().setLocalPosition(new vec3(0, 0, d + 0.02));
    this.label = new Words(this.body, "Label", kit, "bold", cap, spec.main ? NIGHT : WHITE, 32);
    this.label.obj.getTransform().setLocalPosition(new vec3(0, 0, d + 0.06));
    this.label.say(spec.label);
    if (spec.caption) {
      this.caption = new Words(this.obj, "Caption", kit, "text", cm(LINE_DEG, distance) * 0.96, WHITE, 32);
      this.caption.obj.getTransform().setLocalPosition(new vec3(0, h / 2 + 2.5 * k, 0));
      this.caption.say(spec.caption);
    }
    // The collider first: the kit looks for it when the Interactable wakes up.
    const col = this.obj.createComponent("Physics.ColliderComponent"), shape = Shape.createBoxShape();
    shape.size = new vec3(w + 1, h + 1, 4);
    col.shape = shape;
    col.fitVisual = false;
    const it = this.obj.createComponent(Interactable.getTypeName()) as Interactable;
    it.targetingMode = 7; // a pinch from afar, a pinch on it, or a fingertip
    it.onHoverEnter.add(() => this.point(true));
    it.onHoverExit.add(() => this.point(false));
    it.onTriggerStart.add(() => this.press());
    this.paint();
  }

  get state(): PillState { return this.spec.disabled ? "disabled" : this.pressedFor >= 0 ? "pressed" : this.over > 0 || this.looked ? "pointed at" : "rest"; }
  point(on: boolean) { this.over = Math.max(0, this.over + (on ? 1 : -1)); } // draws nothing itself, so it's safe after the button has gone
  /** A look rests on it, or has moved on. */
  look(on: boolean) { this.looked = on; }
  /** Goes in, then does its work a moment later, so the press is seen. */
  press(): boolean {
    if (this.spec.disabled || this.pressedFor >= 0 || this.shown < 0.6) return false;
    this.pressedFor = 0;
    this.kit.click(this.obj.getTransform().getWorldPosition());
    return true;
  }
  fade(k: number) { this.shown = k; this.aim = null; this.paint(); }
  /** Puts it somewhere on what it stands on. */
  put(x: number, y: number, z: number) { moveTo(this.obj, x, y, z); this.aim = null; }

  /** True once, when a press has finished going in. */
  update(dt: number): boolean {
    const s = this.state, k = Math.min(1, dt / (QUICK / 3)), to = s === "pressed" ? -0.6 : s === "pointed at" ? 0.4 : 0, lit = s === "pressed" || s === "pointed at" ? 1 : 0, down = s === "pressed" ? 1 : 0;
    // Nothing to do while it rests: most buttons do, most of the time.
    if (Math.abs(this.out - to) + Math.abs(this.light - lit) + Math.abs(this.down - down) > 0.004) {
      this.out += (to - this.out) * k;
      this.light += (lit - this.light) * k;
      this.down += (down - this.down) * Math.min(1, dt / 0.04); // it's over quickly, so it's plain at once
      this.paint();
    }
    if (this.pressedFor < 0) return false;
    this.pressedFor += dt;
    if (this.pressedFor < PRESS_S) return false;
    this.pressedFor = -1;
    return true;
  }
  private paint() {
    const l = this.light, a = this.shown * (this.spec.quiet ? 0.62 + 0.38 * l : 1), d = this.down, off = this.spec.disabled === true, small = this.kit.still ? 1 : 1 - 0.045 * d;
    moveTo(this.body, 0, 0, this.kit.still ? 0 : this.out);
    sizeTo(this.body, small, small, 1);
    if (off) {
      tint(this.slabPaint, VIOLET, 0);
      tint(this.rimPaint, LILAC, 0.42 * a);
      this.label.fade(0.75 * a, LILAC);
    } else if (this.spec.main) {
      tint(this.slabPaint, between(between(MARIGOLD, [1, 0.78, 0.3], l), [1, 0.93, 0.7], d), a);
      tint(this.rimPaint, between([1, 0.86, 0.5], WHITE, l), a);
      this.label.fade(a);
    } else {
      tint(this.slabPaint, between(VIOLET, [0.86, 0.78, 1], d), a * (0.34 + 0.3 * l + 0.36 * d));
      tint(this.rimPaint, between(LILAC, WHITE, l), a);
      this.label.fade(a, between(WHITE, NIGHT, d));
    }
    tint(this.haloPaint, this.spec.main ? [1, 0.84, 0.46] : LILAC, off ? 0 : a * l * (1 - 0.7 * d));
    if (this.caption) this.caption.fade(a);
  }
  private aim: Target | null = null;
  /** Where a look has to rest to press it; worked out once, when it has come to rest. */
  target(key: string): Target | null {
    if (this.spec.disabled || this.shown < 0.9) return null;
    if (this.aim) return this.aim;
    const p = this.obj.getTransform().getWorldPosition();
    this.aim = { key, x: p.x, y: p.y, z: p.z, halfW: this.width / 2, halfH: this.height / 2 };
    return this.aim;
  }
}

export interface ScreenSpec {
  title?: string;
  /** A name or a code: one short word, much bigger. */
  big?: boolean;
  line?: string;
  /** Rows of buttons, the lowest row last. */
  pills?: PillSpec[][];
  /** Seconds the buttons wait, so there's time for the words first. */
  wait?: number;
  /** Seconds between the title and the line. */
  pause?: number;
}

/** The lowest row of buttons, in cm below the middle of the shelf: its middle, and where it ends. */
const BUTTONS_AT = 8;
export const BUTTONS_END = BUTTONS_AT + 7.2 / 2;

/** Where words and choices stand: past the far edge of the table, a little below eye level, facing the person. */
export class Shelf {
  readonly root: SceneObject;
  private holder: SceneObject | null = null;
  private title: Words | null = null;
  private line: Words | null = null;
  private pills: Pill[] = [];
  private spec: ScreenSpec = {};
  private t = 1e3; // seconds since the words began to come in
  private passing: Words;
  private passingLeft = 0;
  private passingFor = 0;

  constructor(parent: SceneObject, private kit: KitAssets) {
    this.root = global.scene.createSceneObject("Shelf");
    this.root.setParent(parent);
    this.passing = new Words(this.root, "Passing words", kit, "text", cm(LINE_DEG * 1.15, SHELF_CM));
  }

  /** One title, one line and three buttons at most. They grow out of the table; what was there before is gone at once. */
  show(s: ScreenSpec) {
    this.clear();
    this.spec = s;
    const h = global.scene.createSceneObject("Screen");
    h.setParent(this.root);
    this.holder = h;
    const rows = s.pills || [], gap = 2;
    // Built from the lowest row of buttons up, so the buttons are in the same place on every screen.
    let y = -BUTTONS_AT;
    for (let r = rows.length - 1; r >= 0; r--) {
      const row = rows[r].map((p) => new Pill(h, this.kit, p));
      const wide = row.reduce((n, p) => n + p.width, 0) + gap * (row.length - 1);
      let x = -wide / 2, captioned = false;
      for (const p of row) {
        p.put(x + p.width / 2, y, 0);
        x += p.width + gap;
        captioned = captioned || !!p.spec.caption;
        this.pills.push(p);
      }
      y += 7.2 + gap + (captioned ? 4 : 0);
    }
    if (s.line) {
      this.line = new Words(h, "Line", this.kit, "text", cm(LINE_DEG, SHELF_CM));
      this.line.sayWithin(s.line, cm(WIDE_DEG, SHELF_CM));
    }
    if (s.title) {
      this.title = new Words(h, "Title", this.kit, "bold", cm(s.big ? BIG_DEG : TITLE_DEG, SHELF_CM));
      this.title.sayWithin(s.title, cm(WIDE_DEG, SHELF_CM));
    }
    // Words stand on the buttons; without any, they stand round the middle, so a few lines never climb above eye level.
    const tall = (this.line ? this.line.height + 2.8 : 0) + (this.title ? this.title.height : 0);
    y = rows.length ? y - 7.2 / 2 + 0.9 : 4 - tall / 2;
    if (this.line) {
      this.line.obj.getTransform().setLocalPosition(new vec3(0, y + this.line.height / 2, 0));
      y += this.line.height + 2.8;
    }
    if (this.title) this.title.obj.getTransform().setLocalPosition(new vec3(0, y + this.title.height / 2, 0));
    this.t = 0;
    this.settle();
  }

  /** Changes the line without bringing the whole screen in again. */
  reline(text: string) {
    if (this.line) this.line.sayWithin(text, cm(WIDE_DEG, SHELF_CM));
  }

  /** The passing words that are up just now. */
  get said(): string { return this.passing.text; }
  /** Words that pass: what a sound said, for a couple of seconds. */
  pass(text: string, seconds: number) {
    this.passing.say(text);
    this.passingFor = seconds;
    this.passingLeft = seconds;
  }

  clear() {
    if (this.holder) this.holder.destroy();
    this.holder = null;
    this.title = null;
    this.line = null;
    this.pills = [];
    this.spec = {};
    this.passingLeft = 0;
    this.passing.say("");
  }

  update(dt: number) {
    if (this.t < CALM + Math.max(this.spec.wait || 0, this.spec.pause || 0)) {
      this.t += dt;
      this.settle();
    }
    if (this.passingLeft > 0) {
      this.passingLeft -= dt;
      this.passing.fade(smooth(Math.min(1, (this.passingFor - this.passingLeft) / QUICK, Math.max(0, this.passingLeft) / CALM)));
      if (this.passingLeft <= 0) this.passing.say("");
    }
    // A press can change the screen, so it's done last, once everything here has been looked after.
    let fire: PillSpec | null = null;
    for (const p of this.pills) if (p.update(dt)) fire = p.spec;
    if (fire) fire.press();
  }

  private settle() {
    if (!this.holder) return;
    const k = ease(this.t / CALM), second = ease((this.t - (this.spec.pause || 0)) / CALM), later = ease((this.t - (this.spec.wait || 0)) / CALM);
    moveTo(this.holder, 0, this.kit.still ? 0 : -3 * (1 - k), 0);
    if (this.title) this.title.fade(k);
    if (this.line) this.line.fade(second);
    for (const p of this.pills) p.fade(later);
  }

  // ---- for look and hold, the tests and the demo ----
  /** Adds what a look can press. */
  targets(all: Target[]) {
    for (const p of this.pills) { const t = p.target(p.key); if (t) all.push(t); }
  }
  /** A look rests on this one, by its key (or on none of them). */
  look(key: string | null) { for (const p of this.pills) p.look(key === p.key); }
  /** A button is on its way in, and does its work in a moment: a new screen now would take the press away. */
  get pressing(): boolean { return this.pills.some((p) => p.state === "pressed"); }
  labels(): string[] { return this.pills.map((p) => p.spec.label); }
  words(): { title: string; line: string } { return { title: this.title ? this.title.text : "", line: this.line ? this.line.text : "" }; }
  passingWords(): string { return this.passingLeft > 0 ? this.passing.text : ""; }
  pill(label: string): Pill | null {
    for (const p of this.pills) if (p.spec.label === label) return p;
    return null;
  }
  /** Presses a button the way a pinch does. */
  press(label: string): boolean { const p = this.pill(label); return p ? p.press() : false; }
}

/** Purna's flower as a ring: it fills petal by petal while somebody looks and holds. */
export class HoldRing {
  private root: SceneObject;
  private full: SceneObject[] = [];
  constructor(parent: SceneObject, kit: KitAssets) {
    this.root = global.scene.createSceneObject("Look and hold");
    this.root.setParent(parent);
    const lit = ownPaint(kit.base, MARIGOLD, 1, false), line = ownPaint(kit.base, LILAC, 0.9, false);
    for (let k = 0; k < 8; k++) {
      const turn = quat.angleAxis((-(k + 0.5) * Math.PI) / 4, vec3.up());
      for (const [name, m, paint] of [["Line", mesh("ring line", () => petalOutline(8, 0.055)), line], ["Petal", mesh("ring petal", () => petal(8)), lit]] as [string, RenderMesh, Material][]) {
        const d = draw(this.root, name, m, paint, name === "Line" ? 50 : 51);
        d.obj.getTransform().setLocalRotation(turn);
        if (name === "Petal") this.full.push(d.obj);
      }
    }
    this.root.enabled = false;
  }
  /** Shows it just above what's being looked at, facing the eyes. */
  show(t: Target | null, progress: number, eye: vec3) {
    this.root.enabled = t !== null && progress > 0.04;
    if (!t || !this.root.enabled) return;
    const at = new vec3(t.x, t.y, t.z), to = eye.sub(at), far = to.length, size = cm(1.7, far), tr = this.root.getTransform();
    tr.setWorldPosition(at.add(new vec3(0, t.halfH + size * 1.2, 0)).add(to.uniformScale(2 / far)));
    // The petals lie flat, so "up" is what has to face the eyes.
    tr.setWorldRotation(quat.rotationFromTo(vec3.up(), to));
    sizeTo(this.root, size);
    for (let k = 0; k < this.full.length; k++) {
      const f = Math.max(0, Math.min(1, progress * 8 - k));
      this.full[k].enabled = f > 0.02;
      sizeTo(this.full[k], 0.6 + 0.4 * f, 1, Math.max(0.05, f));
    }
  }
}

/** A clear target for a pinch, with nothing drawn: used while the whole room should answer. `then` runs inside the kit's own event,
 *  so it mustn't destroy anything there. */
export function catchAll(o: SceneObject, size: vec3, then: () => void) {
  const col = o.createComponent("Physics.ColliderComponent"), shape = Shape.createBoxShape();
  shape.size = size;
  col.shape = shape;
  col.fitVisual = false;
  const it = o.createComponent(Interactable.getTypeName()) as Interactable;
  it.targetingMode = 3;
  it.onTriggerStart.add(() => then());
}
