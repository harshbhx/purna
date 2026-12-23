// A headset that isn't there, for /look. Purna's headset version asks the browser for a headset, and this answers in its place:
// IWER, Meta's own WebXR emulator (the half of it that's made for hosts), told what a device's maker has written down. Every
// line that runs inside is the one that runs in the real thing. The page says where the head is, what the hand points at and
// when it presses; what's drawn comes back in a canvas of its own, as wide as that headset's view is on the page.
import { metaQuest3, generic, P_DEVICE, P_SESSION, XRDevice, XRFrame, XRInputSource, XRInputSourceEvent, XRSession, XRSpace, XRView, XRViewerPose, XRViewport, XRWebGLLayer } from "iwer/host";
import { EYES, TABLE, TOP, type V3 } from "@/lib/look-around";
import type { LookDevice, Reach } from "@/lib/look-devices";

export type XrMode = "immersive-ar" | "immersive-vr";
export interface Pretend {
  mode: XrMode;
  /** The head, turned that way (radians). */
  head: (yaw: number, pitch: number) => void;
  /** What the hand, the controller or the eyes are on (metres, in the room). */
  point: (to: V3) => void;
  press: (down: boolean) => void;
  /** Changes how people press, on a headset that has both. */
  use: (what: "hands" | "controllers") => void;
  /** Purna has read what the view is like: from now on only what's on the page is drawn. */
  told: () => void;
  /** No more pictures until it's called again: nobody is looking. */
  rest: (on: boolean) => void;
  /** What's drawn from now on: the part of the view that's on the page, and how many points it has. */
  draw: (part: { l: number; r: number; u: number; d: number }, wide: number, high: number) => void;
  /** Takes the emulator out of the browser again. */
  remove: () => void;
}

/* The emulator's own insides, which it gives to whoever adapts it (iwer/host). */
/* eslint-disable @typescript-eslint/no-explicit-any */
const inside = (x: any, key: symbol): any => x[key];

const RAD = Math.PI / 180, tan = (a: number) => Math.tan(a * RAD);
/** What a headset's browser would give, in points to a degree: past 13, the words are as sharp as they get (lib/xr-view.ts). */
const SHARP = 20;
/** Says which browser this is, so nothing is taken for a phone or a Vision Pro that isn't one. Only while it runs. */
const UA = { eyes: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15", other: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" };
/** Where the hand is: right beside the eyes and out of sight, so that its ray is on whatever the mouse is on. From down in the lap
 *  it would go over nearer things on the way, and mean one of those (Core/Aim.ts). */
const HAND: V3 = [0.13, EYES - 0.1, 0.02];

const facing = (from: ArrayLike<number>, to: ArrayLike<number>): [number, number, number, number] => {
  const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2], yaw = Math.atan2(-x, -z) / 2, tip = Math.atan2(y, Math.hypot(x, z)) / 2, a = Math.sin(yaw), b = Math.cos(yaw), c = Math.sin(tip), e = Math.cos(tip);
  return [b * c, a * e, -a * c, b * e];
};
function matrix([x, y, z, s]: ArrayLike<number> & { [Symbol.iterator](): Iterator<number> }, p: ArrayLike<number>): Float32Array {
  return new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * s), 2 * (x * z - y * s), 0, 2 * (x * y - z * s), 1 - 2 * (x * x + z * z), 2 * (y * z + x * s), 0, 2 * (x * z + y * s), 2 * (y * z - x * s), 1 - 2 * (x * x + y * y), 0, p[0], p[1], p[2], 1]);
}
const lens = ({ l, r, u, d }: { l: number; r: number; u: number; d: number }, near: number, far: number) =>
  new Float32Array([2 / (l + r), 0, 0, 0, 0, 2 / (u + d), 0, 0, (r - l) / (l + r), (u - d) / (u + d), -(far + near) / (far - near), -1, 0, 0, (-2 * far * near) / (far - near), 0]);

