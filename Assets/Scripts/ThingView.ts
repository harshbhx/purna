// One thing standing on the table: a clay lamp, a daisy, a teacup, an apple or a biscuit, whole or with a piece missing on its
// left or right. Pure view: the engine decides what a pinch means, and this only draws and sounds what it decided.
//
// Whole and broken share every colour, so telling them apart takes attention to both sides of each one and not an eye for colour.

import { Interactable } from "SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import type { Aiming } from "./Aiming";
import { CALM, LILAC, MARIGOLD, ease, smooth } from "./Brand";
import { Target } from "./Core/Look";
import { Hand, Item, Side, Theme } from "./Core/PurnaTypes";
import { Look, draw, halfMesh, lookOf, mesh, moveTo, ownPaint, paintOf, sizeTo, thingMesh, tint, turnTo } from "./Meshes";
import { TALL, TIPPED, WICK_TOP, flame, petal, pool } from "./Shapes";

export interface TableAssets {
  /** UberUnlit with vertex colours: the light and shade are painted on the shapes, this tints and fades them. */
  base: Material;
  playFound: (at: vec3) => void;
  playTick: (at: vec3) => void;
  still: boolean;
}

/** Drawn a touch smaller than the space the layout gives it; what a hand or a look can hit keeps the full size. */
const DRAWN = 0.95;
const WHITE = [1, 1, 1];
const SEAT = 0.4, SEAT_OVER = 0.95;
const MISSED_S = 1.6; // one slow swell
const NO_S = 0.6; // one slow dip
const QUIET = 0.6;
/** In twentieths, so things that look the same share one paint. */
const part = (v: number) => Math.round(v * 20) / 20;

export class ThingView {
  readonly root: SceneObject;
  readonly size: number;
  found = false;
  private turning: SceneObject; // what turns while choosing
  private look: Look;
  private body: RenderMeshVisual;
  private bodyObj: SceneObject;
  private own: Material | null = null;
  private halves: { [s in Side]: { obj: SceneObject; visual: RenderMeshVisual; own: Material } } | null = null;
  private seat: RenderMeshVisual;
  private changing: { obj: SceneObject; paint: Material } | null = null;
  private flames: { obj: SceneObject; visual: RenderMeshVisual; solid: number; k: number }[] = [];
  private glow: { obj: SceneObject; paint: Material } | null = null;
  private rising: { obj: SceneObject; paint: Material } | null = null;
  private waiting: { obj: SceneObject; paint: Material } | null = null;
  private missed = false;
  private over = 0;
  private vis = 1;
  private hush = 1; // 1 is as usual; less while something is asked on the shelf
  private hushTo = 1;
  private floor = 0;
  private hidden: Side | null = null;
  private foundFor = -1; // seconds since it was found
  private grown = 1;
  private there = 1; // below 1 while it fades in or out instead of growing
  private growing = 0; // cm a second: up when it appears, down when it sinks away
  private waitFor = 0;
  private t = 0;
  private no = 0; // seconds left of the dip that says "not this one"
  /** What `colour` drew last, so it does nothing when nothing has changed: Feel neglect calls it on every frame. */
  private drawn = { look: "", much: -1, floor: -1, hidden: "", over: false };
  private aim: Target | null = null;
  private stands: vec3 | null = null;

  /** `aiming`: where many things stand close together, which one a hand means (Aiming.ts). */
  constructor(parent: SceneObject, readonly item: Item, readonly theme: Theme, private a: TableAssets, onPinch: ((item: Item, hand?: Hand) => void) | null, private aiming: Aiming | null = null) {
    this.size = item.sizeCm * DRAWN;
    this.look = lookOf(item.kind === "chipped" ? item.chip : null);
    this.root = global.scene.createSceneObject("Thing " + item.id + " (" + theme + ", " + this.look + ")");
    this.root.setParent(parent);
    this.root.getTransform().setLocalPosition(new vec3(item.x, 0, item.u));
    const s = this.size;
    // A faint ring of light round its foot, so it stands on the table instead of floating over it.
    const seat = draw(this.root, "Seat", mesh("pool ring", () => pool(0.55)), paintOf(a.base, LILAC, SEAT, false));
    seat.obj.getTransform().setLocalPosition(new vec3(0, 0.03, 0));
    seat.obj.getTransform().setLocalScale(new vec3(s * 0.68, 1, s * 0.68));
    this.seat = seat.visual;
    this.turning = global.scene.createSceneObject("Turning");
    this.turning.setParent(this.root);
    const b = draw(this.turning, "Body", thingMesh(theme, this.look), paintOf(a.base, WHITE, 1, true));
    this.body = b.visual;
    this.bodyObj = b.obj;
    this.bodyObj.getTransform().setLocalScale(new vec3(s, s, s));
    if (onPinch) this.listen(onPinch);
  }

