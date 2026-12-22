// The headset table on /xr: one WebXR session that runs Purna's diya table on a real surface (passthrough) or in a quiet
// virtual room. The same PurnaEngine as the Lens and /play decides everything; this file only draws, listens and times.
// Works with whatever the device offers: hands (pinch), controllers (trigger), a phone screen (tap) or the head alone
// (look and hold). The table group works in centimetres with its origin at the eyes, as in Assets/Scripts/Core.
//
// Design rules, as on the Lens: no score and no timer in view, nothing ever points at a particular object, the light
// never flickers, and every sound also shows as words.
import {
  AdditiveBlending, AmbientLight, AudioContext as ThreeAudioContext, AudioListener, AudioLoader, BoxGeometry, BufferAttribute,
  BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, Line,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, PointLight, PositionalAudio, Quaternion, Raycaster, RepeatWrapping, RingGeometry, Scene,
  SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer, type Object3D, type XRTargetRaySpace,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { PurnaEngine } from "../../../../../Assets/Scripts/Core/PurnaEngine";
import { BELL_GAIN, DWELL_S, type BellVolume, type PinchKind, type Side, type Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import { beamTexture, buildTableObject, makeTableKit, woodTexture, type TableObject } from "@/lib/table-3d";
import { handOf, headingOf, headYawDeg, placeInFront, placeOnSurface, tableMatrix, type Placement } from "@/lib/xr-math";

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
  /** A page element to show over a phone's camera view (WebXR DOM overlay), where the device supports it. */
  overlay?: HTMLElement | null;
  onStatus: (s: XrStatus) => void;
  /** `played` is false when the session ended before the table was placed. `t` is the engine time at the end. */
  onEnd: (r: { played: boolean; t: number }) => void;
}

export interface XrTableHandle {
  end: () => void;
}

const WORDS: Record<Theme, { one: string; many: string; verb: string; flawed: string }> = {
  lamps: { one: "diya", many: "diyas", verb: "light", flawed: "chipped ones" },
  cups: { one: "cup", many: "cups", verb: "fill", flawed: "chipped ones" },
  apples: { one: "apple", many: "apples", verb: "pick", flawed: "bitten ones" },
};
const BEAM_OPACITY = [0, 0.28, 0.5, 0.75];
/** How long a round's last words stay up before the headset session closes by itself (seconds). */
const DONE_HOLD_S = 2.5;
/** Look and hold on the End button takes longer than lighting, so a resting gaze doesn't end the round. */
const END_HOLD_S = 2.5;
/** How long a flame takes to catch (seconds). */
const IGNITE_S = 0.35;
const FLAME = "#fca533", CREAM = "#fff7ec";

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
  return runSession(session, o);
}

