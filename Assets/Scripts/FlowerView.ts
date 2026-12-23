// The end of a round: a daisy grows out of the middle of the person's own table, petal by petal, and turns its face up to them.
// There's a petal for each whole thing that stood there, in the direction it stood. The ones they found are lit, marigold on the
// left and white on the right; the ones still waiting stay as a thin line. The count of each side lies beside it.

import { CALM, LILAC, LINE_DEG, MARIGOLD, Rgb, WHITE, cm, ease, smooth } from "./Brand";
import { Petal } from "./Core/Flower";
import { KitAssets, Words } from "./Kit";
import { draw, mesh, moveTo, ownPaint, paintOf, sizeTo, tint, turnTo } from "./Meshes";
import { daisyPetal, heart, heartSize, petalGlow, petalOutline } from "./Shapes";
import { SAY } from "./Things";

const ACROSS = 28; // cm
const TILT = 0.42; // radians, about 24 degrees: its face is turned up to the person, so it looks round and every petal can be counted
/** Drawn for eyes this far away along the floor (cm). Nearer it's made smaller and further away larger, so it always looks the same size. */
const DRAWN_FOR = 63;
/** Its far edge: how high over the table it stands, and how far behind the flower's middle. */
const EDGE_UP = 13, EDGE_BACK = (ACROSS / 2) * Math.cos(TILT);
/** Where the flower grows on a table `below` the eyes (cm), so that it's seen just under words and buttons that end `down` degrees below
 *  level: how much nearer than `far` (cm along the floor), and its size. */
export function flowerPlace(far: number, below: number, down: number): { nearer: number; size: number } {
  const t = Math.tan(((down + 1.1) * Math.PI) / 180), away = below / (t * (1 + EDGE_BACK / DRAWN_FOR) + EDGE_UP / DRAWN_FOR), d = Math.max(far - 22, Math.min(far - 4, away));
  return { nearer: far - d, size: d / DRAWN_FOR };
}
const HEART_S = 0.36, LINES_S = 0.5, PETAL_S = 0.42, SETTLED_S = 1.6;
const LIT: { L: Rgb; R: Rgb } = { L: MARIGOLD, R: WHITE };
const NUMBER: { L: Rgb; R: Rgb } = { L: [1, 0.8, 0.32], R: WHITE }; // a lighter marigold, so it reads in a bright room too

interface Grown { petal: SceneObject; glow: Material; line: Material; colour: Rgb; from: number; heard: boolean }

/** One petal's mesh. Each points its own way, so each is lit for its own place; there are only as many kinds as a round can have. */
export function petalMesh(p: Petal, n: number): RenderMesh {
  const at = Math.round(p.angle * 10) / 10;
  return mesh("daisy petal " + n + " " + at, () => daisyPetal(n, p.side, p.angle, TILT, Math.round(at)));
}

