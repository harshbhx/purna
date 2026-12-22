// A round in a headset, on /xr: one WebXR session that sets Purna's table on the person's own one (passthrough) or in a
// quiet evening room. The same PurnaEngine as the Lens and /play decides everything, and xr-look.ts draws the lamps of
// /play; this file listens, times and speaks. It works with whatever the device offers: hands (pinch), eyes (look and
// pinch), controllers (trigger), a phone's screen (tap) or the head alone (look and hold). The table works in
// centimetres with its origin at the eyes, as in Assets/Scripts/Core.
//
// Design rules, as on the Lens: no score and no timer in view, nothing ever points at a particular lamp, the light never
// flickers, every sound also shows as words, and nothing big ever moves with the head.
import {
  AudioContext as ThreeAudioContext, AudioListener, AudioLoader, BufferAttribute, CanvasTexture, CircleGeometry, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  PositionalAudio, Quaternion, Raycaster, RingGeometry, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer, type XRTargetRaySpace,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { PurnaEngine } from "../../../../../Assets/Scripts/Core/PurnaEngine";
import { BELL_GAIN, DWELL_S, NEAR_FIELD, type BellVolume, type PinchKind, type Side, type Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import { pastDrift } from "@/lib/round";
import { handOf, headingOf, headYawDeg, placeInFront, placeOnSurface, tableMatrix, type Placement } from "@/lib/xr-math";
import type { Cue } from "./table/motion";
import { makeLook } from "./xr-look";

export type XrMode = "immersive-ar" | "immersive-vr";
export type XrStage = "placing" | "playing" | "paused" | "done";

export interface XrStatus {
  stage: XrStage;
  lit: number;
  whole: number;
  /** What the person is told in the headset: also shown on the page and read out there. */
  caption: string;
  /** The smaller line under it, if any. */
  detail: string;
}

export interface XrTableOptions {
  mode: XrMode;
  /** A fresh engine; the page owns it and asks it for the report once the session ends. */
  engine: PurnaEngine;
  theme: Theme;
  side: Side;
  large: boolean;
  bellVolume: BellVolume;
  /** Look and hold to light, for anyone who can't pinch. */
  dwell: boolean;
  sounds: { bell: string; light: string; tick: string };
  /** What the floating card and the button say, in the person's language. */
  words: XrWords;
  /** A page element to show over a phone's camera view (WebXR DOM overlay), where the device supports it. */
  overlay?: HTMLElement | null;
  onStatus: (s: XrStatus) => void;
  /** `played` is false when the session ended before the round started. `t` is the engine time at the end. */
  onEnd: (r: { played: boolean; t: number }) => void;
}

export interface XrWords {
  /** On the person's own table: where it goes. In the evening room it's already there, and `ready` is all it takes. */
  set: string; setHow: string; setOutline: string; ready: string;
  find: string; how: string;
  bell: (from: Side) => string; bellAhead: string; light: (from: Side) => string;
  paused: string; pausedB: string; on: string; done: string; doneB: string; end: string;
}

export interface XrTableHandle {
  end: () => void;
}

/** How long a round's last words stay up before the headset session closes by itself (seconds). */
const DONE_HOLD_S = 2.5;
/** Look and hold on the Finish button takes longer than lighting, so a resting gaze doesn't end the round. */
const END_HOLD_S = 2.5;
/** The evening room settles in front of the person during their first moment, then stays put (seconds). */
const SETTLE_S = 0.8;
const FLAME = "#fca533", CREAM = "#fff7ec", CARD = "rgba(20,14,10,0.93)";
/** The site's letters, for words drawn on a canvas. */
const LETTERS = `"Atkinson Hyperlegible Next Variable", Mukta, system-ui, sans-serif`;
const CANVAS_FONTS = ['650 64px "Atkinson Hyperlegible Next Variable"', '450 42px "Atkinson Hyperlegible Next Variable"', "600 64px Mukta", "400 42px Mukta"];

/** The features worth asking for. None is required: the table works without each of them. */
function sessionInit(overlay: HTMLElement | null | undefined): XRSessionInit {
  const optionalFeatures = ["hit-test", "hand-tracking"];
  if (!overlay) return { optionalFeatures };
  return { optionalFeatures: [...optionalFeatures, "dom-overlay"], domOverlay: { root: overlay } };
}

/** Starts a headset session. Call it straight from a click: browsers only open headset sessions from a user gesture. */
export async function startXrTable(o: XrTableOptions): Promise<XrTableHandle> {
  const xr = navigator.xr;
  if (!xr) throw new Error("This browser has no WebXR.");
  // Sound needs the same gesture: wake the audio context now, before anything waits. No sound is no reason to stop:
  // every bell also shows as words.
  try { void ThreeAudioContext.getContext().resume().catch(() => {}); } catch { /* no Web Audio here */ }
  const session = await xr.requestSession(o.mode, sessionInit(o.overlay));
  try { return await runSession(session, o); }
  catch (err) { void session.end().catch(() => {}); throw err; } // nothing was drawn: don't leave them in an empty headset
}

async function runSession(session: XRSession, o: XrTableOptions): Promise<XrTableHandle> {
  const own = o.mode === "immersive-ar", e = o.engine, w = o.words, items = e.items("near");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // On a phone the page lies over the camera's picture with these words and its own Finish button, so the table needs neither.
  const phone = session.domOverlayState?.type === "screen";
  if (phone) o.overlay?.setAttribute("data-camera", "");
  const away = o.side === "R" ? -1 : 1; // the side away from the neglected one, where controls can sit

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local");
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  // The canvas lives in a hidden holder: a headset draws it itself, and the page never shows it.
  const holder = document.createElement("div");
  holder.hidden = true;
  holder.appendChild(canvas);
  document.body.appendChild(holder);
  await renderer.xr.setSession(session);
  const ref = renderer.xr.getReferenceSpace()!;

  const scene = new Scene();
  if (!own) scene.background = new Color("#0d0907");
  const camera = new PerspectiveCamera(70, 1, 0.01, 50);
  scene.add(camera);

  // The table: a group in centimetres with its origin at the eyes, set once the person places it.
  const table = new Group();
  table.matrixAutoUpdate = false;
  table.visible = false;
  scene.add(table);
  const top = new Group();
  top.position.set(NEAR_FIELD.centerX, NEAR_FIELD.centerY, NEAR_FIELD.centerZ);
  table.add(top);
  const look = makeLook(renderer, items, { theme: o.theme, side: o.side, large: o.large, own, calm });
  top.add(look.group);
  // Warm marks at the corners of the practice area, so its edges read at a glance.
  const corners = cornerMarks(70, 45, 7, 0.7);
  corners.position.y = 0.1;
  top.add(corners);

  // Pointing: a sphere a little larger than each lamp, never drawn.
  const targets = items.map((it) => {
    const m = new Mesh(new SphereGeometry(it.sizeCm / 2 + 1.2, 10, 8));
    m.position.set(it.x, 1, it.u);
    m.visible = false;
    m.userData.id = it.id;
    top.add(m);
    return m;
  });
  const wholeCount = items.filter((it) => it.kind === "whole").length, litAt = new Map<number, number>();
  let rocked: { id: number; at: number } | null = null;

  // Look and hold: a ring that closes in around the lamp being looked at.
  const ring = new Mesh(new RingGeometry(1, 1.12, 64).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.95, side: DoubleSide, depthWrite: false }));
  ring.visible = false;
  ring.renderOrder = 1;
  top.add(ring);

  // End the round: a button lying at the near corner on the easy side, tilted toward the person.
  const endBtn = makeButton(w.end);
  endBtn.mesh.position.set(away * 43, 2.2, 17);
  endBtn.mesh.rotation.set(-Math.PI / 2 + 0.55, 0, 0);
  endBtn.mesh.visible = false;
  top.add(endBtn.mesh);

  // Where a real surface was found, while placing: a ring with a dot, breathing slowly.
  const reticle = new Group();
  reticle.matrixAutoUpdate = false;
  const retRing = new Mesh(new RingGeometry(0.05, 0.062, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: FLAME, transparent: true, opacity: 0.95, depthWrite: false }));
  const retDot = new Mesh(new CircleGeometry(0.008, 20).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: CREAM, depthWrite: false }));
  reticle.add(retRing, retDot);
  reticle.visible = false;
  scene.add(reticle);

  // A small dot straight ahead for look-and-hold, so the person knows where their head points.
  const dot = new Mesh(new RingGeometry(0.0035, 0.0055, 24), new MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.85, depthTest: false }));
  dot.position.set(0, 0, -0.6);
  dot.renderOrder = 10;
  dot.visible = o.dwell;
  camera.add(dot);

  // The caption card: big plain words floating in view. Captions also mean nobody needs to hear the bell to follow.
  const caption = makeCaption();
  scene.add(caption.mesh);

  // Sound: the bell rings from the cue side of the table and turns with the head; a lamp's sounds come from the lamp.
  // Without Web Audio the round still runs: the captions say what each sound would.
  let bell: PositionalAudio | null = null, fx: PositionalAudio | null = null;
  const buffers: Partial<Record<"bell" | "light" | "tick", AudioBuffer>> = {};
  try {
    const listener = new AudioListener();
    camera.add(listener);
    [bell, fx] = [0, 1].map(() => { const a = new PositionalAudio(listener); a.setRefDistance(0.6); top.add(a); return a; });
    const loader = new AudioLoader();
    for (const k of ["bell", "light", "tick"] as const) loader.load(o.sounds[k], (b) => { buffers[k] = b; }, undefined, () => { /* the caption still says it */ });
  } catch { bell = fx = null; }
  function playAt(a: PositionalAudio | null, name: "bell" | "light" | "tick", x: number, y: number, z: number, gain = 1) {
    const b = buffers[name];
    if (!a || !b) return;
    if (a.isPlaying) a.stop();
    a.position.set(x, y, z);
    a.setBuffer(b);
    a.setVolume(gain);
    a.play();
  }
  const bellGain = BELL_GAIN[o.bellVolume] * (o.large ? 1.7 : 1), lightOn = e.settings.cueMode !== "sound";

  // One ray for each hand or controller. A phone's tap, and eyes with a pinch, come through the same list, so it has room
  // for them beside two tracked hands.
  const raycaster = new Raycaster();
  const controllers: XRTargetRaySpace[] = [0, 1, 2, 3].map((i) => renderer.xr.getController(i));
  for (const c of controllers) {
    const ray = pointerRay(), cursor = new Mesh(new RingGeometry(0.005, 0.0085, 32), new MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.9, depthTest: false }));
    cursor.renderOrder = 11;
    cursor.visible = false;
    c.add(ray);
    scene.add(cursor);
    Object.assign(c.userData, { ray, cursor });
    c.addEventListener("connected", (ev) => {
      const src = (ev as unknown as { data: XRInputSource }).data;
      c.userData.source = src;
      ray.visible = src.targetRayMode === "tracked-pointer";
    });
    c.addEventListener("disconnected", () => { c.userData.source = null; ray.visible = false; cursor.visible = false; });
    c.addEventListener("select", () => onSelect(c));
    scene.add(c);
  }
  // Hands in the evening room: a soft sphere on each joint (in passthrough the real hands already show).
  const hands = own ? [] : [0, 1].map((i) => { const h = renderer.xr.getHand(i); scene.add(h); return h; });
  const jointMat = new MeshStandardMaterial({ color: "#c99b7c", roughness: 0.7 }), jointGeo = new SphereGeometry(1, 12, 10);
  if (!own) {
    scene.add(new HemisphereLight("#ffe2bd", "#1b1210", 0.7));
    const lamp = new DirectionalLight("#ffb768", 0.9);
    lamp.position.set(0, 0.4, -1);
    scene.add(lamp);
  }

  let stage: XrStage = "placing", placement: Placement | null = null, surface: Vector3 | null = null, hitSource: XRHitTestSource | null = null;
  const head = new Vector3(), headQ = new Quaternion(), t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
  let seenAt = -1, started = false, doneAt = 0, ended = false, ending = false;
  let still: { yaw: number; since: number } | null = null, hover: { id: number; since: number } | null = null;
  let captionText = "", captionDetail = "", captionUntil = Infinity, captionPlaced = false;
  let cue: Cue = "none", cueAt = 0, cueUntil = 0, lastStatus = "";

  const placeWords = (): [string, string] => (own ? [w.set, o.dwell || hitSource ? w.setHow : w.setOutline] : [w.find, w.ready]);
  say(...placeWords(), Infinity);
  if (own) {
    session.requestReferenceSpace("viewer")
      .then((viewer) => session.requestHitTestSource?.({ space: viewer }))
      .then((src) => { hitSource = src ?? null; if (stage === "placing" && hitSource) say(...placeWords(), Infinity); })
      .catch(() => { hitSource = null; });
  }

  function say(text: string, detail: string, forS: number) {
    captionText = text;
    captionDetail = detail;
    captionUntil = now() + forS;
    caption.set(text, detail);
  }

  function status() {
    const lit = e.litIds("near").length, key = `${stage}|${lit}|${captionText}|${captionDetail}`;
    if (key === lastStatus) return;
    lastStatus = key;
    o.onStatus({ stage, lit, whole: wholeCount, caption: captionText, detail: captionDetail });
  }

  function setAt(p: Placement) {
    placement = p;
    table.matrix.copy(tableMatrix(p));
    table.matrixWorldNeedsUpdate = true;
    table.visible = true;
  }
  /** The words go above the far edge of the table, out of the way of the lamps. */
  function wordsOverTable(p: Placement) {
    caption.mesh.position.set(0, -6, -103).applyMatrix4(table.matrix);
    caption.mesh.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), p.yaw);
  }

  function begin() {
    const ahead = placeInFront(head, headQ);
    if (own) setAt(surface ? placeOnSurface(surface, head) : ahead);
    // The room stays where it is, unless the person has turned or moved away from the table: then it's set in front of them.
    else if (!placement || Math.abs(headYawDeg(headQ, placement)) > 25 || Math.hypot(head.x - placement.origin.x, head.z - placement.origin.z) > 0.3) setAt(ahead);
    reticle.visible = false;
    look.things.visible = true;
    endBtn.mesh.visible = !phone;
    corners.material.opacity = 0.3;
    stage = "playing";
    started = true;
    const t = now();
    pastDrift(e, t, e.start(t).phase);
    say(w.find, w.how, 7);
    wordsOverTable(placement!);
  }

  function finishRound(t: number) {
    stage = "done";
    doneAt = t;
    ring.visible = endBtn.mesh.visible = false;
    cue = "none";
    say(w.done, w.doneB, Infinity);
  }

  function pinchItem(id: number, hand?: "L" | "R") {
    const it = items.find((i) => i.id === id);
    if (!placement || !it) return;
    const t = now(), kind: PinchKind = e.pinch(t, id, headYawDeg(headQ, placement), hand);
    if (kind === "lit") { litAt.set(id, t); playAt(fx, "light", it.x, 2, it.u); }
    else if (kind === "chipped") { rocked = { id, at: t }; playAt(fx, "tick", it.x, 2, it.u); }
  }

  /** What a ray reaches: a lamp's id, -1 for the Finish button, or null. */
  function reached(): { id: number; point: Vector3; distance: number } | null {
    const h = raycaster.intersectObjects(endBtn.mesh.visible ? [...targets, endBtn.mesh] : targets, false)[0];
    return h ? { id: h.object === endBtn.mesh ? -1 : (h.object.userData.id as number), point: h.point, distance: h.distance } : null;
  }
  const pointedAt = (c: XRTargetRaySpace) => { raycaster.setFromXRController(c); return reached(); };

  function onSelect(c: XRTargetRaySpace) {
    if (stage === "placing") { if (seenAt >= 0) begin(); return; }
    if (stage !== "playing") return;
    const hit = pointedAt(c);
    if (hit?.id === -1) { e.finish(now()); return; }
    if (hit && !o.dwell) pinchItem(hit.id, handOf((c.userData.source as XRInputSource | null)?.handedness));
  }

  function onVisibility() {
    if (stage === "done" || !started) return;
    const t = now();
    if (session.visibilityState === "visible" && stage === "paused") {
      e.resume(t);
      stage = "playing";
      say(w.on, "", 2);
    } else if (session.visibilityState !== "visible" && stage === "playing") {
      e.pause(t);
      stage = "paused";
      say(w.paused, w.pausedB, Infinity);
    }
    status();
  }
  session.addEventListener("visibilitychange", onVisibility);
  // Tapping the page's button over the camera is not a pinch at whatever lies behind it.
  const onPageButton = (ev: Event) => { if ((ev.target as Element | null)?.closest?.("button")) ev.preventDefault(); };
  o.overlay?.addEventListener("beforexrselect", onPageButton);
  // The words are drawn on a canvas, which only has the letters that have arrived: fetch the right ones, then draw again.
  const letters = Object.values(w).map((v) => (typeof v === "string" ? v : `${v("L")} ${v("R")}`)).join(" ");
  void Promise.all(CANVAS_FONTS.map((f) => document.fonts?.load(f, letters))).then(() => {
    if (ended) return;
    caption.set(captionText, captionDetail);
    endBtn.set(false, 0, true);
  }, () => { /* the headset's own letters will do */ });

  const fwd = new Vector3(), tmp = new Vector3();
  /** On the person's own table: the outline follows where they look until they pinch. In the evening room the table waits. */
  function placing(t: number, xf?: XRFrame) {
    if (!own) {
      if (t - seenAt < SETTLE_S || !placement) { setAt(placeInFront(head, headQ)); wordsOverTable(placement!); }
      corners.material.opacity = 0.3;
    } else {
      surface = null;
      const m = (hitSource && xf ? xf.getHitTestResults(hitSource) : [])[0]?.getPose(ref)?.transform.matrix;
      if (m && m[5] > 0.85) {                                      // only flat, level surfaces: a table, not a wall
        surface = new Vector3(m[12], m[13], m[14]);
        reticle.matrix.fromArray(m);
        reticle.matrixWorldNeedsUpdate = true;
      }
      reticle.visible = !!surface;
      const breathe = calm ? 1 : 1 + 0.08 * Math.sin(t * 3);
      retRing.scale.set(breathe, 1, breathe);
      setAt(surface ? placeOnSurface(surface, head) : placeInFront(head, headQ));
      corners.material.opacity = calm ? 0.9 : 0.65 + 0.3 * Math.sin(t * 3);
      // The words float a little below eye level, about a metre ahead, and follow with a little lag.
      fwd.set(0, 0, -1).applyQuaternion(headQ).setY(0).normalize();
      if (fwd.lengthSq() > 0) {
        tmp.copy(head).addScaledVector(fwd, 1).y -= 0.12;
        if (calm || !captionPlaced) caption.mesh.position.copy(tmp); else caption.mesh.position.lerp(tmp, 0.08);
        captionPlaced = true;
        caption.mesh.lookAt(head.x, caption.mesh.position.y, head.z);
      }
    }
    // Look and hold: it begins once the head has stayed within a few degrees for a moment.
    if (o.dwell) {
      const yaw = (headingOf(headQ) * 180) / Math.PI;
      if (!still || Math.abs(yaw - still.yaw) > 4) still = { yaw, since: t };
      else if (t - still.since > DWELL_S + 1) begin();
    }
  }

  function playing(t: number, p: Placement) {
    const f = e.tick(t, headYawDeg(headQ, p)), from: Side = f.cueSide === "R" ? "R" : "L", x = from === "R" ? 40 : -40;
    const hint = (kind: Cue, forS: number) => { cue = lightOn ? kind : "none"; cueAt = t; cueUntil = t + forS; };
    if (f.cue === "hint1" && f.cueCentre) {                                                 // a bell from straight ahead: just an alert, with no side
      playAt(bell, "bell", 0, 10, 0, bellGain);
      say(w.bellAhead, "", 2.5);
    } else if (f.cue === "hint1") {
      if (f.cueSound) playAt(bell, "bell", x, 10, 0, bellGain);
      hint("hint1", 1.4);
      say(f.cueSound ? w.bell(from) : w.light(from), "", 2.5);
    } else if (f.cue === "hint2") {
      if (!f.cueLight) playAt(bell, "bell", x, 10, 0, bellGain);
      hint("hint2", 3);
      say(f.cueLight ? w.light(from) : w.bell(from), "", 3);
    }
    if (t > cueUntil) cue = "none";

    let end = controllers.some((c) => c.userData.source && pointedAt(c)?.id === -1), held = 0;
    if (o.dwell && !f.paused) {
      raycaster.ray.origin.copy(head);
      raycaster.ray.direction.set(0, 0, -1).applyQuaternion(headQ);
      const id = reached()?.id ?? null, it = items.find((i) => i.id === id);
      if (id === null) hover = null;
      else if (hover?.id !== id) hover = { id, since: t };
      ring.visible = !!it;
      if (hover && id === -1) {
        end = true;
        held = Math.min(1, (t - hover.since) / END_HOLD_S);
        if (held >= 1) e.finish(t);
      } else if (hover && it) {
        const k = Math.min(1, Math.max(0, (t - hover.since) / DWELL_S)), r = (it.sizeCm / 2 + 1.4) * (1.45 - 0.45 * k);
        ring.scale.set(r, 1, r);
        ring.position.set(it.x, 0.2, it.u);
        if (k >= 1 && hover.since < Infinity) { hover.since = Infinity; pinchItem(it.id); }
      }
    }
    endBtn.set(end, held);
    if (e.phase === "replay" || e.phase === "report") finishRound(t);
    return f.beamLevel;
  }

  function frame(_time: number, xf?: XRFrame) {
    const t = now(), pose = xf?.getViewerPose(ref);
    if (pose) {
      const p = pose.transform.position, q = pose.transform.orientation;
      head.set(p.x, p.y, p.z);
      headQ.set(q.x, q.y, q.z, q.w);
      if (seenAt < 0) seenAt = t;
    }
    if (stage === "placing" && seenAt >= 0) placing(t, xf);
    const beam = stage === "playing" && placement ? playing(t, placement) : 0;

    // Rays reach as far as what they point at, with a small cursor there; the lamp under one brightens a little.
    let over: number | null = null;
    for (const c of controllers) {
      const { ray, cursor } = c.userData as { ray: Mesh; cursor: Mesh };
      if (!ray.visible) { cursor.visible = false; continue; }
      const hit = stage === "playing" ? pointedAt(c) : null;
      ray.scale.z = hit ? hit.distance : 0.6;
      cursor.visible = !!hit;
      if (hit) { over ??= hit.id; cursor.position.copy(hit.point); cursor.lookAt(head); }
    }
    for (const h of hands) {
      for (const j of Object.values((h as unknown as { joints?: Record<string, Group & { jointRadius?: number }> }).joints ?? {})) {
        if (j.children.length === 0) j.add(new Mesh(jointGeo, jointMat));
        j.children[0].scale.setScalar(j.jointRadius ?? 0.008);
      }
    }
    caption.mesh.visible = !phone && t < captionUntil;
    status();
    if (stage === "done" && t - doneAt > DONE_HOLD_S && !ending) { ending = true; void session.end().catch(() => {}); }
    if (table.visible) look.update({ t, head, litAt, rocked, cue, cueAt, beam: lightOn ? beam : 0, over: over !== null && over >= 0 ? over : null });
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  function cleanup() {
    if (ended) return;
    ended = true;
    const t = now();
    renderer.setAnimationLoop(null);
    session.removeEventListener("visibilitychange", onVisibility);
    o.overlay?.removeEventListener("beforexrselect", onPageButton);
    o.overlay?.removeAttribute("data-camera");
    hitSource?.cancel();
    if (started) e.finish(t); // a no-op once the round has ended by itself
    for (const a of [bell, fx]) if (a?.isPlaying) a.stop();
    look.dispose();
    caption.dispose();
    endBtn.dispose();
    jointGeo.dispose();
    jointMat.dispose();
    renderer.dispose();
    holder.remove();
    o.onEnd({ played: started, t });
  }
  session.addEventListener("end", cleanup);
  status();

  return { end: () => { void session.end().catch(() => cleanup()); } };
}