async function runSession(session: XRSession, o: XrTableOptions): Promise<XrTableHandle> {
  const ar = o.mode === "immersive-ar";
  const e = o.engine;
  const words = WORDS[o.theme];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const away = o.side === "R" ? -1 : 1; // the side away from the neglected one, where controls can sit

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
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
  if (!ar) scene.background = new Color("#120d0a");
  // Soft reflections from a neutral room, so glaze and ghee catch light the way real ones do.
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = ar ? 0.55 : 0.22;
  const camera = new PerspectiveCamera(70, 1, 0.01, 50);
  scene.add(camera);
  scene.add(new HemisphereLight("#f3e8da", "#2a211b", o.large ? 1.5 : ar ? 0.9 : 0.42));
  const sun = new DirectionalLight("#ffe7c7", ar ? 1.1 : 0.5);
  sun.position.set(0.4, 1.2, 0.6);
  scene.add(sun);
  scene.add(new AmbientLight("#ffffff", ar ? 0.12 : 0.05));

  // The table: a group in centimetres, origin at the eyes, set once the person places it.
  const table = new Group();
  table.matrixAutoUpdate = false;
  table.visible = false;
  scene.add(table);
  // A warm pool of light around the lit lamps. Light falloff works in metres even inside the centimetre group.
  const flameLight = new PointLight("#ffb347", 0, 1.2, 2);
  flameLight.position.set(0, -15, -65);
  table.add(flameLight);
  const room = ar ? null : buildRoom(table);

  // The practice area: a faint cloth in passthrough (the real table shows through), a cream runner in the virtual room,
  // with warm corner marks so its edges read at a glance.
  const linen = ar ? null : linenTexture();
  const clothMat = new MeshStandardMaterial({ color: "#e7dccb", map: linen, roughness: 0.95, transparent: ar, opacity: ar ? 0.12 : 1, depthWrite: !ar });
  const cloth = new Mesh(new PlaneGeometry(70, 45), clothMat);
  cloth.rotation.x = -Math.PI / 2;
  cloth.position.set(0, -29.9, -65);
  table.add(cloth);
  const corners = cornerMarks(70, 45, 6);
  corners.position.set(0, -29.75, -65);
  table.add(corners);

  const kit = makeTableKit();
  const sizeCm = e.nearSizeCm;
  const objects: TableObject[] = e.items("near").map((it) => buildTableObject(it, sizeCm, o.theme, kit));
  const sway = objects.map((_, i) => (i * 2.399) % 6.28);
  const litAt = new Map<number, number>();
  const props = new Group(); // the objects appear only once the round starts, so nobody can scan them while placing
  props.visible = false;
  for (const ob of objects) props.add(ob.group);
  table.add(props);
  const wholeCount = e.items("near").filter((it) => it.kind === "whole").length;

  const beamTex = beamTexture();
  const beamMat = new MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false, blending: AdditiveBlending });
  const beam = new Mesh(new PlaneGeometry(45, 22), beamMat);
  beam.rotation.y = Math.PI / 2;
  beam.position.set(o.side === "R" ? 35 : -35, -19, -65);
  table.add(beam);

  // Look and hold: a ring that closes in around the object being looked at.
  const ring = new Mesh(new RingGeometry(1, 1.22, 48), new MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.95, side: DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  table.add(ring);

  // End the round: a button lying at the near corner on the easy side, tilted toward the person.
  const endBtn = makeButton("End round");
  endBtn.mesh.position.set(away * 41, -29.2, -65 + 17);
  endBtn.mesh.rotation.set(-Math.PI / 2 + 0.55, 0, 0);
  endBtn.mesh.visible = false;
  table.add(endBtn.mesh);
  const pickables: Object3D[] = [...objects.map((ob) => ob.hit), endBtn.mesh];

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

  // Sound: the bell rings from the cue side of the table and turns with the head; lit and chipped sounds come from the
  // object itself. Without Web Audio the round still runs: the captions say what each sound would.
  let bell: PositionalAudio | null = null, fx: PositionalAudio | null = null;
  const buffers: Partial<Record<"bell" | "light" | "tick", AudioBuffer>> = {};
  try {
    const listener = new AudioListener();
    camera.add(listener);
    bell = new PositionalAudio(listener);
    bell.setRefDistance(0.6);
    table.add(bell);
    fx = new PositionalAudio(listener);
    fx.setRefDistance(0.6);
    table.add(fx);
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
  const bellGain = BELL_GAIN[o.bellVolume] * (o.large ? 1.7 : 1);
  const lightOn = e.settings.cueMode !== "sound";

  // Pointing: one ray per controller or hand; a phone tap or a gaze select comes through the same controllers.
  const raycaster = new Raycaster();
  const controllers: XRTargetRaySpace[] = [0, 1].map((i) => renderer.xr.getController(i));
  for (const c of controllers) {
    const line = pointerRay();
    const cursor = new Mesh(new RingGeometry(0.004, 0.007, 24), new MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.9, depthTest: false }));
    cursor.renderOrder = 11;
    cursor.visible = false;
    c.add(line);
    scene.add(cursor);
    c.userData.line = line;
    c.userData.cursor = cursor;
    c.addEventListener("connected", (ev) => {
      const src = (ev as unknown as { data: XRInputSource }).data;
      c.userData.source = src;
      line.visible = src.targetRayMode === "tracked-pointer";
    });
    c.addEventListener("disconnected", () => { c.userData.source = null; line.visible = false; cursor.visible = false; });
    c.addEventListener("select", () => onSelect(c));
    scene.add(c);
  }
  // Hands in the virtual room: a soft sphere on each joint (in passthrough the real hands already show).
  const hands = ar ? [] : [0, 1].map((i) => { const h = renderer.xr.getHand(i); scene.add(h); return h; });
  const jointMat = new MeshStandardMaterial({ color: "#e9c3a3", roughness: 0.6, transparent: true, opacity: 0.85 });
  const jointGeo = new SphereGeometry(1, 10, 8);

  let stage: XrStage = "placing";
  let placement: Placement | null = null;
  let surface: Vector3 | null = null;
  let hitSource: XRHitTestSource | null = null;
  const head = new Vector3();
  const headQ = new Quaternion();
  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;
  let started = false;
  let doneAt = 0;
  let ended = false;
  let ending = false;
  let still: { yaw: number; since: number } | null = null;
  let hover: { id: number; since: number } | null = null;
  let captionText = "", captionDetail = "";
  let captionUntil = Infinity;
  let cueUntil = 0;
  let cueKind: "none" | "hint1" | "hint2" | "centre" = "none";
  let lastStatus = "";

  const placeWords = (): [string, string] => [
    "Set the table",
    o.dwell
      ? "Look at your table and hold still."
      : hitSource ? `Look at your table, then pinch to place the ${words.many}.` : "Pinch when the outline sits where you want it.",
  ];
  say(...placeWords(), Infinity);
  session.requestReferenceSpace("viewer")
    .then((viewer) => session.requestHitTestSource?.({ space: viewer }))
    .then((src) => { hitSource = src ?? null; if (stage === "placing" && hitSource) say(...placeWords(), Infinity); })
    .catch(() => { hitSource = null; });

  function say(text: string, detail: string, forS: number) {
    captionText = text;
    captionDetail = detail;
    captionUntil = now() + forS;
    caption.set(text, detail);
  }

  function status() {
    const lit = e.litIds("near").length;
    const key = `${stage}|${lit}|${captionText}|${captionDetail}`;
    if (key === lastStatus) return;
    lastStatus = key;
    o.onStatus({ stage, lit, whole: wholeCount, caption: captionText, detail: captionDetail });
  }

  function place() {
    placement = surface ? placeOnSurface(surface, head) : placeInFront(head, headQ);
    table.matrix.copy(tableMatrix(placement));
    table.matrixWorldNeedsUpdate = true;
    reticle.visible = false;
    props.visible = true;
    endBtn.mesh.visible = true;
    corners.material.opacity = 0.3;
    stage = "playing";
    started = true;
    e.start(now());
    say(`Find every whole ${words.one}`, o.dwell
      ? `Look at one and hold still to ${words.verb} it. Leave the ${words.flawed}.`
      : `Pinch one to ${words.verb} it. Leave the ${words.flawed}.`, 6);
    // The words move above the far edge of the table, out of the way of the objects.
    caption.mesh.position.copy(new Vector3(0, -6, -102).applyMatrix4(table.matrix));
    caption.mesh.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), placement.yaw);
  }

  function finishRound(t: number) {
    stage = "done";
    doneAt = t;
    ring.visible = false;
    endBtn.mesh.visible = false;
    beamMat.opacity = 0;
    say("Round over", "Take the headset off to see your search.", Infinity);
  }

  function pinchItem(id: number, hand?: "L" | "R") {
    if (!placement) return;
    const it = e.items("near").find((i) => i.id === id);
    if (!it) return;
    const t = now();
    const kind: PinchKind = e.pinch(t, id, headYawDeg(headQ, placement), hand);
    if (kind === "lit") { litAt.set(id, t); playAt(fx, "light", it.x, -28, -65 + it.u); }
    else if (kind === "chipped") playAt(fx, "tick", it.x, -28, -65 + it.u);
  }

  function pointedAt(c: XRTargetRaySpace) {
    raycaster.setFromXRController(c);
    return raycaster.intersectObjects(pickables, false).find((h) => h.object.visible && (h.object === endBtn.mesh ? endBtn.mesh.visible : props.visible));
  }

  function onSelect(c: XRTargetRaySpace) {
    if (stage === "placing") return place();
    if (stage !== "playing") return;
    const hit = pointedAt(c);
    if (!hit) return;
    if (hit.object === endBtn.mesh) { e.finish(now()); return; }
    if (o.dwell) return;
    const src = c.userData.source as XRInputSource | null;
    pinchItem(hit.object.userData.id as number, handOf(src?.handedness));
  }

  function onVisibility() {
    if (stage === "done" || !started) return;
    const t = now();
    if (session.visibilityState === "visible" && stage === "paused") {
      e.resume(t);
      stage = "playing";
      say("Carry on", "", 2);
    } else if (session.visibilityState !== "visible" && stage === "playing") {
      e.pause(t);
      stage = "paused";
      say("Paused", "Close the menu to carry on.", Infinity);
    }
    status();
  }
  session.addEventListener("visibilitychange", onVisibility);

  const fwd = new Vector3();
  const tmp = new Vector3();
  function frame(_time: number, xf?: XRFrame) {
    const t = now();
    const pose = xf?.getViewerPose(ref);
    if (pose) {
      const p = pose.transform.position, q = pose.transform.orientation;
      head.set(p.x, p.y, p.z);
      headQ.set(q.x, q.y, q.z, q.w);
    }

    if (stage === "placing") {
      surface = null;
      const results = hitSource && xf ? xf.getHitTestResults(hitSource) : [];
      const hp = results[0]?.getPose(ref);
      if (hp) {
        const m = hp.transform.matrix;
        // Only flat, level surfaces: a table, not a wall.
        if (m[5] > 0.85) {
          surface = new Vector3(m[12], m[13], m[14]);
          reticle.matrix.fromArray(m);
          reticle.matrixWorldNeedsUpdate = true;
        }
      }
      reticle.visible = !!surface;
      const breathe = reduce ? 1 : 1 + 0.08 * Math.sin(t * 3);
      retRing.scale.set(breathe, 1, breathe);
      const preview = surface ? placeOnSurface(surface, head) : placeInFront(head, headQ);
      table.matrix.copy(tableMatrix(preview));
      table.matrixWorldNeedsUpdate = true;
      table.visible = true;
      corners.material.opacity = reduce ? 0.9 : 0.65 + 0.3 * Math.sin(t * 3);
      // The words float a little below eye level, about an arm's length ahead.
      fwd.set(0, 0, -1).applyQuaternion(headQ).setY(0).normalize();
      if (fwd.lengthSq() > 0) {
        caption.mesh.position.copy(head).addScaledVector(fwd, 0.8).add(tmp.set(0, -0.1, 0));
        caption.mesh.lookAt(head.x, caption.mesh.position.y, head.z);
      }
      // Look and hold: the table is set once the head has stayed within a few degrees for a moment.
      if (o.dwell) {
        const yaw = (headingOf(headQ) * 180) / Math.PI;
        if (!still || Math.abs(yaw - still.yaw) > 4) still = { yaw, since: t };
        else if (t - still.since > DWELL_S + 1) place();
      }
    }

    if (stage === "playing" && placement) {
      const f = e.tick(t, headYawDeg(headQ, placement));
      const hs = f.cueSide === "R" ? "right" : "left";
      const sideX = f.cueSide === "R" ? 40 : -40;
      if (f.cue === "hint1" && f.cueCentre) {
        playAt(bell, "bell", 0, -20, -65, bellGain);
        cueKind = "centre"; cueUntil = t + 1.4;
        say("A bell from the middle", "", 2.5);
      } else if (f.cue === "hint1") {
        if (f.cueSound) playAt(bell, "bell", sideX, -20, -65, bellGain);
        cueKind = "hint1"; cueUntil = t + 1.4;
        say(f.cueSound ? `A bell from your ${hs}` : `A light on your ${hs}`, "", 2.5);
      } else if (f.cue === "hint2") {
        if (!f.cueLight) playAt(bell, "bell", sideX, -20, -65, bellGain);
        cueKind = "hint2"; cueUntil = t + 3;
        say(f.cueLight ? `The light sweeps from your ${hs}` : `The bell again, from your ${hs}`, "", 3);
      }
      if (t > cueUntil) cueKind = "none";
      beam.position.x = f.cueSide === "R" ? 35 : -35;
      const pulse = cueKind === "hint1" && !reduce ? 0.55 + 0.45 * Math.sin(t * 10.5) : 1;
      // Bell only: the caption still says what happened, but no light shows.
      beamMat.opacity = !lightOn ? 0 : cueKind === "hint1" || cueKind === "hint2" ? 0.85 * pulse : BEAM_OPACITY[f.beamLevel] ?? 0;

      let endHover = false;
      for (const c of controllers) if (c.userData.source && pointedAt(c)?.object === endBtn.mesh) endHover = true;
      let endProgress = 0;
      if (o.dwell && !f.paused) {
        raycaster.ray.origin.copy(head);
        raycaster.ray.direction.set(0, 0, -1).applyQuaternion(headQ);
        const obj = raycaster.intersectObjects(pickables, false)[0]?.object;
        const id = obj === endBtn.mesh ? -1 : ((obj?.userData.id as number | undefined) ?? null);
        if (id === null) hover = null;
        else if (hover?.id !== id) hover = { id, since: t };
        const ob = hover && hover.id >= 0 ? objects.find((x) => x.hit.userData.id === hover!.id) : undefined;
        ring.visible = !!ob;
        if (hover?.id === -1) {
          endHover = true;
          endProgress = Math.min(1, (t - hover.since) / END_HOLD_S);
          if (endProgress >= 1) e.finish(t);
        } else if (ob && hover) {
          const p = Math.min(1, (t - hover.since) / DWELL_S);
          const r = (sizeCm / 2 + 1.4) * (1.45 - 0.45 * p);
          ring.scale.set(r, r, 1);
          ring.position.set(ob.group.position.x, -29.7, ob.group.position.z);
          if (p >= 1) { const hid = hover.id; hover = { id: hid, since: Infinity }; pinchItem(hid); }
        }
      }
      endBtn.set(endHover, endProgress);
      if (e.phase === "replay" || e.phase === "report") finishRound(t);
    }

    // Rays reach as far as what they point at, with a small cursor there.
    for (const c of controllers) {
      const line = c.userData.line as Line;
      const cursor = c.userData.cursor as Mesh;
      if (!line.visible) { cursor.visible = false; continue; }
      const hit = stage === "playing" ? pointedAt(c) : undefined;
      line.scale.z = hit ? hit.distance : 0.6;
      cursor.visible = !!hit;
      if (hit) { cursor.position.copy(hit.point); cursor.lookAt(head); }
    }
    // Joint spheres for tracked hands in the virtual room.
    for (const h of hands) {
      const joints = (h as unknown as { joints?: Record<string, Group & { jointRadius?: number }> }).joints;
      if (!joints) continue;
      for (const j of Object.values(joints)) {
        if (j.children.length === 0) j.add(new Mesh(jointGeo, jointMat));
        j.children[0].scale.setScalar(j.jointRadius ?? 0.008);
      }
    }

    // Lit objects show their flame: it catches over a third of a second, then sways slowly. It never flickers.
    const lit = new Set(e.litIds("near"));
    let litCount = 0;
    tmp.set(0, 0, 0);
    objects.forEach((ob, i) => {
      const id = ob.hit.userData.id as number;
      const on = lit.has(id);
      ob.flame.visible = on;
      ob.body.material = on ? ob.litMat : ob.base;
      if (on) {
        litCount++;
        tmp.add(ob.group.position);
        const since = litAt.has(id) ? t - litAt.get(id)! : IGNITE_S;
        const grow = reduce ? 1 : 1 - Math.pow(1 - Math.min(1, since / IGNITE_S), 3);
        const s = reduce ? 1 : 1 + 0.05 * Math.sin(t * 2.6 + sway[i]);
        if (o.theme !== "apples") ob.flame.scale.set(grow, grow * s, grow);
        else ob.flame.scale.setScalar(grow);
      }
    });
    flameLight.intensity = Math.min(0.014, litCount * 0.0022);
    if (litCount) flameLight.position.set(tmp.x / litCount, -15, tmp.z / litCount);

    caption.mesh.visible = t < captionUntil;
    status();
    if (stage === "done" && t - doneAt > DONE_HOLD_S && !ending) { ending = true; void session.end().catch(() => {}); }
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  function cleanup() {
    if (ended) return;
    ended = true;
    const t = now();
    renderer.setAnimationLoop(null);
    session.removeEventListener("visibilitychange", onVisibility);
    hitSource?.cancel();
    if (started) e.finish(t); // a no-op once the round has ended by itself
    if (bell?.isPlaying) bell.stop();
    if (fx?.isPlaying) fx.stop();
    kit.dispose();
    beamTex.dispose();
    caption.dispose();
    endBtn.dispose();
    room?.dispose();
    clothMat.dispose();
    linen?.dispose();
    jointGeo.dispose();
    jointMat.dispose();
    env.dispose();
    pmrem.dispose();
    renderer.dispose();
    holder.remove();
    o.onEnd({ played: started, t });
  }
  session.addEventListener("end", cleanup);
  status();

  return { end: () => { void session.end().catch(() => cleanup()); } };
}

