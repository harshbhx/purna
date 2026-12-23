// "What's on the table today?" The five things stand on the table in a shallow arc, each on its own felt mat. The chosen one is lit,
// lifts a little and turns slowly, and its name shows. Lamps come first; a pinch on another one changes it.

import { CALM, LILAC, LINE_DEG, MARIGOLD, WHITE, cm, smooth } from "./Brand";
import { Target } from "./Core/Look";
import { Item, THEMES, Theme } from "./Core/PurnaTypes";
import { KitAssets, Words } from "./Kit";
import { draw, mesh, ownPaint, tint } from "./Meshes";
import { mat, pool } from "./Shapes";
import { THINGS } from "./Things";
import { TableAssets, ThingView } from "./ThingView";

const MAT = 3.95, APART = 8.1, FROM_MIDDLE = 2; // cm
/** Tall things are made a little smaller and flat ones wider, so all five look the same size from the chair. */
const SIZE: { [t in Theme]: number } = { lamps: 7.4, flowers: 7.5, cups: 6.7, apples: 6.2, biscuits: 7.2 };
const LIFT = 3; // cm
const MAT_LIGHT = 0.8;
/** They stand in a shallow arc, the outer ones a little nearer. */
const arc = (x: number) => FROM_MIDDLE + (x * x) / 300;

interface Place { theme: Theme; view: ThingView; mat: Material; ring: Material; up: number; turn: number; on: boolean | null }

export class Chooser {
  readonly root: SceneObject;
  chosen: Theme;
  private places: Place[] = [];
  private name: Words;
  private t = 0;
  private left = -1; // seconds since it was told to go
  constructor(parent: SceneObject, kit: KitAssets, private a: TableAssets, chosen: Theme, private after: number, private onChange: (t: Theme) => void) {
    this.root = global.scene.createSceneObject("Choose");
    this.root.setParent(parent);
    this.chosen = chosen;
    THEMES.forEach((theme, i) => {
      const x = (i - (THEMES.length - 1) / 2) * APART, u = arc(x);
      const felt = ownPaint(kit.base, WHITE, 0, false), m = draw(this.root, "Mat", mesh("mat", mat), felt);
      m.obj.getTransform().setLocalPosition(new vec3(x, 0, u));
      m.obj.getTransform().setLocalScale(new vec3(MAT, 4, MAT));
      const ring = ownPaint(kit.base, MARIGOLD, 0, false), r = draw(this.root, "Ring", mesh("pool ring", () => pool(0.55)), ring, 1);
      r.obj.getTransform().setLocalPosition(new vec3(x, 0.32, u));
      r.obj.getTransform().setLocalScale(new vec3(MAT * 1.36, 1, MAT * 1.36));
      const item: Item = { id: 9100 + i, space: "near", x, u, kind: "whole", chip: null, side: x < 0 ? "L" : "R", sizeCm: SIZE[theme] };
      const view = new ThingView(this.root, item, theme, a, () => this.choose(theme));
      view.appear(after + 0.05 * i);
      if (theme === chosen) view.find(true);
      this.places.push({ theme, view, mat: felt, ring, up: 0, turn: 0, on: null });
    });
    this.name = new Words(this.root, "Name", kit, "bold", cm(LINE_DEG * 1.1, 74));
    this.name.obj.getTransform().setLocalRotation(quat.angleAxis(-0.62, vec3.right()));
    this.label();
  }

  choose(theme: Theme) {
    if (theme === this.chosen || this.left >= 0) return;
    for (const p of this.places) {
      if (p.theme === this.chosen) p.view.unfind();
      if (p.theme === theme) p.view.find();
    }
    this.chosen = theme;
    this.label();
    this.onChange(theme);
  }
  private label() {
    const i = THEMES.indexOf(this.chosen), x = (i - (THEMES.length - 1) / 2) * APART;
    this.name.say(THINGS[this.chosen].name);
    // In front of the chosen one, but never past the edge of the view.
    const most = Math.max(0, 17.5 - this.name.width / 2);
    this.name.obj.getTransform().setLocalPosition(new vec3(Math.max(-most, Math.min(most, x)), 1.4, arc(x) + 9.4));
  }

  /** Everything sinks into the table, the mats fade, and it's gone. */
  leave() {
    this.left = 0;
    this.places.forEach((p, i) => p.view.sink(0.03 * i));
  }
  get gone(): boolean { return this.left > CALM + 0.15; }

  update(dt: number, t: number) {
    this.t += dt;
    if (this.left >= 0) {
      this.left += dt;
      const k = Math.max(0, 1 - this.left / CALM);
      this.name.fade(k * k);
      for (const p of this.places) {
        p.view.update(dt, t);
        tint(p.mat, WHITE, MAT_LIGHT * k);
        tint(p.ring, p.on ? MARIGOLD : LILAC, (p.on ? 0.9 : 0.25) * k * k);
      }
      return;
    }
    const move = Math.min(1, dt / (CALM / 3));
    const since = this.t - this.after, coming = since - dt < CALM, here = smooth(since / CALM);
    if (coming) this.name.fade(here);
    for (const p of this.places) {
      const on = p.theme === this.chosen;
      const up = on && !this.a.still ? LIFT : 0;
      p.view.update(dt, t);
      if (coming) tint(p.mat, WHITE, MAT_LIGHT * here);
      if (p.on !== on || coming) { p.on = on; tint(p.ring, on ? MARIGOLD : LILAC, (on ? 0.9 : 0.25) * here); }
      if (!on && p.up < 0.005 && p.turn < 0.002) continue; // it stands still
      p.up += (up - p.up) * move;
      // One slow turn in twelve seconds. The others come back round to face the person.
      if (on && !this.a.still) p.turn = (p.turn + (dt * Math.PI * 2) / 12) % (Math.PI * 2);
      else p.turn += ((p.turn > Math.PI ? Math.PI * 2 : 0) - p.turn) * move;
      if (!on && Math.abs(p.turn - Math.PI * 2) < 0.002) p.turn = 0;
      p.view.hold(p.up, p.turn);
    }
  }
  /** Adds what a look can choose. */
  targets(all: Target[]) { for (const p of this.places) if (p.theme !== this.chosen) all.push(p.view.target()); }
  /** A look rests on one of them, or has moved on. */
  look(key: string, on: boolean) { for (const p of this.places) if (p.view.target().key === key) p.view.point(on); }
  /** A look held on one of them. */
  pick(key: string) { for (const p of this.places) if (p.view.target().key === key) this.choose(p.theme); }
}
