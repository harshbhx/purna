// A stand-in for Lens Studio: just enough of its objects to run the Lens's own scripts in Node, so a mistake that would stop
// the Lens from starting shows up in the tests instead of on the glasses. It keeps a real scene (positions, sizes, text,
// meshes, materials) and is as strict as Lens Studio about using something after it's destroyed. It draws nothing and its
// hands are pretend: it proves the logic, never the look or the feel.

export const D = Math.PI / 180;

class V3 {
  constructor(public x: number, public y: number, public z: number) {}
  get length() { return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z); }
  add(v: V3) { return new V3(this.x + v.x, this.y + v.y, this.z + v.z); }
  sub(v: V3) { return new V3(this.x - v.x, this.y - v.y, this.z - v.z); }
  mul(v: V3) { return new V3(this.x * v.x, this.y * v.y, this.z * v.z); }
  uniformScale(k: number) { return new V3(this.x * k, this.y * k, this.z * k); }
  dot(v: V3) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  cross(v: V3) { return new V3(this.y * v.z - this.z * v.y, this.z * v.x - this.x * v.z, this.x * v.y - this.y * v.x); }
  normalize() { const l = this.length || 1; return this.uniformScale(1 / l); }
  distance(v: V3) { return this.sub(v).length; }
  static zero() { return new V3(0, 0, 0); }
  static one() { return new V3(1, 1, 1); }
  static up() { return new V3(0, 1, 0); }
  static right() { return new V3(1, 0, 0); }
  static forward() { return new V3(0, 0, 1); }
  static lerp(a: V3, b: V3, t: number) { return a.add(b.sub(a).uniformScale(t)); }
}
class V2 { constructor(public x: number, public y: number) {} }
class V4 { constructor(public x: number, public y: number, public z: number, public w: number) {} }
class Q {
  constructor(public w: number, public x: number, public y: number, public z: number) {}
  multiply(b: Q) {
    return new Q(
      this.w * b.w - this.x * b.x - this.y * b.y - this.z * b.z, this.w * b.x + this.x * b.w + this.y * b.z - this.z * b.y,
      this.w * b.y - this.x * b.z + this.y * b.w + this.z * b.x, this.w * b.z + this.x * b.y - this.y * b.x + this.z * b.w,
    );
  }
  invert() { return new Q(this.w, -this.x, -this.y, -this.z); }
  multiplyVec3(v: V3) { const u = new V3(this.x, this.y, this.z), t = u.cross(v).uniformScale(2); return v.add(t.uniformScale(this.w)).add(u.cross(t)); }
  static quatIdentity() { return new Q(1, 0, 0, 0); }
  static angleAxis(a: number, axis: V3) { const n = axis.normalize(), s = Math.sin(a / 2); return new Q(Math.cos(a / 2), n.x * s, n.y * s, n.z * s); }
  static fromEulerAngles(x: number, y: number, z: number) { return Q.angleAxis(z, V3.forward()).multiply(Q.angleAxis(y, V3.up())).multiply(Q.angleAxis(x, V3.right())); }
  static fromEulerVec(v: V3) { return Q.fromEulerAngles(v.x, v.y, v.z); }
  static rotationFromTo(a: V3, b: V3) {
    const p = a.normalize(), q = b.normalize(), d = p.dot(q);
    if (d > 0.999999) return Q.quatIdentity();
    if (d < -0.999999) return Q.angleAxis(Math.PI, Math.abs(p.x) < 0.9 ? p.cross(V3.right()) : p.cross(V3.up()));
    return Q.angleAxis(Math.acos(d), p.cross(q));
  }
}