/** A pointer ray that fades out along its length (one metre long; scaled to what it reaches). */
function pointerRay(): Line {
  const geo = new BufferGeometry().setFromPoints([new Vector3(0, 0, 0), new Vector3(0, 0, -1)]);
  geo.setAttribute("color", new BufferAttribute(new Float32Array([1, 0.72, 0.35, 0.9, 1, 0.72, 0.35, 0]), 4));
  const line = new Line(geo, new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  line.visible = false;
  return line;
}

/** Four L-shaped marks at the corners of a w × d rectangle, lying flat. */
function cornerMarks(w: number, d: number, len: number): LineSegments<BufferGeometry, LineBasicMaterial> {
  const x = w / 2, z = d / 2;
  const pts: number[] = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    pts.push(sx * x, 0, sz * (z - len), sx * x, 0, sz * z, sx * x, 0, sz * z, sx * (x - len), 0, sz * z);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
  return new LineSegments(geo, new LineBasicMaterial({ color: FLAME, transparent: true, opacity: 0.9, depthWrite: false }));
}

/** A plain evening room for headsets without passthrough: a wooden table on a plank floor, a rug, a window at dusk. */
function buildRoom(table: Group) {
  const woodTex = woodTexture("#6b4630", 3);
  const floorTex = woodTexture("#3a2618", 9);
  floorTex.repeat.set(6, 6);
  const wood = new MeshStandardMaterial({ color: "#ffffff", map: woodTex, roughness: 0.55, metalness: 0.02 });
  const floorMat = new MeshStandardMaterial({ color: "#ffffff", map: floorTex, roughness: 0.8 });
  const wallMat = new MeshStandardMaterial({ color: "#3d3531", roughness: 1 });
  const top = new Mesh(new BoxGeometry(130, 3, 90), wood);
  top.position.set(0, -31.5, -70);
  table.add(top);
  for (const [x, z] of [[-60, -30], [60, -30], [-60, -110], [60, -110]]) {
    const leg = new Mesh(new BoxGeometry(5, 72, 5), wood);
    leg.position.set(x, -69, z);
    table.add(leg);
  }
  const floor = new Mesh(new PlaneGeometry(800, 800), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -105;
  table.add(floor);
  const rugTex = rugTexture();
  const rugMat = new MeshStandardMaterial({ color: "#ffffff", map: rugTex, roughness: 1 });
  const rug = new Mesh(new PlaneGeometry(220, 160), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, -104.8, -70);
  table.add(rug);
  const wall = new Mesh(new PlaneGeometry(800, 400), wallMat);
  wall.position.set(0, 50, -230);
  table.add(wall);
  for (const sx of [-1, 1]) {
    const side = new Mesh(new PlaneGeometry(600, 400), wallMat);
    side.rotation.y = -sx * Math.PI / 2;
    side.position.set(sx * 230, 50, -80);
    table.add(side);
  }
  // A window at dusk on the far wall: the only bright thing in the room besides the lamps.
  const dusk = new CanvasTexture(duskCanvas());
  dusk.colorSpace = SRGBColorSpace;
  const winMat = new MeshBasicMaterial({ map: dusk });
  const win = new Mesh(new PlaneGeometry(120, 80), winMat);
  win.position.set(0, 40, -229);
  table.add(win);
  const frameMat = new MeshStandardMaterial({ color: "#2a1b12", roughness: 0.7 });
  for (const [w, h, x, y] of [[126, 4, 0, 82], [126, 4, 0, -2], [4, 84, -61, 40], [4, 84, 61, 40], [3, 80, 0, 40]] as const) {
    const bar = new Mesh(new BoxGeometry(w, h, 3), frameMat);
    bar.position.set(x, y, -228);
    table.add(bar);
  }
  // A warm lamp above and behind, so the table isn't lit by the window alone.
  const lamp = new PointLight("#ffd6a0", 0.8, 8, 2);
  lamp.position.set(-80, 120, -40);
  table.add(lamp);
  return {
    dispose: () => {
      for (const d of [woodTex, floorTex, rugTex, dusk, wood, floorMat, wallMat, frameMat, rugMat, winMat]) d.dispose();
    },
  };
}

/** Woven linen for the cloth in the virtual room: a fine, soft cross-weave. */
function linenTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f6f0e6";
  g.fillRect(0, 0, 256, 256);
  let a = 17;
  const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  for (let i = 0; i < 256; i += 2) {
    g.fillStyle = `rgba(120,95,70,${0.04 + rnd() * 0.06})`;
    g.fillRect(0, i, 256, 1);
    g.fillStyle = `rgba(120,95,70,${0.03 + rnd() * 0.05})`;
    g.fillRect(i, 0, 1, 256);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(4, 2.6);
  return t;
}

function duskCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 170;
  const g = c.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, 170);
  sky.addColorStop(0, "#1d2350");
  sky.addColorStop(0.55, "#6a4a78");
  sky.addColorStop(0.85, "#e88a4f");
  sky.addColorStop(1, "#f3b26a");
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 170);
  // Low rooftops against the glow.
  g.fillStyle = "#140f1c";
  g.beginPath();
  g.moveTo(0, 170);
  for (const [x, y] of [[0, 140], [30, 140], [30, 128], [70, 128], [70, 146], [110, 146], [110, 120], [150, 120], [150, 138], [200, 138], [200, 130], [256, 130], [256, 170]]) g.lineTo(x, y);
  g.fill();
  return c;
}

function rugTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 186;
  const g = c.getContext("2d")!;
  g.fillStyle = "#3a2422";
  g.fillRect(0, 0, 256, 186);
  g.strokeStyle = "#7a5a3c";
  g.lineWidth = 5;
  g.strokeRect(12, 12, 232, 162);
  g.strokeStyle = "#2b2f40";
  g.lineWidth = 3;
  g.strokeRect(24, 24, 208, 138);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** A floating caption card: a title and an optional smaller line, about 52 cm wide in the headset. */
function makeCaption() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 288;
  const g = c.getContext("2d")!;
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  const mesh = new Mesh(new PlaneGeometry(0.52, 0.52 * (288 / 1024)), new MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, side: DoubleSide, toneMapped: false }));
  mesh.renderOrder = 20;
  const font = (w: number, px: number) => `${w} ${px}px "Atkinson Hyperlegible Next Variable", Mukta, system-ui, sans-serif`;
  function set(title: string, detail: string) {
    g.clearRect(0, 0, c.width, c.height);
    roundRect(g, 6, 6, c.width - 12, c.height - 12, 44);
    g.fillStyle = "rgba(18,17,40,0.9)";
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = "rgba(252,165,51,0.38)";
    g.stroke();
    diyaGlyph(g, 92, c.height / 2 + 4);
    const left = 168, width = c.width - left - 56;
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    let tp = 56;
    g.font = font(650, tp);
    while (tp > 36 && g.measureText(title).width > width) { tp -= 2; g.font = font(650, tp); }
    const lines = detail ? wrapText(g, detail, width, font(450, 38)).slice(0, 2) : [];
    const block = tp + (lines.length ? 14 + lines.length * 46 : 0);
    let y = c.height / 2 - block / 2 + tp * 0.8;
    g.fillStyle = CREAM;
    g.font = font(650, tp);
    g.fillText(title, left, y);
    g.font = font(450, 38);
    g.fillStyle = "rgba(255,247,236,0.82)";
    y += 14;
    for (const l of lines) { y += 46; g.fillText(l, left, y - 6); }
    tex.needsUpdate = true;
  }
  return { mesh, set, dispose: () => { tex.dispose(); (mesh.material as MeshBasicMaterial).dispose(); mesh.geometry.dispose(); } };
}

