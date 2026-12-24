// PurnaController: the one component that joins the tested engine (Core) to the room. The whole loop runs here, so nobody takes the
// glasses off to press a button on a web page:
//
//   place the table -> choose what's on it -> (first time) learn -> the round, or paused -> where you looked -> how did that feel?
//   -> the flower -> another round, or done
//
// It never decides anything about the round itself: it tells PurnaEngine the time, where the head points and what was pinched, and
// draws what comes back. Words and buttons are in Kit.ts, everything they say in Things.ts, the table's things in ThingView.ts.

import { HandInputData } from "SpectaclesInteractionKit.lspkg/Providers/HandInputData/HandInputData";
import { Aiming } from "./Aiming";
import { BeamView, TABLE_HALF_WIDTH_CM } from "./BeamView";
import { CALM, LILAC, SHELF_CM, SHELF_DOWN_DEG, SHELF_UP_CM, ease } from "./Brand";
import { Chooser } from "./Chooser";
import { roundFlower } from "./Core/Flower";
import { HOLD_S, Hold, Target } from "./Core/Look";
import { NextStep, UNWELL_MS, briefOf, chooseNext, standingNow } from "./Core/Next";
import { EngineFrame, PurnaEngine } from "./Core/PurnaEngine";
import { BELL_GAIN, Comfort, DWELL_S, Hand, Item, PRESETS, Phase, PinchKind, Preset, Settings, Side, THEMES, Theme, yawFromForward } from "./Core/PurnaTypes";
import { SessionJson, logLine, simpleLine } from "./Core/Report";
import { HandWatch, LIFT_S } from "./Core/Unseen";
import { FamilySender, Plan } from "./FamilySender";
import { FlowerView, flowerPlace, petalMesh } from "./FlowerView";
import { keep, keepRound, kept, keptRounds, keptSide, nextCheckTable, themeOf } from "./Keep";
import { BUTTONS_END, HoldRing, KitAssets, Pill, PillSpec, Shelf, catchAll } from "./Kit";
import { Look, draw, mesh, paintOf, thingMesh } from "./Meshes";
import { FURTHEST, NEAREST, PlaceMark, Spot, Surface, TABLE_D, TABLE_W, spotFor } from "./Place";
import { ReplayView } from "./ReplayView";
import { corners } from "./Shapes";
import { SITE_HOST } from "./Site";
import { SAY, THINGS } from "./Things";
import { TableAssets, ThingView } from "./ThingView";

/** Where in the loop somebody is. */
export type Screen = "none" | "place" | "choose" | "learn" | "round" | "paused" | "replay" | "feel" | "rest" | "flower" | "bye";

/** The name and what it's for, while the flower opens on the table: about a second and a half to read them once it's open. A pinch
 *  goes straight on. */
const HELLO_S = 3.8;
/** After this long without a pinch, the first screen offers look and hold as well. */
const OFFER_HOLD_S = 10;
/** No frame for this long means the glasses were put down or their menu was open: the round waits. */
const AWAY_S = 4, BACK_S = 60;
/** The last thing found is seen for a moment before anything else happens. */
const BREATH_S = 0.8;

export interface PurnaState {
  screen: Screen;
  phase: Phase;
  started: boolean;
  theme: Theme;
  beamLevel: number;
  hint1Count: number;
  hint2Count: number;
  lastCue: string;
  cueSide: Side;
  items: Item[];
  litIds: number[];
  lastPinch: PinchKind | null;
  tableCenter: { x: number; y: number; z: number };
  headingDeg: number;
  yawDeg: number;
  /** Beam and bell positions in cm from the middle of the table (x < 0 = left edge). */
  beamX: number;
  beamOpacity: number;
  beamSweeping: boolean;
  bellX: number;
  bellCount: number;
  /** What a sound last said, while it's still up. */
  passing: string;
  replayPlaying: boolean;
  replayDone: boolean;
  threadIds: number[];
  segmentsDrawn: number;
  totalSegments: number;
  missedIds: number[];
  attentionStrips: number;
  attentionOpacity: number;
  attentionTargets: number[];
  /** Feel neglect: 0 off, 1 mild, 2 strong, 3 strong and one half of everything; how much of each thing (by id) and of the beam is seen. */
  neglect: number;
  seenById: { [id: number]: number };
  halfHidden: boolean;
  familyView: boolean;
  beamSeen: number;
  title: string;
  line: string;
  buttons: string[];
  /** The flower: how many petals, how many lit, and the words beside it. */
  petals: number;
  petalsLit: number;
  counts: string[];
  flowerOpen: boolean;
  sendStatus: string;
  pairCode: string;
  comfort: string;
  logged: boolean;
  session: SessionJson | null;
}

/** Something that takes a moment to go. */
interface Leaving { readonly root: SceneObject; leave(): void; readonly gone: boolean; update(dt: number, t: number): void }
/** The first lesson's two things. */
class Lesson implements Leaving {
  private left = false;
  constructor(readonly root: SceneObject, private views: ThingView[]) {}
  leave() { this.left = true; for (const v of this.views) v.sink(); }
  get gone(): boolean { return this.left && this.views.every((v) => v.gone); }
  update(dt: number, t: number) { for (const v of this.views) v.update(dt, t); }
}

@component
export class PurnaController extends BaseScriptComponent {
  @input seed: number = 7;
  @input autoStart: boolean = true;
  /** On: the whole loop, from placing the table. Off: straight into a round with the settings below (the tests and the recorder). */
  @input showIntro: boolean = true;
  /** Tests turn this on and set yawOverrideDeg to aim the head without turning the preview camera.
   *  (Lens Studio cannot store NaN in an input, so the override is an explicit on/off flag.) */
  @input useYawOverride: boolean = false;
  @input yawOverrideDeg: number = 0;
  @input fastHints: boolean = false;
  /** How much is on the table when a round starts directly: easy, standard, hard, dense or challenge. */
  @input preset: string = "standard";
  /** In the loop: "auto" follows the last few rounds (Core/Next.ts), or one of the levels above. */
  @input level: string = "auto";
  /** The side that's harder to notice, "L" or "R", when a round starts directly. In the loop it's chosen on the glasses. */
  @input side: string = "L";
  /** What stands on the table: lamps, flowers, cups, apples or biscuits. Empty: the last choice made on these glasses, lamps at first. */
  @input theme: string = "";
  /** How hints reach the person: "both" (bell and light), "sound" or "light". The therapist picks it, usually from the sound check. */
  @input cueMode: string = "both";
  /** Let the wait before a hint follow the person's own pace, starting from the usual wait. */
  @input adaptiveDelay: boolean = true;
  /** How loud the bell rings: "soft", "normal" or "loud". */
  @input bellVolume: string = "normal";
  /** What the person sees after the round: "replay" (their search, drawn back on the table) or "simple" (straight to the flower). */
  @input feedback: string = "replay";
  /** The hand the person means to use: "L", "R" or "either". Each pinch also records the hand that made it. */
  @input hand: string = "either";
  /** Bigger things and a louder bell, for people who also see less well. */
  @input large: boolean = false;
  /** Look and hold instead of pinching, everywhere. In the loop it also comes on by itself for somebody who places the table that way. */
  @input lookToLight: boolean = false;
  /** Fades only: nothing moves, turns or grows. */
  @input still: boolean = false;