/** Lens Studio copies a colour, a place or a turn when it's set, so a script may use the same object again. So does this. */
export class FakePass { private c = new V4(1, 1, 1, 1); get baseColor() { return this.c; } set baseColor(v: V4) { if (![v.x, v.y, v.z, v.w].every(Number.isFinite)) throw new Error("a colour isn't a number"); this.c = new V4(v.x, v.y, v.z, v.w); } blendMode = 0; depthWrite = true; depthTest = true; }
export class FakeMaterial {
  static made = 0;
  constructor(public name: string, public mainPass = new FakePass()) { FakeMaterial.made++; }
  clone() { const p = Object.assign(new FakePass(), this.mainPass); p.baseColor = this.mainPass.baseColor; return new FakeMaterial(this.name, p); }
}
export interface FakeMesh { name: string; stride: number; layout: { name: string; components: number }[]; vertices: number[]; indices: number[] }
class Builder {
  topology = -1; indexType = -1;
  private v: number[] = []; private i: number[] = [];
  private mesh: FakeMesh;
  private stride: number;
  constructor(private layout: { name: string; components: number }[]) {
    this.stride = layout.reduce((n, l) => n + l.components, 0);
    this.mesh = { name: "built", stride: this.stride, layout, vertices: [], indices: [] };
  }
  appendVerticesInterleaved(v: number[]) { for (const n of v) this.v.push(n); }
  appendIndices(i: number[]) { for (const n of i) this.i.push(n); }
  isValid() { return this.topology >= 0 && this.indexType >= 0 && this.i.length > 0 && this.v.length % this.stride === 0; }
  getMesh() { return this.mesh; }
  updateMesh() {
    if (!this.isValid()) throw new Error("mesh builder: not a valid mesh");
    const n = this.v.length / this.stride;
    if (n > 65535) throw new Error("mesh builder: too many corners for UInt16 (" + n + ")");
    if (this.v.some((x) => !Number.isFinite(x))) throw new Error("mesh builder: a corner isn't a number");
    if (this.i.some((x) => !(x >= 0 && x < n))) throw new Error("mesh builder: an index points past the last corner");
    this.mesh.vertices = this.v; this.mesh.indices = this.i;
  }
}
class Layers {
  private static next = 2;
  constructor(public ids: number[]) {}
  static makeUnique() { return new Layers([Layers.next++]); }
  except(l: Layers) { return new Layers(this.ids.filter((i) => l.ids.indexOf(i) < 0)); }
  union(l: Layers) { return new Layers(this.ids.concat(l.ids.filter((i) => this.ids.indexOf(i) < 0))); }
}

export class FakeObject {
  private _name: string; private _enabled = true; private _children: FakeObject[] = []; private _parent: FakeObject | null = null;
  layer = new Layers([1]);
  destroyed = false;
  parts: any[] = [];
  private tr: FakeTransform;
  constructor(name: string) { this._name = name; this.tr = new FakeTransform(this); }
  /** Lens Studio throws when a script uses something that has been destroyed, so this does too. */
  alive() { if (this.destroyed) throw new Error("used after it was destroyed: " + this._name); }
  get name() { this.alive(); return this._name; } set name(n) { this.alive(); this._name = n; }
  get enabled() { this.alive(); return this._enabled; } set enabled(on) { this.alive(); this._enabled = on; }
  get children() { this.alive(); return this._children.slice(); }
  get parent() { return this._parent; }
  getChildrenCount() { this.alive(); return this._children.length; }
  getChild(i: number) { this.alive(); const c = this._children[i]; if (!c) throw new Error("no child " + i + " on " + this._name); return c; }
  getTransform() { this.alive(); return this.tr; }
  /** As Lens Studio does it: the local place is kept, so it moves with its new parent. */
  setParent(p: FakeObject | null) { this.alive(); if (p) p.alive(); this.leave(); this._parent = p; if (p) p._children.push(this); else roots.push(this); }
  private leave() { const from = this._parent ? this._parent._children : roots, i = from.indexOf(this); if (i >= 0) from.splice(i, 1); }
  destroy() { this.alive(); this.leave(); this.end(); }
  private end() { this.destroyed = true; for (const c of this._children) c.end(); }
  createComponent(type: any) {
    this.alive();
    const made = typeof type === "string" ? makePart(type, this) : new type.of(this);
    this.parts.push(made);
    if (typeof made.onAwake === "function") made.onAwake();
    return made;
  }
  getComponent(type: any) { this.alive(); return this.parts.find((p) => (typeof type === "string" ? p.type === type : p instanceof type.of)) ?? null; }
  /** On, and so is everything it hangs from. */
  get shown(): boolean { return !this.destroyed && this._enabled && (this._parent ? this._parent.shown : true); }
}
class FakeTransform {
  p = V3.zero(); q = Q.quatIdentity(); s = V3.one();
  constructor(private o: FakeObject) {}
  private get up(): FakeTransform | null { return this.o.parent ? this.o.parent.getTransform() : null; }
  getLocalPosition() { return this.p; } setLocalPosition(p: V3) { num(p, "position"); this.p = new V3(p.x, p.y, p.z); }
  getLocalRotation() { return this.q; } setLocalRotation(q: Q) { if (![q.w, q.x, q.y, q.z].every(Number.isFinite)) throw new Error("rotation isn't a number"); this.q = new Q(q.w, q.x, q.y, q.z); }
  getLocalScale() { return this.s; } setLocalScale(s: V3) { num(s, "scale"); this.s = new V3(s.x, s.y, s.z); }
  getWorldRotation(): Q { return this.up ? this.up.getWorldRotation().multiply(this.q) : this.q; }
  setWorldRotation(q: Q) { this.setLocalRotation(this.up ? this.up.getWorldRotation().invert().multiply(q) : q); }
  getWorldScale(): V3 { return this.up ? this.up.getWorldScale().mul(this.s) : this.s; }
  toWorld(p: V3): V3 { const at = this.q.multiplyVec3(this.s.mul(p)).add(this.p); return this.up ? this.up.toWorld(at) : at; }
  toLocal(w: V3): V3 { const v = this.up ? this.up.toLocal(w) : w, r = this.q.invert().multiplyVec3(v.sub(this.p)); return new V3(r.x / this.s.x, r.y / this.s.y, r.z / this.s.z); }
  getWorldPosition() { return this.toWorld0(); }
  private toWorld0(): V3 { return this.up ? this.up.toWorld(this.p) : this.p; }
  setWorldPosition(w: V3) { this.setLocalPosition(this.up ? this.up.toLocal(w) : w); }
  getWorldTransform() { return { multiplyPoint: (p: V3) => this.toWorld(p) }; }
  get back() { return this.getWorldRotation().multiplyVec3(new V3(0, 0, -1)); }
}
function num(v: V3, what: string) { if (![v.x, v.y, v.z].every(Number.isFinite)) throw new Error(what + " isn't a number"); }

