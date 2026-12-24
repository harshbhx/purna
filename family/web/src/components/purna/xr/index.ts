// A sitting in a headset, on /xr: one WebXR session with the whole of Purna in it. Find the table, choose what's on it (somebody's
// very first time, only after a round), play a round, say how it felt, watch its flower grow, and go again or stop, without ever taking the headset off to press a
// button on a page. The same PurnaEngine as the Lens and /play decides everything in a round, and lib/xr-flow.ts which
// screen comes next; this opens the session, keeps the frame going and joins the parts: placing, choosing, the round, the
// flower. The page owns the settings and keeps the rounds.
//
// It works with whatever the device offers: a hand's pinch or touch, eyes with a pinch, a controller, a phone's tap, or the
// head alone (look and hold).
//
// Rules, as on the Lens: during a round there's nothing in view but the table: no score, no timer, and nothing ever points
// at one thing on it. Every sound also shows as words. Nothing is fixed to the head. The light never flickers.
import { AudioContext as ThreeAudioContext, Color, Group, Matrix4, PerspectiveCamera, Quaternion, Scene, Vector3, type Vector4 } from "three";
import { Meant } from "../../../../../../Assets/Scripts/Core/Aim";
import { SLACK } from "../../../../../../Assets/Scripts/Core/Look";
import type { PurnaEngine } from "../../../../../../Assets/Scripts/Core/PurnaEngine";
import { HandWatch, LIFT_S } from "../../../../../../Assets/Scripts/Core/Unseen";
import { DWELL_S, NEAR_FIELD, type Comfort, type Hand, type Theme, type Side } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { mayFinish, type Ask, type Now } from "@/lib/along";
import type { Own } from "@/lib/along-own";
import type { Lang } from "@/lib/lang";
import { alongOf } from "@/lib/look";
import type { SessionJson } from "@/lib/types";
import { Voice } from "@/lib/voice";
import { after, type Screen, type Step } from "@/lib/xr-flow";
import { facingOf, headingOf, headYawDeg, leftBehind, placeInFront, shelfAloft, shelfFrame, tableFrame, tableMatrix, wrap, type Placement } from "@/lib/xr-math";
import { Pace } from "@/lib/xr-pace";
import type { HeadsetReport } from "@/lib/xr-report";
import { Looking } from "@/lib/xr-looking";
import { followsEyes, heldInHand } from "@/lib/xr-support";
import { fitOf, USUAL_FIT, USUAL_VIEW, viewOf } from "@/lib/xr-view";
import { afterDizzy, readIn } from "@/lib/xr-words";
import { Choosing, Lesson } from "./choosing";
import { Flower, lying } from "./flower";
import { Hands } from "./hands";
import type { PillSpec, ShelfSpec } from "./layout";
import { Marks } from "./marks";
import { fetchModels, ROOM } from "./models";
import { openSession, present, type Second } from "./opening";
import { soft } from "./pieces";
import { Placing } from "./placing";
import { Gaze, Pointing, type Aim } from "./pointing";
import { Room } from "./room";
import { Play, Round } from "./round";
import { Sheet } from "./sheet";
import { Shelf } from "./shelf";
import { Slabs } from "./slabs";
import { Sound } from "./sound";
import { noticed, type By, type Stage, type Touch, type XrSet, type XrWords } from "./stage";
import { Table, type Mood } from "./table";
import { Trial } from "./trial";

export { fetchModels };
export type { By, XrSet, XrWords };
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
  /** Every word it needs. `held`: it's a phone or a tablet, where people tap. */
  words: (held: boolean) => XrWords;
  /** The language it reads aloud in. */
  lang: Lang;
  /** A page element to show over a phone's camera view (WebXR DOM overlay), where the device supports it. */
  overlay?: HTMLElement | null;
  /** The settings as they stand now: asked again before every round. */
  set: () => XrSet;
  /** Something chosen inside the headset, to keep on this device the way the page keeps it. */
  change: (patch: { theme?: Theme; side?: Side; learned?: true }) => void;
  /** Sets the next table. The page makes the engine, from the settings or from the round a therapist chose. `hold`: they look
   *  and hold, chosen in the settings or because nothing else worked. */
  deal: (hold: boolean) => PurnaEngine;
  /** A round has ended: the page keeps it, and gives back the record its flower is made from. */
  keep: (e: PurnaEngine, startedAt: string, t: number) => SessionJson;
  /** How that round felt: kept with it. */
  felt: (c: Comfort) => SessionJson;
  /** There's sure to be something to press with, so looking and holding never comes by itself. */
  presses?: boolean;
  /** Whether it's time for a rest (about ten minutes of practice in one sitting). */
  restDue: () => boolean;
  onStatus: (s: XrStatus) => void;
  /** The browser has opened it, and there's nothing to see in it yet. From here on a phone shows its camera's picture and, over it,
   *  only the page's overlay. */
  onOpen?: (s: { held: boolean; end: () => void }) => void;
  /** Whoever watches this sitting along gets to know what happens on the table (lib/along-own.ts). */
  along?: Own;
  /** It's the headset that's being tested (trial.ts), and this gets what came out of it. There are no rounds then. */
  trying?: (r: Measured) => void;
  /** The session is over. `rounds`: how many were played and kept. `cut`: it was closed in the middle of a check. `lost`: there
   *  was nothing to see any more in the middle of a round, so that one isn't kept. `done`: they pressed Done themselves. */
  onEnd: (r: { rounds: number; cut: boolean; lost?: boolean; done?: boolean }) => void;
}
/** What the headset itself can say; the page adds the browser's name and what else it could have opened. */
export type Measured = Omit<HeadsetReport, "schema" | "at" | "browser" | "model" | "can">;

export interface XrHandle {
  end: () => void;
  /** Presses a button that's in view, by its id: for the page's own copy of it. */
  press: (id: string) => void;
  /** Somebody who watches along pressed something, and somebody came to watch or left. */
  ask: (a: Ask) => void; watched: () => void;
  /** It turned out to be a phone or a tablet, held in the hand. */
  held: boolean;
}

/** How long the words for a new round, and for a hint, stay up (seconds). */
const FIND_S = 7, BELL_S = 2.5;
/** Look and hold: how long for a button (seconds). */
const HOLD_S = 2;
/** Look and hold: how long the headset may take to find the table before it's set in front of them anyway (seconds). */
const LOOK_S = 8;
/** The evening table settles in front of the person during their first moment, then stays put (seconds). */
const SETTLE_S = 0.9;
/** They sat down, or moved to another chair, since it was set for them: it comes along once they've stayed there this long
 *  (seconds); and once they've faced away from it this long, before a round. */
const MOVED_S = 1, TURNED_S = 3;
/** Somebody leans back, and has looked that far up for this long, before the words come to where they look (seconds). It starts at 12
 *  degrees up from level (radians). */
const LEAN_S = 2.5, LEANS = 0.21;
/** After "Dizzy" the headset closes by itself once the advice can have been read, and has been said: but never later than this, should
 *  the voice not say when it's done (seconds). */