export class FlowerView {
  readonly root: SceneObject;
  private face: SceneObject;
  private t = 0;
  private middle: SceneObject;
  private heart: number; // its size beside the petals
  private waiting: Material[] = [];
  private grown: Grown[] = [];
  private counts: Words[] = [];
  private lastAt: number;
  private left = -1; // 0 to 1 while it leaves
  constructor(parent: SceneObject, private kit: KitAssets, readonly petals: Petal[], left: [number, number], right: [number, number], at: { nearer: number; size: number }, private sound: (at: vec3) => void) {
    this.root = global.scene.createSceneObject("Flower");
    this.root.setParent(parent);
    this.root.getTransform().setLocalPosition(new vec3(0, 0, at.nearer));
    this.root.getTransform().setLocalScale(new vec3(at.size, at.size, at.size));
    this.face = global.scene.createSceneObject("Face");
    this.face.setParent(this.root);
    const n = Math.max(4, petals.length), R = ACROSS / 2;
    this.heart = heartSize(n);
    const found = petals.filter((p) => p.found).length;
    // However many there are, the last petal has opened within about three and a half seconds.
    const apart = found > 1 ? Math.min(0.26, 2.9 / (found - 1)) : 0;
    this.lastAt = HEART_S + LINES_S + apart * Math.max(0, found - 1) + (found ? PETAL_S : 0);
    for (const p of petals) {
      const turn = quat.angleAxis((-p.angle * Math.PI) / 180, vec3.up()), line = ownPaint(kit.base, LILAC, 0, false);
      const lie = (name: string, m: RenderMesh, paint: Material, up: number, order: number) => {
        const d = draw(this.face, name + p.id, m, paint, order), tr = d.obj.getTransform();
        tr.setLocalRotation(turn);
        tr.setLocalPosition(new vec3(0, up, 0));
        tr.setLocalScale(new vec3(R, R, R));
        return d.obj;
      };
      lie("Petal line ", mesh("petal line " + n, () => petalOutline(n, 0.019)), line, 0.1, 1);
      if (!p.found) { this.waiting.push(line); continue; }
      const glow = ownPaint(kit.base, LIT[p.side], 0, false);
      lie("Petal glow ", mesh("petal glow " + n, () => petalGlow(n, 0.2)), glow, 0.05, 2);
      const f = lie("Petal ", petalMesh(p, n), paintOf(kit.base, WHITE, 1, true), 0, 3);
      f.enabled = false;
      this.grown.push({ petal: f, glow, line, colour: LIT[p.side], from: HEART_S + LINES_S + p.at * apart, heard: false });
    }
    this.middle = draw(this.face, "Heart", mesh("heart", () => heart(TILT)), paintOf(kit.base, WHITE, 1, true), 4).obj;
    // The counts lie on the table on their own sides, tilted up to face the person.
    for (const [side, x, c] of [["L", -1, left], ["R", 1, right]] as ["L" | "R", number, [number, number]][]) {
      const holder = global.scene.createSceneObject("Count " + side);
      holder.setParent(this.root);
      holder.getTransform().setLocalPosition(new vec3(x * 10.9, 0.4, 16.7));
      holder.getTransform().setLocalRotation(quat.angleAxis(-0.75, vec3.right()));
      const number = new Words(holder, "Number", kit, "bold", cm(1.6, 61), NUMBER[side]), name = new Words(holder, "Side", kit, "text", cm(LINE_DEG, 61), WHITE);
      number.say(SAY.of(c[0], c[1]));
      name.say(side === "L" ? SAY.left : SAY.right);
      number.obj.getTransform().setLocalPosition(new vec3(0, number.cap * 0.5, 0));
      name.obj.getTransform().setLocalPosition(new vec3(0, number.cap * 1.5 + name.cap * 0.75, 0));
      this.counts.push(number, name);
    }
    this.update(0);
  }

  /** It closes and goes back into the table. Where nothing may move, it's just gone. */
  leave() { this.left = this.kit.still ? 1 : 0; }
  get gone(): boolean { return this.left >= 1; }
  get open(): boolean { return this.t >= this.lastAt; }
  countWords(): string[] { return [this.counts[0].text, this.counts[2].text]; }

  update(dt: number) {
    if (this.left >= 0) {
      this.left = Math.min(1, this.left + dt / CALM);
      const k = 1 - smooth(this.left);
      sizeTo(this.face, Math.max(0.001, k));
      for (const w of this.counts) w.fade(k * k);
      return;
    }
    const before = this.t;
    this.t += dt;
    const R = ACROSS / 2, still = this.kit.still, h = Math.max(0.001, R * this.heart * ease(this.t / HEART_S));
    sizeTo(this.middle, h);
    // It comes up out of the table and turns its face to the person as it opens; then it sways, just enough to be alive.
    const up = still ? 1 : smooth((this.t - HEART_S * 0.6) / Math.max(0.9, this.lastAt - HEART_S)), sway = still ? 0 : 0.012 * smooth((this.t - this.lastAt) / 2) * Math.sin(((this.t - this.lastAt) * Math.PI * 2) / 5.5);
    turnTo(this.face, TILT * up + sway, "right");
    moveTo(this.face, 0, 0.1 + R * 0.96 * Math.sin(TILT) * up, 0);
    if (before > this.lastAt + SETTLED_S) return; // it's all open and lit: from here on it only sways
    const line = smooth((this.t - HEART_S * 0.5) / LINES_S);
    for (const m of this.waiting) tint(m, LILAC, 0.95 * line);
    for (const g of this.grown) {
      const k = (this.t - g.from) / PETAL_S;
      // Its line makes room for it.
      tint(g.line, LILAC, 0.5 * line * (1 - smooth(k * 1.6)));
      if (k <= 0) continue;
      if (!g.heard) { g.heard = true; this.sound(g.petal.getTransform().getWorldPosition()); }
      g.petal.enabled = true;
      // It slides out from under the heart, stands up a little, and settles.
      const e = ease(k), out = still ? 1 : 0.12 + 0.88 * e, high = still ? 1 : 0.4 + 0.6 * e + 1.6 * Math.sin(Math.PI * Math.min(1, k)) * (1 - e);
      sizeTo(g.petal, R * (0.35 + 0.65 * out), R * high, R * out);
      // Brightest as it opens, then a steady light.
      tint(g.glow, g.colour, smooth(k) * (0.62 + 0.38 * (1 - smooth((k - 1) / 2.5))));
    }
    const c = smooth((this.t - this.lastAt) / CALM);
    for (const w of this.counts) w.fade(c);
  }
}