function makePart(type: string, o: FakeObject): any {
  const base = { type, enabled: true, getSceneObject: () => o, destroy() { o.parts = o.parts.filter((p) => p !== base); } };
  const order = { order: 0, setRenderOrder(n: number) { this.order = n; } };
  if (type === "Component.RenderMeshVisual") return Object.assign(base, order, { mesh: null, mainMaterial: null });
  if (type === "Component.AudioComponent") return Object.assign(base, { audioTrack: null, volume: 1, spatialAudio: { enabled: false }, play() { studio.played.push({ track: this.audioTrack, at: o.getTransform().getWorldPosition(), volume: this.volume, t: studio.t }); } });
  if (type === "Physics.ColliderComponent") return Object.assign(base, { shape: null, fitVisual: true });
  if (type === "Component.Camera") return Object.assign(base, { renderLayer: new Layers([1]) });
  throw new Error("the stand-in has no " + type);
}

type Bound = { type: string; f: () => void; at: number; on: Script };
class Script {
  enabled = true;
  private o: FakeObject;
  static getTypeName() { return { of: this }; }
  constructor(o?: FakeObject) { this.o = o ?? new FakeObject("Script"); if (!o) roots.push(this.o); }
  getSceneObject() { return this.o; }
  createEvent(type: string) {
    const b: Bound = { type, f: () => {}, at: Infinity, on: this };
    bound.push(b);
    return { bind(f: () => void) { b.f = f; }, reset(s: number) { b.at = studio.t + s; } };
  }
}

