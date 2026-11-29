// PurnaController: the one component that connects the tested engine (Assets/Scripts/Core) to the scene.
// It never reimplements engine logic: it calls engine.start / tick / pinch and draws what comes back.
// Slice 1: table, diyas, pinch. (Beam, hints, replay and report are added in later slices.)

import { PurnaEngine, EngineFrame } from "./Core/PurnaEngine";
import { Item, PinchKind, Phase, Side, Settings, yawFromForward } from "./Core/PurnaTypes";
import { DiyaAssets, DiyaView } from "./DiyaView";
import { BeamView, TABLE_HALF_WIDTH_CM } from "./BeamView";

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
}

@component
export class PurnaController extends BaseScriptComponent {
  @input seed: number = 7;
  @input autoStart: boolean = true;
  /** Tests turn this on and set yawOverrideDeg to aim the head without turning the preview camera.
   *  (Lens Studio cannot store NaN in an input, so the override is an explicit on/off flag.) */
  @input useYawOverride: boolean = false;
  @input yawOverrideDeg: number = 0;
  @input fastHints: boolean = false;
  @input preset: string = "standard";
  @input side: string = "L";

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

  private lightAudio: AudioComponent;
  private tickAudio: AudioComponent;
  private bellAudio: AudioComponent;
  private beam: BeamView | null = null;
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
    this.createEvent("OnStartEvent").bind(() => {
      if (this.autoStart) this.start();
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
    if (this.engine) this.clear();
    const s: Partial<Settings> = {
      seed: this.seed,
      preset: this.preset as Settings["preset"],
      side: this.side === "R" ? "R" : "L",
      ...settings,
    };
    if (this.fastHints) s.hintDelayS = 1;
    this.engine = new PurnaEngine(s);
    this.lastT = getTime();
    this.frame = this.engine.start(this.lastT);
    this.hint1 = 0;
    this.hint2 = 0;
    this.bellCount = 0;
    this.events = [];
    this.build();
  }

  private clear() {
    for (const v of this.views) v.destroy();
    this.views = [];
    if (this.field) this.field.destroy();
    this.field = null;
    this.beam = null;
    this.engine = null;
  }

  private assets(): DiyaAssets {
    return {
      sphere: this.sphereMesh,
      box: this.boxMesh,
      clay: this.clayMaterial,
      flame: this.flameMaterial,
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
    this.field = global.scene.createSceneObject("Field");
    const c = this.tableCenter();
    this.field.getTransform().setWorldPosition(c);
    this.beam = new BeamView(this.field, this.boxMesh, this.beamMaterial);
    this.cueSide = this.frame ? this.frame.cueSide : "L";
    this.beam.place(this.cueSide);
    this.bellX = this.beam.edgeX();
    this.beam.setVisible(this.engine.phase === "near");
    const near = this.engine.items("near");
    for (const item of near) {
      this.views.push(new DiyaView(this.field, item, this.assets(), (it) => this.pinchItem(it.id)));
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
    if (!this.engine) return;
    const t = getTime();
    const dt = Math.max(0, t - this.lastT);
    this.lastT = t;
    this.yaw = this.currentYaw();
    const f = this.engine.tick(t, this.yaw);
    this.frame = f;
    this.lastCue = f.cue;
    if (f.phaseChanged) this.build();
    if (this.beam) {
      if (f.cueSide !== this.cueSide) {
        this.cueSide = f.cueSide;
        this.beam.place(this.cueSide);
        this.bellX = this.beam.edgeX();
      }
      this.beam.setVisible(f.phase === "near");
      this.beam.setLevel(f.beamLevel);
      // The hint points to the side, never to a diya: bell from that edge, beam pulses or sweeps.
      if (f.cue === "hint1") {
        this.hint1++;
        this.ringBell();
        this.beam.pulse(2);
      } else if (f.cue === "hint2") {
        this.hint2++;
        this.beam.sweep(3);
      }
      this.beam.update(dt);
    }
    for (const v of this.views) v.update(dt, t);
  }

  private ringBell() {
    this.bellCount++;
    if (!this.field) return;
    const base = this.tableCenter();
    this.playAt(this.bellAudio, new vec3(base.x + this.bellX, base.y + 3, base.z));
  }

  /** A pinch (SIK trigger, or a test) on one diya. The engine decides what it means. */
  pinchItem(id: number): PinchKind | null {
    if (!this.engine) return null;
    const t = getTime();
    const kind = this.engine.pinch(t, id, this.currentYaw());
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
    };
  }

  /** The pinch log the engine keeps is in the report; this is the controller's own view for tests. */
  getEvents() {
    return this.events.slice();
  }
}
