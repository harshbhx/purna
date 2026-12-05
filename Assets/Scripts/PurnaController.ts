// PurnaController: the one component that connects the tested engine (Assets/Scripts/Core) to the scene.
// It never reimplements engine logic: it calls engine.start / tick / pinch and draws what comes back.
// Slice 1: table, diyas, pinch. (Beam, hints, replay and report are added in later slices.)

import { PurnaEngine, EngineFrame } from "./Core/PurnaEngine";
import { BELL_GAIN, Hand, Item, PinchKind, Phase, Side, Settings, Comfort, yawFromForward } from "./Core/PurnaTypes";
import { DiyaAssets, DiyaView } from "./DiyaView";
import { DiyaMeshes, buildDiyaMeshes } from "./DiyaMesh";
import { BeamView, TABLE_HALF_WIDTH_CM } from "./BeamView";

const TABLE_DEPTH_CM = 45;
const TABLE_LINE_CM = 0.4;
const TABLE_OUTLINE_ALPHA = 0.6;
const TABLE_FILL_ALPHA = 0.05;
import { ReplayView } from "./ReplayView";
import { ReportCard } from "./ReportCard";
import { IntroView } from "./IntroView";
import { FamilySender, DEFAULT_ENDPOINT, SendResult } from "./FamilySender";
import { SessionJson, logLine } from "./Core/Report";

export interface PurnaState {
  phase: Phase;
  started: boolean;
  beamLevel: number;
  hint1Count: number;
  hint2Count: number;
  lastCue: string;
  cueSide: Side;
  items: Item[];
  litIds: number[];
  lastPinch: PinchKind | null;
  tableCenter: { x: number; y: number; z: number };
  yawDeg: number;
  /** Beam and bell positions in field-relative cm (x < 0 = left edge). */
  beamX: number;
  beamOpacity: number;
  beamSweeping: boolean;
  bellX: number;
  bellCount: number;
  /** Replay (slice 3): the thread, the missed pulses and the attention map. */
  replayPlaying: boolean;
  replayDone: boolean;
  threadIds: number[];
  segmentsDrawn: number;
  totalSegments: number;
  missedIds: number[];
  attentionStrips: number;
  attentionOpacity: number;
  attentionTargets: number[];
  /** Feel-neglect mode: 0 off, 1 mild, 2 strong; how much of each diya (by id) and of the beam is seen. */
  neglect: number;
  seenById: { [id: number]: number };
  halfHidden: boolean;
  familyView: boolean;
  beamSeen: number;
  /** Report card (slice 4). */
  cardMode: string;
  cardText: { [key: string]: string };
  cardButtons: string[];
  sendStatus: string;
  pairCode: string;
  comfort: string;
  logged: boolean;
  session: SessionJson | null;
}

@component
export class PurnaController extends BaseScriptComponent {
  @input seed: number = 7;
  @input autoStart: boolean = true;
  /** Show the start card and the labelled practice before the task begins (only when autoStart starts the Lens). Tests and the recorder turn it off. */
  @input showIntro: boolean = true;
  /** Tests turn this on and set yawOverrideDeg to aim the head without turning the preview camera.
   *  (Lens Studio cannot store NaN in an input, so the override is an explicit on/off flag.) */
  @input useYawOverride: boolean = false;
  @input yawOverrideDeg: number = 0;
  @input fastHints: boolean = false;
  @input preset: string = "standard";
  @input side: string = "L";
  /** How hints reach the person: "both" (bell and beam), "sound" (bell only) or "light" (beam only). The therapist picks it, usually from the sound check. */
  @input cueMode: string = "both";
  /** Let the wait before a hint follow the person's own pace, starting from the usual wait. */
  @input adaptiveDelay: boolean = true;
  /** How loud the bell rings: "soft", "normal" or "loud". The therapist sets it. */
  @input bellVolume: string = "normal";
  /** What the person sees at the end: "replay" (their search drawn back on the table) or "simple" (one plain line). */
  @input feedback: string = "replay";
  /** The hand the person means to use: "L", "R" or "either". Each pinch also records the hand that made it. */
  @input hand: string = "either";