  /** Touch and the hand's ray both reach it, so nobody has to stretch across the table: a hand can stay in the lap. */
  private listen(onPinch: (item: Item, hand?: Hand) => void) {
    const wide = Math.max(this.item.sizeCm * 1.1, 5), col = this.root.createComponent("Physics.ColliderComponent"), shape = Shape.createBoxShape();
    // The box is centred on the table top, so half of it is under the table; the rest is as tall as the thing.
    shape.size = new vec3(wide, Math.max(this.size * TALL[this.theme] * 2 + 0.6, 4.5), Math.max(this.item.sizeCm, 5));
    col.shape = shape;
    col.fitVisual = false;
    const it = this.root.createComponent(Interactable.getTypeName()) as Interactable;
    it.targetingMode = 3;
    it.onHoverEnter.add((e) => { if (this.aiming) this.aiming.enter((e && e.interactor) || null, this); else this.point(true); });
    it.onHoverExit.add((e) => { if (this.aiming) this.aiming.leave((e && e.interactor) || null, this); else this.point(false); });
    // The kit says which hand it was (1 left, 2 right); each hand can perform differently.
    it.onTriggerStart.add((e) => {
      const by = (e && e.interactor) || null, hand = by ? by.inputType : 0, it = this.aiming ? this.aiming.meant(by, this) : this;
      if (it.growing < 0) return; // it's on its way out
      onPinch(it.item, hand === 1 ? "L" : hand === 2 ? "R" : undefined);
    });
  }

  /** Pointed at: the light round its foot gets brighter, the same for whole and broken. */
  point(on: boolean) {
    if (isNull(this.root)) return; // the kit may say a hand has left after the thing has gone
    this.over = Math.max(0, this.over + (on ? 1 : -1));
    this.colour();
  }