/** A pointer ray: a thin tube that fades out along its length (one metre long; scaled to what it reaches). */
function pointerRay(): Mesh {
  const g = new CylinderGeometry(0.0007, 0.0018, 1, 8, 1, true).translate(0, 0.5, 0), y = g.attributes.position, fade = new Float32Array(y.count * 4);
  for (let i = 0; i < y.count; i++) fade.set([1, 0.74, 0.4, y.getY(i) > 0.5 ? 0 : 0.85], i * 4);
  g.setAttribute("color", new BufferAttribute(fade, 4));
  const m = new Mesh(g.rotateX(-Math.PI / 2), new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  m.renderOrder = 4;
  m.visible = false;
  return m;
}

/** L-shaped marks at the four corners of a w × d rectangle, lying flat: each arm `len` long and `thick` wide. */
function cornerMarks(w: number, d: number, len: number, thick: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const bar = (bw: number, bd: number, x: number, z: number) => new PlaneGeometry(bw, bd).rotateX(-Math.PI / 2).translate(x, 0, z);
  const bars = [-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [
    bar(len, thick, sx * (w / 2 - len / 2), sz * (d / 2 - thick / 2)), bar(thick, len - thick, sx * (w / 2 - thick / 2), sz * (d / 2 - thick - (len - thick) / 2)),
  ]));
  const m = new Mesh(mergeGeometries(bars) as PlaneGeometry, new MeshBasicMaterial({ color: FLAME, transparent: true, opacity: 0.9, depthWrite: false }));
  m.renderOrder = 1;
  return m;
}