const STOP_S = 90;
/** A picture that goes to the headset as a layer has this long to be asked for (seconds). Then it's drawn the older way. */
const UNSEEN_S = 6;
/** In a test of the headset, how long the lamps may take before there's a way past them; and the same for the whole one in the
 *  lesson, so nobody is stuck there (seconds). */
const SKIP_S = 20, TRY_S = 25;
/** The last words, before the headset closes by itself (seconds). */
const RISE_S = 5;
/** How long it says that a round is over, when the time was up, before it asks how that felt: as long as on a screen (pages/Play.tsx). */
const ENDED_S = 2.6;
/** What somebody watching along is told about each screen. */
const NOW: Partial<Record<Screen, Now>> = { learn: "learn", round: "round", paused: "paused", feel: "feel", dizzy: "rest", flower: "flower", done: "rest" };
/** One press can be felt twice, by a hand that shakes or a headset that takes one pinch for two (seconds). */
const ONCE_S = 0.7;
/** How far a look may slip off a button it's holding (cm); off a thing, by the rule the glasses have. */
const SLIP = 2.8;
/** The browser took the graphics away, and has this long to give them back (seconds). Then the headset closes. */
const DARK_S = 6;
/** So many failed searches for the table, one picture after the other, and it's laid by eye. */
const FAILS = 24;
/** No picture asked for in this long (seconds): it was off the head, or some menu was open that nobody told the page about. */
const AWAY_S = 4;
/** A phone finds its bearings by its camera, and in a dim room or before a bare wall it may never. This long after it opened it's told
 *  how, and this long after, there's a way past the camera, to the round on its screen (seconds). */
const SEEK_S = 3, SEEKS_S = 12;
/** A phone that has lost them in a round for this long shows lamps that stick to the glass: the round waits (seconds). */
const LOST_S = 3;

/** Sound sleeps until somebody presses something, and again when the headset was off, showed its menu or took a call. */
function wake() {
  try { const c = ThreeAudioContext.getContext(); if (c.state !== "running") void c.resume().catch(() => {}); } catch { /* no Web Audio here */ }
}

/** Opens the headset. Call it straight from a click: browsers only open headset sessions from a user gesture. */
export async function startXr(o: XrOptions): Promise<XrHandle> {
  const xr = navigator.xr;
  if (!xr) throw new Error("This browser has no WebXR.");
  // Sound needs the same gesture: wake the audio context now, before anything waits. No sound is no reason to stop.
  wake();
  const { session, second } = await openSession(xr, o.mode, o.overlay);
  let shut = false;
  // Whatever it's still waiting for, once it's closed there's nothing to wait for.
  const gone = new Promise<never>((_, no) => session.addEventListener("end", () => { shut = true; no(new Error("It closed while it was opening.")); }, { once: true }));
  gone.catch(() => {});                                       // it closes some day, and by then nobody waits here
  o.onOpen?.({ held: heldInHand(session), end: () => void session.end().catch(() => {}) });
  try { return await Promise.race([run(session, o, second, () => shut), gone]); }
  catch (err) {
    void session.end().catch(() => {});                        // nothing was drawn: don't leave them in an empty headset
    o.overlay?.removeAttribute("data-camera");
    throw shut ? new DOMException("It closed while it was opening.", "AbortError") : err;
  }
}

/** Words are drawn with the letters that have arrived: wait a moment for the right ones, but never long. */
const letters = (lang: Lang) => Promise.race([
  Promise.all(['760 64px "Gabarito Variable"', '520 42px "Atkinson Hyperlegible Next Variable"', '500 42px "Purna Digits"', ...(lang === "hi" ? ["600 64px Mukta", "500 42px Mukta"] : lang === "gu" ? ['600 64px "Mukta Vaani"', '500 42px "Mukta Vaani"'] : [])].map((f) => document.fonts?.load(f, "Aa 123 अ અ").catch(() => []))),
  new Promise((ok) => setTimeout(ok, 1500)),
]);

