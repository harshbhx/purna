// The table: its top (or a pool of night laid over the person's own), the light on it, and whatever stands on it. Lengths
// are centimetres, with the origin on the table's surface, in the middle; x is right and z is toward the person. The
// shaders are /play's, so a lamp here is the lamp there.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, Group, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, InterleavedBuffer,
  InterleavedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MirroredRepeatWrapping, NoColorSpace, OrthographicCamera,
  PlaneGeometry, RawShaderMaterial, Scene, Vector2, Vector3, Vector4, WebGLRenderTarget,
  type Camera, type IUniform, type Material, type ShaderMaterialParameters, type WebGLRenderer,
} from "three";
import type { Side } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { hintLight, rocking, type Cue } from "../table/motion";
import { MAX_ITEMS, MAX_LIT } from "../table/shaders";
import { shape } from "../table/shapes";
import { between, toward } from "./ease";
import { modelOf, type Kind } from "./models";
import { BOARDS, FLAME, GLOW, MAP_PASS, MODEL, OWN, SHAPES, TIMBER, TOP } from "./shaders";

/** Lamplight one flame gives, and the boards' reach (cm: x from, z from, width, depth): as on /play (table/scene.ts). */
const POWER = 62, REACH = [-72, -40, 144, 108];
/** The table in the evening room (cm from its middle), and the floor below it. */
const EDGE = { x: 72, back: -40, front: 41 }, FLOOR = -75;

/** Something standing on the table. The screens own these and change them; the table draws whatever they say. */
export interface Thing {
  theme: Kind;
  /** Which side a piece is missing from; null when it's whole. */
  gap: Side | null;
  x: number; z: number; size: number;
  /** How far it's raised (cm; below zero it's sinking into the table), and how far it's turned (radians). */
  lift: number; turn: number;
  /** How lit it is: 0 dark, 1 found, a little over 1 while a lamp catches. */
  lit: number;
  /** When it was touched and found broken (seconds), for its small rock. */
  rocked: number;
  over: boolean;
  seen: number;
  /** It stands among broken ones: being told apart matters more than being beautiful (models.ts). */
  among: boolean;
}
export const thing = (theme: Kind, gap: Side | null, x: number, z: number, size: number): Thing => ({ theme, gap, x, z, size, lift: 0, turn: 0, lit: 0, rocked: -9, over: false, seen: 1, among: false });

/** The light things stand in: daylight, moonlight, how clearly clay shows, and the pool of night on the person's own table. */
export interface Mood { day: number; moon: number; clear: number; pool: readonly [wide: number, deep: number, soft: number, dark: number] }

/** How the shader tells the models apart (uWhat). */
const WHAT: Record<Kind, number> = { lamps: 0, flowers: 1, cups: 2, apples: 3, biscuits: 4, mat: 5 };

interface Batch { mesh: Mesh<InstancedBufferGeometry>; place: InstancedBufferAttribute; state: InstancedBufferAttribute; move: InstancedBufferAttribute; n: number }

/** A few boxes as one shape, so they're one draw. */
function joined(boxes: BoxGeometry[]): BufferGeometry {
  const g = new BufferGeometry(), all = (name: "position" | "normal") => new BufferAttribute(new Float32Array(boxes.flatMap((b) => [...b.getAttribute(name).array])), 3);
  g.setAttribute("position", all("position"));
  g.setAttribute("normal", all("normal"));
  g.setIndex(boxes.flatMap((b, i) => [...b.getIndex()!.array].map((v) => v + i * 24)));
  for (const b of boxes) b.dispose();
  return g;
}

export class Table {
  readonly group = new Group();
  readonly mood: Mood = { day: 0, moon: 0, clear: 0, pool: [35, 22.5, 17, 0] };
  /** The hint: what kind, when it began, and the steady level the engine gives it. */
  cue: Cue = "none"; cueAt = 0; beam = 0; side: Side = "L";
  private things: Thing[] = [];
  private owners = new Map<string, Thing[]>();
  private kinds: (Batch | null)[] = [];          // the shape of each of them, in the same order
  private skins = new Map<Kind, RawShaderMaterial>();
  private to: Mood = { ...this.mood };
  private bin: { dispose: () => void }[] = [];
  private u: Record<string, IUniform>;
  private map: WebGLRenderTarget;
  private batches = new Map<string, Batch>();
  private made: Batch[] = [];
  private flames: Batch; private steam: Batch; private glows: Batch;
  private clay: RawShaderMaterial; private light: RawShaderMaterial;
  private inverse = new Matrix4(); private eye = new Vector3(); private look = new Vector3();
  private drawn = NaN;
  private quad: { scene: Scene; mesh: Mesh; camera: OrthographicCamera };
  /** How the things themselves are drawn. */
  private solid: ShaderMaterialParameters = {};

