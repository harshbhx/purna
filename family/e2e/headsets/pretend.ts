// Runs in the page before anything of Purna's, and makes the browser behave like the one in a device (devices.ts): IWER, Meta's
// WebXR emulator, with the smallest stand-ins for what it can't do itself. Those are:
//   - a view of any shape (IWER draws a square cone, and masks it), one view for a phone, and a head that turns but doesn't move;
//   - presses that come from nowhere and go again: eyes with a pinch, a tap on a screen, and a cardboard viewer's button;
//   - a table and a floor to find with a hit test, the page lying over a phone's camera, a browser that says no;
//   - losing track of the head or the hands while they stay on the list, frames that stop, and a view that's brought back.
// Time is stepped by hand once the headset is open, at the device's own pictures a second, and only the pictures somebody asks
// for are really drawn: a machine without a graphics card would need minutes for a sitting otherwise. Everything else is real:
// Chrome, the built page, three.js, and every line of Purna's.
//
// It finds what's in view the way a person would, by where it's drawn: it reads the scene three.js was given (three.js announces
// it to its own developer tools), never Purna's own state.

interface Reach { left: number; right: number; up: number; down: number }
export interface Told {
  name: string; ua: string; modes: string[]; features: string[]; blend: Record<string, string>; screenSpace: boolean; layers: boolean;
  view: Reach; /** What people can really see of it, where that's less. */ seen: Reach; pixels: [number, number]; eyes: 1 | 2; turnsOnly: boolean; hz: number; rates: number[];
  input: "hands" | "controllers" | "eyes" | "head" | "taps"; oneHanded: boolean; findsAfter: number;
  /** Seconds from opening until it knows where the head is: until then it asks for pictures, and gives no place for them. */
  blind: number;
  /** How high the eyes and the table's top are (m). */
  seat: number; table: number;
  /** Its browser says nothing about its lenses, its features or its pictures a second. */
  bare: boolean;
  /** Its controllers know where the fingers lie on them, and say so as if they were hands. */
  fingers: boolean;
  /** What kind of thing its browser says it runs on ("XR", "Desktop"), and nothing where it doesn't. */
  forms?: string[];
  /** What it says and does when it's asked to open: see `refuse` below. */
  refuse: "" | "first" | "extras" | "ar-lie" | "layers" | "layers-dark";
  /** How it announces hands and controllers: with the first picture, as they come and go; as soon as it's open, before anything
   *  can be drawn (what the standard asks for); or never. They're on its own list all the time. */
  tells?: "first" | "early" | "never";
}
type V3 = [number, number, number];
/** Something flat that's drawn in the room: a button, or the pane behind the words ("pane"). Metres. */
export interface Button { id: string; at: V3; wide: number; high: number; corners: V3[] }
/** How light and how solid a part of the picture is, each from 0 to 1: a dark tenth of it, the middle, and a light fiftieth. */
export interface Shine { dark: number; middle: number; light: number; solid: number }
export interface Kept { color: string; alpha: string; wide: number; high: number; at: V3; q: [number, number, number, number]; view: Told["view"] }
/** What the tests can do with it: the headset's own controls, and the person's eyes. */
export interface Pretend {
  /** Lets some seconds pass, a picture at a time. */
  run: (seconds: number) => Promise<void>;
  /** The next picture, really drawn: its colours and how solid it is, as two PNGs. */
  keep: () => Promise<Kept>;
  /** Draws the next picture, and says how light it is round some places in the room. */
  shine: (round: V3[]) => Promise<Shine>;
  /** Draws the next picture and keeps it in mind; or says how much of the next one is different (a share of its points). */
  remember: () => void;
  differs: () => number;
  /** Turns the head to face a place, over a moment (seconds). */
  face: (to: V3, seconds: number) => Promise<void>;
  headAt: () => { at: V3; q: [number, number, number, number] };
  moveHead: (at: V3) => void;
  /** Points a hand or a controller from where it is; or puts it somewhere first. */
  point: (side: "left" | "right", to: V3, from?: V3) => void;
  /** Closes the fingers round a place, or opens them near it. */
  grasp: (side: "left" | "right", to: V3) => Promise<void>;
  touch: (side: "left" | "right", to: V3) => Promise<void>;
  hold: (side: "left" | "right", down: boolean) => void;
  use: (what: "hands" | "controllers") => void;
  /** A press that comes from nowhere: from the eyes, the head, or a finger on the screen. `way`: where it points, from the head. */
  begin: (kind: "eyes" | "head" | "tap", side: "left" | "right" | "none", to?: V3) => void;
  drift: (by: V3) => void;
  finish: () => void;
  /** A finger on a phone's screen (CSS pixels). False when the page kept it for one of its own buttons. */
  tapAt: (x: number, y: number) => boolean;
  present: (side: "left" | "right" | "both", there: boolean) => void;
  lose: (what: "head" | "hands" | "", stays?: boolean) => void;
  menu: (state: "visible" | "visible-blurred" | "hidden") => void;
  /** No pictures at all for a while: the headset is off the head, or showing something of its own. */
  stop: (seconds: number) => void;
  recentre: (says: boolean) => void;
  close: () => Promise<void>;
  /** The browser takes the graphics away, as it does when memory is short, or gives them back. */
  graphics: (there: boolean) => void;
  /** What can be seen and pressed, by where it's drawn, and the pane it's on. */
  buttons: () => Button[];
  panes: () => Button[];
  /** The lines of words that stand in the room by themselves, not the ones on buttons. */
  lines: () => Button[];
  /** A place on the table (cm: right, up, toward the person), in the room. */
  onTable: (x: number, y: number, z: number) => V3 | null;
  /** What stands on it. `model`: from its file, or drawn from a shape made in code (`what` isn't known then). */
  things: () => { what: number; model: boolean; x: number; z: number; size: number; lit: number; lift: number; seen: number; over: number }[];
  rays: () => { from: V3; way: V3; long: number }[];
  /** How far off the middle of the view a place is, as a share of what the view reaches that way: 1 is its edge. */
  inView: (at: V3) => { x: number; y: number };
  /** The same for the one eye whose picture is really drawn, and all of its picture. */
  inPicture: (at: V3) => { x: number; y: number };
  asked: { mode: string; init: { optionalFeatures?: string[]; requiredFeatures?: string[] } | null; said: string }[];
  open: () => boolean;
  clock: () => number;
  errors: string[];
}
declare global { interface Window { __xr: Pretend } }

