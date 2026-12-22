// A sitting in a headset, on /xr: one WebXR session with the whole of Purna in it. Find the table, choose what's on it, play
// a round, say how it felt, watch its flower grow, and go again or stop, without ever taking the headset off to press a
// button on a page. The same PurnaEngine as the Lens and /play decides everything (lib/xr-flow.ts only says which screen
// comes next); this draws, listens, times and speaks. The page owns the settings and keeps the rounds.
//
// It works with whatever the device offers: a hand's pinch or touch, eyes with a pinch, a controller, a phone's tap, or the
// head alone (look and hold).
//
// Rules, as on the Lens: during a round there's nothing in view but the table: no score, no timer, and nothing ever points
// at one thing on it. Every sound also shows as words. Nothing is fixed to the head. The light never flickers.
import { AudioContext as ThreeAudioContext, Color, Group, PerspectiveCamera, Quaternion, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from "three";
import type { PurnaEngine } from "../../../../../../Assets/Scripts/Core/PurnaEngine";
import { BELL_GAIN, DWELL_S, NEAR_FIELD, THEMES, type BellVolume, type Comfort, type Hand, type Side, type Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { flowerOf } from "@/lib/flower";
import { pastDrift } from "@/lib/round";
import type { SessionJson } from "@/lib/types";
import { after, type Screen, type Step } from "@/lib/xr-flow";
import { couldBeTable, headingOf, headYawDeg, placeInFront, placeOnSurface, shelfFrame, tableFrame, tableMatrix, wrap, type Placement } from "@/lib/xr-math";
import { pxPerCm, stretch, typeFor } from "@/lib/xr-size";
import { catching } from "../table/motion";
import { meetsBall } from "./aim";
import { settle, smooth, toward } from "./ease";
import { ACROSS, Flower, lying } from "./flower";
import { Hands } from "./hands";
import type { PillSpec, ShelfSpec } from "./layout";
import { Marks, type Mark } from "./marks";
import { Pill } from "./pill";
import { Gaze, listen, Pointing, type Aim } from "./pointing";
import { Room } from "./room";
import { Sheet } from "./sheet";
import { Shelf } from "./shelf";
import { GLASS, Slabs } from "./slabs";
import { Sound } from "./sound";
import { Table, thing, type Mood, type Thing } from "./table";
import { mark as petalPath } from "./mark";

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

/** The settings the next round is played with. */
export interface XrSet {
  theme: Theme; side: Side; large: boolean; bellVolume: BellVolume;
  /** Look and hold, for anyone who can't pinch. */
  dwell: boolean;
  /** The rule hasn't been shown yet for what's on the table. */
  learn: boolean;
  /** Their therapist chose this round. */
  theirs: boolean;
}

export interface XrWords {
  place: string; placeHow: string; placeOutline: string;
  choose: string; theirs: string; start: string; miss: string; left: string; right: string; names: Record<Theme, string>;
  whole: string; broken: string; ok: string;
  find: Record<Theme, string>; how: string;
  bell: (from: Side) => string; bellAhead: string; light: (from: Side) => string;
  paused: string; on: string; end: string;
  feel: string; good: string; tired: string; dizzy: string; stop: string; stopB: string;
  /** The one plain sentence a round comes to, and a count: "2 of 6". */
  result: (s: SessionJson) => string; count: (found: number, of: number) => string;
  again: string; done: string; thanks: string; rest: string;
}

export interface XrOptions {
  mode: XrMode;
  sounds: { bell: string; light: string; tick: string };
  words: XrWords;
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
  /** The session is over. `rounds`: how many were played and kept. */
  onEnd: (r: { rounds: number }) => void;
}

export interface XrHandle {
  end: () => void;
  /** Presses a button that's in view, by its id: for the page's own copy of it. */
  press: (id: string) => void;
}

/** How long the words for a new round, and for a hint, stay up (seconds). */
const FIND_S = 7, BELL_S = 2.5;
/** Look and hold: how long for a button, and for the outline of the table while it's being placed (seconds). */
const HOLD_S = 2, PLACE_HOLD_S = 2.5;
/** The evening table settles in front of the person during their first moment, then stays put (seconds). */
const SETTLE_S = 0.9;
/** How long the advice stays up after "Dizzy" before the headset closes by itself (seconds). */
const STOP_S = 9;
/** Where the five things stand when choosing, from the middle outward: lamps first, then toward the side they notice. */
const PLACES: Record<Theme, number> = { lamps: 0, flowers: 1, cups: -1, apples: 2, biscuits: -2 };
const APART = 13.2, SIZE = 6 * 1.4, LESSON = 12;
/** The order the mark's eight petals open in, from its right to its left. */
const FROM_RIGHT = [2, 0, 1, 3, 5, 7, 6, 4];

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

async function run(session: XRSession, o: XrOptions): Promise<XrHandle> {
  const own = o.mode === "immersive-ar", w = o.words;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // On a phone the page lies over the camera's picture, with these words and real buttons of its own.
  const phone = session.domOverlayState?.type === "screen";
  if (phone) o.overlay?.setAttribute("data-camera", "");
  let set = o.set();
  const dwell = set.dwell;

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

  const scene = new Scene(), camera = new PerspectiveCamera(70, 1, 0.05, 60);
  if (!own) scene.background = new Color("#08040b");
  scene.add(camera);
  const sheet = new Sheet();
  // Words are drawn with the letters that have arrived: wait a moment for the right ones, but never long.
  const fonts = ['760 64px "Gabarito Variable"', '520 42px "Atkinson Hyperlegible Next Variable"', '500 42px "Purna Digits"', "600 64px Mukta"];
  await Promise.race([Promise.all(fonts.map((f) => document.fonts?.load(f, "Aa 123").catch(() => []))), new Promise((ok) => setTimeout(ok, 1500))]);

  const room = new Group();                       // everything in it is measured in centimetres
  room.scale.setScalar(0.01);
  scene.add(room);
  const table = new Table(renderer, own, calm);
  const top = table.group, spot = new Group();
  spot.matrixAutoUpdate = false;
  spot.visible = false;
  spot.add(top);
  top.position.set(NEAR_FIELD.centerX, NEAR_FIELD.centerY, NEAR_FIELD.centerZ);
  scene.add(spot);
  const flat = new Marks(sheet, 128, 2), slabs = new Slabs(8, 3), words = new Marks(sheet, 40, 4), cursors = new Marks(sheet, 10, 9, false);
  top.add(flat.mesh);
  room.add(slabs.mesh, words.mesh, cursors.mesh);

  // What lies on the table, in the order it's drawn: shadows and light first, words last.
  const soft = sheet.cut("soft", 128, 128, (g) => { const f = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) { const v = i / 8; f.addColorStop(v, `rgba(255,255,255,${(1 - v * v) ** 2 * (1 - v * 0.35)})`); } g.fillStyle = f; g.fillRect(0, 0, 128, 128); });
  const lie = lying(), shade = flat.take().cut(soft).ink([0.02, 0.0, 0.04]);
  const flower = new Flower(sheet, flat, calm);
  top.add(flower.group);
  const mats = several(5, () => ({ felt: flat.take(), ring: flat.take() })), glows = several(24, () => flat.take().cut(soft).ink(GLASS.marigold).glow(1));
  const corners = several(4, () => flat.take()), petals = several(8, () => flat.take()), name = flat.take(), counts = several(2, () => ({ number: flat.take(), side: flat.take(), dot: flat.take() })), rising = several(4, () => ({ mark: flat.take(), at: -9, x: 0, z: 0 }));
  drawMarks();
  const shelf = new Shelf(slabs, words, sheet, calm), finish = new Pill(slabs, words);

  const evening = own ? null : new Room(scene, null);
  const hands = own ? null : new Hands(renderer, scene);
  const sound = new Sound(camera, top, o.sounds);

  // ---- where things are -------------------------------------------------------------------------------------------
  const t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
  const head = new Vector3(), headQ = new Quaternion(), eye = new Vector3(), ahead = new Vector3();
  let seenAt = -1, last = 0, placement: Placement | null = null, held: { yaw: number; pitch: number; since: number } | null = null;
  let hitSource: XRHitTestSource | null = null, surface: Vector3 | null = null, surfaceAt = -9, strayed = -1;
  let screen: Screen = own ? "place" : "choose", since = 0, ended = false, closing = false, settled = own;

  function setAt(p: Placement) {
    placement = p;
    spot.matrix.copy(tableMatrix(p));
    spot.matrixWorldNeedsUpdate = true;
    spot.visible = true;
    evening?.place(head, p.yaw);
  }
  /** Stands the shelf where it belongs for what it's about to say. */
  function stand(spec: ShelfSpec, raise = 0) {
    shelf.frame.copy(shelfFrame(eye, screen === "place" ? null : placement, shelf.size(spec).h, headingOf(headQ), raise));
    shelf.show(spec);
  }
  let spoken: ShelfSpec = {}, spokenUntil = Infinity;
  function say(spec: ShelfSpec, forS = Infinity, raise = 0) {
    spoken = spec;
    spokenUntil = now() + forS;
    if (!phone) stand(spec, raise);
    gaze?.fresh(now());
    status();
  }
  function quiet() { spoken = {}; spokenUntil = Infinity; shelf.hide(); status(); }

  let lastStatus = "";
  function status() {
    const whole = round ? round.whole : 0, found = round ? round.e.litIds("near").length : 0;
    const pills = [...(spoken.pills ?? []), ...(screen === "round" ? [{ id: "finish", label: w.end }] : [])].map((p) => ({ id: p.id, label: "above" in p && p.above ? `${p.above}: ${p.label}` : p.label, main: "main" in p && !!p.main }));
    const caption = spoken.title ?? spoken.pair?.join(" ") ?? "", s: XrStatus = { screen, found, whole, caption, detail: spoken.line ?? "", pills }, key = JSON.stringify(s);
    if (key === lastStatus) return;
    lastStatus = key;
    o.onStatus(s);
  }

  // ---- the round --------------------------------------------------------------------------------------------------
  interface Round { e: PurnaEngine; items: ReturnType<PurnaEngine["items"]>; things: Thing[]; ids: string[]; whole: number; litAt: number[]; startedAt: string; from: number; over: number; cueUntil: number }
  let round: Round | null = null, kept: SessionJson | null = null, rounds = 0;
  const bellGain = () => BELL_GAIN[set.bellVolume] * (set.large ? 1.7 : 1);

  function begin() {
    set = o.set();
    const e = o.deal(), items = e.items("near"), t = now();
    // In the evening room the table stays where it is, unless the person has turned or moved away from it.
    if (!own && placement && (Math.abs(headYawDeg(headQ, placement)) > 25 || Math.hypot(head.x - placement.origin.x, head.z - placement.origin.z) > 0.3)) setAt(placeInFront(head, headQ));
    round = {
      e, items, things: items.map((it) => thing(set.theme, it.kind === "whole" ? null : it.chip, it.x, it.u, it.sizeCm)), ids: items.map((it) => `item:${it.id}`),
      whole: items.filter((it) => it.kind === "whole").length, litAt: items.map(() => -1), startedAt: new Date().toISOString(), from: t, over: -1, cueUntil: 0,
    };
    for (const g of round.things) g.lift = -g.size;
    table.side = set.side;
    table.cue = "none";
    table.stand(round.things);
    table.dress(moodFor(set.theme));
    pastDrift(e, t, e.start(t).phase);
    placeFinish();
  }

  function placeFinish() {
    // It lies at the near corner on the side they notice, just off the practice area, tilted up to face them.
    if (!placement || phone) return;
    const f = tableFrame(placement), easy = set.side === "R" ? -1 : 1, at = new Vector3(easy * 44, 3.2, 18.5).applyMatrix4(f);
    finishFrame.copy(facing(at, eye.clone().lerp(new Vector3(0, 30, 65).applyMatrix4(f).setX(at.x), 0.35), 0.8));
    finish.set({ id: "finish", label: w.end }, { id: "finish", x: 0, y: 0, w: 19, h: 8.4, r: 4.2 }, sheet, 1);
  }
  const finishFrame = lying();

  /** A frame at a point, its face turned to the eyes. */
  function facing(at: Vector3, to: Vector3, k: number) {
    const out = to.clone().sub(at).normalize(), x = new Vector3(out.z, 0, -out.x).normalize(), y = out.clone().cross(x);
    return lying().makeBasis(x.multiplyScalar(k), y.multiplyScalar(k), out.multiplyScalar(k)).setPosition(at);
  }

  function pinchItem(i: number, hand?: Hand) {
    if (!round || !placement || round.over >= 0) return;
    const t = now(), it = round.items[i], kind = round.e.pinch(t, it.id, headYawDeg(headQ, placement), hand);
    if (kind === "lit") {
      round.litAt[i] = t;
      sound.light(it.x, it.u);
      if (set.theme !== "lamps") rise(it.x, it.u, t);
    } else if (kind === "chipped") { round.things[i].rocked = t; sound.tick(it.x, it.u); }
    status();
  }
  /** A petal of light that goes up from a thing just found, for the ones that have no flame. */
  function rise(x: number, z: number, t: number) { const r = rising.reduce((a, b) => (b.at < a.at ? b : a)); r.at = t; r.x = x; r.z = z; }

  function endRound(t: number) {
    if (!round || round.over >= 0) return;
    round.e.finish(t);                            // a no-op once it has ended by itself
    round.over = t;
    table.cue = "none";
    table.beam = 0;
    kept = o.keep(round.e, round.startedAt, t);
    rounds++;
  }

  // ---- the screens ------------------------------------------------------------------------------------------------
  let choosing: { theme: Theme; id: string; it: Thing; slot: number }[] = [], lesson: Thing[] = [];
  const easy = () => (set.side === "R" ? -1 : 1);

  /** What a press or an event leads to. */
  function go(step: Step) {
    const next = after(screen, step, { learn: o.set().learn, theirs: set.theirs });
    if (next === screen) return;
    const from = screen;
    screen = next;
    since = now();
    enter(from);
  }

  function enter(from: Screen) {
    const t = now();
    if (screen !== "round") { finish.live = false; }
    if (screen === "place") say({ title: w.place, line: dwell || hitSource ? w.placeHow : w.placeOutline });
    if (screen === "choose") {
      set = o.set();
      if (from === "flower") flower.sink();
      const all = set.theirs ? [set.theme] : THEMES;
      choosing = all.map((theme) => {
        const slot = set.theirs ? 0 : PLACES[theme] * easy(), x = slot * APART;
        return { theme, id: `thing:${theme}`, slot, it: Object.assign(thing(theme, null, x, -3 + slot * slot * 1.6, SIZE), { lift: -SIZE }) };
      });
      table.stand(choosing.map((c) => c.it));
      table.side = set.side;
      table.dress({ day: own ? 0.4 : 0.2, moon: 0.05, clear: 0.25, pool: [36, 13, 20, 0.46] });
      choose();
    }
    if (screen === "learn") {
      const right = easy();                       // the whole one stands on the side they notice
      lesson = [Object.assign(thing(set.theme, null, 15.5 * right, 0, LESSON), { lift: -LESSON }), Object.assign(thing(set.theme, set.side === "R" ? "L" : "R", -15.5 * right, 0, LESSON), { lift: -LESSON })];
      table.stand(lesson);
      table.dress({ ...moodFor(set.theme), pool: [30, 12, 20, 0.46] });
      const pair: [string, string] = right > 0 ? [w.broken, w.whole] : [w.whole, w.broken];
      say({ pair, pills: [{ id: "ok", label: w.ok, main: true }] });
    }
    if (screen === "round") {
      if (from === "paused") { round?.e.resume(t); quiet(); }
      else {
        if (from === "learn") o.change({ learned: true });
        if (from === "flower") flower.sink();
        kept = null;
        begin();
        say({ title: w.find[set.theme], line: w.how }, FIND_S);
      }
    }
    if (screen === "paused") { round?.e.pause(t); table.cue = "none"; say({ title: w.paused, pills: [{ id: "finish", label: w.end }, { id: "on", label: w.on, main: true }], middle: "on", easy: easy() as 1 | -1 }); }
    if (screen === "feel") {
      endRound(t);
      spoken = {};
      shelf.hide();
      status();
    }
    if (screen === "dizzy") say({ title: w.stop, line: w.stopB });
    if (screen === "flower") { quiet(); if (kept) grow(kept, t); }
    if (screen === "done") { quiet(); flower.sink(); }
  }

  function choose() {
    const other: PillSpec = { id: "side", label: set.side === "R" ? w.right : w.left, above: w.miss };
    say(set.theirs ? { title: w.theirs, pills: [{ id: "start", label: w.start, main: true }] }
      : { title: w.choose, pills: [{ id: "start", label: w.start, main: true }, other], middle: "start", easy: easy() as 1 | -1 });
    const c = choosing.find((q) => q.theme === set.theme);
    if (c) tag(w.names[c.theme], c.it.x, c.it.z + 8.6);
  }

  function grow(s: SessionJson, t: number) {
    flower.grow(flowerOf(s), t + 0.45);
    sung = 0;
    const n = s.near, down = placement ? eye.y - placement.origin.y * 100 - NEAR_FIELD.centerY : 40, tall = stretch(down, 62);
    const put = (c: (typeof counts)[number], a: number, b: number, side: Side) => {
      // Turned toward the person as they lie there, so they read straight from the chair.
      const x = (side === "L" ? -1 : 1) * (ACROSS / 2 + 11.2), turn = Math.atan2(x, 65) * 0.55, back_ = (y: number) => [x + Math.sin(turn) * y, Math.cos(turn) * y] as const, em = 5.8, px = pxPerCm(74), num = sheet.word(w.count(a, b), { face: "display", weight: 820 }, em * px), lab = sheet.word(side === "L" ? w.left : w.right, { face: "text", weight: 560 }, 3.1 * px);
      const [nx, ny] = back_(-1.4), [sx, sy] = back_(-8.2), half = (lab.wide * 3.1) / 2 + 1.4;
      c.number.cut(num).ink(GLASS.white).at(lie, nx, ny, 0.14, num.wide * em, (num.h / num.size) * em * tall, turn);
      c.side.cut(lab).ink(GLASS.soft).at(lie, sx + Math.cos(turn) * 1.3, sy - Math.sin(turn) * 1.3, 0.14, lab.wide * 3.1, (lab.h / lab.size) * 3.1 * tall, turn);
      c.dot.ink(side === "L" ? GLASS.marigold : GLASS.white).at(lie, sx + Math.cos(turn) * (1.3 - half), sy - Math.sin(turn) * (1.3 - half), 0.14, 1.9, 1.9 * tall, turn);
    };
    put(counts[0], n.leftHits, n.leftTotal, "L");
    put(counts[1], n.rightHits, n.rightTotal, "R");
    table.dress({ ...moodFor(set.theme), pool: [17, 9, 27, 0.66] });
  }
  let sung = 0, told = false;

  function press(id: string, button: boolean, hand?: Hand) {
    if (button) sound.press();
    if (id === "finish") go("finish");
    else if (id === "start") go("start");
    else if (id === "ok") go("ok");
    else if (id === "on") go("on");
    else if (id === "again") go("again");
    else if (id === "done") go("done");
    else if (id === "fine" || id === "tired" || id === "dizzy") { if (screen === "feel") { kept = o.felt(id); set = { ...set }; go(id); } }
    else if (id === "side") { set = { ...set, side: set.side === "R" ? "L" : "R" }; o.change({ side: set.side }); if (screen === "choose") { for (const c of choosing) { c.slot = PLACES[c.theme] * easy(); } choose(); } }
    else if (id.startsWith("thing:")) {
      const theme = id.slice(6) as Theme;
      if (screen !== "choose" || theme === set.theme) return;
      set = { ...set, theme };
      o.change({ theme });
      const c = choosing.find((q) => q.theme === theme)!;
      sound.light(c.it.x, c.it.z, 0.5);
      tag(w.names[theme], c.it.x, c.it.z + 8.6);
      status();
    } else if (id.startsWith("item:") && screen === "round" && round) pinchItem(round.ids.indexOf(id), hand);
  }

  // ---- pointing and pressing --------------------------------------------------------------------------------------
  const ball = new Vector3();
  const aim: Aim = {
    find(from, way, hit) {
      hit.id = "";
      hit.far = Infinity;
      const pills = shelf.pills;
      for (let i = 0; i < pills.length; i++) { const d = pills[i].met(from, way, shelf.frame); if (d >= 0 && d < hit.far) { hit.id = pills[i].id; hit.far = d; hit.button = true; } }
      if (screen === "round") { const d = finish.met(from, way, finishFrame); if (d >= 0 && d < hit.far) { hit.id = "finish"; hit.far = d; hit.button = true; } }
      reach((id, x, y, z, r) => { const d = meetsBall(from, way, x, y, z, r); if (d >= 0 && d < hit.far) { hit.id = id; hit.far = d; hit.button = false; } });
    },
    within(at, hit) {
      let best = Infinity;
      reach((id, x, y, z, r) => { const d = Math.hypot(at.x - x, at.y - y, at.z - z) / r; if (d < 1.15 && d < best) { best = d; hit.id = id; hit.far = 1; hit.button = false; } });
    },
    under(tip, hit) {
      const pills = shelf.pills;
      for (let i = 0; i < pills.length; i++) { const d = pills[i].under(tip, shelf.frame); if (d < hit.far && d > -4) { hit.id = pills[i].id; hit.far = d; } }
    },
    press(id, button, hand) {
      if (screen === "place") { if (seenAt >= 0) setTable(); return; }
      if (screen === "flower" && !told) { flower.hurry(now()); return; }
      if (id) press(id, button, hand);
    },
    down(id) { for (const p of shelf.pills) p.pressed(!!id && p.id === id); finish.pressed(id === "finish"); },
  };
  /** Everything on the table that can be picked just now, as balls in room centimetres. */
  function reach(each: (id: string, x: number, y: number, z: number, r: number) => void) {
    if (!placement) return;
    if (screen === "choose" && !set.theirs) for (let i = 0; i < choosing.length; i++) { const { it, id } = choosing[i]; ball.set(it.x, it.lift + it.size * 0.4, it.z).applyMatrix4(frameNow); each(id, ball.x, ball.y, ball.z, it.size * 0.62 + 1); }
    if (screen === "round" && round && round.over < 0) for (let i = 0; i < round.items.length; i++) { const it = round.items[i]; ball.set(it.x, 1.2, it.u).applyMatrix4(frameNow); each(round.ids[i], ball.x, ball.y, ball.z, it.sizeCm / 2 + 1.2); }
  }
  let frameNow = lying();
  const pointing = new Pointing(inputs, scene, room, sheet, cursors, aim);
  const gaze = dwell && !phone ? new Gaze(sheet, cursors, pointing, aim, { button: HOLD_S, thing: DWELL_S }) : null;

  function setTable() {
    if (screen !== "place" || !placement) return;
    frameNow = tableFrame(placement);
    opened = now();
    sound.light(0, 0, 0.7);
    go("set");
  }
  let opened = -1;

  // ---- each frame -------------------------------------------------------------------------------------------------
  function placing(t: number, dt: number, xf?: XRFrame) {
    const m = (hitSource && xf ? xf.getHitTestResults(hitSource) : [])[0]?.getPose(ref)?.transform.matrix;
    if (m && m[5] > 0.85) {                                                                 // level, like a table; not a wall
      ball.set(m[12], m[13], m[14]);
      if (couldBeTable(ball, head)) { surface = (surface ?? new Vector3()).copy(ball); surfaceAt = t; }
    }
    if (t - surfaceAt > 1) surface = null;
    const want = surface ? placeOnSurface(surface, head) : placeInFront(head, headQ);
    // It follows where they look, softly, so a small shake of the head doesn't shake the table.
    if (placement && !calm) { const k = 1 - Math.exp(-dt * 9); want.origin.lerpVectors(placement.origin, want.origin, k); want.yaw = placement.yaw + wrap(want.yaw - placement.yaw) * k; }
    setAt(want);
    // The words stand still. If the person turns well away from them, they go, and come back in front.
    const off = Math.abs(wrap(headingOf(headQ) - said));
    strayed = off > 0.7 ? (strayed < 0 ? t : strayed) : -1;
    if (strayed >= 0 && t - strayed > 0.7 && shelf.up) shelf.hide();
    else if (!shelf.up && shelf.seen <= 0.01 && seenAt >= 0) { said = headingOf(headQ); strayed = -1; say({ title: w.place, line: dwell || hitSource ? w.placeHow : w.placeOutline }); }
    // Look and hold: it's set once the head has stayed on one place for a moment.
    if (dwell) {
      const yaw = headingOf(headQ), pitch = Math.asin(Math.max(-1, Math.min(1, ahead.y)));
      if (!held || Math.hypot(wrap(yaw - held.yaw), pitch - held.pitch) > 0.07) held = { yaw, pitch, since: t };
      else if (t - held.since > PLACE_HOLD_S) setTable();
    }
  }
  let said = 0;

  function playing(t: number) {
    if (!round || !placement || round.over >= 0) return;
    const { e } = round, f = e.tick(t, headYawDeg(headQ, placement)), from: Side = f.cueSide === "R" ? "R" : "L", lit = e.settings.cueMode !== "sound";
    const hint = (kind: "hint1" | "hint2", forS: number) => { table.cue = lit ? kind : "none"; table.cueAt = t; round!.cueUntil = t + forS; };
    if (f.cue === "hint1" && f.cueCentre) { sound.bell(null, bellGain()); say({ title: w.bellAhead }, BELL_S); }       // only an alert, with no side
    else if (f.cue === "hint1") {
      if (f.cueSound) sound.bell(from, bellGain());
      hint("hint1", 1.4);
      say({ title: f.cueSound ? w.bell(from) : w.light(from) }, BELL_S);
    } else if (f.cue === "hint2") {
      if (!f.cueLight) sound.bell(from, bellGain());
      hint("hint2", 3);
      say({ title: f.cueLight ? w.light(from) : w.bell(from) }, BELL_S);
    }
    if (t > round.cueUntil) table.cue = "none";
    table.beam = lit ? f.beamLevel : 0;
    if (e.phase === "replay" || e.phase === "report") go("over");
  }

  /** Moves and lights whatever this screen has on the table. */
  function things(t: number, dt: number) {
    const s = t - since, up = calm ? 1 : settle(s / 0.42);
    for (let i = 0; i < choosing.length; i++) {
      const { it, theme, slot } = choosing[i], on = theme === set.theme, here = screen === "choose";
      const x = slot * APART;
      it.x = calm ? x : it.x + (x - it.x) * Math.min(1, dt * 8);
      it.over = here && pointing.on.has(choosing[i].id);
      it.lift = here ? toward(it.lift, on ? 3.4 : 0.35, dt * (it.lift < 0 ? 34 : 11)) : toward(it.lift, -it.size, dt * 34);
      it.seen = here || !calm ? 1 : toward(it.seen, 0, dt / 0.3);
      it.lit = toward(it.lit, here && on && (theme === "lamps" || theme === "cups") ? 1 : 0, dt / 0.35);
      it.turn = here && on && !calm ? it.turn + dt * 0.5 : it.turn;
      const m = mats[i], a = here ? smooth(s / 0.35) : 0;
      m.felt.at(lie, it.x, -it.z, 0.06, 12.6, 12.6).alpha(toward0(m.felt, a, dt) * 0.96);
      m.ring.at(lie, it.x, -it.z, 0.08, 14.4, 14.4).alpha(fade(m.ring, here && (on || it.over) ? (on ? 1 : 0.5) : 0, dt));
    }
    for (let i = 0; i < lesson.length; i++) {
      const it = lesson[i], here = screen === "learn";
      it.lift = here ? (calm ? 0 : -it.size * (1 - up)) : toward(it.lift, -it.size * 1.2, dt * 46);
      if (i === 0) it.lit = here && s > 0.5 ? catching(s - 0.5) : toward(it.lit, 0, dt / 0.2);
    }
    if (round) {
      const going = screen === "flower" || screen === "done" || screen === "dizzy", r = round;
      for (let i = 0; i < r.things.length; i++) {
        const it = r.things[i];
        it.lit = r.litAt[i] < 0 ? 0 : calm ? 1 : catching(t - r.litAt[i] + 0.02);
        it.over = screen === "round" && pointing.on.has(r.ids[i]);
        if (going) { it.lift = calm ? 0 : -(it.size + 1) * smooth(s / 0.5); it.seen = calm ? 1 - smooth(s / 0.4) : s > 0.52 ? 0 : 1; }
        else it.lift = calm ? 0 : -it.size * (1 - settle((t - r.from) / 0.42));
        const g = glows[i];
        if (g) g.alpha(fade(g, set.theme !== "lamps" && it.lit > 0.02 && !going ? 0.5 * Math.min(1, it.lit) : 0, dt));
        if (g && it.lit > 0.02) g.at(lie, it.x, -it.z, 0.05, it.size * 3, it.size * 3);
      }
    }
    for (const r of rising) { const k = (t - r.at) / 0.9, on = k >= 0 && k < 1 && !calm; r.mark.alpha(on ? Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.08)) * 0.8 : 0); if (on) r.mark.at(upright, r.x, 5 + 6 * settle(k), r.z, 1.9, 3.4); }
  }
  const upright = lying(0, 0, 0, Math.PI / 2);
  /** Alpha that follows what's asked of it, without keeping a number for every mark. */
  const alphas = new Map<Mark, number>();
  function fade(m: Mark, to: number, dt: number, over = 0.25) { const v = toward(alphas.get(m) ?? 0, to, dt / over); alphas.set(m, v); return v; }
  const toward0 = (m: Mark, to: number, dt: number) => fade(m, to, dt, 0.3);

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
      if (seenAt < 0) { seenAt = t; said = headingOf(headQ); if (own) enter("place"); }
    }
    if (!settled && seenAt >= 0) {                                                          // the evening table, during their first moment
      setAt(placeInFront(head, headQ));
      if (t - seenAt > SETTLE_S) { settled = true; frameNow = tableFrame(placement!); since = t; enter("place"); }
    }
    if (screen === "place" && seenAt >= 0) placing(t, dt, xf);
    if (screen === "round") playing(t);
    if (screen === "feel" && !spoken.title && round && t - since > (round.e.litIds("near").length === round.whole ? 1.4 : 0.35)) {
      const q = (id: Comfort, label: string): PillSpec => ({ id, label, feel: id });
      say({ title: w.feel, pills: [q("fine", w.good), q("tired", w.tired), q("dizzy", w.dizzy)] });
    }
    if (screen === "flower") blooming(t);
    else told = false;
    if (screen === "dizzy" && t - since > STOP_S) { screen = "done"; close(); }
    if (screen === "done" && t - since > 0.45) close();
    if (t > spokenUntil) quiet();

    lines(t, dt);
    if (settled && placement) things(t, dt);
    pointing.update(eye, !phone && screen !== "dizzy" && screen !== "done" && screen !== "place");
    gaze?.update(t, dt, eye, ahead, screen !== "place" && screen !== "dizzy" && screen !== "done");
    const pills = shelf.pills;
    for (let i = 0; i < pills.length; i++) pills[i].pointed(pointing.on.has(pills[i].id) || (gaze?.on === pills[i].id && !!gaze.on));
    finish.pointed(pointing.on.has("finish") || gaze?.on === "finish");
    finish.live = screen === "round" && !phone;
    finish.seen = toward(finish.seen, finish.live && round && t - round.from > 0.4 ? 1 : 0, dt / 0.25);
    finish.step(dt);
    finish.draw(finishFrame);
    shelf.step(dt);
    hands?.update();
    evening?.update(dt);
    if (spot.visible) table.update(t, dt, head);
    flower.update(t, dt);
    sheet.flush(renderer);
    flat.flush();
    slabs.flush();
    words.flush();
    cursors.flush();
    renderer.render(scene, camera);
    cost();
  }

  /** The petals' sound, then the sentence once the last one is open. */
  function blooming(t: number) {
    const n = flower.opened(t);
    if (n > sung) { const p = flower.petalAt(sung), a = (p.angle * Math.PI) / 180; if (!calm) sound.petal(sung, Math.sin(a) * 12, -Math.cos(a) * 12); sung++; }
    if (told || !kept || t - since < flower.lasts + 0.5) return;
    told = true;
    const rest = o.restDue(), tired = kept.comfort === "tired", stop = rest || tired;
    say({
      title: w.result(kept), line: rest ? w.rest : tired ? w.thanks : undefined,
      pills: [{ id: "done", label: w.done, main: stop }, { id: "again", label: w.again, main: !stop }], middle: stop ? "done" : "again", easy: easy() as 1 | -1,
    });
  }

  /** The outline and the mark while the table is being placed; the counts beside the flower; the name of what's chosen. */
  function lines(t: number, dt: number) {
    const on = screen === "place" && seenAt >= 0 && spot.visible, breathe = calm ? 1 : 1 + 0.045 * Math.sin(t * 2.1);
    for (let i = 0; i < 4; i++) {
      const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, a = fade(corners[i], on ? 1 : screen === "round" ? 0.34 : 0, dt);
      corners[i].at(lie, sx * (35 - 4.5), sy * (22.5 - 4.5), 0.1, 9 * sx, 9 * sy).alpha(a);
    }
    const open = opened < 0 ? -1 : t - opened;
    for (let i = 0; i < 8; i++) {
      // Set down, the petals open outward one by one, from the side they notice to the side they miss.
      const a = ((i + 0.5) * Math.PI) / 4, k = open < 0 ? 0 : smooth((open - (set.side === "R" ? 7 - FROM_RIGHT[i] : FROM_RIGHT[i]) * 0.065) / 0.44);
      const out = calm ? 0 : k * 7, r = 4.05 * breathe + out, s = breathe * (1 + (calm ? 0 : k * 0.35));
      petals[i].at(lie, Math.sin(a) * r, Math.cos(a) * r, 0.12, 4.05 * s, 6.5 * s, a).alpha(open < 0 ? fade(petals[i], on ? 1 : 0, dt) : 1 - k);
    }
    name.alpha(fade(name, screen === "choose" ? 1 : 0, dt, 0.16));
    const show = screen === "flower" && told ? 1 : 0;
    for (const c of counts) { const a = fade(c.number, show, dt, 0.35); c.number.alpha(a); c.side.alpha(a); c.dot.alpha(a); }
    // The shelf's own shadow on the table, just in front of its foot.
    if (placement && screen !== "place") { ball.setFromMatrixPosition(shelf.frame).applyMatrix4(back.copy(frameNow).invert()); shade.at(lie, ball.x, -ball.z - 1, 0.03, shelf.w * 1.12, 15).alpha(shelf.seen * (ball.y < 6 ? 0.5 : 0.22)); }
  }
  const back = lying();

  function tag(text: string, x: number, z: number) {
    const em = typeFor(1.5, 66, "display"), n = sheet.word(text, { face: "display", weight: 700 }, em * pxPerCm(66));
    name.cut(n).ink(GLASS.white).at(lying(x, z, 1.1, 0.62), 0, 0, 0, n.wide * em, (n.h / n.size) * em);
    alphas.set(name, 0);
  }

  /** The pieces that aren't words: the corner of the outline, a petal of the mark, felt, a ring, a dot. */
  function drawMarks() {
    const corner = sheet.cut("corner", 180, 180, (g) => { g.scale(20, 20); g.lineWidth = 0.75; g.lineCap = "round"; g.beginPath(); g.moveTo(0.6, 0.6); g.lineTo(4.4, 0.6); g.arc(4.4, 4.6, 4, -Math.PI / 2, 0); g.lineTo(8.4, 8.4); g.stroke(); });
    for (const c of corners) c.cut(corner).ink(GLASS.marigold);
    const petal = sheet.cut("petal", 125, 200, petalPath);
    petals.forEach((p, i) => p.cut(petal).ink(i < 4 ? GLASS.white : GLASS.marigold));
    for (const r of rising) r.mark.cut(petal).ink([1, 0.78, 0.36]).glow(0.7);
    const felt = sheet.cut("felt", 320, 320, (g) => {
      g.beginPath(); g.arc(160, 160, 150, 0, 7); g.fill();
      for (let i = 0; i < 5200; i++) { const a = i * 2.399963, r = 156 * Math.sqrt((i + 0.5) / 5200), b = a * 7.3; g.strokeStyle = i % 2 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.14)"; g.lineWidth = 1; g.beginPath(); g.moveTo(160 + r * Math.cos(a), 160 + r * Math.sin(a)); g.lineTo(160 + r * Math.cos(a) + 7 * Math.cos(b), 160 + r * Math.sin(a) + 7 * Math.sin(b)); g.stroke(); }
      g.strokeStyle = "rgba(0,0,0,0.28)"; g.lineWidth = 3; g.setLineDash([9, 7]); g.beginPath(); g.arc(160, 160, 138, 0, 7); g.stroke();
    });
    const ring = sheet.cut("halo", 256, 256, (g) => { g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 114, 0, 7); g.stroke(); });
    const dot = sheet.cut("dot", 48, 48, (g) => { g.beginPath(); g.arc(24, 24, 20, 0, 7); g.fill(); });
    for (const m of mats) { m.felt.cut(felt).ink([0.36, 0.23, 0.52]); m.ring.cut(ring).ink(GLASS.marigold); }
    for (const c of counts) c.dot.cut(dot);
  }

  // ---- the session itself -----------------------------------------------------------------------------------------
  function onVisibility() {
    if (session.visibilityState !== "visible" && screen === "round") go("menu");
  }
  session.addEventListener("visibilitychange", onVisibility);
  // Tapping one of the page's buttons over the camera is not a pinch at whatever lies behind it.
  const onPageButton = (ev: Event) => { if ((ev.target as Element | null)?.closest?.("button")) ev.preventDefault(); };
  o.overlay?.addEventListener("beforexrselect", onPageButton);
  if (own) {
    session.requestReferenceSpace("viewer")
      .then((viewer) => session.requestHitTestSource?.({ space: viewer }))
      .then((src) => { hitSource = src ?? null; if (screen === "place" && hitSource && spoken.title) say({ title: w.place, line: w.placeHow }); })
      .catch(() => { hitSource = null; });
  }

  /** What the last frames cost at most, for whoever measures it (e2e/xr.spec.ts): draws and triangles, both eyes. */
  let most = [0, 0];
  function cost() {
    const { calls, triangles } = renderer.info.render;
    if (calls <= most[0] && triangles <= most[1]) return;
    most = [Math.max(most[0], calls), Math.max(most[1], triangles)];
    if (o.overlay) o.overlay.dataset.drawn = most.join(" ");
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
    // Closed in the middle of a round: it still counts, as far as it got.
    if ((screen === "round" || screen === "paused") && round && round.over < 0) endRound(now());
    sound.stop();
    for (const x of [table, flower, flat, slabs, words, cursors, pointing, hands, evening, sheet]) x?.dispose();
    renderer.dispose();
    holder.remove();
    o.onEnd({ rounds });
  }
  session.addEventListener("end", cleanup);
  status();
  return { end: close, press: (id) => press(id, true) };

  /** The light for what's on the table: lamps are for the evening, the rest are easier to see by day. */
  function moodFor(theme: Theme): Mood {
    if (theme === "lamps") return own ? { day: 0.22, moon: 0.075, clear: set.large ? 0.85 : 0.42, pool: [35, 22.5, 17, 0.36] } : { day: 0, moon: 0.16, clear: set.large ? 0.85 : 0.42, pool: [35, 22.5, 17, 0] };
    return own ? { day: 0.42, moon: 0.02, clear: 0, pool: [35, 22.5, 17, 0.14] } : { day: 0.26, moon: 0.06, clear: 0.1, pool: [35, 22.5, 17, 0] };
  }
}

const several = <T,>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