  /** `own`: their own table, seen through the headset. `adds`: through clear lenses, which can only add light to it. */
  constructor(private renderer: WebGLRenderer, private own: boolean, private calm: boolean, adds = false) {
    // There things fade in over the light on the table, so they have to be drawn after it and laid over it.
    if (adds) this.solid = { transparent: true, premultipliedAlpha: true };
    this.map = this.keep(new WebGLRenderTarget(224, 160, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }));
    this.u = {
      uVP: { value: new Matrix4() }, uEye: { value: new Vector3() }, uRight: { value: new Vector3(1, 0, 0) }, uUp: { value: new Vector3(0, 1, 0) },
      uN: { value: 0 }, uLamp: { value: Array.from({ length: MAX_LIT }, () => new Vector4()) }, uM: { value: 0 }, uItem: { value: Array.from({ length: MAX_ITEMS }, () => new Vector4()) },
      uMap: { value: this.map.texture }, uWood: { value: null }, uArea: { value: new Vector4(...REACH) }, uReach: { value: new Vector2(66, 48) },
      uMoon: { value: 0 }, uDay: { value: 0 }, uGlow: { value: 0 }, uClear: { value: 0 }, uPool: { value: new Vector4() }, uBeam: { value: new Vector3() }, uCut: { value: 0 }, uT: { value: 0 }, uAdds: { value: adds ? 1 : 0 },
    };
    const g = new BufferGeometry();
    g.setAttribute("p", new BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    this.quad = { scene: new Scene(), mesh: new Mesh(this.keep(g)), camera: new OrthographicCamera() };
    this.quad.mesh.frustumCulled = false;
    this.quad.scene.add(this.quad.mesh);
    this.light = this.paint(MAP_PASS);
    this.clay = this.paint(SHAPES, this.solid);
    this.top();
    const see: ShaderMaterialParameters = { transparent: true, premultipliedAlpha: true, depthWrite: false };
    this.flames = this.card(this.paint(FLAME, see, { uKind: { value: 0 } }), 6);
    this.steam = this.card(this.paint(FLAME, see, { uKind: { value: 1 } }), 6);
    this.glows = this.card(this.paint(GLOW, { ...see, depthTest: false }), 7);
  }

