// The table: its top (or a pool of night laid over the person's own), the light on it, and whatever stands on it. Lengths
// are centimetres, with the origin on the table's surface, in the middle; x is right and z is toward the person. The
// shaders are /play's, so a lamp here is the lamp there.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, Group, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, InterleavedBuffer,
  InterleavedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MirroredRepeatWrapping, NoColorSpace, OrthographicCamera,
  PlaneGeometry, RawShaderMaterial, Scene, Vector2, Vector3, Vector4, WebGLRenderTarget,
  type Camera, type IUniform, type Material, type ShaderMaterialParameters, type Texture, type WebGLRenderer,
} from "three";
import type { Side } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { hintLight, rocking, type Cue } from "../table/motion";
import { MAX_ITEMS, MAX_LIT } from "../table/shaders";
import { shape } from "../table/shapes";
import { between, toward } from "./ease";
import { modelOf, type Kind } from "./models";
import { BOARDS, FLAME, FLAMES_EACH, GLOW, hidden, MAP_PASS, MODEL, OWN, POOL, SHAPES, SHINE, TIMBER, TOP } from "./shaders";

/** Lamplight one flame gives, and the boards' reach (cm: x from, z from, width, depth): as on /play (table/scene.ts). */
const POWER = 62, REACH = [-72, -40, 144, 108];
/** How high a flame stands for its lamp's width (FLAME_Y in the shaders). */
const FLAME_UP = 0.52;
/** How big the small pictures of the table are that hold what's soft on it: a point every half centimetre for the light, and
 *  for what's laid on the person's own table; its shine. */
const LIGHT = [224, 160], PAINTED = [264, 192], SHONE = [360, 108];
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

