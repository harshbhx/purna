// A headset that isn't there: enough of WebXR and of three.js's renderer for a whole sitting (components/purna/xr) to run
// here, screen after screen, with chip.ts counting what each picture would cost. Time stands still between steps, so a
// sitting takes seconds. Whoever uses it puts Renderer in the place of three.js's own (web-test/cost.test.ts and
// web-test/xr-sitting.test.ts do).
import { Euler, Group, PerspectiveCamera, Quaternion, Vector3, type Object3D, type Camera, type InstancedBufferGeometry, type Mesh, type RawShaderMaterial, type Scene, type WebGLRenderTarget } from "three";
import { count, eyeOf, fill, type Draw, type Pass, type Picture } from "./chip";

export interface View { left: number; right: number; up: number; down: number }
export interface Kind { picture: Picture; view: View; blend?: "additive" | "alpha-blend" | "opaque"; oneEye?: boolean; /** How far down the head looks (degrees). */ down?: number; /** What it finds where they look, in each picture; without it, it can't search. */ finds?: () => unknown[];
  /** A phone in the hand: the page lies over its camera's picture. */ held?: boolean; /** Whether it doesn't know where it is just now: then its pictures come without a place for the eyes. */ blind?: () => boolean }

let kind: Kind = { picture: { width: 1440, height: 1584 }, view: { left: 48, right: 48, up: 48, down: 48 } }, clock = 1000, screen: Renderer | null = null;
/** Between the eyes, half of it (metres). */
const APART = 0.0315;

/** Puts a new headset on: what it's like, before a sitting starts. */
export function wear(k: Kind) { kind = k; screen = null; }
/** The page's own clock, in milliseconds. */
export const time = () => clock;

const listeners = () => { const all = new Map<string, Set<(e: unknown) => void>>(); return { addEventListener: (t: string, f: (e: unknown) => void) => { let s = all.get(t); if (!s) all.set(t, (s = new Set())); s.add(f); }, removeEventListener: (t: string, f: (e: unknown) => void) => { all.get(t)?.delete(f); }, say: (t: string, more: object = {}) => { for (const f of [...(all.get(t) ?? [])]) f({ type: t, ...more }); }, dispatchEvent: (e: { type: string }) => { for (const f of [...(all.get(e.type) ?? [])]) f(e); return true; } }; };
/** The session that's open, for whoever wants something to go wrong with it. */
export interface Session { visibilityState: string; inputSources: unknown[]; addEventListener: (type: string, f: (e: unknown) => void) => void; say: (type: string, more?: object) => void }
let session: Session | null = null;

/** navigator.xr */
export const xr = {
  isSessionSupported: async () => true,
  async requestSession() {
    const heard = listeners(), space = { ...listeners() };
    return (session = Object.assign(heard, {
      environmentBlendMode: kind.blend ?? "opaque", visibilityState: "visible", inputSources: [], enabledFeatures: [], frameRate: 72, supportedFrameRates: undefined, domOverlayState: kind.held ? { type: "screen" } : undefined, interactionMode: kind.held ? "screen-space" : undefined,
      requestReferenceSpace: async () => space, end: async () => { heard.say("end"); }, updateTargetFrameRate: async () => {},
      ...(kind.finds && { requestHitTestSource: async () => ({ cancel() {} }) }),
    }) as Session);
  },
};

export class Renderer {
  outputColorSpace = ""; readonly domElement = document.createElement("canvas");
  readonly info = { autoReset: true, reset: () => { this.info.render.calls = this.info.render.triangles = 0; }, render: { calls: 0, triangles: 0 } };
  /** What the last picture that was counted cost: each draw, for one eye, and what was worked out besides. */
  draws: Draw[] = []; passes: Pass[] = [];
  /** Draws in one picture, both eyes and everything besides; and the most there have been, with what they were. */
  calls = 0; most = { calls: 0, triangles: 0, of: "" };
  private names: string[] = [];
  private counting = false; private into: WebGLRenderTarget | null = null;
  private cameras: PerspectiveCamera[]; private head = new Quaternion().setFromEuler(new Euler((-(kind.down ?? 24) * Math.PI) / 180, 0, 0)); private at = new Vector3();
  private frame: ((time: number, xf: unknown) => void) | null = null;
  private held = new Map<string, Group>();
  readonly xr;