  @input camera: SceneObject;
  @input table: SceneObject;
  @input sphereMesh: RenderMesh;
  @input boxMesh: RenderMesh;
  @input clayMaterial: Material;
  @input flameMaterial: Material;
  @input lightSound: AudioTrackAsset;
  @input tickSound: AudioTrackAsset;
  @input bellSound: AudioTrackAsset;
  @input beamMaterial: Material;
  /** UberUnlit with Vertex Color = Base Color: the diya's baked shading, tint and fade. */
  @input diyaMaterial: Material;
  @input buttonPrefab: ObjectPrefab;
  @input textMaterial: Material;
  /** Where Send to family posts the session (tests point this at an unreachable or local address). */
  @input endpoint: string = DEFAULT_ENDPOINT;
  /** Share with family on: shows Send to family on the report card. */
  @input share: boolean = false;
  /** Feel neglect: 0 = off, 1 = mild, 2 = strong, 3 = strong and the broken-side half of every diya goes too. Shows what a person with neglect sees: what is on the neglected side of where the head points fades, and the broken-side half of every diya goes (strong). */
  @input neglect: number = 0;
  /**
   * Recording: take the clock from the camera's x position instead of the real clock, so a recorder can step time exactly
   * one frame at a time from any seat. The recorder puts the camera at x = whole + 0.5 + seconds * 0.01, and the clock is
   * (fraction of x - 0.5) * 100 seconds: a shift of 0.01 cm per second is invisible. Off for normal use.
   */
  @input clockFromCamera: boolean = false;
  /** Family view: with feel-neglect on, what the patient misses is still drawn as a faint ghost, so a family member sees both. */
  @input familyView: boolean = false;

  private diyaMeshes: DiyaMeshes | null = null;
  private lightAudio: AudioComponent;
  private tickAudio: AudioComponent;
  private bellAudio: AudioComponent;
  private beam: BeamView | null = null;
  private replayView: ReplayView | null = null;
  private card: ReportCard | null = null;
  private sender: FamilySender | null = null;
  private startedAtIso = "";
  private sessionId = "";
  private lastSession: SessionJson | null = null;
  private comfortChosen = false;
  private cardShownForReplay = false;
  private replayDoneAt = -1;
  private sendStatus = "idle";
  private pairCode = "";
  private logged = false;
  private comfortValue = "";
  private beamSeen = 1;
  private clockT = 0;
  private tableStyled = false;
  private neglectWasOn = false;
  private bellX = -TABLE_HALF_WIDTH_CM;
  private bellCount = 0;
  private cueSide: Side = "L";
  private engine: PurnaEngine | null = null;
  private field: SceneObject | null = null;
  private views: DiyaView[] = [];
  private frame: EngineFrame | null = null;
  private lastPinch: PinchKind | null = null;
  private lastCue = "none";
  private yaw = 0;
  private lastT = 0;
  private hint1 = 0;
  private hint2 = 0;
  private events: { t: number; id: number; kind: PinchKind; side: Side }[] = [];