/** The End button: a pill that brightens when pointed at and fills while looked at. About 11 cm wide. */
function makeButton(label: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 176;
  const g = c.getContext("2d")!;
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  const mesh = new Mesh(new PlaneGeometry(11, 11 * (176 / 512)), new MeshBasicMaterial({ map: tex, transparent: true, side: DoubleSide, toneMapped: false, depthWrite: false }));
  let shown = "";
  function set(hover: boolean, progress: number) {
    const key = `${hover}|${Math.round(progress * 20)}`;
    if (key === shown) return;
    shown = key;
    g.clearRect(0, 0, c.width, c.height);
    roundRect(g, 6, 6, c.width - 12, c.height - 12, 82);
    g.fillStyle = hover ? "rgba(36,33,70,0.96)" : "rgba(18,17,40,0.86)";
    g.fill();
    if (progress > 0) {
      g.save();
      g.clip();
      g.fillStyle = "rgba(252,165,51,0.35)";
      g.fillRect(6, 6, (c.width - 12) * progress, c.height - 12);
      g.restore();
    }
    g.lineWidth = hover ? 6 : 3;
    g.strokeStyle = hover ? FLAME : "rgba(255,247,236,0.35)";
    roundRect(g, 6, 6, c.width - 12, c.height - 12, 82);
    g.stroke();
    // A stop square, then the word.
    g.fillStyle = CREAM;
    roundRect(g, 86, 66, 44, 44, 8);
    g.fill();
    g.font = `650 60px "Atkinson Hyperlegible Next Variable", Mukta, system-ui, sans-serif`;
    g.textBaseline = "middle";
    g.textAlign = "left";
    g.fillText(label, 156, 90);
    tex.needsUpdate = true;
  }
  set(false, 0);
  return { mesh, set, dispose: () => { tex.dispose(); (mesh.material as MeshBasicMaterial).dispose(); mesh.geometry.dispose(); } };
}