  @input camera: SceneObject;
  @input table: SceneObject;
  @input lightSound: AudioTrackAsset;
  @input tickSound: AudioTrackAsset;
  @input bellSound: AudioTrackAsset;
  /** A soft click for buttons. Without it the quiet tick is used. */
  @input @allowUndefined uiSound: AudioTrackAsset;
  /** UberUnlit with Vertex Color = Base Color: everything's paint. Its base texture (Assets/Base.png) has to be white. */
  @input diyaMaterial: Material;
  /** Where Send to family posts the round. Empty: the usual address (Site.ts). */
  @input endpoint: string = "";
  /** When a round starts directly: offer Send to family at the end. The loop always offers it; nothing is sent until it's pressed. */
  @input share: boolean = false;
  /** Feel neglect: 0 = off, 1 = mild, 2 = strong, 3 = strong and one half of everything goes too. Shows what somebody who misses a side
   *  sees: what's on that side of where the head points fades. */
  @input neglect: number = 0;
  /**
   * Recording: take the clock from the camera's x position instead of the real clock, so a recorder can step time exactly
   * one frame at a time from any seat. The recorder puts the camera at x = whole + 0.5 + seconds * 0.01, and the clock is
   * (fraction of x - 0.5) * 100 seconds: a shift of 0.01 cm per second is invisible. Off for normal use.
   */
  @input clockFromCamera: boolean = false;
  /** Family view: with feel-neglect on, what the person misses is still drawn as a faint ghost, so somebody beside them sees both. */
  @input familyView: boolean = false;

  private screen: Screen = "none";
  private loop = false;
  private stage: SceneObject | null = null; // the middle of the table, facing the person
  private front: SceneObject | null = null; // on the table where it's easiest to see together with the shelf: what's chosen, the lesson and the flower stand here
  private heading = 0;
  /** Seen from the eyes when the table was placed: how far below them it is, how far away the front stands (cm along the floor), and
   *  how far below level the buttons end (degrees). */
  private seenFrom = { below: 37, front: FURTHEST, buttons: 17 };
  private shelf: Shelf | null = null;
  private kit: KitAssets;
  private foundAudio: AudioComponent;
  private tickAudio: AudioComponent;
  private bellAudio: AudioComponent;
  private clickAudio: AudioComponent;
  private sender: FamilySender;

  private surface: Surface | null = null;
  private mark: PlaceMark | null = null;
  private placingFor = 0;
  private placed = false;
  private chooser: Chooser | null = null;
  private lesson: Lesson | null = null;
  /** What's on its way out: it sinks into the table while the next screen comes in. */
  private leaving: Leaving[] = [];
  private plan: Plan | null = null;
  /** The one that stands for every round, unless it's been put aside. */
  private every: Plan | null = null;
  private choice: { theme: Theme; side: Side } = { theme: "lamps", side: "L" };

  private engine: PurnaEngine | null = null;
  private frame: EngineFrame | null = null;
  private field: SceneObject | null = null;
  private views: ThingView[] = [];
  private aiming: Aiming | null = null;
  private beam: BeamView | null = null;
  private replayView: ReplayView | null = null;
  /** One button lying at the table's near corner, on the side they notice: Finish in a round, Move the table while choosing. */
  private corner: Pill | null = null;
  private cornerFor = 0; // seconds it has been there: it comes in gently, like everything else
  private flower: FlowerView | null = null;
  private flowerSaid = false;
  private corners: SceneObject | null = null;

  private hold = new Hold();
  private aims: Target[] = []; // what a look can rest on now
  private placeAim: Target = { key: "place", x: 0, y: 0, z: 0, halfW: 40, halfH: 40 };
  private ring: HoldRing | null = null;
  private byLook = false;
  /** Tests aim the look with this; null is the head itself. */
  lookOverride: vec3 | null = null;

  private startedAtIso = "";
  private sessionId = "";
  private lastSession: SessionJson | null = null;
  private unsent: SessionJson[] = []; // this sitting's rounds, until somebody presses Send to family
  private practisedS = 0; // in this sitting, for the rest reminder
  private roundOverAt = -1;
  private replayDoneAt = -1;
  private comfortValue = "";
  private logged = false;
  private sendStatus = "idle";
  private pairCode = "";
  private beamSeen = 1;
  private neglectWasOn = false;
  private bellX = -TABLE_HALF_WIDTH_CM;
  private bellCount = 0;
  private cueSide: Side = "L";
  private lastPinch: PinchKind | null = null;
  private lastCue = "none";
  private yaw = 0;
  private lastT = 0;
  private clockT = 0;
  private hint1 = 0;
  private hint2 = 0;
  private events: { t: number; id: number; kind: PinchKind; side: Side }[] = [];
  private contentHidden = false;
  private layerTick = 0;
  private contentLayerSet: LayerSet | null = null;

  onAwake() {
    this.foundAudio = this.makeAudio("LightSound", this.lightSound);
    this.tickAudio = this.makeAudio("TickSound", this.tickSound);
    this.bellAudio = this.makeAudio("HintSpeaker", this.bellSound);
    this.clickAudio = this.makeAudio("ClickSound", this.uiSound || this.tickSound);
    this.sender = new FamilySender(this);
    this.kit = { base: this.diyaMaterial, click: (at) => this.playAt(this.clickAudio, at, 0.7), still: this.still };
    this.createEvent("OnStartEvent").bind(() => {
      if (!this.autoStart) return;
      if (this.showIntro) this.open();
      else this.start();
    });
    this.createEvent("UpdateEvent").bind(() => this.update());
  }