/** What a kit's event gives a script. */
export class FakeEvent { private fs: ((e: any) => void)[] = []; add = (f: (e: any) => void) => { this.fs.push(f); return () => { this.fs = this.fs.filter((g) => g !== f); }; }; fire(e?: any) { for (const f of this.fs.slice()) f(e); } }
/** The interaction kit's Interactable: a hand can hover over it and pinch it. */
export class Interactable extends Script {
  targetingMode = 3; onHoverEnter = new FakeEvent(); onHoverExit = new FakeEvent(); onTriggerStart = new FakeEvent();
}
/** The kit's hands: which of them the glasses can see just now. */
export const hands = { left: false, right: false };
export const HandInputData = { getInstance: () => ({ getHand: (which: "left" | "right") => ({ isTracked: () => hands[which] }) }) };
let bound: Bound[] = [];
export let roots: FakeObject[] = [];
const store: { [k: string]: string } = {};
export const studio = {
  t: 0, log: [] as string[], store,
  played: [] as { track: any; at: V3; volume: number; t: number }[],
  /** A real table top at this height (cm from the eyes, so below them is negative), for World Query; null means the glasses can't find one. */
  surface: null as null | number,
  /** What the network answers; null means there is none. */
  answer: null as null | ((url: string, body: any) => { status: number; body: any }),
  /** A clean scene, with an empty store and the clock at nought. */
  reset() { bound = []; roots = []; for (const k of Object.keys(store)) delete store[k]; this.t = 0; this.log = []; this.played = []; this.answer = null; this.surface = null; FakeMaterial.made = 0; hands.left = hands.right = false; },
  fire(type: string) { for (const b of bound.slice()) if (b.type === type && b.on.enabled && b.on.getSceneObject().shown) b.f(); },
  /** One frame: timers first, then every script, as Lens Studio runs them. */
  frame(dt = 1 / 30) {
    this.t += dt;
    for (const b of bound.slice()) if (b.type === "DelayedCallbackEvent" && this.t >= b.at) { b.at = Infinity; b.f(); }
    this.fire("UpdateEvent"); this.fire("LateUpdateEvent");
  },
  run(seconds: number, dt = 1 / 30) { const end = this.t + seconds; while (this.t < end - 1e-9) this.frame(Math.min(dt, end - this.t)); },
  walk(f: (o: FakeObject) => void, from = roots) { for (const o of from.slice()) { f(o); this.walk(f, o.children); } },
};

const enumOf = (...names: string[]) => Object.fromEntries(names.map((n, i) => [n, i]));
(globalThis as any).global ??= globalThis;          // the scripts say global.scene; in Node, global is already there
Object.assign(globalThis, {
  vec2: V2, vec3: V3, vec4: V4, quat: Q, MeshBuilder: Builder, LayerSet: Layers, BaseScriptComponent: Script,
  BlendMode: enumOf("Disabled", "Normal", "Add", "Screen", "PremultipliedAlphaAuto"),
  MeshTopology: enumOf("Triangles", "TriangleStrip"), MeshIndexType: enumOf("None", "UInt16"),
  Shape: { createBoxShape: () => ({ size: V3.one() }) },
  component: () => {}, input: () => {}, allowUndefined: () => {},
  getTime: () => studio.t, print: (m: unknown) => { studio.log.push(String(m)); }, isNull: (o: any) => o === null || o === undefined || o.destroyed === true,
  requireAsset: (p: string) => ({ path: p }),
  scene: { createSceneObject(name: string) { const o = new FakeObject(name); roots.push(o); return o; } },
  persistentStorageSystem: { store: { getString: (k: string) => store[k] ?? "", putString: (k: string, v: string) => { store[k] = v; } } },
  Request: class { constructor(public url: string, public init: any) {} },
  HitTestSessionOptions: { create: () => ({ filter: false }) },
  require: (name: string) => {
    if (name === "LensStudio:WorldQueryModule") return { createHitTestSessionWithOptions: () => ({ start() {}, stop() {}, hitTest(a: V3, b: V3, then: (h: any) => void) {
      const k = studio.surface === null ? -1 : (studio.surface - a.y) / (b.y - a.y);
      then(k > 0 && k < 1 ? { position: V3.lerp(a, b, k), normal: V3.up() } : null);
    } }) };
    // The demo's person: not here, so the demo goes on without them, as it does when the download fails.
    if (/BitmojiCharacter$/.test(name)) return { BitmojiCharacter: class extends Script { download() { return Promise.reject(new Error("no person in Node")); } } };
    if (name !== "LensStudio:InternetModule") throw new Error("the stand-in has no " + name);
    return { fetch: async (r: any) => { const a = studio.answer?.(r.url, r.init.body ? JSON.parse(r.init.body) : null); if (!a) throw new Error("no network"); return { status: a.status, json: async () => a.body }; } };
  },
});