/* eslint-disable @typescript-eslint/no-explicit-any */
export function pretend(d: Told): void {
  const w = window as any, I = w.IWER, DEV = I.P_DEVICE, SES = I.P_SESSION, SPA = I.P_SPACE, rad = Math.PI / 180;
  /** Between the eyes (m). */
  const EYES = 0.063;

  // ---- time --------------------------------------------------------------------------------------------------------
  const realNow = performance.now.bind(performance), realAsk = w.requestAnimationFrame.bind(w), realDrop = w.cancelAnimationFrame.bind(w);
  let held = false, t = 0, ahead = 0, ids = 0, queue = new Map<number, (ms: number) => void>(), drawing = false, errors: string[] = [];
  const live = new Map<number, number>();
  performance.now = () => (held ? t : realNow() + ahead);
  w.requestAnimationFrame = (f: (ms: number) => void) => {
    const id = ++ids;
    if (held) queue.set(id, f); else live.set(id, realAsk((ms: number) => { live.delete(id); f(ms + ahead); }));
    return id;
  };
  w.cancelAnimationFrame = (id: number) => { queue.delete(id); const r = live.get(id); if (r !== undefined) { realDrop(r); live.delete(id); } };
  const stop = () => { if (!held) { t = realNow() + ahead; held = true; } };
  const go = () => { if (!held) return; held = false; ahead = t - realNow(); const was = queue; queue = new Map(); for (const f of was.values()) w.requestAnimationFrame(f); };
  const { port1, port2 } = new MessageChannel(), waiting: (() => void)[] = [];
  port1.onmessage = () => waiting.shift()?.();
  /** Lets promises, timers that are due and React have their turn. */
  const breathe = () => new Promise<void>((ok) => { waiting.push(ok); port2.postMessage(0); });
  let turning: { from: number[]; to: number[]; at: number; long: number } | null = null;
  function tick() {
    t += 1000 / d.hz;
    if (turning) { const k = Math.min(1, (t - turning.at) / turning.long), s = k * k * (3 - 2 * k); setHead(blend(turning.from, turning.to, s)); if (k >= 1) turning = null; }
    const now = queue;
    queue = new Map();
    for (const f of now.values()) try { f(t); } catch (err) { errors.push(String(err)); reportError(err); }
  }
  async function run(seconds: number) { for (let i = Math.max(1, Math.round(seconds * d.hz)); i > 0 && held; i--) { tick(); await breathe(); } }

  // ---- the device ----------------------------------------------------------------------------------------------------
  const controllers = d.oneHanded ? { ...I.generic, layout: { right: I.generic.layout.right } } : I.metaQuest3.controllerConfig, taps = d.input === "taps", head = d.input === "head";
  const dev = new I.XRDevice({
    ...I.metaQuest3, name: d.name, controllerConfig: controllers, supportedSessionModes: ["inline", ...d.modes], supportedFeatures: ["viewer", "local", "local-floor", ...d.features], supportedFrameRates: d.rates, internalNominalFrameRate: d.hz,
    environmentBlendModes: d.blend, interactionMode: d.screenSpace ? "screen-space" : "world-space", userAgent: d.ua, visibilityMask: undefined,
  }, { visibilityMask: null, ipd: d.eyes === 1 ? 0 : EYES });
  dev.installRuntime({ forceInstall: true, polyfillLayers: d.layers });
  if (d.fingers) for (const s of ["left", "right"]) Object.defineProperty(dev.controllers[s].inputSource, "hand", { configurable: true, get: () => (dev.activeSession?.enabledFeatures?.includes("hand-tracking") ? dev.hands[s].inputSource.hand : null) });
  Object.defineProperty(w.navigator, "userAgentData", { configurable: true, value: d.forms && { mobile: false, getHighEntropyValues: async () => ({ formFactors: d.forms }) } });
  dev.position.set(0, d.seat, 0);
  dev.primaryInputMode = d.input === "hands" || d.input === "eyes" ? "hand" : "controller";
  const hands = ["left", "right"] as const, own = (s: "left" | "right") => (dev.primaryInputMode === "hand" ? dev.hands[s] : dev.controllers[s]);
  if (taps || head) for (const s of hands) { dev.controllers[s] && (dev.controllers[s].connected = false); dev.hands[s].connected = false; }
  // In the lap, a little apart, pointing at the table's edge.
  const REST: Record<"left" | "right", V3> = { left: [-0.19, d.seat - 0.42, -0.26], right: [0.19, d.seat - 0.42, -0.26] };
  const place = (s: "left" | "right", at: V3) => { for (const x of [dev.controllers[s], dev.hands[s]]) x?.position.set(...at); };
  for (const s of hands) place(s, REST[s]);

  // Presses that aren't there until they are. IWER lists what `inputSources` gives and announces what comes and goes.
  const listed = Object.getOwnPropertyDescriptor(I.XRDevice.prototype.__proto__ ?? I.XRDevice.prototype, "inputSources") ?? Object.getOwnPropertyDescriptor(Object.getPrototypeOf(I.XRDevice.prototype), "inputSources");
  const passing: any[] = [], before: [string, any][] = [], after: [string, any][] = [];
  let gone: any = null;
  Object.defineProperty(dev, "inputSources", { configurable: true, get: () => [...listed!.get!.call(dev), ...passing] });
  const space = (parent: any, m?: Float32Array) => new I.XRSpace(parent, m);
  if (head) passing.push(new I.XRInputSource("none", "gaze", [], space(dev.viewerSpace)));
  let press: { source: any; ray: any; at: V3; to: V3 } | null = null;

  // ---- opening it ----------------------------------------------------------------------------------------------------
  const sys = w.navigator.xr, ask = sys.requestSession.bind(sys), can = sys.isSessionSupported.bind(sys), asked: Pretend["asked"] = [];
  let refused = 0, overlay: HTMLElement | null = null;
  const no = (name: string, why: string) => { asked[asked.length - 1].said = name; return new DOMException(why, name); };
  if (d.refuse === "ar-lie") sys.isSessionSupported = async (m: string) => m === "immersive-ar" || can(m);   // Safari on visionOS 26, until January 2026: bugs.webkit.org 305459
  sys.requestSession = async (mode: string, init: any = {}) => {
    asked.push({ mode, init: init ? { optionalFeatures: init.optionalFeatures, requiredFeatures: init.requiredFeatures } : null, said: "" });
    if (!w.navigator.userActivation?.isActive) throw no("SecurityError", "The requested session requires user activation.");
    if (d.refuse === "first" && !refused++) throw no("NotAllowedError", "The user denied the permission.");
    if (d.refuse === "extras" && init?.optionalFeatures?.length) throw no("NotSupportedError", "The specified session configuration is not supported.");
    if (d.refuse === "ar-lie" && mode === "immersive-ar") throw no("NotSupportedError", "The specified session configuration is not supported.");
    const session = await ask(mode, init);
    asked[asked.length - 1].said = "opened";
    fit(session, init);
    return session;
  };
  function fit(session: any, init: any) {
    const st = session[SES], wants = init?.optionalFeatures ?? [];
    stop();
    scenes.length = 0;                                 // what an earlier sitting drew is gone
    lost.head = lost.hands = false;
    openedAt = t;
    if (head) st.hasGazeTracking = true;             // IWER keeps "gaze" for eye tracking; WebXR means the head by it
    if (d.tells === "never") { const say = session.dispatchEvent.bind(session); session.dispatchEvent = (e: any) => (e instanceof I.XRInputSourcesChangeEvent ? true : say(e)); }
    if (d.tells === "early") setTimeout(() => st.updateActiveInputSources(), 5);
    const lists = st.updateActiveInputSources;
    st.updateActiveInputSources = () => {
      const say = (all: [string, any][]) => { for (const [type, inputSource] of all.splice(0)) session.dispatchEvent(new I.XRInputSourceEvent(type, { frame: st.activeFrame, inputSource })); };
      say(before);                                   // a press ends while its source is still on the list, and then the source goes
      if (gone) { passing.splice(passing.indexOf(gone), 1); gone = null; }
      lists();
      say(after);
    };
    overlay = d.features.includes("dom-overlay") && wants.includes("dom-overlay") && mode(session) === "immersive-ar" ? (init.domOverlay?.root ?? null) : null;
    Object.defineProperty(session, "domOverlayState", { configurable: true, value: d.features.includes("dom-overlay") && overlay ? { type: "screen" } : null });
    if (overlay) { overlay.dataset.pretendOverlay = ""; }
    if (d.bare) for (const k of ["environmentBlendMode", "interactionMode", "enabledFeatures", "frameRate", "supportedFrameRates", "updateTargetFrameRate", "domOverlayState"]) Object.defineProperty(session, k, { configurable: true, value: undefined });
    session.addEventListener("end", () => { overlay?.removeAttribute("data-pretend-overlay"); overlay = null; press = gone = null; passing.length = head ? 1 : 0; before.length = after.length = 0; go(); });
  }
  const mode = (session: any): string => session[SES].mode;
  // Getting the graphics ready for a headset takes a moment on a real one.
  if (d.tells === "early") { const g = WebGL2RenderingContext.prototype as any, make = g.makeXRCompatible; g.makeXRCompatible = async function () { await new Promise((ok) => setTimeout(ok, 40)); return make?.call(this); }; }
  // The page lies over the camera's picture, full screen, the way Chrome shows it.
  if (taps || d.features.includes("dom-overlay")) {
    const style = document.createElement("style");
    style.textContent = "[data-pretend-overlay]{position:fixed!important;inset:0!important;z-index:1000!important}";
    document.addEventListener("DOMContentLoaded", () => document.head.append(style));
  }
  if (!d.features.includes("hit-test")) delete I.XRSession.prototype.requestHitTestSource;

  // Chrome from 147 on takes a layer on any device, and shows it on few: on a PC and on a phone nothing is seen (three.js issue 35314).
  let dark = false;
  if (d.refuse === "layers-dark") { const make = w.XRWebGLBinding.prototype.createProjectionLayer; w.XRWebGLBinding.prototype.createProjectionLayer = function (...a: any[]) { dark = true; return make.apply(this, a); }; }
  if (d.refuse === "layers") w.XRWebGLBinding.prototype.createProjectionLayer = () => { throw new DOMException("Failed to create a projection layer.", "OperationError"); };

  // "local" starts where the head is, level with the floor and facing the way it faces (WebXR, 9.2). IWER tips it with the head.
  const askSpace = I.XRSession.prototype.requestReferenceSpace;
  const level = (m: ArrayLike<number>) => { const yaw = Math.atan2(m[8], m[10]), c = Math.cos(yaw), s = Math.sin(yaw); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, m[12], m[13], m[14], 1]); };
  I.XRSession.prototype.requestReferenceSpace = async function (kind: string) { const s = await askSpace.call(this, kind); if (kind === "local") s[SPA].offsetMatrix.set(level(dev.viewerSpace[SPA].offsetMatrix)); return s; };
  const local = () => dev.activeSession?.[SES].referenceSpaces.find((s: any) => s[I.P_REF_SPACE].type === "local")?.[SPA].offsetMatrix as Float32Array | undefined;

  // ---- what it sees --------------------------------------------------------------------------------------------------
  const lost = { head: false, hands: false };
  let openedAt = 0;
  const tan = (a: number) => Math.tan(a * rad), reachOf = (v: Told["view"]) => ({ l: tan(v.left), r: tan(v.right), u: tan(v.up), d: tan(v.down) }), reach = reachOf(d.view), clear = reachOf(d.seen);
  /** Where a place falls in the view: how far right and up for each step ahead. `eye`: seen from the eye that's drawn, the left one, and not from between them. */
  const ahead_ = (at: V3, eye = false) => { const h = headAt(), m = matrix(h.q, h.at), v = from(by(m, [eye && d.eyes === 2 ? -EYES / 2 : 0, 0, 0]), at), on = (c: number) => v[0] * m[c] + v[1] * m[c + 1] + v[2] * m[c + 2], z = -on(8); return z <= 0.001 ? { x: 99, y: 99 } : { x: on(0) / z, y: on(4) / z }; };
  const lens = (near: number, far: number) => { const { l, r, u, d: b } = reach; return new Float32Array([2 / (l + r), 0, 0, 0, 0, 2 / (u + b), 0, 0, (r - l) / (l + r), (u - b) / (u + b), -(far + near) / (far - near), -1, 0, 0, (-2 * far * near) / (far - near), 0]); };
  I.XRFrame.prototype.getViewerPose = function (ref: any) {
    if (lost.head || (t - openedAt) / 1000 < d.blind) return null;
    const s = this.session, { depthNear, depthFar } = s.renderState, m = lens(depthNear, depthFar), pose = this.getPose(dev.viewerSpace, ref);
    if (!pose) return null;
    const views = (d.eyes === 1 ? ["none"] : ["left", "right"]).map((eye) => new I.XRView(eye, m, this.getPose(dev.viewSpaces[eye], ref).transform, s));
    return new I.XRViewerPose(pose.transform, views, d.turnsOnly);
  };
  I.XRWebGLLayer.prototype.getViewport = function (view: any) { const [pw, ph] = d.pixels; return new I.XRViewport(view.eye === "right" ? pw : 0, 0, pw, ph); };
  const onLayer = dev[DEV].onBaseLayerSet;
  dev[DEV].onBaseLayerSet = (layer: any) => { onLayer(layer); const c = layer?.context.canvas; if (c && c.width !== d.pixels[0] * d.eyes) { c.width = d.pixels[0] * d.eyes; c.height = d.pixels[1]; if (taps) Object.assign(c.style, { width: "100%", height: "100%" }); } };
  // Pictures nobody looks at aren't drawn. The right eye's never is: it's the left one again, 6 cm along.
  dev.frameClearEnabled = false;
  const gl = WebGL2RenderingContext.prototype as any, target = new WeakMap<object, unknown>(), corner = new WeakMap<object, number>();
  for (const [name, note] of [["bindFramebuffer", (g: any, a: any[]) => { if (a[0] !== g.READ_FRAMEBUFFER) target.set(g, a[1]); }], ["viewport", (g: any, a: any[]) => { if (!target.get(g)) corner.set(g, a[0]); }]] as const) {
    const f = gl[name];
    gl[name] = function (...a: any[]) { note(this, a); return f.apply(this, a); };
  }
  for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear"]) {
    const f = gl[name];
    gl[name] = function (...a: any[]) { if (held && !d.layers && this.canvas === dev.appCanvas && !target.get(this) && (!drawing || (name !== "clear" && (corner.get(this) ?? 0) > 0))) return; return f.apply(this, a); };
  }

  // A table to sit at, the floor and three walls, for whoever looks for surfaces.
  const TOP = { x: 0.85, near: -0.22, far: -1.15 };
  dev.installSEM(class {
    environmentCanvas = document.createElement("canvas"); trackedPlanes = new Set(); trackedMeshes = new Set();
    render() { /* the room is added to the picture afterwards */ }
    computeDepthBuffer() { return null; }
    computeHitTestResults(ray: Float32Array) {
      if ((t - openedAt) / 1000 < d.findsAfter) return [];
      const o = [ray[12], ray[13], ray[14]], v = [-ray[8], -ray[9], -ray[10]], hits: { far: number; m: Float32Array }[] = [];
      const add = (axis: 0 | 1 | 2, at: number, ok: (p: number[]) => boolean, m: number[]) => { const k = (at - o[axis]) / v[axis]; if (!(k > 0.02)) return; const p = o.map((c, i) => c + v[i] * k); if (ok(p)) hits.push({ far: k, m: new Float32Array([...m, p[0], p[1], p[2], 1]) }); };
      const up = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
      add(1, d.table, (p) => Math.abs(p[0]) < TOP.x && p[2] < TOP.near && p[2] > TOP.far, up);
      add(1, 0, () => true, up);
      add(2, -3, () => true, [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0]);
      for (const x of [-2.6, 2.6]) add(0, x, () => true, [0, 0, 1, 0, -Math.sign(x), 0, 0, 0, 0, -1, 0, 0]);
      return hits.sort((a, b) => a.far - b.far).map((h) => h.m);
    }
  });

  // ---- the person ----------------------------------------------------------------------------------------------------
  const setHead = (q: number[]) => dev.quaternion.set(q[0], q[1], q[2], q[3]);
  const blend = (a: number[], b: number[], k: number) => { const dot = a.reduce((s, v, i) => s + v * b[i], 0), sign = dot < 0 ? -1 : 1, q = a.map((v, i) => v * (1 - k) + b[i] * k * sign), n = Math.hypot(...q); return q.map((v) => v / n); };
  /** Facing a way with the head level: turned, then tipped, never rolled. */
  const facing = ([x, y, z]: number[]): number[] => { const yaw = Math.atan2(-x, -z) / 2, tip = Math.atan2(y, Math.hypot(x, z)) / 2, a = Math.sin(yaw), b = Math.cos(yaw), c = Math.sin(tip), e = Math.cos(tip); return [b * c, a * e, -a * c, b * e]; };
  const from = (a: ArrayLike<number>, b: ArrayLike<number>) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const headAt = () => ({ at: [dev.position.x, dev.position.y, dev.position.z] as V3, q: [dev.quaternion.x, dev.quaternion.y, dev.quaternion.z, dev.quaternion.w] as [number, number, number, number] });
  const matrix = (q: number[], p: ArrayLike<number>) => {
    const [x, y, z, s] = q;
    return new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * s), 2 * (x * z - y * s), 0, 2 * (x * y - z * s), 1 - 2 * (x * x + z * z), 2 * (y * z + x * s), 0, 2 * (x * z + y * s), 2 * (y * z - x * s), 1 - 2 * (x * x + y * y), 0, p[0], p[1], p[2], 1]);
  };
  const by = (m: ArrayLike<number>, [x, y, z]: number[]): V3 => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
  const times = (a: ArrayLike<number>, b: ArrayLike<number>) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const jointAt = (s: "left" | "right", name: string) => by(times(matrix([dev.hands[s].quaternion.x, dev.hands[s].quaternion.y, dev.hands[s].quaternion.z, dev.hands[s].quaternion.w], [dev.hands[s].position.x, dev.hands[s].position.y, dev.hands[s].position.z]), dev.hands[s].inputSource.hand.get(name)[SPA].offsetMatrix), [0, 0, 0]);
  /** Moves a hand so that a spot on it comes to a place, over a third of a second. */
  async function bring(s: "left" | "right", spot: () => V3, to: V3) {
    const h = dev.hands[s], a = [h.position.x, h.position.y, h.position.z], off = from(spot(), to), n = Math.max(2, Math.round(d.hz * 0.3));
    for (let i = 1; i <= n && held; i++) { const k = i / n; h.position.set(a[0] + off[0] * k, a[1] + off[1] * k, a[2] + off[2] * k); tick(); await breathe(); }
  }
  /** A hand that's lost stays on the list, and nobody can say where it is. */
  const blindHands = (blind: boolean) => { for (const s of hands) for (const x of [dev.hands[s].inputSource, dev.controllers[s]?.inputSource]) { if (!x) continue; for (const sp of [x.targetRaySpace, x.gripSpace, ...(x.hand ? [...x.hand.values()] : [])]) if (sp) sp[SPA].tracked = !blind; } };

  // ---- the person's eyes ---------------------------------------------------------------------------------------------
  const scenes: any[] = [], tools = new EventTarget();
  tools.addEventListener("observe", (ev: any) => { if (ev.detail?.isScene) scenes.push(ev.detail); });
  w.__THREE_DEVTOOLS__ = tools;
  const parts = (has: string[]) => { const out: any[] = []; for (const s of scenes) s.traverse((o: any) => { if (o.isMesh && has.every((k) => o.geometry?.attributes?.[k])) out.push(o); }); return out; };
  const inRoom = (o: any) => { const l = local(); return l ? times(l, o.matrixWorld.elements) : null; };

  /** The next picture, and its points from the lower left: red, green and blue as they'd be shown, then how solid. */
  function picture(): Uint8Array {
    drawing = true;
    tick();
    drawing = false;
    const g = (dev.appCanvas as HTMLCanvasElement).getContext("webgl2") as WebGL2RenderingContext, [pw, ph] = d.pixels, px = new Uint8Array(pw * ph * 4), was = g.getParameter(g.FRAMEBUFFER_BINDING);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.readPixels(0, 0, pw, ph, g.RGBA, g.UNSIGNED_BYTE, px);
    g.bindFramebuffer(g.FRAMEBUFFER, was);
    return dark ? px.fill(0) : px;
  }
  let kept: Uint8Array | null = null, taken: WEBGL_lose_context | null = null;
  /** Every slab in the room: `button` for the ones people press, or the panes behind them. */
  function slabs(button: boolean): Button[][] {
    return parts(["iO", "iSize", "iNow"]).map((mesh) => {
      const m = inRoom(mesh), a = mesh.geometry.attributes, seen: Button[] = [];
      if (!m) return seen;
      const k = Math.hypot(m[0], m[1], m[2]);
      for (let i = 0; i < mesh.geometry.instanceCount; i++) {
        const at = (name: string) => [...a[name].array.subarray(i * 4, i * 4 + 4)] as number[], o = at("iO"), s = at("iSize"), x = at("iX").slice(0, 3), y = at("iY").slice(0, 3);
        if (o[3] < 0.62 || at("iNow")[3] >= 0.5 !== button) continue;                         // not there yet, or not what's asked for
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => by(m, [0, 1, 2].map((c) => o[c] + x[c] * s[0] * p + y[c] * s[1] * q)));
        seen.push({ id: "pane", at: by(m, o), wide: s[0] * 2 * Math.hypot(...x) * k, high: s[1] * 2 * Math.hypot(...y) * k, corners });
      }
      return seen;
    });
  }

  const named = () => {
    // The page lists them by name, in the order the shelf draws them. The one that lies on the table before a round comes last there,
    // and is drawn first.
    const names = [...document.querySelectorAll<HTMLElement>("#xr-pills button")].map((b) => b.id.replace(/^xr-/, ""));
    if (/^(choose|learn)$/.test(document.getElementById("xr-live")?.dataset.screen ?? "") && names.at(-1) === "finish") names.unshift(names.pop()!);
    return slabs(true).filter((all) => all.length === names.length).flatMap((all) => all.map((b, i) => ({ ...b, id: names[i] })));
  };
  /** Whether a place lies on a flat thing. */
  const lies = (p: V3, b: Button) => [1, 3].every((i) => { const a = from(b.corners[0], b.corners[i]), v = from(b.corners[0], p), k = (v[0] * a[0] + v[1] * a[1] + v[2] * a[2]) / (a[0] ** 2 + a[1] ** 2 + a[2] ** 2); return k > 0 && k < 1; });

  w.__xr = {
    run, errors, asked,
    async shine(round) {
      const px = picture(), [pw, ph] = d.pixels, at = round.map((p) => ahead_(p, true)), to = (v: number, n: number) => Math.round(Math.min(1, Math.max(0, v)) * (n - 1));
      const xs = at.map((p) => to((p.x + reach.l) / (reach.l + reach.r), pw)), ys = at.map((p) => to((p.y + reach.d) / (reach.d + reach.u), ph)), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), light: number[] = [], solid: number[] = [];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * pw + x) * 4; light.push((0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255); solid.push(px[i + 3] / 255); }
      const pick = (a: number[], share: number) => a.sort((p, q) => p - q)[Math.floor((a.length - 1) * share)] ?? 0;
      await breathe();
      return { dark: pick(light, 0.1), middle: pick(light, 0.5), light: pick(light, 0.98), solid: pick(solid, 0.5) };
    },
    remember() { kept = picture(); },
    differs() { const now = picture(), was = kept!; let n = 0; for (let i = 0; i < now.length; i += 4) if (Math.abs(now[i] - was[i]) + Math.abs(now[i + 1] - was[i + 1]) + Math.abs(now[i + 2] - was[i + 2]) + Math.abs(now[i + 3] - was[i + 3]) > 60) n++; return (n * 4) / now.length; },
    async keep() {
      const px = picture(), [pw, ph] = d.pixels;
      const paint = async (pick: (i: number, o: Uint8ClampedArray, j: number) => void) => {
        const k = new OffscreenCanvas(pw, ph), x = k.getContext("2d")!, im = x.createImageData(pw, ph);
        for (let y = 0; y < ph; y++) for (let i = 0; i < pw; i++) { const a = ((ph - 1 - y) * pw + i) * 4, j = (y * pw + i) * 4; pick(a, im.data, j); im.data[j + 3] = 255; }
        x.putImageData(im, 0, 0);
        const b = new Uint8Array(await (await k.convertToBlob({ type: "image/png" })).arrayBuffer());
        let s = "";
        for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
        return btoa(s);
      };
      const color = await paint((a, o, j) => { o[j] = px[a]; o[j + 1] = px[a + 1]; o[j + 2] = px[a + 2]; }), alpha = await paint((a, o, j) => { o[j] = o[j + 1] = o[j + 2] = px[a + 3]; });
      await breathe();
      return { color, alpha, wide: pw, high: ph, view: d.view, ...headAt() };
    },
    async face(to, seconds) {
      const h = headAt(), q = facing(from(h.at, to));
      if (!held || seconds <= 0) { setHead(q); return; }
      turning = { from: h.q, to: q, at: t, long: seconds * 1000 };
      await run(seconds + 2 / d.hz);
    },
    headAt,
    moveHead(at) { dev.position.set(...at); },
    point(s, to, at) { if (at) place(s, at); const p = own(s).position, q = facing(from([p.x, p.y, p.z], to)); for (const x of [dev.controllers[s], dev.hands[s]]) x?.quaternion.set(q[0], q[1], q[2], q[3]); },
    async grasp(s, to) { await bring(s, () => { const a = jointAt(s, "thumb-tip"), b = jointAt(s, "index-finger-tip"); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }, to); },
    async touch(s, to) { await bring(s, () => jointAt(s, "index-finger-tip"), to); },
    hold(s, down) { if (dev.primaryInputMode === "hand") dev.hands[s].updatePinchValue(down ? 1 : 0); else dev.controllers[s].updateButtonValue("trigger", down ? 1 : 0); },
    use(what) { dev.primaryInputMode = what === "hands" ? "hand" : "controller"; },
    begin(kind, side, to) {
      const h = headAt();
      if (kind === "head") { press = { source: passing[0], ray: null, at: h.at, to: h.at }; after.push(["selectstart", passing[0]]); return; }
      const q = to ? facing(from(h.at, to)) : h.q, ray = space(dev[DEV].globalSpace, matrix(q, h.at));
      const source = new I.XRInputSource(side, kind === "tap" ? "screen" : "transient-pointer", kind === "tap" ? ["generic-touchscreen"] : ["generic-hand-select"], ray, undefined, kind === "tap" ? undefined : space(dev[DEV].globalSpace, matrix(h.q, REST[side === "left" ? "left" : "right"])));
      press = { source, ray, at: h.at, to: to ?? by(matrix(h.q, h.at), [0, 0, -1]) };
      passing.push(source);
      after.push(["selectstart", source]);
    },
    // From the pinch on, the ray follows the hand and not the eyes (WebKit's own words), so it slides a little.
    drift([x, y, z]) { if (press?.ray) { const p = press.to; press.ray[SPA].offsetMatrix.set(matrix(facing(from(press.at, [p[0] + x, p[1] + y, p[2] + z])), press.at)); } },
    finish() {
      if (!press) return;
      before.push(["select", press.source], ["selectend", press.source]);
      if (!head) gone = press.source;
      press = null;
    },
    tapAt(x, y) {
      const over = document.elementFromPoint(x, y), h = headAt(), m = matrix(h.q, h.at), a = (x / innerWidth) * 2 - 1, b = 1 - (y / innerHeight) * 2;
      // Over the camera the page is asked first, and can keep a tap for itself (WebXR DOM Overlays, beforexrselect).
      if (overlay && over && overlay.contains(over) && !over.dispatchEvent(new Event("beforexrselect", { bubbles: true, cancelable: true, composed: true }))) return false;
      this.begin("tap", "none", by(m, [a * (a < 0 ? reach.l : reach.r), b * (b < 0 ? reach.d : reach.u), -1]));
      return true;
    },
    present(side, there) { for (const s of side === "both" ? hands : [side]) { dev.hands[s].connected = there; if (dev.controllers[s]) dev.controllers[s].connected = there; } },
    lose(what, stays = true) {
      const l = dev.activeSession?.[SES].referenceSpaces.find((s: any) => s[I.P_REF_SPACE].type === "local");
      lost.head = what === "head";
      lost.hands = what !== "";
      if (l) l[SPA].tracked = !lost.head;
      if (stays || what !== "hands") blindHands(lost.hands); else for (const s of hands) dev.hands[s].connected = false;
    },
    menu(state) { dev.updateVisibilityState(state); },
    stop(seconds) { t += seconds * 1000; },
    recentre(says) {
      const s = dev.activeSession[SES].referenceSpaces.find((r: any) => r[I.P_REF_SPACE].type === "local"), was = Float32Array.from(s[SPA].offsetMatrix), now = level(matrix(headAt().q, headAt().at));
      s[SPA].offsetMatrix.set(now);
      // Where the new origin is, measured from the old one.
      const yaw = Math.atan2(was[8], was[10]), c = Math.cos(yaw), k = Math.sin(yaw), dx = now[12] - was[12], dz = now[14] - was[14], turn = (Math.atan2(now[8], now[10]) - yaw) / 2;
      const transform = says ? new I.XRRigidTransform({ x: dx * c - dz * k, y: now[13] - was[13], z: dx * k + dz * c }, { x: 0, y: Math.sin(turn), z: 0, w: Math.cos(turn) }) : undefined;
      s.dispatchEvent(Object.assign(new I.XRReferenceSpaceEvent("reset", { referenceSpace: s }), transform ? { transform } : {}));
    },
    async close() { await dev.activeSession?.end(); },
    graphics(there) { if (there) taken?.restoreContext(); else { taken = (dev.appCanvas as HTMLCanvasElement).getContext("webgl2")!.getExtension("WEBGL_lose_context"); taken!.loseContext(); } },
    buttons: named,
    panes: () => slabs(false).flat(),
    lines() {
      const out: Button[] = [], on = slabs(true).flat();
      for (const mesh of parts(["iO", "iX", "iY", "iInk"])) {
        const m = inRoom(mesh), a = mesh.geometry.attributes;
        if (!m || mesh.parent.children.some((o: any) => o.geometry?.attributes?.iPlace) || !mesh.material.depthTest) continue;          // what lies on the table, and the dots people point with
        for (let i = 0; i < mesh.geometry.instanceCount; i++) {
          const at = (name: string) => [...a[name].array.subarray(i * 4, i * 4 + 3)] as number[], o = at("iO"), x = at("iX"), y = at("iY"), k = Math.hypot(m[0], m[1], m[2]);
          if (a.iInk.array[i * 4 + 3] < 0.62) continue;
          const line: Button = { id: "line", at: by(m, o), wide: 2 * Math.hypot(...x) * k, high: 2 * Math.hypot(...y) * k, corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => by(m, [0, 1, 2].map((c) => o[c] + x[c] * p + y[c] * q))) };
          if (!on.some((b) => lies(line.at, b))) out.push(line);
        }
      }
      return out;
    },
    onTable(x, y, z) { const g = parts(["iPlace", "iState"])[0]?.parent, m = g && inRoom(g); return m ? by(m, [x, y, z]) : null; },
    things() {
      const out: ReturnType<Pretend["things"]> = [];
      for (const mesh of parts(["iPlace", "iState", "iMove"])) {
        const a = mesh.geometry.attributes, what = mesh.material.uniforms?.uWhat?.value ?? -1, model = !!a.position;
        if (mesh.visible && (model || a.aPos)) for (let i = 0; i < mesh.geometry.instanceCount; i++) { const p = a.iPlace.array, s = a.iState.array, m = a.iMove.array, j = i * 4; out.push({ what, model, x: p[j], z: p[j + 1], size: p[j + 2], lit: s[j], seen: s[j + 1], over: s[j + 3], lift: m[j] }); }
      }
      return out;
    },
    rays() {
      const out: ReturnType<Pretend["rays"]> = [];
      for (const s of scenes) s.traverse((o: any) => {
        if (!o.isInstancedMesh || o.geometry?.type !== "CylinderGeometry") return;
        const m = inRoom(o);
        for (let i = 0; m && i < o.count; i++) { const e = times(m, o.instanceMatrix.array.subarray(i * 16, i * 16 + 16)), long = Math.hypot(e[8], e[9], e[10]); if (long > 0.001) out.push({ from: [e[12], e[13], e[14]], way: [-e[8] / long, -e[9] / long, -e[10] / long], long }); }
      });
      return out;
    },
    inView(at) { const { x, y } = ahead_(at); return { x: x / (x < 0 ? clear.l : clear.r), y: y / (y < 0 ? clear.d : clear.u) }; },
    inPicture(at) { const { x, y } = ahead_(at, true); return { x: x / (x < 0 ? reach.l : reach.r), y: y / (y < 0 ? reach.d : reach.u) }; },
    open: () => !!dev.activeSession,
    clock: () => t / 1000,
  } satisfies Pretend;
}