  private makeAudio(name: string, track: AudioTrackAsset): AudioComponent {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.getSceneObject());
    const a = o.createComponent("Component.AudioComponent");
    a.audioTrack = track;
    try {
      a.spatialAudio.enabled = true;
    } catch (e) {
      // spatial audio is optional in the preview
    }
    return a;
  }
  private playAt(a: AudioComponent, at: vec3, volume = -1) {
    if (volume >= 0) a.volume = volume;
    a.getSceneObject().getTransform().setWorldPosition(at);
    a.play(1);
  }

  /** What the table's things are drawn and heard with; the demo's hand and person use the same paint. */
  getAssets(): TableAssets {
    return { base: this.diyaMaterial, playFound: (at) => this.playAt(this.foundAudio, at, 1), playTick: (at) => this.playAt(this.tickAudio, at, 1), still: this.still };
  }

  // ---- The room: where the table is, and the shelf past it ----

  /** The table where it stands in the scene, until somebody places it: its slab is 2 cm thick, so its top is 1 cm above its middle. */
  private usualSpot(): Spot {
    const p = this.table.getTransform().getWorldPosition();
    return { x: p.x, y: p.y + 1, z: p.z, heading: 0 };
  }
  private ready() {
    if (this.stage && this.shelf) return;
    this.stage = global.scene.createSceneObject("Table");
    this.front = global.scene.createSceneObject("Front");
    this.front.setParent(this.stage);
    // The slab only marks the table while building the scene: on the glasses the real table is there.
    const slab = this.table.getComponent("Component.RenderMeshVisual");
    if (slab) slab.enabled = false;
    this.shelf = new Shelf(this.stage, this.kit);
    this.ring = new HoldRing(this.getSceneObject(), this.kit);
    this.stand(this.usualSpot(), new vec3(0, 0, 0));
  }
  /** Stands the table, and the shelf with it: past the far edge, a little below eye level, turned to the person once. */
  private stand(at: Spot, eye: vec3) {
    if (!this.stage || !this.shelf || !this.front) return;
    const h = (at.heading * Math.PI) / 180, down = (SHELF_DOWN_DEG * Math.PI) / 180, turn = quat.angleAxis(h, vec3.up());
    this.heading = at.heading;
    this.stage.getTransform().setWorldPosition(new vec3(at.x, at.y, at.z));
    this.stage.getTransform().setWorldRotation(turn);
    // On a near table these go further back, so nobody has to bend their neck to see them.
    const far = Math.sqrt((at.x - eye.x) * (at.x - eye.x) + (at.z - eye.z) * (at.z - eye.z));
    const back = Math.max(NEAREST - FURTHEST, Math.min(0, far - FURTHEST));
    this.front.getTransform().setLocalPosition(new vec3(0, 0, back));
    const y = Math.max(eye.y - Math.sin(down) * SHELF_CM, at.y + SHELF_UP_CM), away = Math.cos(down) * SHELF_CM, s = this.shelf.root.getTransform();
    s.setWorldPosition(new vec3(eye.x - Math.sin(h) * away, y, eye.z - Math.cos(h) * away));
    const lean = Math.atan2(eye.y - y, away);
    s.setWorldRotation(turn.multiply(quat.angleAxis(-lean, vec3.right())));
    this.seenFrom.below = eye.y - at.y;
    this.seenFrom.front = far - back;
    this.seenFrom.buttons = ((lean + Math.atan2(BUTTONS_END, SHELF_CM)) * 180) / Math.PI;
  }
  private tableCenter(): vec3 {
    if (this.stage) return this.stage.getTransform().getWorldPosition();
    const s = this.usualSpot();
    return new vec3(s.x, s.y, s.z);
  }
  /** A point given in cm from the middle of the table, in the room. */
  private inRoom(x: number, y: number, z: number): vec3 {
    return this.stage ? this.stage.getTransform().getWorldTransform().multiplyPoint(new vec3(x, y, z)) : this.tableCenter().add(new vec3(x, y, z));
  }
  private eye(): vec3 {
    return this.useYawOverride ? vec3.zero() : this.camera.getTransform().getWorldPosition();
  }
  /** In Lens Studio the camera's `back` vector is the direction it looks (checked in the Preview: straight ahead reads 0, turning left
   *  reads positive), as docs/03-ARCHITECTURE.md section 2 says. */
  private lookDir(): vec3 {
    return this.lookOverride || this.camera.getTransform().back;
  }
  /** Degrees from straight at the table, positive to the left. */
  private currentYaw(): number {
    if (this.useYawOverride) return this.yawOverrideDeg;
    const back = this.camera.getTransform().back;
    let yaw = yawFromForward(back.x, back.z) - this.heading;
    if (yaw > 180) yaw -= 360;
    if (yaw < -180) yaw += 360;
    return yaw;
  }

  // ---- The loop ----

  /** Starts the loop. If anything in it can't be made, a plain round starts instead, so there's always something to practise with. */
  open() {
    this.loop = true;
    this.byLook = this.lookToLight || kept("input") === "look";
    this.choice = { theme: themeOf(this.theme || kept("theme")), side: keptSide() };
    print("[Purna] ready. In the Preview: right-drag turns your head, a click is a pinch.");
    // Glasses that have never sent a round don't belong to a family yet, so there's nobody to have chosen one, and nothing is asked.
    if (kept("sent") === "yes") this.sender.plan((next, every) => {
      this.plan = next;
      this.every = every || null;
      const p = this.chosen();
      if (p) print("[Purna] the therapist chose the next round: " + (p.check ? "a check" : p.preset + ", a hint after " + p.hintDelayS + " s"));
      if (!p || this.screen !== "choose") return;
      if (p.check) this.choose(); // another thing than what Start was pressed for, so it's read first
      else if (this.shelf && this.shelf.pressing) this.choice.side = p.side === "R" ? "R" : "L"; // Start is going in: the round begins with what has just come
      else this.sayChoose();
    });
    try {
      this.place();
    } catch (e) {
      print("[Purna] the first screen didn't open, so a round starts by itself: " + ((e as Error).stack || e));
      this.start();
    }
  }

  private place() {
    this.clearTable();
    this.ready();
    this.screen = "place";
    this.placed = false;
    this.pinched = false;
    this.placingFor = 0;
    this.surface = new Surface();
    if (this.stage) this.mark = new PlaceMark(this.stage, this.kit);
    if (this.shelf) this.shelf.show({ title: SAY.purna, line: SAY.tagline, big: true, pause: 0.7 });
    this.catchPinches();
  }
  /** While placing, a pinch counts wherever the hand points: big clear targets stand behind and under everything. */
  private catcher: SceneObject | null = null;
  /** Set by the kit's event and acted on in the next frame: the catcher can't be taken away while the kit is still telling it about the pinch. */
  private pinched = false;
  private catchPinches() {
    if (!this.stage) return;
    this.catcher = global.scene.createSceneObject("Pinch anywhere");
    this.catcher.setParent(this.stage); // the table turns with the look, and these with it
    for (const [name, at, size] of [["Wall", new vec3(0, 40, -170), new vec3(900, 500, 4)], ["Floor", new vec3(0, -55, -40), new vec3(900, 4, 400)]] as [string, vec3, vec3][]) {
      const o = global.scene.createSceneObject(name);
      o.setParent(this.catcher);
      o.getTransform().setLocalPosition(at);
      catchAll(o, size, () => (this.pinched = true));
    }
  }
  /** A pinch (or a held look) while placing: the table stays where it is for good. */
  fixPlace(byLook: boolean) {
    if (this.screen !== "place" || this.placed || !this.mark) return;
    this.placed = true;
    this.byLook = byLook || this.lookToLight;
    keep("input", this.byLook ? "look" : "pinch");
    this.mark.open();
    this.playAt(this.foundAudio, this.tableCenter(), 0.8);
    if (this.surface) this.surface.stop();
    this.surface = null;
    if (this.catcher) this.catcher.destroy();
    this.catcher = null;
    if (this.shelf) this.shelf.clear();
    print("[Purna] the table is placed" + (byLook ? ", by looking. Look and hold works from here on." : "."));
  }
  private placing(dt: number) {
    if (this.pinched) this.fixPlace(false);
    if (!this.mark) return;
    this.mark.update(dt);
    if (this.placed) {
      if (this.mark.opened) this.choose();
      return;
    }
    const eye = this.eye(), dir = this.lookDir(), usual = this.usualSpot();
    if (this.surface) this.surface.look(eye, dir);
    const to = spotFor(eye, dir, this.surface ? this.surface.at : null, -usual.y), first = this.placingFor === 0;
    // It follows the look a little behind, so it never jumps about.
    const k = first ? 1 : 1 - Math.exp(-dt / 0.22), c = this.tableCenter();
    let turn = to.heading - this.heading;
    turn = turn > 180 ? turn - 360 : turn < -180 ? turn + 360 : turn;
    this.stand({ x: c.x + (to.x - c.x) * k, y: c.y + (to.y - c.y) * k, z: c.z + (to.z - c.z) * k, heading: this.heading + turn * k }, eye);
    const before = this.placingFor;
    this.placingFor += dt;
    if (!this.shelf) return;
    if (before < HELLO_S && this.placingFor >= HELLO_S) {
      this.shelf.show({ title: SAY.place, line: this.byLook ? SAY.placeLook : SAY.placeHow });
      this.mark.ask();
    }
    if (!this.byLook && before < OFFER_HOLD_S && this.placingFor >= OFFER_HOLD_S) this.shelf.reline(SAY.placeHold);
  }

  private choose() {
    this.clearTable();
    this.ready();
    this.screen = "choose";
    if (!this.stage || !this.front) return;
    if (this.checkNext()) {
      // Always lamps, so there's nothing to choose: only the words, and Start.
      if (!this.usual) this.usual = this.choice.theme;
      this.choice.theme = "lamps";
    } else {
      if (this.usual) this.choice.theme = this.usual;
      this.usual = null;
    }
    if (!this.checkNext()) this.chooser = new Chooser(this.front, this.kit, this.getAssets(), this.choice.theme, this.leaving.length ? 0.3 : 0, (t) => {
      this.choice.theme = t;
      keep("theme", t);
    });
    // The table may have been placed by a stray pinch, or the chair moved.
    this.cornerButton(this.stage, this.choice.side, SAY.move, () => this.place());
    this.sayChoose();
  }
  /** What the therapist chose for the round that comes next: the one for that round alone, while it waits, and otherwise the one that
   *  stands, as far as how they felt allows. The glasses know of rounds that nobody has sent. */
  private chosen(): Plan | null {
    if (this.plan || !this.every) return this.plan;
    return standingNow(this.every, { dizzy: !!this.every.aside || kept("aside") === this.every.setAt, unwell: !!this.every.unwell || Date.now() - Number(kept("unwell")) < UNWELL_MS }, keptRounds());
  }
  /** Their therapist asked for a check (Core/Check.ts): the same kind of table every time, and no hints. */
  private checkNext(): boolean { return !!this.plan && !!this.plan.check; }
  /** What stood on their table before a check put lamps there. */
  private usual: Theme | null = null;
  /** Main buttons sit in the middle or toward the side the person notices, never only on the other one. */
  private bySide(main: PillSpec, other: PillSpec): PillSpec[] {
    return this.choice.side === "R" ? [main, other] : [other, main];
  }
  private sayChoose() {
    if (!this.shelf) return;
    const start: PillSpec = { label: SAY.start, main: true, press: () => this.go() };
    const p = this.chosen();
    if (p) {
      this.choice.side = p.side === "R" ? "R" : "L";
      this.shelf.show(this.checkNext() ? { title: SAY.check, line: SAY.checkHow, pills: [[start]] } : { title: SAY.therapist, pills: [[start]] });
      return;
    }
    const flip: PillSpec = {
      label: SAY.side(this.choice.side), caption: SAY.sideHow,
      press: () => {
        this.choice.side = this.choice.side === "R" ? "L" : "R";
        keep("side", this.choice.side);
        this.cornerAt(this.choice.side);
        this.sayChoose();
      },
    };
    this.shelf.show({ title: SAY.choose, pills: [this.bySide(start, flip)] });
  }
  /** The demo sets this, to show the first lesson whatever these glasses remember. */
  teach = false;
  private go() {
    if (kept("learned") === "yes" && !this.teach && !this.checkNext()) this.begin(); // before a check the rule is shown every time
    else this.learn();
  }

  /** The first time: the rule in words, then one whole and one broken, twice their size, and last the button. The whole one is on the
   *  side the person notices. */
  private learn() {
    this.clearTable();
    this.ready();
    this.screen = "learn";
    if (!this.front || !this.shelf) return;
    const root = global.scene.createSceneObject("Learn"), views: ThingView[] = [], easy = this.choice.side === "R" ? -1 : 1, words = THINGS[this.choice.theme];
    root.setParent(this.front);
    for (const whole of [true, false]) {
      const x = (whole ? easy : -easy) * 9.6;
      const item: Item = { id: whole ? 9001 : 9002, space: "near", x, u: 3, kind: whole ? "whole" : "chipped", chip: whole ? null : this.choice.side, side: x < 0 ? "L" : "R", sizeCm: 12 };
      const v = new ThingView(root, item, this.choice.theme, this.getAssets(), (it) => { if (it.id === 9002) v.tick(); });
      v.appear(whole ? 0.4 : 0.6);
      views.push(v);
      if (whole) v.find(true);
    }
    this.lesson = new Lesson(root, views);
    this.shelf.show({ title: words.whole, line: words.broken, pause: 0.5, wait: 1.6, pills: [[{ label: SAY.gotIt, main: true, press: () => { keep("learned", "yes"); this.begin(); } }]] });
  }

  /** The round the loop comes to: as hard as the last few say, or as the therapist chose. */
  private begin() {
    const rounds = keptRounds(), p = this.chosen(), fixed = PRESETS[this.level as Preset] !== undefined;
    const next: Pick<NextStep, "preset" | "hintDelayS"> = p || rounds.length ? chooseNext(rounds, p) : { preset: "easy", hintDelayS: 6 }; // the first round of all is an easy one
    const s: Partial<Settings> = {
      seed: Math.floor(Math.random() * 1e6), theme: this.choice.theme, side: p ? (p.side === "R" ? "R" : "L") : this.choice.side, input: this.byLook ? "dwell" : "pinch", priorActiveS: this.practisedS,
      preset: fixed && !p ? (this.level as Preset) : next.preset, hintDelayS: next.hintDelayS,
    };
    if (p && p.check) {
      s.check = nextCheckTable(); // it fixes the rest itself (Core/PurnaTypes.ts, withDefaults)
      if (p.feedback) s.feedback = p.feedback;
    } else if (p) {
      if (p.cueMode) s.cueMode = p.cueMode;
      if (p.bellVolume) s.bellVolume = p.bellVolume;
      if (p.feedback) s.feedback = p.feedback;
      s.adaptiveDelay = p.adaptiveDelay !== false;
    }
    this.plan = null; // it was for one round, and the one that stands is there for the next
    this.run(s);
  }

  /** Straight into a round, outside the loop, with these settings over the ones in the inspector. */
  start(settings: Partial<Settings> = {}) {
    this.loop = false;
    this.run(settings);
  }
  private run(settings: Partial<Settings>) {
    this.clearTable();
    this.ready();
    const s: Partial<Settings> = {
      seed: this.seed,
      share: this.share,
      preset: this.preset as Preset,
      side: this.side === "R" ? "R" : "L",
      theme: themeOf(this.theme),
      cueMode: this.cueMode === "sound" || this.cueMode === "light" ? this.cueMode : "both",
      adaptiveDelay: this.adaptiveDelay,
      bellVolume: this.bellVolume === "soft" || this.bellVolume === "loud" ? this.bellVolume : "normal",
      hand: this.hand === "L" || this.hand === "R" ? this.hand : "either",
      feedback: this.feedback === "simple" ? "simple" : "replay",
      large: this.large,
      input: this.lookToLight ? "dwell" : "pinch",
      ...settings,
    };
    if (this.fastHints) {
      // Self-tests time hints exactly, so the wait stays fixed at 1 s.
      s.hintDelayS = 1;
      s.adaptiveDelay = false;
    }
    this.engine = new PurnaEngine(s);
    this.lastT = this.now();
    this.frame = this.engine.start(this.lastT);
    // The drifting warm-up that Challenge brings isn't drawn on the glasses yet, so its round goes straight to the table.
    if (this.frame.phase === "drift" || this.frame.phase === "bisect") this.frame = this.engine.finish(this.lastT);
    this.choice = { theme: this.engine.settings.theme, side: this.engine.settings.side };
    this.screen = "round";
    this.handWatch = new HandWatch();
    this.hint1 = 0;
    this.hint2 = 0;
    this.bellCount = 0;
    this.events = [];
    this.startedAtIso = new Date().toISOString();
    this.sessionId = "s_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 65536).toString(16);
    this.lastSession = null;
    this.comfortValue = "";
    this.roundOverAt = -1;
    this.replayDoneAt = -1;
    this.sendStatus = "idle";
    this.pairCode = "";
    this.logged = false;
    this.build();
    // The flower at the end has a petal for each whole one, so its petals are already known.
    const petals = roundFlower(this.engine.items("near"), []);
    for (const p of petals) this.later.push(() => petalMesh(p, Math.max(4, petals.length)));
    print("[Purna] " + (this.engine.settings.check ? "check, table " + this.engine.settings.check : "round: " + this.engine.settings.preset) + ", " + this.engine.settings.theme + ", the " + (this.choice.side === "R" ? "right" : "left") + " side");
  }

  /** Takes everything off the table and the shelf. */
  private clearTable() {
    if (this.shelf) this.shelf.clear();
    if (this.mark) this.mark.root.destroy();
    for (const x of [this.chooser, this.lesson, this.flower] as (Leaving | null)[]) if (x) { x.leave(); this.leaving.push(x); }
    if (this.corner) this.corner.obj.destroy();
    if (this.field) this.field.destroy();
    if (this.catcher) this.catcher.destroy();
    if (this.surface) this.surface.stop();
    this.mark = null;
    this.chooser = null;
    this.lesson = null;
    this.flower = null;
    this.flowerSaid = false;
    this.field = null;
    this.catcher = null;
    this.surface = null;
    this.views = [];
    this.beam = null;
    this.replayView = null;
    this.corner = null;
    this.corners = null;
    this.engine = null;
    this.frame = null;
    this.hold.clear();
    this.restsOn = null;
  }

  /** The engine's places on the table are cm from its middle, and so are ours. */
  private build() {
    if (!this.engine || !this.stage) return;
    this.field = global.scene.createSceneObject("Round");
    this.field.setParent(this.stage);
    // Where the practice area ends: four faint corners, and nothing else that isn't part of the task.
    const c = draw(this.field, "Corners", mesh("corners", () => corners(TABLE_W, TABLE_D, 5, 0.7)), paintOf(this.diyaMaterial, LILAC, 0.45, false));
    c.obj.getTransform().setLocalPosition(new vec3(0, 0.05, 0));
    this.corners = c.obj;
    this.beam = new BeamView(this.field, this.diyaMaterial, this.still);
    this.cueSide = this.frame ? this.frame.cueSide : "L";
    this.beam.place(this.cueSide);
    this.bellX = this.beam.edgeX();
    this.beam.setVisible(this.engine.phase === "near");
    this.replayView = new ReplayView(this.field, this.diyaMaterial, this.still);
    const aiming = (this.aiming = new Aiming(() => this.views));
    for (const item of this.engine.items("near")) {
      const v = new ThingView(this.field, item, this.engine.settings.theme, this.getAssets(), (it, hand) => this.pinchItem(it.id, hand), aiming);
      // They come up all over the table at once, in no order, so nothing about it says where to look first.
      v.appear((this.leaving.length ? 0.25 : 0) + ((item.id * 7) % 12) * 0.02);
      this.views.push(v);
    }
    this.cornerButton(this.field, this.cueSide, SAY.finish, () => this.pause());
  }
  private cornerButton(parent: SceneObject, side: Side, label: string, press: () => void) {
    this.corner = new Pill(parent, this.kit, { label, press, quiet: true }, 62);
    this.corner.fade(0);
    this.cornerFor = 0;
    this.corner.obj.getTransform().setLocalRotation(quat.angleAxis(-0.75, vec3.right()));
    this.cornerAt(side);
  }
  /** It ends where the practice area does, so it's out of the way of a look straight ahead. */
  private cornerAt(side: Side) {
    if (this.corner) this.corner.put((TABLE_W / 2 - this.corner.width / 2) * (side === "R" ? -1 : 1), 1.4, 31);
  }

  // ---- Paused ----

  /** Everything waits: no clock, no hints. Finishing early is in here, so one stray press never ends a round. */
  pause(since?: number) {
    if (!this.engine || this.screen !== "round" || !this.shelf) return;
    this.engine.pause(since === undefined ? this.now() : since);
    this.screen = "paused";
    if (this.beam) this.beam.setVisible(false);
    if (this.corner) this.corner.obj.enabled = false;
    this.stepBack(true);
    this.shelf.show({
      title: SAY.paused, line: SAY.pausedLine,
      pills: [this.bySide({ label: SAY.on, main: true, press: () => this.carryOn() }, { label: SAY.finish, press: () => { this.carryOn(); this.finishTask(); } })],
    });
  }
  private carryOn() {
    if (!this.engine || this.screen !== "paused") return;
    this.engine.resume(this.now());
    this.handWatch.again();
    this.screen = "round";
    if (this.beam) this.beam.setVisible(true);
    if (this.corner) this.corner.obj.enabled = true;
    this.stepBack(false);
    if (this.shelf) this.shelf.clear();
  }
  /** The table goes quiet while something is asked on the shelf. */
  private stepBack(on: boolean) { for (const v of this.views) v.quiet(on); }

  // ---- After the round ----

  /** End the round early; the engine moves on to the replay. */
  finishTask() {
    if (!this.engine) return;
    this.frame = this.engine.finish(this.now());
    if (this.frame.phase === "replay") this.roundOver();
  }
  private roundOver() {
    if (!this.engine) return;
    this.screen = "replay";
    this.roundOverAt = this.now();
    this.replayDoneAt = -1;
    this.practisedS += this.engine.activeSeconds(this.now());
    if (this.beam) this.beam.setVisible(false);
    if (this.corner) this.corner.obj.destroy();
    this.corner = null;
    if (this.shelf) this.shelf.clear();
  }
  /** The person's search, drawn back on the table: a line through what they found, in order, then light where they looked. */
  replay() {
    if (!this.engine || !this.replayView || this.engine.phase !== "replay") return;
    const r = this.engine.replay(), byId: { [id: number]: Item } = {}, missed: { [id: number]: boolean } = {};
    this.engine.items("near").forEach((it) => (byId[it.id] = it));
    r.missed.forEach((id) => (missed[id] = true));
    for (const v of this.views) v.setMissed(!!missed[v.item.id]);
    this.replayView.play(r.order.filter((id) => byId[id]).map((id) => ({ id, x: byId[id].x, u: byId[id].u })), this.engine.attention());
    if (this.shelf) this.shelf.show({ title: SAY.replay });
  }
  private afterRound(t: number) {
    if (this.screen !== "replay" || !this.engine || !this.replayView || t - this.roundOverAt < (this.loop ? BREATH_S : 0)) return;
    // Straight on when the therapist chose to keep it short: somebody who misses a lot of one side may miss it in the replay too.
    if (this.engine.settings.feedback === "simple") { this.feel(); return; }
    if (!this.replayView.isPlaying() && !this.replayView.isDone()) { this.replay(); return; }
    if (!this.replayView.isDone()) return;
    if (this.replayDoneAt < 0) this.replayDoneAt = t;
    if (t - this.replayDoneAt >= 0.9) this.feel();
  }
  private feel() {
    if (!this.shelf) return;
    this.screen = "feel";
    if (this.replayView) this.replayView.dim();
    this.stepBack(true);
    const say = (label: string, c: Comfort): PillSpec => ({ label, press: () => this.chooseComfort(c) });
    this.shelf.show({ title: SAY.feel, pills: [[say(SAY.good, "fine"), say(SAY.tired, "tired"), say(SAY.dizzy, "dizzy")]] });
  }
  private chooseComfort(c: Comfort) {
    if (!this.engine || !this.shelf) return;
    this.engine.setComfort(c);
    this.comfortValue = c;
    const json = this.engine.report(this.startedAtIso, this.sessionId);
    if (json.settings.drift) { json.settings.drift = false; json.drift = null; } // a warm-up that was never shown
    this.lastSession = json;
    print(logLine(json));
    this.logged = true;
    this.unsent.push(json);
    if (this.loop) keepRound(briefOf(json));
    // The one that stands steps aside after a dizzy round until the therapist has set it again: from then on it only says how hard a round
    // may be at most. After a tired one it's no harder for a day than Purna's own.
    if (c !== "fine") keep("unwell", String(Date.now()));
    if (c === "dizzy" && this.every) keep("aside", this.every.setAt);
    for (const v of this.views) { v.setMissed(false); v.sink(((v.item.id * 7) % 12) * 0.02); }
    if (this.replayView) this.replayView.leave();
    if (this.corners) this.corners.enabled = false;
    if (c === "dizzy") {
      // Rest comes first: no flower to look at, nothing to press.
      this.screen = "rest";
      this.shelf.show({ title: SAY.rest, line: SAY.restLine });
      return;
    }
    this.shelf.clear();
    this.grow(json);
  }

  private grow(s: SessionJson) {
    if (!this.front) return;
    this.screen = "flower";
    this.flowerSaid = false;
    const lit = s.near.events.filter((e) => e.r === "lit").map((e) => e.id), n = s.near;
    this.flower = new FlowerView(this.front, this.kit, roundFlower(n.items, lit), [n.leftHits, n.leftTotal], [n.rightHits, n.rightTotal], flowerPlace(this.seenFrom.front, this.seenFrom.below, this.seenFrom.buttons), (at) => this.playAt(this.foundAudio, at, 0.35));
  }
  private sayFlower() {
    if (!this.shelf || !this.lastSession) return;
    this.flowerSaid = true;
    // After ten minutes, or when somebody says they're tired, Done comes first.
    const long = !!this.frame && this.frame.breakDue, rest = long || this.comfortValue === "tired";
    const again: PillSpec = { label: SAY.again, main: !rest, press: () => (this.loop ? this.choose() : this.start()) }, done: PillSpec = { label: SAY.done, main: rest, press: () => this.bye() };
    // The flower and its sentence have the table to themselves for a moment; then the buttons come.
    this.shelf.show({ title: simpleLine(this.lastSession), line: long ? SAY.break : "", pills: [this.bySide(rest ? done : again, rest ? again : done)], wait: 0.9 });
  }

  /** The end of a sitting. The flower stays on the table; the rounds can go to the family from here, and nowhere else. */
  private bye() {
    if (!this.shelf) return;
    this.screen = "bye";
    const s = this.sendStatus, back: PillSpec = { label: SAY.back, press: () => (this.loop ? this.place() : this.start()) };
    const send: PillSpec = { label: s === "sending" ? SAY.sending : SAY.send, main: true, disabled: s === "sending", press: () => this.sendToFamily() };
    const offer = (this.loop || (!!this.engine && this.engine.settings.share)) && this.unsent.length > 0;
    this.shelf.show({
      title: s === "pair" ? this.pairCode : SAY.bye, big: s === "pair",
      line: s === "sent" ? SAY.sent : s === "failed" ? SAY.failed : s === "pair" ? SAY.code(SITE_HOST) : "",
      pills: [offer ? this.bySide(send, back) : [back]],
    });
  }

  /** Sends this sitting's rounds, one after another; the shelf says Sent, shows the family's code, or says they're in the Logger. */
  sendToFamily() {
    if (this.sendStatus === "sending" || !this.unsent.length) return;
    this.sendStatus = "sending";
    if (this.screen === "bye") this.bye();
    const next = () => this.sender.send(this.unsent[0], this.endpoint, (r) => {
      if (r.ok) {
        this.unsent.shift();
        if (r.pairCode) this.pairCode = r.pairCode;
        if (this.unsent.length) { next(); return; }
      } else print("[Purna] send failed (" + r.error + "); the session is in the Logger line above");
      this.sendStatus = !r.ok ? "failed" : this.pairCode ? "pair" : "sent";
      if (this.screen === "bye") this.bye();
    });
    next();
  }

  // ---- Every frame ----

  /** The Lens's clock in seconds: the real clock, or (recording) the camera-driven one. */
  now(): number {
    if (this.clockFromCamera) {
      const x = this.camera.getTransform().getWorldPosition().x;
      this.clockT = (x - Math.floor(x) - 0.5) * 100;
    } else this.clockT = getTime();
    return this.clockT;
  }

  private update() {
    const t = this.now(), dt = Math.max(0, t - this.lastT), before = this.lastT;
    this.lastT = t;
    this.buildAhead();
    if (this.loop && this.screen === "round" && dt > AWAY_S) this.pause(before);
    // Back after a rest: it begins again, because the chair or the table may have moved.
    if (this.loop && dt > BACK_S && (this.screen === "rest" || this.screen === "bye" || this.screen === "flower")) this.place();
    if (this.screen === "place") this.placing(Math.min(dt, 0.1));
    if (this.chooser) this.chooser.update(dt, t);
    if (this.lesson) this.lesson.update(dt, t);
    if (this.leaving.length) this.seeOff(dt, t);
    if (this.engine) this.round(dt, t);
    if (this.flower) {
      this.flower.update(dt);
      if (this.screen === "flower" && this.flower.open && !this.flowerSaid) this.sayFlower();
    }
    this.lookAndHold(Math.min(dt, 0.1));
    if (this.corner && this.corner.obj.enabled) {
      if (this.cornerFor < CALM) { this.cornerFor += dt; this.corner.fade(ease(this.cornerFor / CALM)); }
      if (this.corner.update(dt)) this.corner.spec.press();
    }
    if (this.shelf) this.shelf.update(dt);
    // New drawings appear all the time: keep them on the hidden layer too.
    if (this.contentHidden && ++this.layerTick % 10 === 0) this.applyContentLayer();
  }

  /** Looks after what's leaving until it's gone. */
  private seeOff(dt: number, t: number) {
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const x = this.leaving[i];
      x.update(dt, t);
      if (x.gone) { x.root.destroy(); this.leaving.splice(i, 1); }
    }
  }

  private round(dt: number, t: number) {
    if (!this.engine) return;
    this.watchHand(t);
    this.yaw = this.currentYaw();
    const f = this.engine.tick(t, this.yaw);
    this.frame = f;
    this.lastCue = f.cue;
    if (f.phaseChanged && f.phase === "replay") this.roundOver();
    if (this.beam) {
      this.beam.setLevel(f.beamLevel);
      // The hint points to the side, never to a thing: a bell from that edge, and the light there swells or sweeps.
      // The cue mode leaves out the sense that may mislead: bell only rings twice, light only stays silent.
      if (f.cue === "hint1") {
        this.hint1++;
        // A centre tone (setting alertTone): the bell from straight ahead, no light (the engine clears cueLight).
        if (f.cueSound) this.ringBell(f.cueCentre === true);
        if (f.cueLight) this.beam.pulse(2);
        this.saySound(f.cueSound ? (f.cueCentre ? SAY.bellAhead : SAY.bell(f.cueSide)) : SAY.light(f.cueSide), 2.5);
      } else if (f.cue === "hint2") {
        this.hint2++;
        if (f.cueLight) this.beam.sweep(3);
        else this.ringBell();
        this.saySound(f.cueLight ? SAY.light(f.cueSide) : SAY.bell(f.cueSide), 3);
      }
      this.beam.update(dt);
    }
    if (this.replayView) this.replayView.update(dt);
    this.updateNeglect();
    if (this.aiming) this.aiming.update();
    for (const v of this.views) v.update(dt, t);
    let gone = this.views.length > 0;
    for (const v of this.views) gone = gone && v.gone;
    if (gone) {
      for (const v of this.views) v.destroy();
      this.views = [];
    }
    this.afterRound(t);
  }
  /** A hand the glasses can't see (Core/Unseen.ts): they're asked to lift it, and if it doesn't come, a look takes its place until
   *  a hand has pinched something. Only once the glasses have seen one: in the Preview the mouse is all there is. */
  private handWatch = new HandWatch();
  private handKnown = false;
  private lent = false;
  private watchHand(t: number) {
    if (this.screen !== "round" || !this.engine || !this.shelf) return;
    const hands = HandInputData.getInstance(), seen = hands.getHand("left").isTracked() || hands.getHand("right").isTracked();
    this.handKnown = this.handKnown || seen;
    if (!this.handKnown || this.byLook) return;
    const news = this.handWatch.update(t, seen, this.shelf.said !== "");
    if (news === "") return;
    this.engine.hand(t, news !== "ask");
    if (news === "ask") this.shelf.pass(SAY.lift, LIFT_S);
    else if (news === "other") {
      this.lent = this.byLook = true;
      this.shelf.pass(SAY.lookInstead, 6);
    } else if (this.shelf.said === SAY.lift) this.shelf.pass("", 0);
  }
  /** Every sound also shows as words, for people who don't hear it. */
  private saySound(text: string, seconds: number) {
    if (this.shelf) this.shelf.pass(text, seconds);
  }

  private lookAndHold(dt: number) {
    if (!this.ring) return;
    const eye = this.eye(), offered = this.screen === "place" && this.placingFor >= OFFER_HOLD_S;
    if (!this.byLook && !offered) { this.ring.show(null, 0, eye); return; }
    const dir = this.lookDir(), all = this.aims;
    all.length = 0;
    if (this.shelf) this.shelf.targets(all);
    let seconds = HOLD_S;
    if (this.screen === "place") {
      // Hold still on the table and it's placed. The table follows the look, so it's always in the middle of it.
      const c = this.tableCenter();
      if (!this.placed && this.placingFor >= HELLO_S && this.stillFor(dt, dir)) {
        const p = this.placeAim;
        p.x = c.x; p.y = c.y; p.z = c.z;
        all.push(p);
      }
      seconds = HOLD_S + 0.5;
    } else {
      if (this.screen === "choose" && this.chooser) this.chooser.targets(all);
      // A look that rests on a found one is only a look.
      if (this.screen === "round") for (const v of this.views) if (!v.found) all.push(v.target());
      const p = this.corner && this.corner.obj.enabled ? this.corner.target("corner") : null;
      if (p) all.push(p);
    }
    const on = this.hold.key;
    if (this.screen === "round" && on !== null && on.indexOf("thing ") === 0) seconds = DWELL_S;
    const fire = this.hold.update(dt, eye, dir, all, seconds), key = this.hold.key;
    let seen: Target | null = null;
    for (const g of all) if (g.key === key) seen = g;
    // While placing, the flower on the table is the ring.
    if (this.mark) this.mark.fill(key === "place" ? this.hold.progress : 0);
    if (key !== this.restsOn) this.restOn(key);
    this.ring.show(key === "place" ? null : seen, this.hold.progress, eye);
    if (!fire || key === null) return;
    if (key === "place") this.fixPlace(true);
    else if (key === "corner" && this.corner) this.corner.press();
    else if (key.indexOf("button ") === 0 && this.shelf) this.shelf.press(key.slice(7));
    else if (key.indexOf("thing ") === 0) {
      if (this.chooser) this.chooser.pick(key);
      else this.pinchItem(Number(key.slice(6)));
    }
  }
  /** Shapes the next screens will need, built one every few frames while nothing else is going on, so nothing stutters when they're shown. */
  private later: (() => void)[] = THEMES.reduce((all: (() => void)[], t) => all.concat((["whole", "found", "brokenL", "brokenR"] as Look[]).map((l) => () => { thingMesh(t, l); })), []);
  private buildTick = 0;
  private buildAhead() {
    if (!this.later.length || ++this.buildTick % 4 !== 0) return;
    const next = this.later.shift();
    if (next) next();
  }
  /** What a look rests on is lit the way it is when a hand points at it. */
  private restsOn: string | null = null;
  private restOn(key: string | null) {
    const thing = (k: string | null, on: boolean) => {
      if (k === null || k.indexOf("thing ") !== 0) return;
      if (this.chooser) this.chooser.look(k, on);
      for (const v of this.views) if (v.item.id === Number(k.slice(6))) v.point(on);
    };
    thing(this.restsOn, false);
    thing(key, true);
    if (this.shelf) this.shelf.look(key);
    if (this.corner) this.corner.look(key === "corner");
    this.restsOn = key;
  }
  private heldDir: vec3 | null = null;
  private heldFor = 0;
  /** Whether the head has stayed within a few degrees for a moment. */
  private stillFor(dt: number, dir: vec3): boolean {
    if (!this.heldDir || this.heldDir.dot(dir) < 0.9965) { this.heldDir = dir; this.heldFor = 0; }
    this.heldFor += dt;
    return this.heldFor > 0.5;
  }

  /** A pinch (or a held look, or a test) on one thing. The engine decides what it means. */
  pinchItem(id: number, hand?: Hand): PinchKind | null {
    if (!this.engine) return null;
    if (hand && this.lent) this.lent = this.byLook = false;
    const t = this.now(), kind = this.engine.pinch(t, id, this.currentYaw(), hand);
    this.lastPinch = kind;
    for (const v of this.views) {
      if (v.item.id !== id) continue;
      this.events.push({ t, id, kind, side: v.item.side });
      if (kind === "lit") v.find();
      else if (kind === "chipped") v.tick();
      // found already, or not now: nothing to see
    }
    return kind;
  }

  private ringBell(centre = false) {
    this.bellCount++;
    const s = this.engine ? this.engine.settings : null;
    this.playAt(this.bellAudio, this.inRoom(centre ? 0 : this.bellX, 3, 0), s ? Math.min(1, BELL_GAIN[s.bellVolume] * (s.large ? 1.3 : 1) * 0.6) : 0.6);
  }

  // ---- Feel neglect: what somebody who misses a side sees ----

  setNeglect(level: number) { this.neglect = level; }
  setFamilyView(on: boolean) { this.familyView = on; }
  /** How much of something at `p` is seen, given where the head points: what's on the missed side of straight ahead fades. */
  private seen(p: vec3, head: vec3): number {
    const bearing = yawFromForward(p.x - head.x, p.z - head.z) - (this.useYawOverride ? 0 : this.heading);
    const rel = (bearing - this.yaw) * (this.cueSide === "R" ? -1 : 1); // positive: on the missed side of the look
    if (this.neglect >= 2) return rel <= 0 ? 1 : Math.max(0, 1 - rel / 8); // strong (2 and 3): gone within 8 degrees
    return rel <= 2 ? 1 : Math.max(0.15, 1 - (rel - 2) / 25); // mild: fades gently, never fully
  }
  private updateNeglect() {
    const on = this.neglect >= 1;
    if (!on && !this.neglectWasOn) return;
    // Level 3 also drops one half of everything (missing one side of each object); level 2 only fades what's on that side of the look.
    const hide: Side | null = on && this.neglect >= 3 ? this.cueSide : null, floor = this.familyView ? 0.22 : 0, head = this.eye();
    for (const v of this.views) v.setVisibility(on ? this.seen(v.where(), head) : 1, hide, floor);
    if (this.beam) {
      this.beamSeen = on ? this.seen(this.beam.root.getTransform().getWorldPosition(), head) : 1;
      this.beam.setVisibility(Math.max(floor, this.beamSeen));
    }
    this.neglectWasOn = on;
  }

  /** Hide everything the Lens draws while the logic keeps running: the view of somebody who wears no glasses. */
  setContentHidden(on: boolean) {
    this.contentHidden = on;
    this.applyContentLayer();
  }
  private applyContentLayer() {
    const set = this.contentLayerSet || LayerSet.makeUnique();
    this.contentLayerSet = set;
    const cam = this.camera.getComponent("Component.Camera");
    if (cam) cam.renderLayer = this.contentHidden ? cam.renderLayer.except(set) : cam.renderLayer.union(set);
    const walk = (o: SceneObject) => {
      o.layer = set;
      for (let i = 0; i < o.getChildrenCount(); i++) walk(o.getChild(i));
    };
    if (this.stage) walk(this.stage);
  }

  // ---- For the tests and the demo ----

  /** Presses a button on the shelf the way a pinch does. */
  press(label: string): boolean { return this.shelf ? this.shelf.press(label) : false; }
  /** The button at the table's near corner. */
  pressCorner(): boolean { return this.corner ? this.corner.press() : false; }
  buttonWorld(label: string): vec3 | null {
    const p = this.shelf ? this.shelf.pill(label) : null;
    return p ? p.obj.getTransform().getWorldPosition() : null;
  }
  chooseThing(theme: Theme) { if (this.chooser) this.chooser.choose(theme); }
  thingWorldPosition(id: number): vec3 | null {
    for (const v of this.views) if (v.item.id === id) return v.root.getTransform().getWorldPosition();
    return null;
  }
  setYawOverride(deg: number | null) {
    this.useYawOverride = deg !== null;
    if (deg !== null) this.yawOverrideDeg = deg;
  }
  /** True when this one shows that it was found (a lamp's flame, a daisy's colour). */
  foundShows(id: number): boolean {
    for (const v of this.views) if (v.item.id === id) return v.foundShows();
    return false;
  }
  /** The controller's own pinch log; the engine's is in the report. */
  getEvents() { return this.events.slice(); }

  getState(): PurnaState {
    const c = this.tableCenter(), e = this.engine, r = this.replayView, w = this.shelf ? this.shelf.words() : { title: "", line: "" }, seen: { [id: number]: number } = {};
    for (const v of this.views) seen[v.item.id] = v.visibility();
    return {
      screen: this.screen,
      phase: e ? e.phase : "setup",
      started: !!e,
      theme: this.chooser ? this.chooser.chosen : this.choice.theme,
      beamLevel: this.frame ? this.frame.beamLevel : 0,
      hint1Count: this.hint1,
      hint2Count: this.hint2,
      lastCue: this.lastCue,
      cueSide: this.frame ? this.frame.cueSide : this.choice.side,
      items: e ? e.items("near") : [],
      litIds: e ? e.litIds("near") : [],
      lastPinch: this.lastPinch,
      tableCenter: { x: c.x, y: c.y, z: c.z },
      headingDeg: this.heading,
      yawDeg: this.yaw,
      beamX: this.beam ? this.beam.edgeX() : 0,
      beamOpacity: this.beam ? this.beam.currentOpacity() : 0,
      beamSweeping: this.beam ? this.beam.isSweeping() : false,
      bellX: this.bellX,
      bellCount: this.bellCount,
      passing: this.shelf ? this.shelf.passingWords() : "",
      replayPlaying: r ? r.isPlaying() : false,
      replayDone: r ? r.isDone() : false,
      threadIds: r ? r.threadIds() : [],
      segmentsDrawn: r ? r.segmentsDrawn() : 0,
      totalSegments: r ? r.totalSegments() : 0,
      missedIds: this.views.filter((v) => v.isMissed()).map((v) => v.item.id),
      attentionStrips: r ? r.stripCount() : 0,
      attentionOpacity: r ? r.attentionOpacity() : 0,
      attentionTargets: r ? r.stripTargets() : [],
      neglect: this.neglect,
      seenById: seen,
      halfHidden: this.views.some((v) => v.hiddenSide() !== null),
      familyView: this.familyView,
      beamSeen: this.beamSeen,
      title: w.title,
      line: w.line,
      buttons: this.shelf ? this.shelf.labels() : [],
      petals: this.flower ? this.flower.petals.length : 0,
      petalsLit: this.flower ? this.flower.petals.filter((p) => p.found).length : 0,
      counts: this.flower ? this.flower.countWords() : [],
      flowerOpen: this.flower ? this.flower.open : false,
      sendStatus: this.sendStatus,
      pairCode: this.pairCode,
      comfort: this.comfortValue,
      logged: this.logged,
      session: this.lastSession,
    };
  }
}