async function run(session: XRSession, o: XrOptions, plain: Second, shut: () => boolean): Promise<XrHandle> {
  const own = o.mode === "immersive-ar", phone = heldInHand(session), w = o.words(phone), adds = session.environmentBlendMode === "additive", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // On a phone the page lies over the camera's picture, with these words and real buttons of its own. In a headset that hangs it
  // in the room it stays empty: everything's in there already.
  if (phone) o.overlay?.setAttribute("data-camera", ""); else if (session.domOverlayState && o.overlay) o.overlay.style.visibility = "hidden";
  let set = o.set();

  // ---- the stage -------------------------------------------------------------------------------------------------
  const seen = await present(session, own), { renderer, inputs, close: putAway } = seen;
  renderer.xr.setFoveation(own ? 0.5 : 0.7);
  const ref = renderer.xr.getReferenceSpace()!;
  await letters(o.lang);
  if (shut()) { putAway(); throw new Error("It closed while it was opening."); }

  const scene = new Scene(), camera = new PerspectiveCamera(70, 1, 0.05, 60);
  if (!own) scene.background = new Color("#08040b");
  scene.add(camera);
  const sheet = new Sheet(), table = new Table(renderer, own, calm, adds);
  const room = new Group();                       // everything in it is measured in centimetres
  room.scale.setScalar(0.01);
  const spot = new Group();                       // where the table is: its origin is at the eyes, as in Core
  spot.matrixAutoUpdate = spot.visible = false;
  spot.add(table.group);
  table.group.position.set(NEAR_FIELD.centerX, NEAR_FIELD.centerY, NEAR_FIELD.centerZ);
  scene.add(room, spot);
  const flat = new Marks(sheet, 160, 2), slabs = new Slabs(10, 3, adds), over = new Marks(sheet, 64, 4), cursors = new Marks(sheet, 8, 9, false);
  table.group.add(flat.mesh);
  room.add(slabs.mesh, over.mesh, cursors.mesh);

  const eye = new Vector3(), stage: Stage = { sheet, table, flat, slabs, over, words: w, calm, own, adds, phone, fit: USUAL_FIT, eye, sound: new Sound(camera, table.group, o.sounds) };
  const shade = flat.take().cut(soft(sheet)).ink([0.02, 0, 0.04]);   // the shelf's shadow on the table
  const choosing = new Choosing(stage), lesson = new Lesson(stage), play = new Play(stage), placing = new Placing(stage), flower = new Flower(stage), shelf = new Shelf(slabs, over, sheet, calm, stage), trial = o.trying ? new Trial(stage) : null;
  table.group.add(flower.group);
  const evening = own ? null : new Room(scene, renderer, ROOM), hands = own ? null : new Hands(renderer, scene, inputs);
  renderer.compile(scene, camera);                // every program there is, now: made when it's first needed, one would stop the picture as the first lamp catches

  // ---- where things are -------------------------------------------------------------------------------------------
  const t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
  const head = new Vector3(), headQ = new Quaternion(), ahead = new Vector3(), v = new Vector3(), tableNow = lying(), tableBack = lying();
  let seenAt = -1, last = 0, placement: Placement | null = null, hitSource: XRHitTestSource | null = null, settled = own;
  /** Nobody has chosen anything yet, because it's the first time: the lesson comes before that (xr-flow.ts). */
  let straight = !trial && !!set.first;
  let screen: Screen = own ? "place" : trial ? "see" : straight ? "learn" : "choose", since = 0, ended = false, closing = false;
  let round: Round | null = null, kept: SessionJson | null = null, rounds = 0;

  function setAt(p: Placement) {
    placement = p;
    spot.matrix.copy(tableMatrix(p));
    spot.matrixWorldNeedsUpdate = spot.visible = true;
    tableNow.copy(tableFrame(p));
    tableBack.copy(tableNow).invert();
    evening?.place(head, p.yaw);
  }
  /** The headset has moved what everything is measured from: someone held its button to bring things in front of them, or it
   *  found its bearings again. Their own table hasn't moved, so what stands on it goes back there; the evening one comes along. */
  let recentred: { back: Matrix4 | null; head: Vector3; way: number } | null = null;
  const onReset = (ev: Event) => { const by = (ev as XRReferenceSpaceEvent).transform; recentred = { back: by ? new Matrix4().fromArray(by.inverse.matrix) : null, head: head.clone(), way: headingOf(headQ) }; };
  ref.addEventListener("reset", onReset);
  /** The first frame after that. When the headset didn't say how far things moved, the head tells: it was in one place all along. */
  function settleAgain({ back, head: was, way }: NonNullable<typeof recentred>) {
    placing.again();
    if (aloft) aloft.way = facingOf(headQ);
    if (!own) bring(placeInFront(head, headQ));
    else if (placement) {
      const turn = back ? headingOf(new Quaternion().setFromRotationMatrix(back)) : wrap(headingOf(headQ) - way);
      bring({ origin: back ? placement.origin.clone().applyMatrix4(back) : placement.origin.clone().sub(was).applyAxisAngle(UP, turn).add(head), yaw: wrap(placement.yaw + turn) });
    }
  }
  /** Moves the table with everything that belongs to it: Finish beside it, in a pause as well, and the words over it. */
  function bring(p: Placement) {
    setAt(p);
    if (mid() || notYet()) layEnd();
    sayAgain();
  }
  /** Someone who opened the headset standing and then sat down has the evening table over their head. Between rounds, and in a
   *  pause, it comes down to them. Nobody's search is moved about.
   *  And before a round it also turns, with its room and the words: often one person opens it and another one wears it, facing
   *  another way, and then there's nothing in front of them but a wall. It waits until they've faced that way for a while, less
   *  when the headset has just gone on (`worn`) or is somewhere else: people do look out of the window, and at the thing at the
   *  end of the table, which is 33 degrees away. */
  const stayed = new Vector3();
  let movedAt = -1, worn = false, facedAt = -1;
  function come(t: number) {
    if (own || !settled || !placement || screen === "round" || screen === "dizzy" || screen === "done") { movedAt = -1; return; }
    const first = screen === "choose" || screen === "learn" || screen === "see", moved = leftBehind(placement, head, headQ, 0.25, 0.6), soon = worn || leftBehind(placement, head, headQ, 0.3, 0.3);
    const off = first && leftBehind(placement, head, headQ, Infinity, Infinity, worn ? 40 : 60);
    if (!moved && !off) {
      movedAt = -1;
      if (worn) { if (facedAt < 0) facedAt = t; else if (t - facedAt > TURNED_S) worn = false; }        // whoever wears it has seen the table
    } else if (movedAt < 0 || stayed.distanceTo(head) > 0.05) { movedAt = t; facedAt = -1; stayed.copy(head); }        // still on the way down
    else if (t - movedAt > (moved || soon ? MOVED_S : TURNED_S)) { movedAt = -1; bring(placeInFront(head, headQ)); }
  }

  // ---- how the headset sees, and how it keeps up ------------------------------------------------------------------
  const pace = new Pace(session.frameRate ?? null), firstLook = { view: USUAL_VIEW, width: 0, height: 0 };
  let known = false, lostAt = -1, losses = 0, lostFor = 0, foundAfter: number | null = null;
  /** What this headset's view is like, from the first picture it asks for. */
  function look() {
    const cams = renderer.xr.getCamera().cameras as (PerspectiveCamera & { viewport: Vector4 })[];
    if (!cams.length) return;
    known = true;
    const [a] = cams;
    firstLook.view = viewOf(cams.map((c) => ({ projection: c.projectionMatrix.elements, width: c.viewport.z, height: c.viewport.w })));
    firstLook.width = a.viewport.z;
    firstLook.height = a.viewport.w;
    stage.fit = fitOf(firstLook.view, set.large);
  }
  /** It's falling behind: less to draw, one step at a time (lib/xr-pace.ts). */
  let softer = 1;
  function ease() {
    if (pace.eased === 1) renderer.xr.setFoveation(1);
    else if (pace.eased === 2) softer = 0.8;
    else { const rates = [...(session.supportedFrameRates ?? [])].filter((r) => r >= 60).sort((a, b) => a - b); if (rates.length) void session.updateTargetFrameRate(rates[0]).catch(() => {}); }
  }

  // ---- what's said ------------------------------------------------------------------------------------------------
  // Read out as well as shown, from no side in particular: the voice is in both ears, like someone sitting with them.
  const voice = new Voice(() => { try { const context = ThreeAudioContext.getContext() as AudioContext; return { context, out: context.destination }; } catch { return null; } }, o.lang);
  const aloud = (...lines: string[]) => { if (set.aloud && !trial) voice.say(...lines); };
  let spoken: ShelfSpec = {}, spokenUntil = Infinity, said = 0, strayed = -1, lastStatus = "", over_: { y: number; z: number }[] = [];
  /** Somebody who leans back, in bed or in a deep chair, doesn't see the far edge of the table, where the words stand. For them the
   *  words hang where they look: `aloft`, until they'd see the table's edge again. They go from one place and come in the other,
   *  and never travel with the head. In a round they stay with its table. `low`: how far up from level the ones over the table are. */
  let aloft: { up: number; way: number } | null = null, low = 0, offAt = -1, moving = false;
  const lift = () => Math.asin(Math.min(1, Math.max(-1, ahead.y))), half = () => (firstLook.view.tall * Math.PI) / 360;
  const leans = (share: number) => lift() > LEANS && lift() - low > share * half();
  function hang(t: number) {
    if (moving) {
      if (shelf.seen > 0.01) return;
      moving = false;
      if (screen !== "place" && (spoken.title || spoken.pair || spoken.line)) say(spoken, spokenUntil - now(), over_);          // place() says its own again
      return;
    }
    const off = shelf.up && screen !== "round" && (aloft ? !leans(0.42) || Math.abs(lift() - aloft.up) > 0.5 * half() || Math.abs(wrap(facingOf(headQ) - aloft.way)) > 0.7 : leans(0.55));
    if (!off) offAt = -1;
    else if (offAt < 0) offAt = t;
    else if (t - offAt > LEAN_S) { offAt = -1; moving = true; shelf.hide(); }
  }
  /** The same words again, where they belong now that something has moved. */
  const sayAgain = () => { if (shelf.up) say(spoken, spokenUntil - now(), over_); };
  /** Puts words on the shelf. `tops`: the highest edges in front of it, in the table's centimetres, for it to hang clear of. */
  function say(spec: ShelfSpec, forS = Infinity, tops: { y: number; z: number }[] = []) {
    spoken = spec;
    spokenUntil = now() + forS;
    if (!phone) {
      const at = screen === "place" ? null : placement, high = at ? eye.y - tableNow.elements[13] : 0;
      const raise = Math.max(0, ...tops.map((p) => high - ((high - p.y) * 96.5) / (65 - p.z) - 0.4));
      const big = stage.fit.big, tall = shelf.size(spec).h * big, usual = shelfFrame(eye, at, tall, headingOf(headQ), raise);
      v.set(0, tall / 2, 0).applyMatrix4(usual).sub(eye);
      low = Math.atan2(v.y, Math.hypot(v.x, v.z));
      moving = false;
      if (screen === "round") aloft = null;
      else if (!shelf.up && shelf.seen <= 0.01) aloft = leans(0.55) ? { up: lift(), way: facingOf(headQ) } : null;
      // What they're asked about lies on the table: where to look for it comes before how to try it.
      const shown = aloft && (screen === "learn" || (screen === "choose" && !spec.line)) ? { ...spec, line: w.below } : spec;
      shelf.frame.copy(aloft ? shelfAloft(eye, aloft.way, aloft.up - 0.15 * half(), shelf.size(shown).h * big) : usual).scale(v.setScalar(big));
      shelf.show(shown);
      over_ = tops;
    }
    gaze.fresh(now(), [spec.title, spec.line, ...(spec.pair ?? []), ...(spec.pills ?? []).flatMap((p) => [p.above, p.label])].join(" ").trim().split(/\s+/).length);
    status();
  }
  function quiet() { spoken = {}; spokenUntil = Infinity; shelf.hide(); status(); }
  function status() {
    const pills = [...(spoken.pills ?? []), ...(screen === "round" || (notYet() && ways()) ? [{ id: "finish", label: end() } as PillSpec] : [])].map((p) => ({ id: p.id, label: p.above ? `${p.above}: ${p.label}` : p.label, main: !!p.main }));
    const s: XrStatus = { screen, found: round?.found ?? 0, whole: round?.whole ?? 0, caption: spoken.title ?? spoken.pair?.join(" ") ?? "", detail: spoken.line ?? "", pills }, key = JSON.stringify(s);
    if (key === lastStatus) return;
    lastStatus = key;
    o.onStatus(s);
  }
  const sayPlace = () => { said = headingOf(headQ); strayed = -1; say({ title: w.place, line: placeLine() }); };
  /** A phone that doesn't know where it is, or no longer: how to help it, and the round on its screen for whoever has had enough of that. */
  const sayLost = (way = true) => say({ title: w.seek, line: w.seekB, pills: way ? [{ id: "flat", label: w.flat, main: true }] : undefined });
  /** They pressed before they looked at it: the words say to do that first. `wasAt`: where the table of a round stood before it was moved. */
  let early = false, wasAt: Placement | null = null;
  /** How to say where it is, with what there is to say it with just now. */
  const placeLine = () => {
    if (early) return w.placeDown;
    if (looking.told) return looking.why === "unseen" ? w.placeRaise : w.placeHold;
    return pointing.trigger ? (hitSource ? w.placePull : w.placeOutlinePull) : hitSource ? w.placeHow : w.placeOutline;
  };
  const choiceLine = () => (looking.why === "slow" || looking.why === "only" ? w.startHold : looking.why === "unseen" || looking.why === "seen" ? w.startRaise : "");
  /** Before a round, with the table set. Done lies where Finish will be, for whoever has changed their mind. Not for somebody who
   *  looks and holds: a look rests on a thing before they know what it is. Not before a check either, because its words say to
   *  press Done once they've found them all. A phone has the page's own button. */
  const notYet = () => screen === "choose" || screen === "learn", ways = () => !phone && !looking.on && !set.check;
  /** The word on the button that ends a round, and the sign on it while somebody watches along. */
  const end = () => (notYet() ? w.done : set.check ? w.check.done : w.end);
  const layEnd = () => { if (!phone) play.place(tableNow, set.side, end(), o.along?.watching ? w.along.sign(o.along.watching) : undefined, screen === "choose"); };
  /** Their own table can be set down again. The evening one comes along by itself (come). */
  const move: PillSpec[] = own && !trial ? [{ id: "move", label: w.move, under: true }] : [];
  /** A round is waiting, paused, and may have its table moved meanwhile. */
  const mid = () => !!round && round.over < 0;
  const sayPaused = (line?: string) => say({ title: w.paused, line, pills: [{ id: "on", label: w.on, main: true }, { id: "finish", label: end() }, ...(o.along?.watching ? [{ id: "alone", label: w.along.stop }] : []), ...move], middle: "on", easy: noticed(set.side) });
  function sayChoice() {
    const pills: PillSpec[] = [{ id: "start", label: w.start, main: true }, ...(set.theirs ? [] : [{ id: "side", label: set.side === "R" ? w.right : w.left, above: w.miss }]), ...move];
    say({ title: set.check ? w.check.title : set.theirs ? w.theirs : w.choose, line: (set.check ? w.check.line : choiceLine()) || (o.along?.watching ? w.along.watching(o.along.watching) : undefined), pills, middle: "start", easy: noticed(set.side) }, Infinity, choosing.tops);
  }

  // ---- from one screen to the next ----------------------------------------------------------------------------------
  function go(step: Step, t = now()) {
    const next = after(screen, step, { learn: o.set().learn, theirs: set.theirs || set.check, first: straight, trying: !!trial, mid: mid() });
    if (next === screen) return;
    const from = screen;
    screen = next;
    since = now();
    enter(from, t);
  }

  /** `t`: when what led here happened, which was a while ago if nobody told the page. */
  function enter(from: Screen, t = now()) {
    if (from === "choose") choosing.hide(t);
    if (from === "learn") { lesson.hide(t); if (screen === "round") o.change({ learned: true }); else if (screen === "place") straight = true; }        // they come back to it
    if (from === "flower") { flower.sink(); round = null; }
    if (from === "place" && screen === "feel" && wasAt) setAt(wasAt);          // whoever watches along ended the round while its table was being moved
    switch (screen) {
      case "place": early = false; placing.begin(); if (from !== "place") table.dress(BARE); if (mid()) { round!.away(true); wasAt = placement; } sayPlace(); aloud(w.place, placeLine()); break;
      case "choose": straight = false; set = o.set(); choosing.show(t, set.theme, set.side, set.theirs || set.check); layEnd(); sayChoice(); aloud(...(set.check ? w.check.aloud : [set.theirs ? w.theirs : w.choose, choiceLine()].filter(Boolean))); break;
      case "learn": lesson.show(t, set.theme, set.side); layEnd(); sayRule(); aloud(w.whole, w.broken, w.tryIt(by())); break;
      case "round":
        watch.again();
        if (from === "paused") { round?.e.resume(t); quiet(); } else { begin(t); find(FIND_S); aloud(w.find[set.theme], w.how(set.theme, by())); }
        break;
      case "paused": round?.e.pause(t); table.cue = "none"; voice.hush(); if (from === "place") { round?.away(false); layEnd(); } sayPaused(); break;
      // The question comes a moment later, once the last lamp has caught. When the time was up they may still have been looking:
      // then it says first that the round is over, and never why.
      case "feel": endRound(t); voice.hush(); if (timeUp() && !byThem) { say({ title: w.ended }); aloud(w.ended); } else quiet(); break;
      case "dizzy": advice = afterDizzy(w); advise(since); aloud(w.stop, w.dizzyB); break;
      case "flower": voice.hush(); quiet(); if (kept) flower.grow(kept, t + 0.45, placement ? eye.y - tableNow.elements[13] : 40); break;
      case "done": voice.hush(); if (trial) { trial.hide(t); say({ title: w.test.over }); } else if (phone) quiet(); else { say({ title: w.rise, line: w.riseB }); aloud(w.rise, w.riseB); } break;
      // The headset itself is being tested.
      case "see": say({ title: w.test.see, line: w.test.seeB, pills: [{ id: "yes", label: w.test.yes, main: true }, { id: "no", label: w.test.notWell }], middle: "yes" }); break;
      case "reach": trial?.show(t); say({ title: w.test.reach, line: w.test.reachB }, Infinity, [{ y: 8, z: -13 }]); break;
      case "stand": say({ title: w.test.stand, pills: [{ id: "yes", label: w.test.yes, main: true }, { id: "no", label: w.test.no }], middle: "yes" }, Infinity, [{ y: 8, z: -13 }]); break;
      case "hear": trial?.ask(t); sayBell(); break;
      case "well": say({ title: w.test.well, pills: feelings() }, Infinity, [{ y: 8, z: -13 }]); break;
    }
    o.along?.turn(NOW[screen] ?? (mid() ? "paused" : "ready"));
  }

  /** What's left to say after "Dizzy", and when the words that are up can have been read. */
  let advice: ReturnType<typeof afterDizzy> = [], readBy = 0;
  function advise(t: number) {
    const next = advice.shift();
    if (!next) { go("over"); return; }
    say(next);
    readBy = t + readIn(next.title, next.line);
  }

  /** Somebody who watches along pressed something. It happens, and it's said that it was them: nothing here stops by itself. */
  let byThem = false, watched_ = 0;
  function ask(a: Ask) {
    const did = w.along.did[a];
    if (a === "pause" && screen === "round") { go("menu"); sayPaused(did); aloud(did); }
    else if (a === "go" && screen === "paused" && !dark) { go("on"); say({ title: did }, BELL_S); }
    else if (a === "finish" && !dark && mayFinish(NOW[screen] ?? (mid() ? "paused" : "ready"), set.check)) { byThem = true; go("finish"); say({ title: did }); aloud(did); }
  }
  /** Whoever wears it is told when somebody begins to watch, and can always see that somebody does. */
  function watched() {
    const n = o.along?.watching ?? 0, more = n > watched_;
    watched_ = n;
    layEnd();
    if (screen === "paused") sayPaused(spoken.line);
    else if (more && screen === "round") say({ title: w.along.watching(n) }, BELL_S);
    else if (screen === "choose") sayChoice();
  }
  /** The rule, and how to try it. The button that goes on comes once the whole one is lit, or after a while anyway. */
  const sayRule = (on = false) => say({ pair: noticed(set.side) > 0 ? [w.broken, w.whole] : [w.whole, w.broken], line: lesson.picked < 0 ? w.tryIt(by()) : undefined, pills: on ? [{ id: "ok", label: w.ok, main: true }, ...move] : undefined, middle: "ok" }, Infinity, lesson.tops);
  const find = (forS: number) => say({ title: w.find[set.theme], line: w.how(set.theme, by()) }, forS);
  const feelings = () => ([["fine", w.good], ["tired", w.tired], ["dizzy", w.dizzy]] as const).map(([id, label]): PillSpec => ({ id, label, feel: id }));
  const sayBell = () => say({ title: w.test.hear, pills: [{ id: "bell:L", label: w.left }, { id: "bell:", label: w.test.none }, { id: "bell:R", label: w.right }] }, Infinity, [{ y: 8, z: -13 }]);
  const answers: Pick<HeadsetReport, "read" | "stand" | "well"> = { read: null, stand: null, well: null };

  function begin(t: number) {
    set = o.set();
    kept = null;
    // In the evening room the table stays where it is, unless the person has turned or moved away from it, or sits lower or higher.
    if (!own && placement && leftBehind(placement, head, headQ, 0.12, 0.3, 25)) setAt(placeInFront(head, headQ));
    byThem = false;
    round = new Round(play, o.deal(looking.on), set, t);
    watch = new HandWatch();
    layEnd();
    o.along?.round(round.e, "headset");
  }
  function endRound(t: number) {
    if (!round || round.over >= 0) return;
    round.end(t);
    kept = o.keep(round.e, round.startedAt, t);
    rounds++;
  }

  const timeUp = () => byThem || kept?.near.endedBy === "timeout";

  /** After the last petal: the sentence, and what to do next. Someone who's tired, or has practised a while, gets Done first. */
  let told = false;
  function sentence(s: SessionJson) {
    const rest = o.restDue(), tired = s.comfort === "tired", stop = rest || tired, main = stop ? "done" : "again";
    const pills = [{ id: "done", label: w.done, main: stop }, { id: "again", label: w.again, main: !stop }];
    say({ title: w.result(s), line: rest ? w.rest : tired ? w.thanks : undefined, pills, middle: main, easy: noticed(set.side) });
    aloud(...w.resultAloud(s), ...(rest ? [w.rest] : tired ? [w.thanks] : []));
  }

  // ---- pointing and pressing --------------------------------------------------------------------------------------
  const meant = new Meant();
  const aim: Aim = {
    find(from, way, hit, held = "") {
      meant.again();
      reach((id, x, y, z, r) => { v.set(x, y, z).applyMatrix4(tableNow); meant.try(id, from, way, v.x, v.y, v.z, id === held ? r * SLACK : r); });
      hit.id = meant.id;
      hit.far = meant.far;
      hit.button = hit.lying = false;
      for (let i = 0; i < shelf.pills.length; i++) { const p = shelf.pills[i], d = p.met(from, way, shelf.frame, p.id === held ? SLIP : undefined); if (d >= 0 && d < hit.far) { hit.id = p.id; hit.far = d; hit.button = true; } }
      // Finish lies beside the lamps, and a ray can pass over it on the way to one of them.
      const f = hit.id ? -1 : play.finish.met(from, way, play.frame, held === "finish" ? SLIP : undefined);
      if (f >= 0) { hit.id = "finish"; hit.far = f; hit.button = hit.lying = true; }
    },
    within(at, hit) {
      let best = 1.15;
      reach((id, x, y, z, r) => { v.set(x, y, z).applyMatrix4(tableNow); const d = v.distanceTo(at) / r; if (d < best) { best = d; hit.id = id; hit.far = 1; hit.button = hit.lying = false; } });
    },
    under(tip, hit) {
      hit.lying = false;
      for (const p of shelf.pills) { const d = p.under(tip, shelf.frame); if (d < hit.far && d > -4) { hit.id = p.id; hit.far = d; } }
      const d = play.finish.under(tip, play.frame);
      if (d < hit.far && d > -8) { hit.id = "finish"; hit.far = d; hit.lying = true; }
    },
    press(id, button, hand, by = "") {
      if (dark || echo(id, button)) return;
      if (screen === "place" && !canSet()) { tooSoon(); return; }
      if (by === "a look") looking.used(); else { gaze.done(id); if (id || screen === "place") pressed(id); }
      if (screen === "place") setTable();
      else if (screen === "flower" && !told) flower.hurry(now());
      else if (id) press(id, button, hand, by);
      else if (screen === "reach") trial?.miss();
      else if (screen === "round" && looking.missed(now())) lookInstead();
    },
    down(id) { for (const p of shelf.pills) p.pressed(!!id && p.id === id); play.finish.pressed(id === "finish"); },
  };
  /** Whether this is the last press over again. Nobody means the second one, and on the table it would go down as going back to
   *  a lamp that was found. After a button what's under the hand has changed, so nothing counts for that long. */
  let last_ = "", lastAt = -9, firm = false;
  function echo(id: string, button: boolean): boolean {
    const t = now();
    if (t - lastAt < ONCE_S && (firm || id === last_)) return true;
    last_ = id;
    lastAt = t;
    firm = button || (!id && (screen === "place" || screen === "flower"));
    return false;
  }
  /** Everything on the table that can be picked just now. */
  function reach(each: Touch) { if (screen === "choose") choosing.reach(each); else if (screen === "learn") lesson.reach(each); else if (screen === "round") round?.reach(each); else if (screen === "reach") trial?.reach(each); }
  const pointing = new Pointing(inputs, scene, room, sheet, cursors, aim);
  /** Hands and controllers are announced by an event. Some browsers forget to send it, now and then, and when a first try at
   *  drawing has failed it went to that one (opening.ts). So once a second the headset's own list is looked at as well, and
   *  whatever nobody was told about is announced again. */
  let listed = -9;
  function sources(t: number) {
    if (t - listed < 1) return;
    listed = t;
    const all = [...(session.inputSources ?? [])], added = all.filter((s) => !inputs.some((p) => p.source === s)), removed = inputs.flatMap((p) => (p.source && !all.includes(p.source) ? [p.source] : []));
    if (added.length || removed.length) session.dispatchEvent(Object.assign(new Event("inputsourceschange"), { session, added, removed }));
  }
  pointing.eyes ||= followsEyes();
  // Look and hold: chosen in the settings, or it comes by itself (lib/xr-looking.ts). A phone is held, so its picture says
  // nothing about where they look.
  const looking = new Looking(set.dwell && !phone);
  const gaze = new Gaze(sheet, cursors, pointing, aim, { button: HOLD_S, thing: DWELL_S }, adds);
  /** What the words should say they press with. */
  const by = (): By => (looking.told ? "look" : pointing.trigger ? "trigger" : "pinch");
  /** A hand, a trigger or a tap has pressed something. Looking stops with that, and the words that told them to look go. */
  function pressed(id: string) {
    const said = spoken.line === w.how(set.theme, "look");
    if (!looking.touched(now())) return;
    if (screen === "round") { round?.byHand(); if (said) find(3); } else if (screen === "choose" && id !== "start") sayChoice(); else if (screen === "learn") sayRule(!!spoken.pills);
  }
  /** Look and hold comes by itself when it should, and says so where there's nothing else to go by. */
  function offer(t: number) {
    if (phone || o.presses || !looking.due(t, { screen, since, own, buttons: !!spoken.pills, any: pointing.any, eyes: pointing.eyes, head: inputs.some((p) => p.source?.targetRayMode === "gaze") })) return;
    if (screen === "place") { sayPlace(); aloud(placeLine()); }
    else if (screen === "choose" && looking.why !== "seen") { sayChoice(); aloud(choiceLine() || w.startHold); }
    else if (screen === "learn") { sayRule(!!spoken.pills); aloud(w.tryIt(by())); }
    else if (screen === "round" && looking.told) lookInstead();
  }
  const lookInstead = () => { find(FIND_S); aloud(w.how(set.theme, "look")); };
  /** A hand nobody can see (Core/Unseen.ts): they're asked to lift it, and if that doesn't help, looking takes its place. The
   *  round waits. It doesn't matter to eyes that press with a pinch wherever the hand is, or to a look that presses already. */
  let watch = new HandWatch();
  function watchHand(t: number) {
    if (phone || o.presses || pointing.eyes || looking.on || !round) return;
    const news = watch.update(t, pointing.any, !!spoken.title);
    if (!news) return;
    round.e.hand(t, news !== "ask");
    if (news === "ask") { say({ title: w.raise }, LIFT_S); aloud(w.raise); }
    else if (news === "other") { looking.unseen(t); lookInstead(); }
    else if (spoken.title === w.raise) quiet();
  }

  const STEPS: Record<string, Step> = { start: "start", ok: "ok", on: "on", finish: "finish", again: "again", done: "done", skip: "skip", move: "move" };
  function press(id: string, button: boolean, hand?: Hand, by = "") {
    if (button) stage.sound.press();
    if (trial && (id === "yes" || id === "no")) { answers[screen === "see" ? "read" : "stand"] = id === "yes"; go(id); }
    else if (trial && id.startsWith("try:")) { if (placement && trial.press(id, now(), headYawDeg(headQ, placement), by)) go("over"); }
    else if (trial && id.startsWith("bell:")) { if (trial.said((id.slice(5) || null) as Side | null)) go("over"); else { trial.ask(now()); sayBell(); } }
    else if (trial && screen === "well") { answers.well = id as Comfort; go(id as Step); }
    else if (id === "alone") { o.along?.close(); sayPaused(); }
    else if (id in STEPS) go(STEPS[id]);
    else if (screen === "feel" && (id === "fine" || id === "tired" || id === "dizzy")) { kept = o.felt(id); go(id); }
    else if (screen === "choose" && id === "side") { set = { ...set, side: set.side === "R" ? "L" : "R" }; o.change({ side: set.side }); choosing.turn(now()); layEnd(); sayChoice(); }
    else if (screen === "learn" && id.startsWith("rule:")) lesson.press(id, now());
    else if (screen === "choose" && id.startsWith("thing:") && !set.theirs && !set.check) {
      const theme = id.slice(6) as Theme, it = choosing.at(theme);
      if (theme === set.theme || !it) return;
      set = { ...set, theme };
      o.change({ theme });
      choosing.pick(theme, now());
      stage.sound.light(it.x, it.z, 0.5);
      status();
    } else if (screen === "round" && round && placement && id.startsWith("item:")) { const got = round.pinch(id, now(), headYawDeg(headQ, placement), hand, by); if (got) o.along?.find(got.id, got.ok); status(); }
  }
  function setTable() { if (screen === "place" && placement) { setAt(placing.open(now(), placement, head)); go("set"); } }
  /** A press sets the table down only where one can be, and as an answer to the words: they have to be there, in front of them. */
  const canSet = () => seenAt >= 0 && (phone || (strayed < 0 && shelf.up && shelf.seen > 0.6)) && placing.ready(headQ);
  function tooSoon() { if (early || seenAt < 0) return; const line = placeLine(); early = true; if (shelf.up || phone) sayPlace(); aloud(line); }

  // ---- each frame -------------------------------------------------------------------------------------------------
  /** What the headset finds where they look. Where its search fails, the picture would fail with it. So one that fails time and
   *  again isn't asked any more, and the table is laid by eye, as where there's no search at all. */
  let failures = 0;
  function surface(xf?: XRFrame) {
    if (!hitSource || !xf) return undefined;
    try { const at = xf.getHitTestResults(hitSource)[0]?.getPose(ref)?.transform.matrix; failures = 0; return at; }
    catch { if (++failures >= FAILS) hitSource = null; return undefined; }
  }
  function place(t: number, dt: number, xf?: XRFrame) {
    const found = surface(xf);
    if (found && foundAfter === null) foundAfter = t - seenAt;
    setAt(placing.follow(t, dt, placement, found, head, headQ));
    if (early && placing.ready(headQ)) early = false;
    // The words stand still. If the person turns well away from them, they go, and come back in front.
    strayed = Math.abs(wrap(headingOf(headQ) - said)) > 0.7 ? (strayed < 0 ? t : strayed) : -1;
    if (strayed >= 0 && t - strayed > 0.7 && shelf.up) shelf.hide();
    else if (!shelf.up && shelf.seen <= 0.01) sayPlace();
    if (looking.on && placing.still(t, ahead, headQ, !!hitSource && t - since < LOOK_S)) { looking.used(); setTable(); }
  }

  function frame(time: number, xf?: XRFrame) {
    const t = now(), dt = Math.min(0.1, Math.max(0.001, t - last)), pose = xf?.getViewerPose(ref), shown = (session.visibilityState ?? "visible") === "visible", before = last;
    last = t;
    if (dark) { pace.rest(); return; }
    // Not every headset says when it stops: Snap's menu, or one that was taken off, may simply ask for no more pictures. Nobody
    // was searching meanwhile, so the round waits from the last one there was.
    if (t - before > AWAY_S && seenAt >= 0) { pace.rest(); gaze.again(t); placing.again(); worn = true; facedAt = -1; if (screen === "round") go("menu", before); }
    renderer.info.reset();
    if (!shown) { pace.rest(); gaze.again(t); placing.again(); } else if (pace.frame(time)) ease();
    // Where the head is can be lost for a moment: a hand over the cameras, or the light going out. Everything waits where it is.
    if (!pose && seenAt >= 0 && lostAt < 0) { lostAt = t; losses++; } else if (pose && lostAt >= 0) { lostFor += t - lostAt; lostAt = -1; }
    const lost = phone && lostAt >= 0 && t - lostAt > LOST_S;
    if (lost && screen === "round") { go("menu", lostAt); sayPaused(w.seek); }
    if (pose) {
      if (!known) look();
      if (softer < 1) for (const view of pose.views) view.requestViewportScale?.(softer);
      const p = pose.transform.position, q = pose.transform.orientation;
      head.set(p.x, p.y, p.z);
      headQ.set(q.x, q.y, q.z, q.w);
      eye.copy(head).multiplyScalar(100);
      ahead.set(0, 0, -1).applyQuaternion(headQ);
      if (seenAt < 0) { seenAt = t; if (own) enter("place"); }
    }
    if (seenAt < 0) return;
    sources(t);
    if (!settled) { setAt(placeInFront(head, headQ)); if (t - seenAt > SETTLE_S) { settled = true; since = t; enter("place"); } }
    if (recentred && pose) { const r = recentred; recentred = null; settleAgain(r); }
    if (pose) { come(t); hang(t); }

    // Time passes, and what it brings.
    if (screen === "place") { if (lost) sayLost(); else place(t, dt, xf); }
    if (settled) offer(t);
    if (screen === "place" && !lost && spoken.title && spoken.line !== placeLine()) sayPlace();      // a hand came up, or a controller
    if (screen === "learn" && !spoken.pills && (lesson.picked < 0 ? t - since > TRY_S : t - lesson.picked > 1)) sayRule(true);
    if (screen === "reach" && t - since > SKIP_S && !spoken.pills) say({ ...spoken, pills: [{ id: "skip", label: w.test.skip }] }, Infinity, over_);
    if (screen === "round" && round && placement && !(phone && lostAt >= 0)) {      // no bell for somebody who sees nothing of the table
      watchHand(t);
      const yaw = headYawDeg(headQ, placement);
      o.along?.look(t, alongOf(yaw));
      if (round.tick(t, yaw, (words) => { voice.hush(); say({ title: words }, BELL_S); }, (by, from) => o.along?.hint(by, from))) go("over");      // the bell is heard on its own
    }
    if (screen === "feel" && spoken.title !== w.feel && round && t - since > (timeUp() ? ENDED_S : round.found === round.whole ? 1.4 : 0.35)) {
      say({ title: w.feel, pills: feelings() });
      aloud(w.feel, w.good, w.tired, w.dizzy);
    }
    if (screen !== "flower") told = false;
    else if (!told && kept && flower.ready(t)) { told = true; sentence(kept); }
    if (screen === "dizzy" && t > readBy && (advice.length || !voice.talking || t - since > STOP_S)) advise(t);
    if (screen === "done" && t - since > (trial ? 3.5 : phone ? 0.45 : RISE_S)) return close();   // nothing more is drawn: the session may be gone already
    if (t > spokenUntil) quiet();

    // What's pointed at, then everything that moves.
    const still = screen === "dizzy" || screen === "done", going = screen === "flower" || still;
    pointing.only = set.hand === "either" ? undefined : set.hand;
    pointing.easy = screen === "place";
    pointing.update(eye, !phone && !still && screen !== "place", screen === "round");
    gaze.update(t, dt, eye, ahead, shown && looking.on && !still && screen !== "place");
    const { on } = pointing;
    if (gaze.on) on.add(gaze.on);
    for (let i = 0; i < shelf.pills.length; i++) shelf.pills[i].pointed(on.has(shelf.pills[i].id));
    play.finish.pointed(on.has("finish"));
    placing.update(t, dt, screen === "place" && spot.visible, screen === "round", set.side, screen !== "place" || placing.ready(headQ));
    choosing.update(t, dt, on);
    lesson.update(t, dt, on);
    if (round && round.update(t, dt, going ? t - since : -1, screen === "round" ? on : null)) round = null;
    play.update(t, dt, (screen === "round" ? !!round && !phone : notYet() && ways()) && t - since > 0.4);
    flower.update(t, dt);
    trial?.update(t, dt, on);
    if (trial && o.overlay) o.overlay.dataset.rang = trial.rang ?? "";
    shelf.step(dt);
    if (screen !== "place") { v.setFromMatrixPosition(shelf.frame).applyMatrix4(tableBack); shade.at(LIE, v.x, -v.z - 1, 0.03, shelf.w * 1.12, 15).alpha(aloft ? 0 : shelf.seen * Math.max(0.16, 0.5 - v.y * 0.035)); }
    hands?.update();
    evening?.update(dt);
    if (spot.visible) table.update(t, dt, head);
    sheet.flush(renderer);
    flat.flush();
    slabs.flush();
    over.flush();
    cursors.flush();
    if (pose || !seen.older) renderer.render(scene, camera);   // without a place for the head there's no layer to draw into, only the last one, which is being shown
    cost();
  }

  // ---- the session itself -----------------------------------------------------------------------------------------
  const onVisibility = () => { if (session.visibilityState === "visible") { wake(); worn = true; facedAt = -1; } else if (screen === "round") go("menu"); };
  session.addEventListener("visibilitychange", onVisibility);
  session.addEventListener("select", wake);
  // Tapping one of the page's buttons over the camera is not a pinch at whatever lies behind it.
  const onPageButton = (ev: Event) => { if ((ev.target as Element | null)?.closest?.("button, a")) ev.preventDefault(); };
  o.overlay?.addEventListener("beforexrselect", onPageButton);
  if (own) {
    session.requestReferenceSpace("viewer")
      .then((viewer) => session.requestHitTestSource?.({ space: viewer }))
      .then((src) => { hitSource = src ?? null; if (screen === "place" && hitSource && spoken.title) sayPlace(); })
      .catch(() => { hitSource = null; });
  }

  /** Everything a test of the headset found out. */
  function measured(trial: Trial): Measured {
    const gl = renderer.getContext(), named = gl.getExtension("WEBGL_debug_renderer_info"), rate = session.frameRate ?? null;
    let sound = "none";
    try { sound = ThreeAudioContext.getContext().state; } catch { /* no Web Audio here */ }
    return {
      gpu: String(gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ""), mode: o.mode, blend: session.environmentBlendMode ?? "", features: [...(session.enabledFeatures ?? [])], second: seen.second || plain,
      view: { ...firstLook.view, width: firstLook.width, height: firstLook.height }, inputs: inputs.flatMap((p) => p.seen), surface: foundAfter, sound,
      pace: { rate, frames: pace.frames, middle: pace.at(0.5), slow: pace.at(0.95), longest: pace.longest, late: pace.lateShare, eased: pace.eased }, lost: { times: losses, seconds: lostFor + (lostAt >= 0 ? now() - lostAt : 0) },
      ...answers, reached: trial.reached, heard: trial.heard, held: looking.on,
    };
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

  // ---- the graphics, taken away in the middle of it ---------------------------------------------------------------
  // A browser does that when its memory runs short, or the graphics chip was reset, and gives them back a moment later, or
  // never. Meanwhile nobody can see a thing, so nothing may count and no bell may ring: a round waits from the last picture.
  let dark = false, patience = 0;
  const onDark = () => {
    if (dark || ended) return;
    dark = true;
    if (screen === "round") go("menu", last);
    stage.sound.stop();
    voice.hush();
    patience = window.setTimeout(close, DARK_S * 1000);
  };
  const onLight = () => void seen.again().then(() => {
    if (ended) return;
    window.clearTimeout(patience);
    renderer.xr.setReferenceSpace(ref);          // where everything stands is measured from this one
    table.again();
    evening?.again();
    sheet.again();
    dark = false;
    if (screen === "paused") sayPaused(w.dark); else sayAgain();
  }).catch(close);
  renderer.domElement.addEventListener("webglcontextlost", onDark);
  renderer.domElement.addEventListener("webglcontextrestored", onLight);

  // The headset's own frames and nothing else. renderer.setAnimationLoop would also start the page's, which goes on beside a
  // headset that's plugged into a computer: everything would be worked out twice, and drawn once where there's nowhere to draw.
  renderer.xr.setAnimationLoop(frame);

  // By the clock and not by the pictures: there may be none, or none that says where the phone is.
  const seeking = phone ? [SEEK_S, SEEKS_S].map((s) => window.setTimeout(() => { if (seenAt < 0 && !ended) sayLost(s >= SEEKS_S); }, s * 1000)) : [];
  // Some browsers take a layer and never ask for a picture to put in it. Nobody should sit in the dark for that.
  const unseen = window.setTimeout(() => { if (seenAt < 0 && seen.older) { const older = seen.older; seen.second = "layers"; seen.older = null; void older().catch(() => {}); } }, UNSEEN_S * 1000);

  function close() { if (closing) return; closing = true; void session.end().catch(() => cleanup()); }
  function cleanup() {
    if (ended) return;
    ended = true;
    for (const id of [unseen, ...seeking]) window.clearTimeout(id);
    window.clearTimeout(patience);
    renderer.domElement.removeEventListener("webglcontextlost", onDark);
    renderer.domElement.removeEventListener("webglcontextrestored", onLight);
    renderer.xr.setAnimationLoop(null);
    session.removeEventListener("visibilitychange", onVisibility);
    session.removeEventListener("select", wake);
    ref.removeEventListener("reset", onReset);
    o.overlay?.removeEventListener("beforexrselect", onPageButton);
    o.overlay?.removeAttribute("data-camera");
    o.overlay?.style.removeProperty("visibility");
    hitSource?.cancel();
    // Closed in the middle of a round: it still counts, as far as it got. A check doesn't, because half of one can't be laid
    // beside a whole one. Neither does a round that nobody could see any more: it would read as if they'd missed the rest.
    const during = mid(), lost = during && dark, cut = during && set.check;
    // A headset that fell asleep without a word is often closed much later: the round ends with the last picture there was.
    if (during && !cut && !lost) endRound(now() - last > AWAY_S ? last : now());
    stage.sound.stop();
    voice.hush();
    if (trial) o.trying?.(measured(trial));
    for (const x of [table, flower, flat, slabs, over, cursors, pointing, hands, evening, sheet]) x?.dispose();
    putAway();
    o.onEnd({ rounds, cut, lost, done: screen === "done" });
  }
  session.addEventListener("end", cleanup);
  status();
  return { end: close, press: (id) => { if (!dark && !echo(id, true)) press(id, true); }, ask, watched, held: phone };
}
const LIE = lying(), UP = new Vector3(0, 1, 0);
/** Nothing is laid on their own table while it's being set down. */
const BARE: Mood = { day: 0.24, moon: 0, clear: 0, pool: [35, 22.5, 17, 0] };