  private keep<T extends { dispose: () => void }>(x: T): T { this.bin.push(x); return x; }
  private paint([vertexShader, fragmentShader]: string[], more: ShaderMaterialParameters = {}, own: Record<string, IUniform> = {}) {
    return this.keep(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, uniforms: { ...this.u, ...own }, ...more }));
  }
  /** Each eye sees the shine on wood and clay from where it is, which is what gives them depth. */
  private forEye = (_r: unknown, _s: unknown, camera: Camera, _g: unknown, material: Material) => {
    (this.u.uVP.value as Matrix4).multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.group.matrixWorld);
    (this.u.uEye.value as Vector3).setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.inverse);
    (material as RawShaderMaterial).uniformsNeedUpdate = true;
  };
  /** Its points are already in the table's centimetres, so it's never moved, and never left out by three.js's own guess. */
  private add<G extends BufferGeometry>(geometry: G, material: Material, order: number): Mesh<G> {
    const m = new Mesh(this.keep(geometry), material);
    m.frustumCulled = false;
    m.renderOrder = order;
    m.onBeforeRender = this.forEye as typeof m.onBeforeRender;
    this.group.add(m);
    return m;
  }

  private top() {
    const flat = (w: number, d: number, z = 0) => new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.02, z);
    if (this.own) {
      const r = this.u.uReach.value as Vector2;
      this.add(flat(r.x * 2, r.y * 2), this.paint(OWN, { transparent: true, premultipliedAlpha: true, depthWrite: false }), 0);
      return;
    }
    const boards = this.keep(new WebGLRenderTarget(2048, 1536, { colorSpace: NoColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: MirroredRepeatWrapping, wrapT: MirroredRepeatWrapping, anisotropy: 8, depthBuffer: false }));
    this.pass(this.paint(BOARDS), boards);
    this.u.uWood.value = boards.texture;
    this.add(flat(EDGE.x * 2, EDGE.front - EDGE.back, (EDGE.front + EDGE.back) / 2), this.paint(TOP), 0);
    const boxes = [new BoxGeometry(EDGE.x * 2, 3.4, EDGE.front - EDGE.back).translate(0, -1.72, (EDGE.front + EDGE.back) / 2)];
    for (const x of [-EDGE.x + 6, EDGE.x - 6]) for (const z of [EDGE.back + 6, EDGE.front - 6]) boxes.push(new BoxGeometry(5, -FLOOR - 3, 5).translate(x, (FLOOR - 3) / 2, z));
    this.add(joined(boxes), this.paint(TIMBER), 0);
  }

  private batch(g: InstancedBufferGeometry, material: Material, order: number, room = MAX_ITEMS): Batch {
    const slot = (name: string) => { const a = new InstancedBufferAttribute(new Float32Array(room * 4), 4); a.setUsage(35048); g.setAttribute(name, a); return a; };
    const b = { place: slot("iPlace"), state: slot("iState"), move: slot("iMove"), n: 0, mesh: this.add(g, material, order) };
    b.mesh.visible = false;
    return b;
  }
  private card(material: Material, order: number): Batch {
    const g = new InstancedBufferGeometry();
    g.setAttribute("p", new BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    return this.batch(g, material, order);
  }
  /** One kind of thing, whole or with a piece out of one side: its model, or the shape made in code while there's none. Made
   *  when it's first needed. */
  private kind(theme: Kind, gap: Side | null, among: boolean): Batch | null {
    const model = modelOf(theme, among), key = `${theme}${gap ?? ""}${model ? "+" : ""}`, had = this.batches.get(key);
    if (had) return had;
    if (model) {
      const from = model.shapes[gap ?? ""], g = new InstancedBufferGeometry();
      for (const a of ["position", "normal", "uv"]) g.setAttribute(a, from.getAttribute(a));
      g.setIndex(from.getIndex());
      let paint = this.skins.get(theme);
      if (!paint) this.skins.set(theme, (paint = this.paint(MODEL, { side: DoubleSide, ...this.solid }, { uBase: { value: model.base }, uRelief: { value: model.relief }, uRough: { value: model.rough }, uWide: { value: model.wide }, uWhat: { value: WHAT[theme] } })));
      return this.made_(key, this.batch(g, paint, 1));
    }
    if (theme === "mat") return null;
    const s = shape(theme, gap), g = new InstancedBufferGeometry(), v = new InterleavedBuffer(s.data, 8);
    g.setAttribute("aPos", new InterleavedBufferAttribute(v, 3, 0));
    g.setAttribute("aNor", new InterleavedBufferAttribute(v, 3, 3));
    g.setAttribute("aMat", new InterleavedBufferAttribute(v, 2, 6));
    g.setIndex(new BufferAttribute(s.index, 1));
    return this.made_(key, this.batch(g, this.clay, 1));
  }
  private made_(key: string, b: Batch) { this.batches.set(key, b); this.made.push(b); return b; }

  /** What one part of a sitting has on the table from now on. Each part looks after its own, so the last ones can sink away
   *  while the next ones rise. The far ones come first, so flames lie over each other the right way round. */
  stand(by: string, things: Thing[]) {
    if (things.length) this.owners.set(by, things); else this.owners.delete(by);
    this.things = [...this.owners.values()].flat().sort((a, b) => a.z - b.z);
    this.kinds = this.things.map((t) => this.kind(t.theme, t.gap, t.among));
    this.drawn = NaN;
  }
  /** Changes the light, over a moment. */
  dress(m: Mood) { this.to = m; }

  private pass(material: RawShaderMaterial, into: WebGLRenderTarget) {
    const { renderer } = this, was = renderer.getRenderTarget(), xr = renderer.xr.enabled;
    material.depthTest = material.depthWrite = false;
    this.quad.mesh.material = material;
    renderer.xr.enabled = false;
    renderer.setRenderTarget(into);
    renderer.render(this.quad.scene, this.quad.camera);
    renderer.setRenderTarget(was);
    renderer.xr.enabled = xr;
  }

  private put(b: Batch, t: Thing, lean: number) {
    const i = b.n++;
    b.place.setXYZW(i, t.x, t.z, t.size, 0);
    b.state.setXYZW(i, t.lit, t.seen, lean, t.over ? 1 : 0);
    b.move.setXYZW(i, t.lift, t.turn, 0, 0);
  }

  /** Once a frame. `head`: where the eyes are, in the headset's space. */
  update(t: number, dt: number, head: Vector3) {
    const { u, group, mood, to } = this, ease = this.calm ? 1 : 1 - Math.exp(-dt * 9);
    group.updateWorldMatrix(true, false);
    this.inverse.copy(group.matrixWorld).invert();
    this.eye.copy(head).applyMatrix4(this.inverse);
    this.look.copy(this.eye).negate().normalize();
    const right = u.uRight.value as Vector3, up = u.uUp.value as Vector3;
    if (Math.hypot(this.look.x, this.look.z) > 0.05) right.crossVectors(this.look, up.set(0, 1, 0)).normalize();
    up.crossVectors(right, this.look);

    mood.day = between(mood.day, to.day, ease);
    mood.moon = between(mood.moon, to.moon, ease);
    mood.clear = between(mood.clear, to.clear, ease);
    const pool = u.uPool.value as Vector4;
    pool.set(between(pool.x, to.pool[0], ease), between(pool.y, to.pool[1], ease), between(pool.z, to.pool[2], ease), between(pool.w, to.pool[3], ease));
    u.uDay.value = mood.day;
    u.uMoon.value = mood.moon;
    u.uClear.value = mood.clear;

    for (let i = 0; i < this.made.length; i++) this.made[i].n = 0;
    this.flames.n = this.steam.n = this.glows.n = 0;
    const lamps = u.uLamp.value as Vector4[], spots = u.uItem.value as Vector4[];
    let n = 0, m = 0, total = 0, key = 17;
    for (let i = 0; i < this.things.length; i++) {
      const it = this.things[i], seen = it.seen;
      if (seen <= 0.004) continue;
      const lean = this.calm ? 0 : rocking(t - it.rocked), up_ = Math.min(1, Math.max(0, 1 + it.lift / 2));
      const shape = (this.kinds[i] ??= this.kind(it.theme, it.gap, it.among));        // the felt mats have no other shape than their model, which can arrive while they're out
      if (shape) this.put(shape, it, lean);
      if (it.theme === "lamps") { this.put(this.flames, it, 0); this.put(this.glows, it, 0); } else if (it.theme === "cups") this.put(this.steam, it, 0);
      // The higher it's lifted, the fainter its shadow; once it's under the table it has none.
      if (m < MAX_ITEMS && it.theme !== "mat") spots[m++].set(it.x, it.z, it.size, seen * (it.lift > 0 ? 1 / (1 + it.lift * 0.3) : up_));
      if (it.theme === "lamps" && it.lit * seen * up_ > 0.01 && n < MAX_LIT) {
        // A slow, shallow breath, nowhere near three changes a second.
        const p = POWER * it.lit * seen * up_ * (this.calm ? 1 : 1 + 0.03 * Math.sin(t * 1.3 + i * 2.4));
        lamps[n++].set(it.x, it.z, p, it.size);
        total += p;
      }
      key = (Math.imul(key, 31) + Math.round(it.lit * 40) + Math.round(seen * 20) * 101 + Math.round(it.lift * 4) * 4099) | 0;
    }
    u.uN.value = n;
    u.uM.value = m;
    u.uGlow.value = 0.62 + Math.min(1.3, (total / POWER) * 0.15);
    u.uT.value = this.calm ? 1.7 : t;
    const { beam, reach } = hintLight(this.cue, t - this.cueAt, this.beam, this.calm);
    (u.uBeam.value as Vector3).set(beam, reach, this.side === "R" ? -1 : 1);
    for (let i = 0; i < this.made.length; i++) this.send(this.made[i]);
    this.send(this.flames);
    this.send(this.steam);
    this.send(this.glows);
    // Lamplight and shadows on the table from above, worked out again only when something changed.
    if (key !== this.drawn) { this.drawn = key; this.pass(this.light, this.map); }
  }
  private send(b: Batch) {
    b.mesh.visible = b.n > 0;
    b.mesh.geometry.instanceCount = b.n;
    if (b.n) b.place.needsUpdate = b.state.needsUpdate = b.move.needsUpdate = true;
  }

  dispose() { for (const x of this.bin) x.dispose(); }
}