  /** Puts the right mesh and paint on it. Dimmer is a darker colour and not a clearer one: the glasses only add light, so dark is
   *  see-through, and a solid thing still hides its own far side. */
  private colour() {
    const hush = this.hush * (1 - 0.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, this.no) / NO_S))) * this.there, k = this.vis * hush, d = this.drawn, hidden = this.hidden || "", over = this.over > 0;
    if (d.look === this.look && Math.abs(d.much - k) < 0.001 && d.floor === this.floor && d.hidden === hidden && d.over === over) return;
    d.look = this.look; d.much = k; d.floor = this.floor; d.hidden = hidden; d.over = over;
    const a = this.a.base;
    this.seat.mainMaterial = paintOf(a, over ? WHITE : LILAC, part((over ? SEAT_OVER : SEAT) * k), false);
    for (const f of this.flames) f.visual.mainMaterial = paintOf(a, WHITE, part(f.solid * hush), false);
    this.bodyObj.enabled = this.hidden === null && k > 0.01;
    if (this.hidden !== null) {
      if (!this.halves) this.halves = { L: this.half("L"), R: this.half("R") };
      for (const side of ["L", "R"] as Side[]) {
        const h = this.halves[side], seen = (side === this.hidden ? this.floor : this.vis) * hush;
        h.obj.enabled = seen > 0.01;
        h.visual.mesh = halfMesh(this.theme, this.look, side);
        tint(h.own, [seen, seen, seen], 1);
      }
      return;
    }
    if (this.halves) { this.halves.L.obj.enabled = false; this.halves.R.obj.enabled = false; }
    this.body.mesh = thingMesh(this.theme, this.look);
    if (this.vis >= 0.999) { const h = part(hush); this.body.mainMaterial = paintOf(a, [h, h, h], 1, true); return; }
    if (!this.own) this.own = ownPaint(a, WHITE, 1, true);
    tint(this.own, [k, k, k], 1);
    this.body.mainMaterial = this.own;
  }
  private half(side: Side) {
    const own = ownPaint(this.a.base, WHITE, 1, true), d = draw(this.turning, "Half " + side, halfMesh(this.theme, this.look, side), own);
    d.obj.getTransform().setLocalScale(new vec3(this.size, this.size, this.size));
    return { obj: d.obj, visual: d.visual, own };
  }
  /** Steps back a little while something is asked on the shelf. */
  quiet(on: boolean) { this.hushTo = on ? QUIET : 1; }

  /** A whole one, pinched: a lamp lights, a daisy turns marigold, a cup fills, an apple turns gold, a biscuit is iced. */
  find(quiet = false) {
    if (this.found) return;
    this.found = true;
    this.foundFor = 0;
    const s = this.size, a = this.a, over = ownPaint(a.base, WHITE, 0, true);
    const c = draw(this.turning, "Found", thingMesh(this.theme, "found"), over, 1);
    c.obj.getTransform().setLocalScale(new vec3(s * 1.006, s * 1.006, s * 1.006));
    this.changing = { obj: c.obj, paint: over };
    const warm = ownPaint(a.base, MARIGOLD, 0, false), g = draw(this.root, "Glow", mesh("pool", () => pool()), warm);
    g.obj.getTransform().setLocalPosition(new vec3(0, 0.05, 0));
    g.obj.getTransform().setLocalScale(new vec3(s * 0.98, 1, s * 0.98));
    this.glow = { obj: g.obj, paint: warm };
    if (this.theme === "lamps") {
      for (const core of [false, true]) {
        const f = draw(this.turning, core ? "Flame core" : "Flame", mesh("flame " + core, () => flame(core)), paintOf(a.base, WHITE, core ? 1 : 0.9, false), core ? 3 : 2);
        f.obj.getTransform().setLocalPosition(new vec3(0, s * WICK_TOP * 0.93, 0));
        f.obj.getTransform().setLocalScale(vec3.zero());
        this.flames.push({ obj: f.obj, visual: f.visual, solid: core ? 1 : 0.9, k: s * 0.56 });
      }
    } else if (!a.still && !quiet) {
      const light = ownPaint(a.base, MARIGOLD, 0, false), p = draw(this.root, "Petal of light", mesh("mark petal", () => petal(8)), light, 4);
      p.obj.getTransform().setLocalRotation(quat.angleAxis(Math.PI * 0.36, vec3.right())); // it lies pointing away, so this stands it up, leaning back a little
      p.obj.getTransform().setLocalScale(new vec3(2.4, 2.4, 2.4));
      this.rising = { obj: p.obj, paint: light };
    }
    if (!quiet) a.playFound(this.root.getTransform().getWorldPosition());
    this.update(0, this.t);
  }
  /** Back to how it was, for choosing something else. */
  unfind() {
    if (!this.found) return;
    this.found = false;
    this.foundFor = -1;
    for (const f of this.flames) f.obj.destroy();
    this.flames = [];
    for (const g of [this.changing, this.glow, this.rising]) if (g) g.obj.destroy();
    this.changing = null;
    this.glow = null;
    this.rising = null;
    this.look = "whole";
    this.colour();
  }
  foundShows(): boolean { return this.found; }

  /** A broken one, pinched: a quiet tick, and it dims for a moment, for people who don't hear it. */
  tick() {
    this.a.playTick(this.root.getTransform().getWorldPosition());
    this.no = NO_S;
  }

  /**
   * Feel neglect: how much of it is seen (0 to 1), and, at the strongest, the side of it that isn't. `floor` is the family's
   * view: what the person misses stays as a faint ghost.
   */
  setVisibility(a: number, hide: Side | null, floor = 0) {
    this.vis = Math.max(floor, Math.min(1, a));
    this.floor = floor;
    this.hidden = hide;
    this.colour();
  }
  visibility(): number { return this.vis; }
  hiddenSide(): Side | null { return this.hidden; }

  /** In the replay: a whole one nobody found, with a slow ring of light round it. */
  setMissed(on: boolean) {
    this.missed = on;
    if (on && !this.waiting) {
      const paint = ownPaint(this.a.base, LILAC, 0, false), d = draw(this.root, "Still waiting", mesh("pool ring", () => pool(0.55)), paint, 2);
      d.obj.getTransform().setLocalPosition(new vec3(0, 0.12, 0));
      d.obj.getTransform().setLocalScale(new vec3(this.size * 0.95, 1, this.size * 0.95));
      this.waiting = { obj: d.obj, paint };
    }
    if (this.waiting) this.waiting.obj.enabled = on;
  }
  isMissed(): boolean { return this.missed; }

  /** Grows out of the table, after a moment. */
  appear(after = 0) { this.grown = 0; this.growing = 1 / CALM; this.waitFor = after; this.place(); }
  /** Sinks into the table and is gone. */
  sink(after = 0) { this.growing = -1 / CALM; this.waitFor = after; }
  get gone(): boolean { return this.growing < 0 && this.grown <= 0; }
  private place() {
    if (this.a.still) { this.there = this.grown; this.colour(); } // where nothing may move, it fades instead
    else sizeTo(this.root, Math.max(0.001, this.growing < 0 ? smooth(this.grown) : ease(this.grown)));
    this.root.enabled = this.grown > 0;
  }

  /** While choosing: how high it stands and how far it has turned (radians). What's tipped toward the person turns round its own
   *  middle, so a daisy never shows its edge. */
  hold(up: number, turn: number) {
    const tip = TIPPED[this.theme];
    if (tip === 0) {
      moveTo(this.turning, 0, up, 0);
      turnTo(this.turning, turn, "up");
      return;
    }
    const round = quat.angleAxis(tip, vec3.right()).multiply(quat.angleAxis(turn, vec3.up())).multiply(quat.angleAxis(-tip, vec3.right())), middle = new vec3(0, (this.size * TALL[this.theme]) / 2, 0), to = round.multiplyVec3(middle);
    moveTo(this.turning, -to.x, up + middle.y - to.y, -to.z);
    this.turning.getTransform().setLocalRotation(round);
  }

  update(dt: number, t: number) {
    this.t = t;
    if (this.growing !== 0) {
      if (this.waitFor > 0) this.waitFor -= dt;
      else {
        this.grown = Math.max(0, Math.min(1, this.grown + this.growing * dt));
        this.place();
        if (this.grown >= 1) this.growing = 0;
      }
    }
    if (this.no > 0) { this.no -= dt; this.colour(); }
    if (this.hush !== this.hushTo) {
      this.hush += (this.hushTo - this.hush) * Math.min(1, dt / (CALM / 3));
      if (Math.abs(this.hush - this.hushTo) < 0.02) this.hush = this.hushTo;
      this.colour();
    }
    if (this.missed && this.waiting) tint(this.waiting.paint, LILAC, (0.45 + 0.5 * (0.5 - 0.5 * Math.cos((t / MISSED_S) * Math.PI * 2))) * this.vis);
    if (this.foundFor < 0) return;
    this.foundFor += dt;
    const k = smooth(this.foundFor / CALM), near = t + this.item.id * 0.7;
    if (this.changing) {
      tint(this.changing.paint, WHITE, k * this.vis);
      if (k >= 1) {
        // Nothing fades any more: the found one takes the plain one's place and shares its paint with the others.
        this.changing.obj.destroy();
        this.changing = null;
        this.look = "found";
        this.colour();
      }
    }
    const breath = this.a.still ? 1 : 1 + 0.05 * Math.sin(near * Math.PI * 2 * 0.8), sway = this.a.still ? 0 : 0.07 * Math.sin(near * Math.PI * 2 * 0.6);
    for (const f of this.flames) {
      const w = f.k * ease(this.foundFor / 0.3);
      sizeTo(f.obj, w, w * breath, w);
      turnTo(f.obj, sway, "near");
      f.obj.enabled = this.vis > 0.3;
    }
    if (this.glow) tint(this.glow.paint, MARIGOLD, (this.theme === "lamps" ? 0.62 : 0.5) * k * (0.94 + 0.06 * breath) * this.vis * this.hush * this.there);
    if (this.rising) {
      const r = this.foundFor / 1.1;
      moveTo(this.rising.obj, 0, this.size * TALL[this.theme] + 6 * ease(r), 0);
      tint(this.rising.paint, MARIGOLD, 0.9 * Math.min(1, r * 6) * (1 - smooth(r)) * this.vis);
      if (r >= 1) { this.rising.obj.destroy(); this.rising = null; }
    }
  }

  /** Where it stands in the room. It doesn't move, so it's worked out once. */
  where(): vec3 { return this.stands || (this.stands = this.root.getTransform().getWorldPosition()); }
  /** Where a look has to rest to choose it. */
  target(): Target {
    if (this.aim) return this.aim;
    const p = this.where(), r = this.item.sizeCm / 2 + 1.2;
    this.aim = { key: "thing " + this.item.id, x: p.x, y: p.y + (this.size * TALL[this.theme]) / 2, z: p.z, halfW: r, halfH: Math.max(2.6, (this.size * TALL[this.theme]) / 2 + 1.2) };
    return this.aim;
  }

  destroy() { this.root.destroy(); }
}
