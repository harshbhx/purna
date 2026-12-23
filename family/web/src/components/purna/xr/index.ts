// A sitting in a headset, on /xr: one WebXR session with the whole of Purna in it. Find the table, choose what's on it, play
// a round, say how it felt, watch its flower grow, and go again or stop, without ever taking the headset off to press a
// button on a page. The same PurnaEngine as the Lens and /play decides everything in a round, and lib/xr-flow.ts which
// screen comes next; this opens the session, keeps the frame going and joins the parts: placing, choosing, the round, the
// flower. The page owns the settings and keeps the rounds.
//
// It works with whatever the device offers: a hand's pinch or touch, eyes with a pinch, a controller, a phone's tap, or the
// head alone (look and hold).
//
// Rules, as on the Lens: during a round there's nothing in view but the table: no score, no timer, and nothing ever points
// at one thing on it. Every sound also shows as words. Nothing is fixed to the head. The light never flickers.
import { AudioContext as ThreeAudioContext, Color, Group, PerspectiveCamera, Quaternion, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from "three";
import type { PurnaEngine } from "../../../../../../Assets/Scripts/Core/PurnaEngine";
import { DWELL_S, NEAR_FIELD, type Comfort, type Hand, type Theme, type Side } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import type { Lang } from "@/lib/lang";
import type { SessionJson } from "@/lib/types";
import { Voice } from "@/lib/voice";
import { after, type Screen, type Step } from "@/lib/xr-flow";
import { headingOf, headYawDeg, placeInFront, shelfFrame, tableFrame, tableMatrix, wrap, type Placement } from "@/lib/xr-math";
import { meetsBall } from "./aim";
import { Choosing, Lesson } from "./choosing";
import { Flower, lying } from "./flower";
import { Hands } from "./hands";
import type { PillSpec, ShelfSpec } from "./layout";
import { Marks } from "./marks";
import { fetchModels, ROOM } from "./models";
import { soft } from "./pieces";
import { Placing } from "./placing";
import { Gaze, listen, Pointing, type Aim } from "./pointing";
import { Room } from "./room";
import { Play, Round } from "./round";
import { Sheet } from "./sheet";
import { Shelf } from "./shelf";
import { Slabs } from "./slabs";
import { Sound } from "./sound";
import { noticed, type Stage, type Touch, type XrSet, type XrWords } from "./stage";
import { Table } from "./table";

export { fetchModels };
export type { XrSet, XrWords };
export type XrMode = "immersive-ar" | "immersive-vr";

export interface XrStatus {
  screen: Screen;
  /** How many are found, of how many whole ones; both 0 when there's no round on the table. */
  found: number; whole: number;
  /** What the person is told in the headset: also shown on the page, and read out there. */
  caption: string; detail: string;
  /** The buttons in view, for a phone, where the page lies over the camera's picture and shows them itself. */
  pills: { id: string; label: string; main: boolean }[];
}

export interface XrOptions {
  mode: XrMode;
  sounds: { bell: string; light: string; tick: string };
  words: XrWords;
  /** The language it reads aloud in. */
  lang: Lang;
  /** A page element to show over a phone's camera view (WebXR DOM overlay), where the device supports it. */
  overlay?: HTMLElement | null;
  /** The settings as they stand now: asked again before every round. */
  set: () => XrSet;
  /** Something chosen inside the headset, to keep on this device the way the page keeps it. */
  change: (patch: { theme?: Theme; side?: Side; learned?: true }) => void;
  /** Sets the next table. The page makes the engine, from the settings or from the round a therapist chose. */
  deal: () => PurnaEngine;
  /** A round has ended: the page keeps it, and gives back the record its flower is made from. */
  keep: (e: PurnaEngine, startedAt: string, t: number) => SessionJson;
  /** How that round felt: kept with it. */
  felt: (c: Comfort) => SessionJson;
  /** Whether it's time for a rest (about ten minutes of practice in one sitting). */
  restDue: () => boolean;
  onStatus: (s: XrStatus) => void;
  /** The session is over. `rounds`: how many were played and kept. `cut`: it was closed in the middle of a check. */
  onEnd: (r: { rounds: number; cut: boolean }) => void;
}

export interface XrHandle {
  end: () => void;
  /** Presses a button that's in view, by its id: for the page's own copy of it. */
  press: (id: string) => void;
}

/** How long the words for a new round, and for a hint, stay up (seconds). */
const FIND_S = 7, BELL_S = 2.5;
/** Look and hold: how long for a button (seconds). */
const HOLD_S = 2;
/** Look and hold: how long the headset may take to find the table before it's set in front of them anyway (seconds). */
const LOOK_S = 8;
/** The evening table settles in front of the person during their first moment, then stays put (seconds). */
const SETTLE_S = 0.9;
/** How long the advice stays up after "Dizzy" before the headset closes by itself (seconds). */
const STOP_S = 9;

/** The features worth asking for. None is required: everything works without each of them. */
function sessionInit(overlay: HTMLElement | null | undefined): XRSessionInit {
  const optionalFeatures = ["hit-test", "hand-tracking"];
  if (!overlay) return { optionalFeatures };
  return { optionalFeatures: [...optionalFeatures, "dom-overlay"], domOverlay: { root: overlay } };
}

/** Opens the headset. Call it straight from a click: browsers only open headset sessions from a user gesture. */
export async function startXr(o: XrOptions): Promise<XrHandle> {
  const xr = navigator.xr;
  if (!xr) throw new Error("This browser has no WebXR.");
  // Sound needs the same gesture: wake the audio context now, before anything waits. No sound is no reason to stop.
  try { void ThreeAudioContext.getContext().resume().catch(() => {}); } catch { /* no Web Audio here */ }
  const session = await xr.requestSession(o.mode, sessionInit(o.overlay));
  try { return await run(session, o); }
  catch (err) { void session.end().catch(() => {}); throw err; } // nothing was drawn: don't leave them in an empty headset
}

/** Words are drawn with the letters that have arrived: wait a moment for the right ones, but never long. */
const letters = () => Promise.race([
  Promise.all(['760 64px "Gabarito Variable"', '520 42px "Atkinson Hyperlegible Next Variable"', '500 42px "Purna Digits"', "600 64px Mukta"].map((f) => document.fonts?.load(f, "Aa 123").catch(() => []))),
  new Promise((ok) => setTimeout(ok, 1500)),
]);

async function run(session: XRSession, o: XrOptions): Promise<XrHandle> {
  const own = o.mode === "immersive-ar", w = o.words, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // On a phone the page lies over the camera's picture, with these words and real buttons of its own.
  const phone = session.domOverlayState?.type === "screen";
  if (phone) o.overlay?.setAttribute("data-camera", "");
  let set = o.set();

  // ---- the stage -------------------------------------------------------------------------------------------------
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.info.autoReset = false;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local");
  renderer.xr.setFramebufferScaleFactor(own ? 1.2 : 1);   // sharper words; there's little else to draw over someone's own room
  // The canvas lives in a hidden holder: a headset draws it itself, and the page never shows it.
  const holder = document.createElement("div");
  holder.hidden = true;
  renderer.domElement.setAttribute("aria-hidden", "true");
  holder.appendChild(renderer.domElement);
  document.body.appendChild(holder);
  const inputs = listen(renderer);
  await renderer.xr.setSession(session);
  renderer.xr.setFoveation(own ? 0.5 : 0.7);
  const ref = renderer.xr.getReferenceSpace()!;
  await letters();

  const scene = new Scene(), camera = new PerspectiveCamera(70, 1, 0.05, 60);
  if (!own) scene.background = new Color("#08040b");
  scene.add(camera);
  const sheet = new Sheet(), table = new Table(renderer, own, calm);
  const room = new Group();                       // everything in it is measured in centimetres
  room.scale.setScalar(0.01);
  const spot = new Group();                       // where the table is: its origin is at the eyes, as in Core
  spot.matrixAutoUpdate = spot.visible = false;
  spot.add(table.group);
  table.group.position.set(NEAR_FIELD.centerX, NEAR_FIELD.centerY, NEAR_FIELD.centerZ);
  scene.add(room, spot);
  const flat = new Marks(sheet, 160, 2), slabs = new Slabs(8, 3), over = new Marks(sheet, 40, 4), cursors = new Marks(sheet, 8, 9, false);
  table.group.add(flat.mesh);
  room.add(slabs.mesh, over.mesh, cursors.mesh);

  const eye = new Vector3(), stage: Stage = { sheet, table, flat, slabs, over, words: w, calm, own, phone, eye, sound: new Sound(camera, table.group, o.sounds) };
  const shade = flat.take().cut(soft(sheet)).ink([0.02, 0, 0.04]);   // the shelf's shadow on the table
  const choosing = new Choosing(stage), lesson = new Lesson(stage), play = new Play(stage), placing = new Placing(stage), flower = new Flower(stage), shelf = new Shelf(slabs, over, sheet, calm);
  table.group.add(flower.group);
  const evening = own ? null : new Room(scene, renderer, ROOM), hands = own ? null : new Hands(renderer, scene);

  // ---- where things are -------------------------------------------------------------------------------------------
  const t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
  const head = new Vector3(), headQ = new Quaternion(), ahead = new Vector3(), v = new Vector3(), tableNow = lying(), tableBack = lying();
  let seenAt = -1, last = 0, placement: Placement | null = null, hitSource: XRHitTestSource | null = null, settled = own;
  let screen: Screen = own ? "place" : "choose", since = 0, ended = false, closing = false;
  let round: Round | null = null, kept: SessionJson | null = null, rounds = 0;

  function setAt(p: Placement) {
    placement = p;
    spot.matrix.copy(tableMatrix(p));
    spot.matrixWorldNeedsUpdate = spot.visible = true;
    tableNow.copy(tableFrame(p));
    tableBack.copy(tableNow).invert();
    evening?.place(head, p.yaw);
  }

  // ---- what's said ------------------------------------------------------------------------------------------------
  // Read out as well as shown, from no side in particular: the voice is in both ears, like someone sitting with them.
  const voice = new Voice(() => { try { const context = ThreeAudioContext.getContext() as AudioContext; return { context, out: context.destination }; } catch { return null; } }, o.lang);
  const aloud = (...lines: string[]) => { if (set.aloud) voice.say(...lines); };
  let spoken: ShelfSpec = {}, spokenUntil = Infinity, said = 0, strayed = -1, lastStatus = "";
  /** Puts words on the shelf. `tops`: the highest edges in front of it, in the table's centimetres, for it to hang clear of. */
  function say(spec: ShelfSpec, forS = Infinity, tops: { y: number; z: number }[] = []) {
    spoken = spec;
    spokenUntil = now() + forS;
    if (!phone) {
      const at = screen === "place" ? null : placement, high = at ? eye.y - tableNow.elements[13] : 0;
      const raise = Math.max(0, ...tops.map((p) => high - ((high - p.y) * 96.5) / (65 - p.z) - 0.4));
      shelf.frame.copy(shelfFrame(eye, at, shelf.size(spec).h, headingOf(headQ), raise));
      shelf.show(spec);
    }
    gaze?.fresh(now());
    status();
  }
  function quiet() { spoken = {}; spokenUntil = Infinity; shelf.hide(); status(); }
  function status() {
    const pills = [...(spoken.pills ?? []), ...(screen === "round" ? [{ id: "finish", label: end() } as PillSpec] : [])].map((p) => ({ id: p.id, label: p.above ? `${p.above}: ${p.label}` : p.label, main: !!p.main }));
    const s: XrStatus = { screen, found: round?.found ?? 0, whole: round?.whole ?? 0, caption: spoken.title ?? spoken.pair?.join(" ") ?? "", detail: spoken.line ?? "", pills }, key = JSON.stringify(s);
    if (key === lastStatus) return;
    lastStatus = key;
    o.onStatus(s);
  }
  const sayPlace = () => { said = headingOf(headQ); strayed = -1; say({ title: w.place, line: placeLine() }); };
  const placeLine = () => (set.dwell || hitSource ? w.placeHow : w.placeOutline);
  /** The word on the button that ends a round. */
  const end = () => (set.check ? w.check.done : w.end);
  function sayChoice() {
    const pills: PillSpec[] = [{ id: "start", label: w.start, main: true }, ...(set.theirs ? [] : [{ id: "side", label: set.side === "R" ? w.right : w.left, above: w.miss }])];
    say({ title: set.check ? w.check.title : set.theirs ? w.theirs : w.choose, line: set.check ? w.check.line : undefined, pills, middle: "start", easy: noticed(set.side) }, Infinity, choosing.tops);
  }

  // ---- from one screen to the next ----------------------------------------------------------------------------------
  function go(step: Step) {
    const next = after(screen, step, { learn: o.set().learn, theirs: set.theirs || set.check });
    if (next === screen) return;
    const from = screen;
    screen = next;
    since = now();
    enter(from);
  }

  function enter(from: Screen) {
    const t = now();
    if (from === "choose") choosing.hide(t);
    if (from === "learn") { lesson.hide(t); o.change({ learned: true }); }
    if (from === "flower") { flower.sink(); round = null; }
    switch (screen) {
      case "place": sayPlace(); aloud(w.place, placeLine()); break;
      case "choose": set = o.set(); choosing.show(t, set.theme, set.side, set.theirs || set.check); sayChoice(); aloud(...(set.check ? w.check.aloud : [set.theirs ? w.theirs : w.choose])); break;
      case "learn": lesson.show(t, set.theme, set.side); say({ pair: noticed(set.side) > 0 ? [w.broken, w.whole] : [w.whole, w.broken], pills: [{ id: "ok", label: w.ok, main: true }] }, Infinity, lesson.tops); aloud(w.whole, w.broken); break;
      case "round":
        if (from === "paused") { round?.e.resume(t); quiet(); } else { begin(t); say({ title: w.find[set.theme], line: w.how(set.theme) }, FIND_S); aloud(w.find[set.theme], w.how(set.theme)); }
        break;
      case "paused": round?.e.pause(t); table.cue = "none"; voice.hush(); say({ title: w.paused, pills: [{ id: "on", label: w.on, main: true }, { id: "finish", label: end() }], middle: "on", easy: noticed(set.side) }); break;
      case "feel": endRound(t); voice.hush(); quiet(); break;                                               // the question comes a moment later, once the last lamp has caught
      case "dizzy": say({ title: w.stop, line: w.stopB }); aloud(w.stop, w.stopB); break;
      case "flower": voice.hush(); quiet(); if (kept) flower.grow(kept, t + 0.45, placement ? eye.y - tableNow.elements[13] : 40); break;
      case "done": voice.hush(); quiet(); break;
    }
  }

  function begin(t: number) {
    set = o.set();
    kept = null;
    // In the evening room the table stays where it is, unless the person has turned or moved away from it.
    if (!own && placement && (Math.abs(headYawDeg(headQ, placement)) > 25 || Math.hypot(head.x - placement.origin.x, head.z - placement.origin.z) > 0.3)) setAt(placeInFront(head, headQ));
    round = new Round(play, o.deal(), set, t);
    if (!phone) play.place(tableNow, set.side, end());
  }
  function endRound(t: number) {
    if (!round || round.over >= 0) return;
    round.end(t);
    kept = o.keep(round.e, round.startedAt, t);
    rounds++;
  }

  /** After the last petal: the sentence, and what to do next. Someone who's tired, or has practised a while, gets Done first. */
  let told = false;
  function sentence(s: SessionJson) {
    const rest = o.restDue(), tired = s.comfort === "tired", stop = rest || tired, main = stop ? "done" : "again";
    const pills = [{ id: "done", label: w.done, main: stop }, { id: "again", label: w.again, main: !stop }];
    say({ title: w.result(s), line: rest ? w.rest : tired ? w.thanks : undefined, pills, middle: main, easy: noticed(set.side) });
    aloud(...w.resultAloud(s), ...(rest ? [w.rest] : tired ? [w.thanks] : []));
  }

  // ---- pointing and pressing --------------------------------------------------------------------------------------
  const aim: Aim = {
    find(from, way, hit) {
      hit.id = "";
      hit.far = Infinity;
      for (let i = 0; i < shelf.pills.length; i++) { const p = shelf.pills[i], d = p.met(from, way, shelf.frame); if (d >= 0 && d < hit.far) { hit.id = p.id; hit.far = d; hit.button = true; } }
      const f = play.finish.met(from, way, play.frame);
      if (f >= 0 && f < hit.far) { hit.id = "finish"; hit.far = f; hit.button = true; }
      reach((id, x, y, z, r) => { v.set(x, y, z).applyMatrix4(tableNow); const d = meetsBall(from, way, v.x, v.y, v.z, r); if (d >= 0 && d < hit.far) { hit.id = id; hit.far = d; hit.button = false; } });
    },
    within(at, hit) {
      let best = 1.15;
      reach((id, x, y, z, r) => { v.set(x, y, z).applyMatrix4(tableNow); const d = v.distanceTo(at) / r; if (d < best) { best = d; hit.id = id; hit.far = 1; hit.button = false; } });
    },
    under(tip, hit) { for (const p of shelf.pills) { const d = p.under(tip, shelf.frame); if (d < hit.far && d > -4) { hit.id = p.id; hit.far = d; } } },
    press(id, button, hand) {
      if (screen === "place") { if (seenAt >= 0) setTable(); }
      else if (screen === "flower" && !told) flower.hurry(now());
      else if (id) press(id, button, hand);
    },
    down(id) { for (const p of shelf.pills) p.pressed(!!id && p.id === id); play.finish.pressed(id === "finish"); },
  };
  /** Everything on the table that can be picked just now. */
  function reach(each: Touch) { if (screen === "choose") choosing.reach(each); else if (screen === "round") round?.reach(each); }
  const pointing = new Pointing(inputs, scene, room, sheet, cursors, aim);
  const gaze = set.dwell && !phone ? new Gaze(sheet, cursors, pointing, aim, { button: HOLD_S, thing: DWELL_S }) : null;

  const STEPS: Record<string, Step> = { start: "start", ok: "ok", on: "on", finish: "finish", again: "again", done: "done" };
  function press(id: string, button: boolean, hand?: Hand) {
    if (button) stage.sound.press();
    if (id in STEPS) go(STEPS[id]);
    else if (screen === "feel" && (id === "fine" || id === "tired" || id === "dizzy")) { kept = o.felt(id); go(id); }
    else if (screen === "choose" && id === "side") { set = { ...set, side: set.side === "R" ? "L" : "R" }; o.change({ side: set.side }); choosing.turn(now()); sayChoice(); }
    else if (screen === "choose" && id.startsWith("thing:") && !set.theirs && !set.check) {
      const theme = id.slice(6) as Theme, it = choosing.at(theme);
      if (theme === set.theme || !it) return;
      set = { ...set, theme };
      o.change({ theme });
      choosing.pick(theme, now());
      stage.sound.light(it.x, it.z, 0.5);
      status();
    } else if (screen === "round" && round && placement && id.startsWith("item:")) { round.pinch(id, now(), headYawDeg(headQ, placement), hand); status(); }
  }
  function setTable() { if (screen === "place" && placement) { placing.open(now()); go("set"); } }

  // ---- each frame -------------------------------------------------------------------------------------------------
  function place(t: number, dt: number, xf?: XRFrame) {
    setAt(placing.follow(t, dt, placement, (hitSource && xf ? xf.getHitTestResults(hitSource) : [])[0]?.getPose(ref)?.transform.matrix, head, headQ));
    // The words stand still. If the person turns well away from them, they go, and come back in front.
    strayed = Math.abs(wrap(headingOf(headQ) - said)) > 0.7 ? (strayed < 0 ? t : strayed) : -1;
    if (strayed >= 0 && t - strayed > 0.7 && shelf.up) shelf.hide();
    else if (!shelf.up && shelf.seen <= 0.01) sayPlace();
    if (set.dwell && !phone && placing.still(t, ahead, headQ, !!hitSource && t - since < LOOK_S)) setTable();
  }

  function frame(_time: number, xf?: XRFrame) {
    const t = now(), dt = Math.min(0.1, Math.max(0.001, t - last)), pose = xf?.getViewerPose(ref);
    last = t;
    renderer.info.reset();
    if (pose) {
      const p = pose.transform.position, q = pose.transform.orientation;
      head.set(p.x, p.y, p.z);
      headQ.set(q.x, q.y, q.z, q.w);
      eye.copy(head).multiplyScalar(100);
      ahead.set(0, 0, -1).applyQuaternion(headQ);
      if (seenAt < 0) { seenAt = t; if (own) enter("place"); }
    }
    if (seenAt < 0) return;
    if (!settled) { setAt(placeInFront(head, headQ)); if (t - seenAt > SETTLE_S) { settled = true; since = t; enter("place"); } }

    // Time passes, and what it brings.
    if (screen === "place") place(t, dt, xf);
    if (screen === "round" && round && placement && round.tick(t, headYawDeg(headQ, placement), (words) => { voice.hush(); say({ title: words }, BELL_S); })) go("over");      // the bell is heard on its own
    if (screen === "feel" && !spoken.title && round && t - since > (round.found === round.whole ? 1.4 : 0.35)) {
      const q = (id: Comfort, label: string): PillSpec => ({ id, label, feel: id });
      say({ title: w.feel, pills: [q("fine", w.good), q("tired", w.tired), q("dizzy", w.dizzy)] });
      aloud(w.feel, w.good, w.tired, w.dizzy);
    }
    if (screen !== "flower") told = false;
    else if (!told && kept && flower.ready(t)) { told = true; sentence(kept); }
    if (screen === "dizzy" && t - since > STOP_S) go("over");
    if (screen === "done" && t - since > 0.45) return close();   // nothing more is drawn: the session may be gone already
    if (t > spokenUntil) quiet();

    // What's pointed at, then everything that moves.
    const still = screen === "dizzy" || screen === "done", going = screen === "flower" || still;
    pointing.update(eye, !phone && !still && screen !== "place");
    gaze?.update(t, dt, eye, ahead, !still && screen !== "place");
    const { on } = pointing;
    if (gaze?.on) on.add(gaze.on);
    for (let i = 0; i < shelf.pills.length; i++) shelf.pills[i].pointed(on.has(shelf.pills[i].id));
    play.finish.pointed(on.has("finish"));
    placing.update(t, dt, screen === "place" && spot.visible, screen === "round", set.side);
    choosing.update(t, dt, on);
    lesson.update(t, dt);
    if (round && round.update(t, dt, going ? t - since : -1, screen === "round" ? on : null)) round = null;
    play.update(t, dt, screen === "round" && !!round && !phone && t - since > 0.4);
    flower.update(t, dt);
    shelf.step(dt);
    if (screen !== "place") { v.setFromMatrixPosition(shelf.frame).applyMatrix4(tableBack); shade.at(LIE, v.x, -v.z - 1, 0.03, shelf.w * 1.12, 15).alpha(shelf.seen * Math.max(0.16, 0.5 - v.y * 0.035)); }
    hands?.update();
    evening?.update(dt);
    if (spot.visible) table.update(t, dt, head);
    sheet.flush(renderer);
    flat.flush();
    slabs.flush();
    over.flush();
    cursors.flush();
    renderer.render(scene, camera);
    cost();
  }

  // ---- the session itself -----------------------------------------------------------------------------------------
  const onVisibility = () => { if (session.visibilityState !== "visible" && screen === "round") go("menu"); };
  session.addEventListener("visibilitychange", onVisibility);
  // Tapping one of the page's buttons over the camera is not a pinch at whatever lies behind it.
  const onPageButton = (ev: Event) => { if ((ev.target as Element | null)?.closest?.("button")) ev.preventDefault(); };
  o.overlay?.addEventListener("beforexrselect", onPageButton);
  if (own) {
    session.requestReferenceSpace("viewer")
      .then((viewer) => session.requestHitTestSource?.({ space: viewer }))
      .then((src) => { hitSource = src ?? null; if (screen === "place" && hitSource && spoken.title) sayPlace(); })
      .catch(() => { hitSource = null; });
  }

  /** The most any frame has cost, for whoever measures it (e2e/xr.spec.ts): draws and triangles, both eyes. */
  let draws = 0, triangles = 0;
  function cost() {
    const { render } = renderer.info;
    if (render.calls <= draws && render.triangles <= triangles) return;
    draws = Math.max(draws, render.calls);
    triangles = Math.max(triangles, render.triangles);
    if (o.overlay) o.overlay.dataset.drawn = `${draws} ${triangles}`;
  }

  renderer.setAnimationLoop(frame);

  function close() { if (closing) return; closing = true; void session.end().catch(() => cleanup()); }
  function cleanup() {
    if (ended) return;
    ended = true;
    renderer.setAnimationLoop(null);
    session.removeEventListener("visibilitychange", onVisibility);
    o.overlay?.removeEventListener("beforexrselect", onPageButton);
    o.overlay?.removeAttribute("data-camera");
    hitSource?.cancel();
    // Closed in the middle of a round: it still counts, as far as it got. A check doesn't, because half of one can't be laid
    // beside a whole one.
    const during = screen === "round" || screen === "paused", cut = during && set.check;
    if (during && !cut) endRound(now());
    stage.sound.stop();
    voice.hush();
    for (const x of [table, flower, flat, slabs, over, cursors, pointing, hands, evening, sheet]) x?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();                  // a headset's memory is small: give it back now, not whenever
    holder.remove();
    o.onEnd({ rounds, cut });
  }
  session.addEventListener("end", cleanup);
  status();
  return { end: close, press: (id) => press(id, true) };
}
const LIE = lying();