/** A floating caption card: a title and an optional smaller line, 66 cm wide in the headset and a metre away. Its smallest
 *  letters are about 1.4 degrees tall; Meta's guidance for reading in a headset is at least 1. */
function makeCaption() {
  const c = document.createElement("canvas"), W = (c.width = 1120), H = (c.height = 300), g = c.getContext("2d")!, tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  const mesh = new Mesh(new PlaneGeometry(0.66, (0.66 * H) / W), new MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, side: DoubleSide, toneMapped: false }));
  mesh.renderOrder = 20;
  const font = (weight: number, px: number) => `${weight} ${px}px ${LETTERS}`, wide = W - 110;
  function set(title: string, detail: string) {
    g.clearRect(0, 0, W, H);
    roundRect(g, 4, 4, W - 8, H - 8, 56);
    g.fillStyle = CARD;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = "rgba(255,247,236,0.22)";
    g.stroke();
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    let px = 64;
    for (g.font = font(650, px); px > 42 && g.measureText(title).width > wide; g.font = font(650, px)) px -= 2;
    const lines = detail ? wrapText(g, detail, wide, font(450, 42)).slice(0, 2) : [], tall = px + lines.length * 54;
    let y = (H - tall) / 2 + px * 0.8;
    g.fillStyle = CREAM;
    g.font = font(650, px);
    g.fillText(title, W / 2, y);
    g.font = font(450, 42);
    g.fillStyle = "rgba(255,247,236,0.84)";
    y += 8;
    for (const l of lines) g.fillText(l, W / 2, (y += 54));
    tex.needsUpdate = true;
  }
  return { mesh, set, dispose: () => { tex.dispose(); mesh.material.dispose(); mesh.geometry.dispose(); } };
}