/** Puts one on. `holder`: where its picture goes on the page. `ahead`: called before each of its pictures, to move the head and
 *  the hand for it: whatever else is drawn from the same eyes has to be drawn then as well, or the two drift apart. */
export function pretend(d: LookDevice, holder: HTMLElement, ahead: () => void): Pretend {
  const own = d.room !== "evening", mode: XrMode = own ? "immersive-ar" : "immersive-vr", eyes = d.input === "eyes", whole = partOf(d.view);
  const dev = new XRDevice({
    ...metaQuest3, name: d.name, controllerConfig: d.oneHanded ? { ...generic, layout: { right: generic.layout.right } } as typeof generic : metaQuest3.controllerConfig,
    supportedSessionModes: ["inline", mode] as any, supportedFeatures: ["viewer", "local", "local-floor", "hand-tracking", ...(own && !d.byEye ? ["hit-test"] : [])] as any, supportedFrameRates: [60, 90], internalNominalFrameRate: 60,
    environmentBlendModes: { [mode]: d.room === "clear" ? "additive" : own ? "alpha-blend" : "opaque" } as any, userAgent: eyes ? UA.eyes : UA.other, visibilityMask: undefined,
  }, { visibilityMask: null, ipd: 0, stereoEnabled: false, canvasContainer: holder as HTMLDivElement });
  holder.removeAttribute("style");
  dev.installRuntime({ forceInstall: true });
  dev.position.set(0, EYES, 0);
  dev.primaryInputMode = d.input === "controllers" ? "controller" : "hand";
  const all = () => [dev.hands.right, dev.controllers.right].filter(Boolean) as { position: any; quaternion: any }[];
  // One hand points; the other would only be in the way of a mouse.
  if (dev.hands.left) dev.hands.left.connected = false;
  if (dev.controllers.left) dev.controllers.left.connected = false;
  if (eyes) dev.hands.right!.connected = false;
  for (const x of all()) x.position.set(...HAND);

  // ---- its picture ------------------------------------------------------------------------------------------------------
  let part = whole, wide = 2, high = 2, told = false, aimed: V3 = [0, TABLE, -0.65];
  const box = inside(dev, P_DEVICE);
  box.onBaseLayerSet = (layer: XRWebGLLayer | null) => { const c = layer?.context.canvas as HTMLCanvasElement | undefined; if (!c) return; c.width = wide; c.height = high; holder.replaceChildren(c); };
  box.onSessionEnd = () => { holder.replaceChildren(); };
  dev.frameClearEnabled = false;
  const begin = box.onFrameStart;
  box.onFrameStart = (frame: unknown) => { ahead(); begin(frame); };
  // Purna reads how wide and how sharp a headset's view is from the first picture it draws. So until it has, the whole of it is
  // told, and then only what's on the page.
  const full: [number, number] = [Math.round((whole.l + whole.r) * (SHARP / RAD)), Math.round((whole.u + whole.d) * (SHARP / RAD))];
  (XRFrame.prototype as any).getViewerPose = function (this: any, ref: any) {
    const s = this.session, pose = this.getPose(dev.viewerSpace, ref);
    if (!pose) return null;
    const { depthNear, depthFar } = s.renderState;
    return new XRViewerPose(pose.transform, [new XRView("none" as any, lens(told ? part : whole, depthNear, depthFar), this.getPose(dev.viewSpaces.none, ref).transform, s)], false);
  };
  (XRWebGLLayer.prototype as any).getViewport = () => (told ? new XRViewport(0, 0, wide, high) : new XRViewport(0, 0, ...full));

  // The table they sit at, for a headset that looks for one.
  if (own && !d.byEye) dev.installSEM(class {
    environmentCanvas = document.createElement("canvas"); trackedPlanes = new Set(); trackedMeshes = new Set();
    render() { /* the page draws the room itself */ }
    computeDepthBuffer() { return null; }
    computeHitTestResults(ray: Float32Array) {
      const k = (TABLE - ray[13]) / -ray[9], x = ray[12] - ray[8] * k, z = ray[14] - ray[10] * k;
      return ray[9] > 0.02 && Math.abs(x) < TOP.wide && z < TOP.near && z > TOP.far ? [new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, TABLE, z, 1])] : [];
    }
  } as any);

  // ---- eyes and a pinch --------------------------------------------------------------------------------------------------
  // There, a press comes from nowhere, from what they were looking at, and goes again. The emulator hasn't got that: it lists what
  // `inputSources` gives, and says what came and went.
  const passing: XRInputSource[] = [], before: [string, XRInputSource][] = [], after: [string, XRInputSource][] = [];
  let pressed: { source: XRInputSource; ray: XRSpace } | null = null, gone: XRInputSource | null = null;
  if (eyes) {
    const listed = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(XRDevice.prototype), "inputSources") ?? Object.getOwnPropertyDescriptor(XRDevice.prototype, "inputSources");
    Object.defineProperty(dev, "inputSources", { configurable: true, get: () => [...(listed!.get!.call(dev) as XRInputSource[]), ...passing] });
  }
  let resting = false, wakeUp: (() => void) | null = null;
  function fit(session: XRSession) {
    const st = inside(session, P_SESSION), frame = st.onDeviceFrame, lists = st.updateActiveInputSources;
    st.onDeviceFrame = () => { if (resting && !st.ended) wakeUp = frame; else frame(); };
    if (!eyes) return;
    st.updateActiveInputSources = () => {
      const say = (list: [string, XRInputSource][]) => { for (const [type, inputSource] of list.splice(0)) session.dispatchEvent(new XRInputSourceEvent(type, { frame: st.activeFrame, inputSource })); };
      say(before);
      if (gone) { passing.splice(passing.indexOf(gone), 1); gone = null; }
      lists();
      say(after);
    };
  }
  const system = navigator.xr as any, ask = system.requestSession.bind(system);
  system.requestSession = async (m: string, init?: XRSessionInit) => { const s = await ask(m, init); fit(s); return s; };

  return {
    mode,
    head(yaw, pitch) { const a = Math.sin(yaw / 2), b = Math.cos(yaw / 2), c = Math.sin(pitch / 2), e = Math.cos(pitch / 2); dev.quaternion.set(b * c, a * e, -a * c, b * e); },
    point(to) { aimed = to; const q = facing(HAND, to); for (const x of all()) x.quaternion.set(...q); },
    press(down) {
      if (!eyes) { if (dev.primaryInputMode === "hand") dev.hands.right!.updatePinchValue(down ? 1 : 0); else dev.controllers.right!.updateButtonValue("trigger", down ? 1 : 0); return; }
      if (down && !pressed) {
        const at = [0, EYES, 0], ray = new XRSpace(box.globalSpace, matrix(facing(at, aimed), at) as any);
        const source = new XRInputSource("right" as any, "transient-pointer" as any, ["generic-hand-select"], ray, undefined, new XRSpace(box.globalSpace, matrix([0, 0, 0, 1], HAND) as any));
        pressed = { source, ray };
        passing.push(source);
        after.push(["selectstart", source]);
      } else if (!down && pressed) { before.push(["select", pressed.source], ["selectend", pressed.source]); gone = pressed.source; pressed = null; }
    },
    use(what) { dev.primaryInputMode = what === "hands" ? "hand" : "controller"; },
    told() { told = true; },
    rest(on) { resting = on; const go = on ? null : wakeUp; if (go) { wakeUp = null; go(); } },
    draw(p, w, h) { part = p; wide = Math.max(2, Math.round(w)); high = Math.max(2, Math.round(h)); const c = holder.querySelector("canvas"); if (c && (c.width !== wide || c.height !== high)) { c.width = wide; c.height = high; } },
    remove() { dev.uninstallRuntime(); holder.replaceChildren(); },
  };
}
export const partOf = (v: Reach) => ({ l: tan(v.left), r: tan(v.right), u: tan(v.up), d: tan(v.down) });