  constructor() {
    screen = this;
    const { left, right, up, down } = kind.view, { width, height } = kind.picture;
    this.cameras = (kind.oneEye ? [0] : [-APART, APART]).map((x, i) => {
      const c = new PerspectiveCamera();
      c.projectionMatrix.copy(i ? eyeOf(right, left, up, down) : eyeOf(left, right, up, down));
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      c.position.set(x, 0, 0);
      c.quaternion.copy(this.head);
      c.updateMatrixWorld(true);
      return Object.assign(c, { viewport: { x: i * width, y: 0, z: width, w: height } });
    });
    const held = (name: string) => { let g = this.held.get(name); if (!g) { this.held.set(name, (g = new Group())); g.matrixAutoUpdate = g.visible = false; } return g; };
    let space: unknown = null;
    this.xr = {
      enabled: false, setReferenceSpaceType() {}, setFramebufferScaleFactor() {}, setFoveation() {}, setSession: async (s: { requestReferenceSpace: () => Promise<unknown> }) => { this.joined++; space = await s.requestReferenceSpace(); }, getReferenceSpace: () => space, setReferenceSpace: (s: unknown) => { space = s; },
      getCamera: () => ({ cameras: this.cameras }), getController: (i: number) => held(`space${i}`), getHand: (i: number) => held(`hand${i}`), getControllerGrip: (i: number) => held(`grip${i}`), setAnimationLoop: (f: typeof this.frame) => { this.frame = f; },
    };
  }
  /** How often it was joined to the session. */
  joined = 0;
  setClearColor() {} compile() {} initTexture() {} dispose() {} forceContextLoss() {} copyTextureToTexture() { /* words arriving on the sheet */ }
  getContext() { return { getExtension: () => null, getParameter: () => "none", RENDERER: 0 }; }
  setRenderTarget(t: WebGLRenderTarget | null) { this.into = t; }
  getRenderTarget() { return this.into; }