/** The button that ends a round: a pill that brightens when pointed at and fills while looked at. 14 by 6.6 cm, because a
 *  hand pinching from a distance needs a target of at least 6.4 cm (Meta's guidance). */
function makeButton(label: string) {
  const c = document.createElement("canvas"), W = (c.width = 512), H = (c.height = 240), g = c.getContext("2d")!, tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  const mesh = new Mesh(new PlaneGeometry(14, (14 * H) / W), new MeshBasicMaterial({ map: tex, transparent: true, side: DoubleSide, toneMapped: false, depthWrite: false }));
  mesh.renderOrder = 4;
  let shown = "";
  function set(hover: boolean, held: number, again = false) {
    const key = `${hover}|${Math.round(held * 20)}`;
    if (key === shown && !again) return;
    shown = key;
    g.clearRect(0, 0, W, H);
    roundRect(g, 6, 6, W - 12, H - 12, 114);
    g.fillStyle = hover ? "rgba(58,40,26,0.97)" : CARD;
    g.fill();
    if (held > 0) {
      g.save();
      g.clip();
      g.fillStyle = "rgba(252,165,51,0.4)";
      g.fillRect(6, 6, (W - 12) * held, H - 12);
      g.restore();
    }
    g.lineWidth = hover ? 8 : 4;
    g.strokeStyle = hover ? FLAME : "rgba(255,247,236,0.4)";
    roundRect(g, 6, 6, W - 12, H - 12, 114);
    g.stroke();
    g.fillStyle = CREAM;
    g.textAlign = "center";
    g.textBaseline = "middle";
    let px = 84;
    for (g.font = `650 ${px}px ${LETTERS}`; px > 48 && g.measureText(label).width > W - 110; g.font = `650 ${px}px ${LETTERS}`) px -= 2;
    g.fillText(label, W / 2, H / 2 + 5);
    tex.needsUpdate = true;
  }
  set(false, 0);
  return { mesh, set, dispose: () => { tex.dispose(); mesh.material.dispose(); mesh.geometry.dispose(); } };
}

function wrapText(g: CanvasRenderingContext2D, text: string, width: number, font: string): string[] {
  g.font = font;
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