interface Batch { mesh: Mesh<InstancedBufferGeometry>; place: InstancedBufferAttribute; state: InstancedBufferAttribute; move: InstancedBufferAttribute; n: number; /** What lights each of them; flames and glows light themselves. */ by: { near: InstancedBufferAttribute; rest: InstancedBufferAttribute } | null }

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
  /** The light on the table: one picture holds what's kept, and the other is drawn from it while something changes. */
  private maps: [WebGLRenderTarget, WebGLRenderTarget]; private kept: 0 | 1 = 0; private loose = false;
  /** How brightly each thing's flame shines in the kept one, and where everything stood and how far it had risen when the light was last drawn. */
  private had = new Float32Array(MAX_ITEMS * 2); private stood = NaN; private risen = NaN; private shone = NaN; private feet = false; private stale = false;
  private painted: WebGLRenderTarget | null = null; private paintedWith = new Float32Array(8);
  private wood: { paint: RawShaderMaterial; into: WebGLRenderTarget } | null = null;
  private shine: { into: WebGLRenderTarget; paint: RawShaderMaterial; eyes: [Vector3, Vector3] } | null = null;
  private batches = new Map<string, Batch>();
  private made: Batch[] = [];
  private flames: Batch; private steam: Batch; private glows: Batch;
  private clay: RawShaderMaterial; private light: RawShaderMaterial; private pool: RawShaderMaterial | null = null;
  /** Each lit lamp's strength without its breath, and whose it is. */
  private steady = new Float32Array(MAX_LIT); private whose = new Int16Array(MAX_LIT);
  private near = new Int16Array(FLAMES_EACH); private strong = new Float32Array(FLAMES_EACH);
  private inverse = new Matrix4(); private eye = new Vector3(); private look = new Vector3();
  private quad: { scene: Scene; mesh: Mesh; camera: OrthographicCamera };
  /** How the things themselves are drawn. */
  private solid: ShaderMaterialParameters = {};

  /** `own`: their own table, seen through the headset. `adds`: through clear lenses, which can only add light to it. */
  constructor(private renderer: WebGLRenderer, private own: boolean, private calm: boolean, adds = false) {
    // There things fade in over the light on the table, so they have to be drawn after it and laid over it.
    if (adds) this.solid = { transparent: true, premultipliedAlpha: true };
    this.maps = [this.small(LIGHT), this.small(LIGHT)];
    this.u = {
      uVP: { value: new Matrix4() }, uEye: { value: new Vector3() }, uRight: { value: new Vector3(1, 0, 0) }, uUp: { value: new Vector3(0, 1, 0) },
      uN: { value: 0 }, uLamp: { value: Array.from({ length: MAX_LIT }, () => new Vector4()) }, uM: { value: 0 }, uItem: { value: Array.from({ length: MAX_ITEMS }, () => new Vector4()) },
      uMap: { value: this.maps[0].texture }, uWood: { value: null }, uArea: { value: new Vector4(...REACH) }, uReach: { value: new Vector2(66, 48) },
      uMoon: { value: 0 }, uDay: { value: 0 }, uGlow: { value: 0 }, uClear: { value: 0 }, uPool: { value: new Vector4() }, uBeam: { value: new Vector3() }, uCut: { value: 0 }, uT: { value: 0 }, uAdds: { value: adds ? 1 : 0 }, uWhich: { value: 0 },
    };
    const g = new BufferGeometry();
    g.setAttribute("p", new BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    this.quad = { scene: new Scene(), mesh: new Mesh(this.keep(g)), camera: new OrthographicCamera() };
    this.quad.mesh.frustumCulled = false;
    this.quad.scene.add(this.quad.mesh);
    this.light = this.paint("light on the table", MAP_PASS, {}, { uN: { value: 0 }, uLamp: { value: Array.from({ length: MAX_LIT }, () => new Vector4()) }, uKept: { value: null }, uStill: { value: 0 }, uFeet: { value: 1 } });
    this.clay = this.paint("shapes", own ? SHAPES : hidden(SHAPES), this.solid);
    this.top();
    const see: ShaderMaterialParameters = { transparent: true, premultipliedAlpha: true, depthWrite: false };
    this.flames = this.card(this.paint("flames", FLAME, see, { uKind: { value: 0 } }), 6);
    this.steam = this.card(this.paint("steam", FLAME, see, { uKind: { value: 1 } }), 6);
    this.glows = this.card(this.paint("glows", GLOW, { ...see, depthTest: false }), 7, true);
  }

  private keep<T extends { dispose: () => void }>(x: T): T { this.bin.push(x); return x; }
  /** A small picture for something soft. */
  private small([w, h]: number[]) { return this.keep(new WebGLRenderTarget(w, h, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })); }
  /** `name`: what it draws, for whoever counts (scripts/cost) or finds a shader's error. */
  private paint(name: string, [vertexShader, fragmentShader]: string[], more: ShaderMaterialParameters = {}, own: Record<string, IUniform> = {}) {
    return this.keep(new RawShaderMaterial({ name, glslVersion: GLSL3, vertexShader, fragmentShader, uniforms: { ...this.u, ...own }, ...more }));
  }
  /** Each eye sees the shine on wood and clay from where it is, which is what gives them depth. */
  private forEye = (_r: unknown, _s: unknown, camera: Camera, _g: unknown, material: Material) => {
    (this.u.uVP.value as Matrix4).multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.group.matrixWorld);
    (this.u.uEye.value as Vector3).setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.inverse);
    this.u.uWhich.value = camera === this.eyes[1] ? 1 : 0;
    (material as RawShaderMaterial).uniformsNeedUpdate = true;
  };
  /** The headset's own cameras, one for each eye. */
  private get eyes(): Camera[] { return (this.renderer.xr.getCamera() as { cameras?: Camera[] }).cameras ?? []; }
  /** Its points are already in the table's centimetres, so it's never moved, and never left out by three.js's own guess. */
  private add<G extends BufferGeometry>(geometry: G, material: Material, order: number): Mesh<G> {
    const m = new Mesh(this.keep(geometry), material);
    m.frustumCulled = false;
    m.renderOrder = order;
    m.onBeforeRender = this.forEye as typeof m.onBeforeRender;
    this.group.add(m);
    return m;
  }

  private laid: Mesh | null = null;

  private top() {
    const flat = (w: number, d: number, z = 0) => new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.02, z);
    if (this.own) {
      const r = this.u.uReach.value as Vector2;
      this.painted = this.small(PAINTED);
      this.pool = this.paint("own table, painted", POOL);
      this.u.uPainted = { value: this.painted.texture };
      this.laid = this.add(flat(r.x * 2, r.y * 2), this.paint("own table", OWN, { transparent: true, premultipliedAlpha: true, depthWrite: false }), 0);
      return;
    }
    const boards = this.keep(new WebGLRenderTarget(2048, 1536, { colorSpace: NoColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: MirroredRepeatWrapping, wrapT: MirroredRepeatWrapping, anisotropy: 8, depthBuffer: false }));
    this.wood = { paint: this.paint("boards", BOARDS), into: boards };
    this.pass(this.wood.paint, boards);
    this.u.uWood.value = boards.texture;
    const eyes: [Vector3, Vector3] = [new Vector3(), new Vector3()], into = this.small(SHONE);
    this.shine = { into, eyes, paint: this.paint("shine", SHINE, {}, { uEyes: { value: eyes } }) };
    this.u.uShine = { value: into.texture };
    // After what stands on it, so the wood under a thing isn't worked out to be covered.
    this.add(flat(EDGE.x * 2, EDGE.front - EDGE.back, (EDGE.front + EDGE.back) / 2), this.paint("table top", TOP), 5);
    const boxes = [new BoxGeometry(EDGE.x * 2, 3.4, EDGE.front - EDGE.back).translate(0, -1.72, (EDGE.front + EDGE.back) / 2)];
    for (const x of [-EDGE.x + 6, EDGE.x - 6]) for (const z of [EDGE.back + 6, EDGE.front - 6]) boxes.push(new BoxGeometry(5, -FLOOR - 3, 5).translate(x, (FLOOR - 3) / 2, z));
    this.add(joined(boxes), this.paint("edges and legs", TIMBER), 5);
  }

  private batch(g: InstancedBufferGeometry, material: Material, order: number, lit = false, room = MAX_ITEMS): Batch {
    const slot = (name: string) => { const a = new InstancedBufferAttribute(new Float32Array(room * 4), 4); a.setUsage(35048); g.setAttribute(name, a); return a; };
    const b = { place: slot("iPlace"), state: slot("iState"), move: slot("iMove"), by: lit ? { near: slot("iNear"), rest: slot("iRest") } : null, n: 0, mesh: this.add(g, material, order) };
    b.mesh.visible = false;
    return b;
  }
  /** A card that faces the eyes. `round`: with its corners cut off, for something that's gone before it gets there. */
  private card(material: Material, order: number, round = false): Batch {
    const g = new InstancedBufferGeometry(), far = 1 / Math.cos(Math.PI / 8), eight = Array.from({ length: 8 }, (_, i) => ((i + 0.5) * Math.PI) / 4).flatMap((a) => [far * Math.cos(a), far * Math.sin(a)]);
    g.setAttribute("p", new BufferAttribute(new Float32Array(round ? eight : [-1, -1, 1, -1, -1, 1, 1, 1]), 2));
    g.setIndex(round ? [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7] : [0, 1, 2, 2, 1, 3]);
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
      if (!paint) this.skins.set(theme, (paint = this.paint("models", this.own ? MODEL : hidden(MODEL), { side: DoubleSide, ...this.solid }, { uBase: { value: model.base }, uRelief: { value: model.relief }, uRough: { value: model.rough }, uWide: { value: model.wide }, uWhat: { value: WHAT[theme] } })));
      return this.made_(key, this.batch(g, paint, 1, true));
    }
    if (theme === "mat") return null;
    const s = shape(theme, gap), g = new InstancedBufferGeometry(), v = new InterleavedBuffer(s.data, 8);
    g.setAttribute("aPos", new InterleavedBufferAttribute(v, 3, 0));
    g.setAttribute("aNor", new InterleavedBufferAttribute(v, 3, 3));
    g.setAttribute("aMat", new InterleavedBufferAttribute(v, 2, 6));
    g.setIndex(new BufferAttribute(s.index, 1));
    return this.made_(key, this.batch(g, this.clay, 1, true));
  }
  private made_(key: string, b: Batch) { this.batches.set(key, b); this.made.push(b); return b; }

  private cold: Texture[] = []; private warm = new Set<Kind>();
  /** Hands the graphics chip the models' pictures one a frame, as soon as they've arrived. All eighteen in the frame where the
   *  first five things rise would stop the headset's picture just then. */
  private warmUp() {
    for (const k of Object.keys(WHAT) as Kind[]) {
      const m = this.warm.has(k) ? null : modelOf(k);
      if (!m) continue;
      this.warm.add(k);
      this.cold.push(m.base, m.relief, m.rough);
      const b = this.kind(k, null, false);
      if (b && this.warm.size === 1) this.renderer.compile(b.mesh, this.quad.camera, this.quad.scene);      // they all share one program
    }
    const next = this.cold.shift();
    if (next) this.renderer.initTexture(next);
  }

  /** What one part of a sitting has on the table from now on. Each part looks after its own, so the last ones can sink away
   *  while the next ones rise. The far ones come first, so flames lie over each other the right way round. */
  stand(by: string, things: Thing[]) {
    if (things.length) this.owners.set(by, things); else this.owners.delete(by);
    this.things = [...this.owners.values()].flat().sort((a, b) => a.z - b.z);
    this.kinds = this.things.map((t) => this.kind(t.theme, t.gap, t.among));
    this.stood = NaN;
  }
  /** Changes the light, over a moment. */
  dress(m: Mood) { this.to = m; }
  /** The graphics were taken away and are back: what's painted once, or kept, has to be painted again. */
  again() {
    if (this.wood) this.pass(this.wood.paint, this.wood.into);
    this.had.fill(0);
    this.stood = this.risen = this.shone = NaN;
    this.loose = false;
    this.paintedWith.fill(NaN);
  }

  private pass(material: RawShaderMaterial, into: WebGLRenderTarget) {
    const { renderer } = this, was = renderer.getRenderTarget(), xr = renderer.xr.enabled;
    material.depthTest = material.depthWrite = false;
    material.uniformsNeedUpdate = true;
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
    if (b.by) this.litBy(b, b.by, i, t);
  }
  /** What lights a thing: its own flame and the strongest of the others one by one, and all the rest as one soft light. Each
   *  of those gives a surface that faces it all it has and one that's turned away nothing, and a smooth curve comes close
   *  enough to that (0.09 + x / 2 + 0.47 x², x being how far it faces it): added up over the lamps it's six numbers, however
   *  many there are. So a point of the picture costs the same with four lamps lit as with twenty. */
  private litBy(b: Batch, { near, rest }: NonNullable<Batch["by"]>, i: number, it: Thing) {
    const lamps = this.u.uLamp.value as Vector4[], n = this.u.uN.value as number, { near: best, strong, steady } = this, y = it.lift + it.size * 0.2;
    let own = -1, x1 = 0, z1 = 0, up = 0, x2 = 0, z2 = 0, xz = 0;
    best.fill(-1);
    strong.fill(0);
    for (let j = 0; j < n; j++) {
      const l = lamps[j], dx = l.x - it.x, dz = l.y - it.z, dy = FLAME_UP * l.w - y, flat = dx * dx + dz * dz;
      if (flat < 0.5) { own = j; continue; }
      // By their steady strength: two that breathe in turn mustn't change places.
      let who = j, w = steady[j] / (flat + dy * dy);
      for (let k = 0; k < FLAMES_EACH; k++) if (w > strong[k]) { const a = best[k], v = strong[k]; best[k] = who; strong[k] = w; who = a; w = v; if (who < 0) break; }
    }
    if (own >= 0 && it.theme === "lamps") { best.copyWithin(1, 0); best[0] = own; }
    if (n > FLAMES_EACH) for (let j = 0; j < n; j++) {
      if (j === own || best.includes(j)) continue;
      const l = lamps[j], dx = l.x - it.x, dz = l.y - it.z, dy = FLAME_UP * l.w - y, dd = dx * dx + dz * dz + dy * dy, d = Math.sqrt(dd), w = l.z / dd, a = dx / d, c = dz / d;
      const nearer = (it.size * 0.4) / d, lean = w * (0.5 + 0.75 * nearer), spread = w * (0.47 + nearer);       // the side that faces a lamp is also the nearer one
      x1 += lean * a;
      z1 += lean * c;
      up += (w * Math.max(0, dy)) / d;
      x2 += spread * a * a + 0.094 * w;
      z2 += spread * c * c + 0.094 * w;
      xz += 2 * spread * a * c;
    }
    near.setXYZW(i, best[0], best[1], best[2], xz);
    rest.setXYZW(i, x1, z1, x2, z2);
    b.place.setW(i, up);
  }

  /** The lamplight and the shadows on the table from above, worked out again only where something changed. `stood`: where
   *  everything stands; `risen`: how far each has risen or sunk. */
  private lamplight(n: number, stood: number, risen: number) {
    const { had, steady, whose, light: { uniforms: v } } = this, lamps = this.u.uLamp.value as Vector4[], to = v.uLamp.value as Vector4[];
    let shone = 17, share = -1, together = true;
    for (let j = 0; j < n; j++) shone = (Math.imul(shone, 31) + whose[j] * 101 + Math.round((steady[j] / POWER) * 40)) | 0;
    const moves = risen !== this.risen, afresh = stood !== this.stood || (this.stale && !moves);
    if (!afresh && !moves && shone === this.shone) {
      if (this.loose) { this.kept ^= 1; this.loose = this.feet = false; had.fill(0); for (let j = 0; j < n; j++) had[whose[j]] = steady[j]; }      // it has settled: keep it like this
      return;
    }
    if (afresh) had.fill(0);
    this.stale = !afresh && moves && n > 0;                                                 // the shadows of what rises or sinks wait until it's there
    this.feet ||= afresh || moves;
    // Lamps that all fade together only need the whole of it fainter.
    const now = this.levels.fill(0);
    for (let j = 0; j < n; j++) now[whose[j]] = steady[j];
    for (let i = 0; i < had.length; i++) if (had[i] > 0) { const k = now[i] / had[i]; if (share < 0) share = k; else if (Math.abs(k - share) > 0.004) together = false; }
    const still = share < 0 ? 0 : together ? share : 1;
    let k = 0;
    for (let i = 0; i < had.length && k < MAX_LIT; i++) {
      const more = now[i] - had[i] * still;
      if (Math.abs(more) > 0.01) { const it = this.things[i]; to[k++].set(it.x, it.z, more, it.size); }
    }
    v.uN.value = k;
    v.uStill.value = still;
    v.uFeet.value = this.feet ? 1 : 0;
    v.uKept.value = this.maps[this.kept].texture;
    const into = this.maps[this.kept ^ 1];
    this.pass(this.light, into);
    this.u.uMap.value = into.texture;
    this.loose = true;
    this.stood = stood;
    this.risen = risen;
    this.shone = shone;
    this.paintedWith.fill(NaN);
  }
  private levels = new Float32Array(MAX_ITEMS * 2);

  /** Paints what's laid on the person's own table: only when something in it has changed. */
  private lay() {
    const { painted, pool, laid, paintedWith: was } = this;
    if (!painted || !pool || !laid) return;
    const p = this.u.uPool.value as Vector4, b = this.u.uBeam.value as Vector3, now = [p.x, p.y, p.z, p.w, b.x, b.x ? b.y : 0, b.z];
    laid.visible = p.w > 0.002 || b.x > 0 || this.u.uM.value > 0;
    if (!laid.visible || now.every((x, i) => Math.abs(x - was[i]) < 1e-3)) return;
    was.set(now);
    this.pass(pool, painted);
  }

  /** Once a frame. `head`: where the eyes are, in the headset's space. */
  update(t: number, dt: number, head: Vector3) {
    const { u, group, mood, to } = this, ease = this.calm ? 1 : 1 - Math.exp(-dt * 9);
    this.warmUp();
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

    // The flames first: they light whatever stands there.
    const lamps = u.uLamp.value as Vector4[], spots = u.uItem.value as Vector4[], breath = (i: number) => (this.calm ? 1 : 1 + 0.03 * Math.sin(t * 1.3 + i * 2.4));   // slow and shallow, nowhere near three changes a second
    let n = 0, m = 0, total = 0, stood = 17, risen = 17;
    for (let i = 0; i < this.things.length; i++) {
      const it = this.things[i], { seen } = it;
      if (seen <= 0.004) continue;
      const up_ = Math.min(1, Math.max(0, 1 + it.lift / 2));
      if (m < MAX_ITEMS && it.theme !== "mat") {
        // The higher it's lifted, the fainter its shadow; once it's under the table it has none.
        const dark = seen * (it.lift > 0 ? 1 / (1 + it.lift * 0.3) : up_);
        spots[m++].set(it.x, it.z, it.size, dark);
        stood = (Math.imul(stood, 31) + Math.round(it.x * 16) + Math.round(it.z * 16) * 4099) | 0;
        risen = (Math.imul(risen, 31) + Math.round(dark * 40)) | 0;
      }
      const bright = it.lit * seen * up_;
      if (it.theme === "lamps" && bright > 0.01 && n < MAX_LIT) {
        const p = POWER * bright * breath(i);
        this.steady[n] = (POWER * Math.round(bright * 40)) / 40;
        this.whose[n] = i;
        lamps[n++].set(it.x, it.z, p, it.size);
        total += p;
      }
    }
    u.uN.value = n;
    u.uM.value = m;
    u.uGlow.value = 0.62 + Math.min(1.3, (total / POWER) * 0.15);
    u.uT.value = this.calm ? 1.7 : t;

    for (let i = 0; i < this.made.length; i++) this.made[i].n = 0;
    this.flames.n = this.steam.n = this.glows.n = 0;
    for (let i = 0; i < this.things.length; i++) {
      const it = this.things[i];
      if (it.seen <= 0.004) continue;
      const shape = (this.kinds[i] ??= this.kind(it.theme, it.gap, it.among));               // the felt mats have no other shape than their model, which can arrive while they're out
      if (shape) this.put(shape, it, this.calm ? 0 : rocking(t - it.rocked));
      if (it.lit * it.seen < 0.02) continue;
      if (it.theme === "lamps") { this.put(this.flames, it, 0); this.put(this.glows, it, 0); } else if (it.theme === "cups") this.put(this.steam, it, 0);
    }
    const { beam, reach } = hintLight(this.cue, t - this.cueAt, this.beam, this.calm);
    (u.uBeam.value as Vector3).set(beam, reach, this.side === "R" ? -1 : 1);
    for (let i = 0; i < this.made.length; i++) this.send(this.made[i]);
    this.send(this.flames);
    this.send(this.steam);
    this.send(this.glows);
    this.lamplight(n, stood, risen);
    this.lay();
    if (this.shine) {
      const { eyes: [left, right], into, paint } = this.shine, cams = this.eyes;
      left.copy(cams[0]?.position ?? head).applyMatrix4(this.inverse);
      right.copy(cams[1]?.position ?? cams[0]?.position ?? head).applyMatrix4(this.inverse);
      this.pass(paint, into);
    }
  }
  private send(b: Batch) {
    b.mesh.visible = b.n > 0;
    b.mesh.geometry.instanceCount = b.n;
    if (!b.n) return;
    b.place.needsUpdate = b.state.needsUpdate = b.move.needsUpdate = true;
    if (b.by) b.by.near.needsUpdate = b.by.rest.needsUpdate = true;
  }

  /** The models stay with the page for the next sitting. What this one gave the graphics chip of them doesn't: each picture that
   *  isn't let go keeps the whole renderer it was drawn with. */
  dispose() {
    for (const x of this.bin) x.dispose();
    for (const k of this.warm) { const m = modelOf(k); for (const t of m ? [m.base, m.relief, m.rough] : []) t.dispose(); }
  }
}