  onAwake() {
    this.lightAudio = this.makeAudio("LightSound", this.lightSound);
    this.tickAudio = this.makeAudio("TickSound", this.tickSound);
    this.bellAudio = this.makeAudio("HintSpeaker", this.bellSound);
    this.sender = new FamilySender(this);
    this.diyaMeshes = buildDiyaMeshes();
    this.createEvent("OnStartEvent").bind(() => {
      if (this.autoStart) {
        if (this.showIntro) this.beginIntro();
        else this.start();
      }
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

  private playAt(a: AudioComponent, at: vec3) {
    a.getSceneObject().getTransform().setWorldPosition(at);
    a.play(1);
  }

  /** Create the engine from the current inputs and lay out the table. */
  start(settings: Partial<Settings> = {}) {
    if (this.intro) {
      this.intro.hide();
      this.intro = null;
    }
    if (this.engine) this.clear();
    const s: Partial<Settings> = {
      seed: this.seed,
      share: this.share,
      preset: this.preset as Settings["preset"],
      side: this.side === "R" ? "R" : "L",
      cueMode: this.cueMode === "sound" || this.cueMode === "light" ? this.cueMode : "both",
      adaptiveDelay: this.adaptiveDelay,
      bellVolume: this.bellVolume === "soft" || this.bellVolume === "loud" ? this.bellVolume : "normal",
      hand: this.hand === "L" || this.hand === "R" ? this.hand : "either",
      feedback: this.feedback === "simple" ? "simple" : "replay",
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
    this.hint1 = 0;
    this.hint2 = 0;
    this.bellCount = 0;
    this.events = [];
    this.startedAtIso = new Date().toISOString();
    this.sessionId = "s_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 65536).toString(16);
    this.lastSession = null;
    this.comfortChosen = false;
    this.comfortValue = "";
    this.cardShownForReplay = false;
    this.replayDoneAt = -1;
    this.sendStatus = "idle";
    this.pairCode = "";
    this.logged = false;
    this.build();
  }

  private intro: IntroView | null = null;

  /** The start card, then the practice; the task starts when the practice ends. */
  beginIntro() {
    if (this.engine) this.clear();
    this.styleTable();
    this.intro = new IntroView(
      { box: this.assets().meshes.panel, panelMaterial: this.diyaMaterial, buttonPrefab: this.buttonPrefab, diya: this.assets() },
      this.tableCenter(),
      () => {
        this.intro = null;
        this.start();
      }
    );
    this.intro.showStart();
  }

  /** The intro, for the demo director and tests (null once the task has started). */
  getIntro(): IntroView | null {
    return this.intro;
  }

  private clear() {
    if (this.intro) {
      this.intro.hide();
      this.intro = null;
    }
    for (const v of this.views) v.destroy();
    this.views = [];
    if (this.field) this.field.destroy();
    this.field = null;
    this.beam = null;
    this.replayView = null;
    this.card = null;
    this.engine = null;
  }

  private assets(): DiyaAssets {
    if (!this.diyaMeshes) this.diyaMeshes = buildDiyaMeshes();
    return {
      meshes: this.diyaMeshes,
      body: this.diyaMaterial,
      playLight: (at) => this.playAt(this.lightAudio, at),
      playTick: (at) => this.playAt(this.tickAudio, at),
    };
  }

  /** Field-relative (x, u) from the engine becomes world = table centre + (x, 0, u). */
  private build() {
    if (!this.engine) return;
    for (const v of this.views) v.destroy();
    this.views = [];
    if (this.field) this.field.destroy();
    this.beam = null;
    this.replayView = null;
    this.card = null;
    this.styleTable();
    this.field = global.scene.createSceneObject("Field");
    const c = this.tableCenter();
    this.field.getTransform().setWorldPosition(c);
    this.buildTableOutline(this.field);
    this.beam = new BeamView(this.field, this.assets().meshes.beam, this.diyaMaterial);
    this.cueSide = this.frame ? this.frame.cueSide : "L";
    this.beam.place(this.cueSide);
    this.bellX = this.beam.edgeX();
    this.beam.setVisible(this.engine.phase === "near");
    this.replayView = new ReplayView(this.field, this.boxMesh, this.beamMaterial);
    this.card = new ReportCard(
      this.field,
      { box: this.assets().meshes.panel, panelMaterial: this.diyaMaterial, textMaterial: this.textMaterial, buttonPrefab: this.buttonPrefab },
      {
        onComfort: (c) => this.chooseComfort(c),
        onReplay: () => this.replayFromCard(),
        onSend: () => this.sendToFamily(),
        onDone: () => this.doneFromCard(),
      }
    );
    const near = this.engine.items("near");
    for (const item of near) {
      this.views.push(new DiyaView(this.field, item, this.assets(), (it, hand) => this.pinchItem(it.id, hand)));
    }
  }

  /**
   * The stand-in table in the Preview only marks where the lamps are (on the glasses the real table is the backdrop):
   * its slab is almost clear (under 6%) and a thin warm cream outline of the 70 x 45 cm area shows the edge.
   */
  private styleTable() {
    if (this.tableStyled) return;
    this.tableStyled = true;
    const v = this.table.getComponent("Component.RenderMeshVisual");
    if (!v || !v.mainMaterial) return;
    const m = v.mainMaterial.clone();
    m.mainPass.blendMode = BlendMode.Normal;
    m.mainPass.depthWrite = false;
    m.mainPass.baseColor = new vec4(0.965, 0.937, 0.902, TABLE_FILL_ALPHA);
    v.mainMaterial = m;
  }

  /** Four thin cream bars round the 70 x 45 cm area (0.4 cm line, 60% opacity), lying on the table plane. */
  private buildTableOutline(field: SceneObject) {
    const mat = this.diyaMaterial.clone();
    mat.mainPass.blendMode = BlendMode.Normal;
    mat.mainPass.depthWrite = false;
    mat.mainPass.baseColor = new vec4(0.965, 0.937, 0.902, TABLE_OUTLINE_ALPHA);
    const w = TABLE_HALF_WIDTH_CM * 2;
    const d = TABLE_DEPTH_CM;
    const t = TABLE_LINE_CM;
    const bars: number[][] = [
      [0, -d / 2, w + t, t],
      [0, d / 2, w + t, t],
      [-w / 2, 0, t, d],
      [w / 2, 0, t, d],
    ];
    const holder = global.scene.createSceneObject("TableOutline");
    holder.setParent(field);
    for (const b of bars) {
      const o = global.scene.createSceneObject("Edge");
      o.setParent(holder);
      const rv = o.createComponent("Component.RenderMeshVisual");
      rv.mesh = this.assets().meshes.panel;
      rv.mainMaterial = mat;
      rv.setRenderOrder(-10);
      o.getTransform().setLocalPosition(new vec3(b[0], 0.05, b[1]));
      o.getTransform().setLocalScale(new vec3(b[2], 0.1, b[3]));
    }
  }

  private tableCenter(): vec3 {
    // The table's top surface is the field plane: stand-in is a 2 cm slab, so its top sits 1 cm above its centre.
    const p = this.table.getTransform().getWorldPosition();
    return new vec3(p.x, p.y + 1, p.z);
  }

  private currentYaw(): number {
    if (this.useYawOverride) return this.yawOverrideDeg;
    // In Lens Studio the camera's `back` vector is the direction it looks (checked in the Preview: straight ahead
    // reads 0, turning left reads positive), as docs/03-ARCHITECTURE.md section 2 says.
    const back = this.camera.getTransform().back;
    return yawFromForward(back.x, back.z);
  }

  private update() {
    if (this.intro) this.intro.update(Math.max(0, this.now() - this.lastT), this.now());
    if (!this.engine) {
      this.lastT = this.now();
      return;
    }
    const t = this.now();
    const dt = Math.max(0, t - this.lastT);
    this.lastT = t;
    this.yaw = this.currentYaw();
    const f = this.engine.tick(t, this.yaw);
    this.frame = f;
    this.lastCue = f.cue;
    if (f.phaseChanged) {
      // A task phase builds its table; the replay keeps the table (with its lit diyas) and draws on it.
      if (f.phase === "replay") this.startReplay();
      else this.build();
    }
    if (this.beam) {
      if (f.cueSide !== this.cueSide) {
        this.cueSide = f.cueSide;
        this.beam.place(this.cueSide);
        this.bellX = this.beam.edgeX();
      }
      this.beam.setVisible(f.phase === "near");
      this.beam.setLevel(f.beamLevel);
      // The hint points to the side, never to a diya: bell from that edge, beam pulses or sweeps.
      // The cue mode leaves out the sense that may mislead: bell only rings twice, beam only stays silent.
      if (f.cue === "hint1") {
        this.hint1++;
        // A centre tone (setting alertTone): the bell from straight ahead, no beam (the engine clears cueLight).
        if (f.cueSound) this.ringBell(f.cueCentre === true);
        if (f.cueLight) this.beam.pulse(2);
      } else if (f.cue === "hint2") {
        this.hint2++;
        if (f.cueLight) this.beam.sweep(3);
        else this.ringBell();
      }
      this.beam.update(dt);
    }
    if (this.replayView) this.replayView.update(dt);
    this.updateCard(dt, t);
    this.updateNeglect();
    for (const v of this.views) v.update(dt, t);
    // New drawings (replay thread, card) appear all the time: keep them on the hidden layer too.
    if (this.contentHidden && ++this.layerTick % 10 === 0) this.applyContentLayer();
  }

  /** The Lens's clock in seconds: the real clock, or (recording) the camera-driven one. */
  now(): number {
    if (this.clockFromCamera) {
      const x = this.camera.getTransform().getWorldPosition().x;
      this.clockT = (x - Math.floor(x) - 0.5) * 100;
    }
    else this.clockT = getTime();
    return this.clockT;
  }

  /** Shared diya meshes and material, for the demo hand and person. */
  getAssets(): DiyaAssets {
    return this.assets();
  }

  /** Where the report card sits in the world, for the demo hand to point at. */
  cardWorldPosition(): vec3 {
    return this.card ? this.card.root.getTransform().getWorldPosition() : this.tableCenter();
  }

  /** World position of a diya by id (for the demo hand). */
  diyaWorldPosition(id: number): vec3 | null {
    const v = this.views.find((x) => x.item.id === id);
    return v ? v.root.getTransform().getWorldPosition() : null;
  }

  /** Set the feel-neglect level from a test, a toggle or the demo director. */
  setNeglect(level: number) {
    this.neglect = level;
  }

  /** Hide every Lens drawing (lamps, beam, outline, cards) while the logic keeps running: the view of someone who wears no glasses. */
  setContentHidden(on: boolean) {
    this.contentHidden = on;
    this.applyContentLayer();
  }

  private contentHidden = false;
  private layerTick = 0;
  private contentLayerSet: LayerSet | null = null;

  /** Lens drawings live on their own layer; the camera leaves it out while the content is hidden. */
  private applyContentLayer() {
    if (!this.contentLayerSet) this.contentLayerSet = LayerSet.makeUnique();
    const cam = this.camera.getComponent("Component.Camera") as Camera;
    if (cam) {
      cam.renderLayer = this.contentHidden ? cam.renderLayer.except(this.contentLayerSet) : cam.renderLayer.union(this.contentLayerSet);
    }
    const walk = (o: SceneObject) => {
      o.layer = this.contentLayerSet;
      for (let i = 0; i < o.getChildrenCount(); i++) walk(o.getChild(i));
    };
    if (this.field) walk(this.field);
    if (this.intro) walk(this.intro.root);
  }

  setFamilyView(on: boolean) {
    this.familyView = on;
  }

  /**
   * How much of something at world position `p` a person with neglect would see, given where the head points.
   * Bearing is measured from the head; positive = to the left of straight ahead. Mirrored when the neglected side is right.
   */
  private seen(p: vec3): number {
    const head = this.useYawOverride ? vec3.zero() : this.camera.getTransform().getWorldPosition();
    const bearing = yawFromForward(p.x - head.x, p.z - head.z);
    const rel = (bearing - this.yaw) * (this.cueSide === "R" ? -1 : 1); // positive = on the neglected side of the gaze
    if (this.neglect >= 2) return rel <= 0 ? 1 : Math.max(0, 1 - rel / 8); // strong (2 and 3): gone within 8 degrees
    return rel <= 2 ? 1 : Math.max(0.15, 1 - (rel - 2) / 25); // mild: fades gently, never fully
  }

  private updateNeglect() {
    const on = this.neglect >= 1;
    if (!on && !this.neglectWasOn) return;
    // Level 3 also drops the broken-side half of every diya (object-centred neglect); level 2 only fades what is on that side of the gaze.
    const hide: Side | null = on && this.neglect >= 3 ? this.cueSide : null;
    const floor = this.familyView ? 0.22 : 0;
    for (const v of this.views) {
      const a = on ? this.seen(v.root.getTransform().getWorldPosition()) : 1;
      v.setVisibility(a, hide, floor);
    }
    if (this.beam) {
      this.beamSeen = on ? this.seen(this.beam.root.getTransform().getWorldPosition()) : 1;
      this.beam.setVisibility(Math.max(floor, this.beamSeen));
    }
    this.neglectWasOn = on;
  }

  /** After the replay: the comfort question first (once), then the report card. */
  private updateCard(dt: number, t: number) {
    if (!this.card || !this.engine) return;
    this.card.update(dt);
    if (this.engine.phase !== "replay" || this.cardShownForReplay) return;
    // Simple feedback: no replay to wait for, so the card comes straight away.
    const simple = this.engine.settings.feedback === "simple";
    if (!simple && !this.replayView) return;
    if (!simple && this.replayView && !this.replayView.isDone()) {
      this.replayDoneAt = -1;
      return;
    }
    if (this.replayDoneAt < 0) this.replayDoneAt = t;
    if (t - this.replayDoneAt < 0.5) return; // the card fades in 0.5 s after the replay ends
    this.cardShownForReplay = true;
    if (this.comfortChosen) this.showReportCard();
    else this.card.showComfort();
  }

  private chooseComfort(c: Comfort) {
    if (!this.engine) return;
    this.engine.setComfort(c);
    this.comfortChosen = true;
    this.comfortValue = c;
    this.showReportCard();
  }

  /** Build the session JSON, print the one-line Logger record, and show the report card. */
  private showReportCard() {
    if (!this.engine || !this.card) return;
    const json = this.engine.report(this.startedAtIso, this.sessionId);
    this.lastSession = json;
    print(logLine(json));
    this.logged = true;
    if (this.replayView) this.replayView.dim();
    this.card.showReport(json, this.engine.settings.share);
  }

  private replayFromCard() {
    if (this.card) this.card.hide();
    this.cardShownForReplay = false;
    this.replayDoneAt = -1;
    this.startReplay();
  }

  private doneFromCard() {
    if (this.card) this.card.hide();
  }

  /** Send to family: POST the session; show Sent, the pairing code, or the Logger fallback. */
  sendToFamily() {
    if (!this.lastSession || !this.sender || !this.card) return;
    this.sendStatus = "sending";
    this.sender.send(this.lastSession, this.endpoint, (r: SendResult) => {
      if (!this.card) return;
      if (!r.ok) {
        this.sendStatus = "failed";
        print("[Purna] send failed (" + r.error + "); the session is in the Logger line above");
        this.card.setSendState("failed");
      } else if (r.pairCode) {
        this.sendStatus = "pair";
        this.pairCode = r.pairCode;
        this.card.setSendState("pair", r.pairCode);
      } else {
        this.sendStatus = "sent";
        this.card.setSendState("sent");
      }
    });
  }

  /** Press a card button the way a pinch would (tests and the demo director). */
  pressCard(label: string): boolean {
    return this.card ? this.card.press(label) : false;
  }

  /** End the current task early (the Finish / Done hook); the engine moves on to the replay. */
  finishTask() {
    if (!this.engine) return;
    // finish() returns the frame that carries the move to the replay, so react to it here.
    const f = this.engine.finish(this.now());
    this.frame = f;
    if (f.phase === "replay") this.startReplay();
  }

  /** Replay button hook: draw the thread, the missed pulses and the attention map again. */
  replay() {
    if (this.engine && this.engine.phase === "replay") this.startReplay();
  }

  private startReplay() {
    if (!this.engine || !this.field) return;
    if (this.beam) this.beam.setVisible(false);
    if (this.engine.settings.feedback === "simple") return; // one plain line on the card instead
    const r = this.engine.replay();
    const byId: { [id: number]: Item } = {};
    this.engine.items("near").forEach((it) => (byId[it.id] = it));
    const points = r.order.filter((id) => byId[id]).map((id) => ({ id, x: byId[id].x, u: byId[id].u }));
    const missed: { [id: number]: boolean } = {};
    r.missed.forEach((id) => (missed[id] = true));
    for (const v of this.views) v.setMissed(!!missed[v.item.id]);
    if (!this.replayView) this.replayView = new ReplayView(this.field, this.boxMesh, this.beamMaterial);
    this.replayView.play(points, this.engine.attention());
  }

  private ringBell(centre = false) {
    this.bellCount++;
    if (!this.field) return;
    const base = this.tableCenter();
    if (this.engine) {
      const s = this.engine.settings;
      this.bellAudio.volume = Math.min(1, BELL_GAIN[s.bellVolume] * (s.large ? 1.3 : 1) * 0.6);
    }
    this.playAt(this.bellAudio, new vec3(base.x + (centre ? 0 : this.bellX), base.y + 3, base.z));
  }

  /** A pinch (SIK trigger, or a test) on one diya. The engine decides what it means. */
  pinchItem(id: number, hand?: Hand): PinchKind | null {
    if (!this.engine) return null;
    const t = this.now();
    const kind = this.engine.pinch(t, id, this.currentYaw(), hand);
    this.lastPinch = kind;
    print("[Purna] pinch diya " + id + " -> " + kind);
    const view = this.views.find((v) => v.item.id === id);
    if (view) {
      this.events.push({ t, id, kind, side: view.item.side });
      if (kind === "lit") view.light();
      else if (kind === "chipped") view.tick();
      // revisit and anything else: nothing visible
    }
    return kind;
  }

  /** Aim the head by hand for a test (null = back to the camera). */
  setYawOverride(deg: number | null) {
    this.useYawOverride = deg !== null;
    if (deg !== null) this.yawOverrideDeg = deg;
  }

  /** True when this diya has its flame showing (for tests). */
  flameOn(id: number): boolean {
    const v = this.views.find((x) => x.item.id === id);
    return !!v && v.flameOn();
  }

  private seenMap(): { [id: number]: number } {
    const m: { [id: number]: number } = {};
    for (const v of this.views) m[v.item.id] = v.visibility();
    return m;
  }

  /** Everything LEAF scenarios need to look at. */
  getState(): PurnaState {
    const c = this.tableCenter();
    const e = this.engine;
    return {
      phase: e ? e.phase : "setup",
      started: !!e,
      beamLevel: this.frame ? this.frame.beamLevel : 0,
      hint1Count: this.hint1,
      hint2Count: this.hint2,
      lastCue: this.lastCue,
      cueSide: this.frame ? this.frame.cueSide : "L",
      items: e ? e.items("near") : [],
      litIds: e ? e.litIds("near") : [],
      lastPinch: this.lastPinch,
      tableCenter: { x: c.x, y: c.y, z: c.z },
      yawDeg: this.yaw,
      beamX: this.beam ? this.beam.edgeX() : 0,
      beamOpacity: this.beam ? this.beam.currentOpacity() : 0,
      beamSweeping: this.beam ? this.beam.isSweeping() : false,
      bellX: this.bellX,
      bellCount: this.bellCount,
      replayPlaying: this.replayView ? this.replayView.isPlaying() : false,
      replayDone: this.replayView ? this.replayView.isDone() : false,
      threadIds: this.replayView ? this.replayView.threadIds() : [],
      segmentsDrawn: this.replayView ? this.replayView.segmentsDrawn() : 0,
      totalSegments: this.replayView ? this.replayView.totalSegments() : 0,
      missedIds: this.views.filter((v) => v.isMissed()).map((v) => v.item.id),
      attentionStrips: this.replayView ? this.replayView.stripCount() : 0,
      attentionOpacity: this.replayView ? this.replayView.attentionOpacity() : 0,
      attentionTargets: this.replayView ? this.replayView.stripTargets() : [],
      neglect: this.neglect,
      seenById: this.seenMap(),
      halfHidden: this.views.some((v) => v.hiddenSide() !== null),
      familyView: this.familyView,
      beamSeen: this.beamSeen,
      cardMode: this.card ? this.card.currentMode() : "hidden",
      cardText: this.card ? this.card.allText() : {},
      cardButtons: this.card ? this.card.buttonLabels() : [],
      sendStatus: this.sendStatus,
      pairCode: this.pairCode,
      comfort: this.comfortValue,
      logged: this.logged,
      session: this.lastSession,
    };
  }

  /** The pinch log the engine keeps is in the report; this is the controller's own view for tests. */
  getEvents() {
    return this.events.slice();
  }
}