/** Purna's diya mark, drawn on a canvas: a clay bowl with a flame. */
function diyaGlyph(g: CanvasRenderingContext2D, cx: number, cy: number) {
  const flame = g.createLinearGradient(cx, cy - 58, cx, cy + 4);
  flame.addColorStop(0, "#ff8a2a");
  flame.addColorStop(0.6, "#ffc44d");
  flame.addColorStop(1, "#fff4c2");
  g.fillStyle = flame;
  g.beginPath();
  g.moveTo(cx, cy - 58);
  g.bezierCurveTo(cx + 22, cy - 26, cx + 18, cy + 2, cx, cy + 2);
  g.bezierCurveTo(cx - 18, cy + 2, cx - 22, cy - 26, cx, cy - 58);
  g.fill();
  const clay = g.createLinearGradient(cx, cy, cx, cy + 40);
  clay.addColorStop(0, "#e08a4c");
  clay.addColorStop(1, "#a9542a");
  g.fillStyle = clay;
  g.beginPath();
  g.moveTo(cx - 46, cy + 6);
  g.quadraticCurveTo(cx, cy + 12, cx + 46, cy + 6);
  g.quadraticCurveTo(cx + 34, cy + 44, cx, cy + 44);
  g.quadraticCurveTo(cx - 34, cy + 44, cx - 46, cy + 6);
  g.fill();
}

function wrapText(g: CanvasRenderingContext2D, text: string, width: number, font: string): string[] {
  g.font = font;
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > width && line) { out.push(line); line = w; } else line = next;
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