  render(scene: Scene, camera: Camera) {
    scene.updateMatrixWorld();
    if (this.into) { this.calls++; scene.traverseVisible((o) => { if ((o as Mesh).isMesh) this.names.push(nameOf(o as Mesh)); }); if (this.counting) this.passes.push(...fill(scene, this.into, nameOf)); return; }
    const eyes = this.cameras.length;
    this.scene = scene;
    this.table ??= scene.getObjectByProperty("renderOrder", 7)?.parent ?? null;                // the glows lie on it
    scene.traverseVisible((o: Object3D) => {
      const m = o as Mesh & { isInstancedMesh?: boolean; count: number };
      if (!m.isMesh) return;
      const n = m.isInstancedMesh ? m.count : ((m.geometry as { instanceCount?: number }).instanceCount ?? 1), corners = m.geometry.getIndex()?.count ?? m.geometry.getAttribute("position")?.count ?? 0;
      if (!n) return;
      this.calls += eyes;
      this.names.push(nameOf(m));
      this.info.render.calls += eyes;
      this.info.render.triangles += (corners / 3) * (n === Infinity ? 1 : n) * eyes;
    });
    if (this.calls > this.most.calls) this.most = { calls: this.calls, triangles: this.info.render.triangles, of: this.names.join(", ") };
    if (this.counting) this.draws = count(scene, this.cameras[0] ?? camera, kind.picture, nameOf, 8, this);
  }
  /** Shows the next picture, a 24th of a second later unless it says otherwise. */
  show(seconds = 1 / 24, counting = false) {
    clock += seconds * 1000;
    this.counting = counting;
    this.calls = 0;
    this.names = [];
    this.passes = [];
    const e = this.head;
    this.frame?.(clock, { getViewerPose: () => kind.blind?.() ? null : ({ transform: { position: { x: this.at.x, y: this.at.y, z: this.at.z }, orientation: { x: e.x, y: e.y, z: e.z, w: e.w } }, views: [] }), getHitTestResults: () => kind.finds?.() ?? [] });
  }
  /** Time goes by, and the headset doesn't ask for a picture. */
  sleep(seconds: number) { clock += seconds * 1000; }
  /** Turns the head to the left and tips it down (degrees), and puts it somewhere (metres from where it began). */
  face(left: number, down: number, at?: [number, number, number]) {
    this.head.setFromEuler(new Euler((-down * Math.PI) / 180, (left * Math.PI) / 180, 0, "YXZ"));
    if (at) this.at.set(...at);
    this.cameras.forEach((c, i) => { c.quaternion.copy(this.head); c.position.set(this.cameras.length < 2 ? 0 : i ? APART : -APART, 0, 0).applyQuaternion(this.head).add(this.at); c.updateMatrixWorld(true); });
  }
  get session(): Session { return session!; }
  /** How far to the left of where they look the table lies (degrees), as it was drawn last. */
  aside(): number { const t = new Vector3().setFromMatrixPosition(this.table!.matrixWorld).sub(this.at).applyQuaternion(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -new Euler().setFromQuaternion(this.head, "YXZ").y)); return (Math.atan2(-t.x, -t.z) * 180) / Math.PI; }
  /** Where the middle of what's written in the room is, as it was drawn last: up from level, and to the left of where they look
   *  (degrees). Null when there's nothing to read. */
  written(): { up: number; left: number } | null {
    const all = new Vector3(), one = new Vector3();
    let n = 0;
    this.scene?.traverseVisible((o) => {
      const g = (o as Mesh).geometry as InstancedBufferGeometry | undefined;
      if (o.renderOrder !== 4 || !g?.getAttribute("iInk")) return;                              // the words over the shelf and its buttons
      const at = g.getAttribute("iO"), ink = g.getAttribute("iInk");
      for (let i = 0; i < g.instanceCount; i++) if (ink.getW(i) > 0.5) { all.add(one.set(at.getX(i), at.getY(i), at.getZ(i)).applyMatrix4(o.matrixWorld)); n++; }
    });
    if (!n) return null;
    all.divideScalar(n).sub(this.at).applyQuaternion(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -new Euler().setFromQuaternion(this.head, "YXZ").y));
    return { up: (Math.atan2(all.y, Math.hypot(all.x, all.z)) * 180) / Math.PI, left: (Math.atan2(-all.x, -all.z) * 180) / Math.PI };
  }
  private table: Object3D | null = null; private scene: Scene | null = null;
  /** three.js has heard of a hand or a controller, or that it's gone. */
  heard(source: unknown, here: boolean) { this.say(here ? "connected" : "disconnected", source); }
  private say(type: string, data?: unknown) { this.held.get("space0")!.dispatchEvent({ type, data } as never); }
  /** Takes the first controller in hand, pointing at a place (metres from the eyes). */
  hold(x = 0, y = -0.3, z = -0.65) {
    const from = new Vector3(0.2, -0.4, -0.3), space = this.held.get("space0")!, grip = this.held.get("grip0") ?? space;
    for (const g of [space, grip]) { g.matrix.lookAt(from, new Vector3(x, y, z), new Vector3(0, 1, 0)).setPosition(from); g.visible = true; }
    this.say("connected", { targetRayMode: "tracked-pointer", handedness: "right", profiles: [] });
  }
  /** Points it somewhere, presses, and lays it down again. */
  press(x: number, y: number, z: number) {
    this.hold(x, y, z);
    this.show();
    for (const t of ["selectstart", "select", "selectend"]) this.say(t);
    this.say("disconnected");
    for (const n of ["space0", "grip0"]) { const g = this.held.get(n); if (g) g.visible = false; }
  }
}
/** The headset as it is now: only there once a sitting has started. */
export const worn = (): Renderer => { if (!screen) throw new Error("no sitting has started"); return screen; };
const nameOf = (m: Mesh): string => (m.material as RawShaderMaterial).name || (m.renderOrder === 10 ? "room" : m.renderOrder === 8 ? "rays" : "something without a name");
