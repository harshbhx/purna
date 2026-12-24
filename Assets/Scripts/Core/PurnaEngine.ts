// The one object the Lens talks to. The Lens component (PurnaController) feeds it time, head yaw
// and pinches, and draws what it returns; the Node tests drive it with scripted players.
// Phases: setup -> [bisect] -> [drift] -> near -> [far] -> replay. See docs/03-ARCHITECTURE.md §3.
// Any task can be paused (an open palm on the glasses, a Pause button in the browser): the clock,
// hints and timeouts all stop until it resumes.

import { BISECT_GRACE_S, BisectLine, bisectResult, planBisection } from "./Bisect";
import { checkItems } from "./Check";
import { CueTracker } from "./CueEngine";
import { DriftPlan, driftVisible, driftX, flickerAt, planDrift } from "./Drift";
import { generateLayout } from "./Layout";
import { FieldResult, PinchEvent, SLIP_CM, SLIP_S, attentionMap, fieldResult, headStats } from "./Metrics";
import {
  BREAK_AFTER_S,
  Comfort,
  Cue,
  LARGE_GAP_SCALE,
  LARGE_SCALE,
  EndedBy,
  FAR_FIELD,
  FAR_GAP_CM,
  FAR_SIZE_CM,
  Field,
  Hand,
  Item,
  NEAR_FIELD,
  PRESETS,
  Phase,
  PinchKind,
  Settings,
  Side,
  Space,
  clamp,
  withDefaults,
} from "./PurnaTypes";
import { LENS_VERSION, SESSION_SCHEMA, SessionJson, summarySentence } from "./Report";
import { SoundCheckResult } from "./SoundCheck";

export interface DriftFrameItem {
  id: number;
  x: number;
  u: number;
  flicker: boolean;
}

export interface EngineFrame {
  phase: Phase;
  phaseChanged: boolean;
  cue: Cue;
  /** Where hints come from: the neglected side. The bell plays and the beam glows on this edge. */
  cueSide: Side;
  beamLevel: number;
  /** Play the bell for a hint (cue mode "both" or "sound"). */
  cueSound: boolean;
  /** Show the beam pulse or sweep for a hint (cue mode "both" or "light"). */
  cueLight: boolean;
  /** On a Hint 1 frame: this hint is a centre tone. Play the bell from the middle (no pan) and show no beam. */
  cueCentre?: boolean;
  /** The wait before the next Hint 1 (seconds): fixed, or following the person's pace when adaptive. */
  cueDelayS: number;
  drift?: DriftFrameItem[];
  /** During line halving: the index of the line to mark next. */
  bisectLine?: number;
  /** True while the session is paused. */
  paused: boolean;
  /** True once this sitting's practice passes BREAK_AFTER_S: suggest a rest. */
  breakDue: boolean;
}

type TaskPhase = "bisect" | "drift" | "near" | "far";

interface FieldState {
  field: Field;
  items: Item[];
  lit: number[]; // ids of lit whole ones, in order
  touched: { [id: number]: boolean }; // broken ones already pinched
  again: number; // presses on ones already pressed, up to MAX_AGAIN
  last: { id: number; t: number } | null; // the press before this one
  events: PinchEvent[];
  endedBy: EndedBy | null;
}

/** The same one pressed again this soon (s) is the same press: a hand that shakes, or somebody who double-clicks everything. Kept, it
 *  would say that they went back to it, and that's a sign of something else. */
export const SAME_PRESS_S = 0.8;
/** Yaw samples are kept at most this often. */
export const YAW_SAMPLE_S = 0.1;
/** The most a record holds, so that Purna Family never turns a round away (family/src/lib/validate.ts). Searching gets nobody near
 *  them: a key that's held down does, and a round that waited for days. */
const MAX_AGAIN = 400;
const MAX_COUNT = 1000;
const DAY_S = 86400;

/** A turn as the record keeps it: half a circle either way at most, and straight ahead when nobody knows. */
const heading = (yawDeg: number) => (isFinite(yawDeg) ? clamp(yawDeg, -180, 180) : 0);

/** Stamps the hand on a pinch when the caller knows it. */
function withHand(ev: PinchEvent, hand?: Hand): PinchEvent {
  if (hand === "L" || hand === "R") ev.hand = hand;
  return ev;
}

export class PurnaEngine {
  readonly settings: Settings;
  private _phase: Phase = "setup";
  private tasks: TaskPhase[] = [];
  private taskIndex = -1;
  private taskStartT = 0;
  private sessionStartT = 0;
  private endT: number | null = null;
  private lastT = 0;
  private lastYawSampleT = -Infinity;
  private yawSamples: { t: number; yaw: number }[] = [];
  private tableYaw: { yaw: number }[] = [];
  private cues: CueTracker;
  private fields: { [k in Space]: FieldState };
  private driftPlan: DriftPlan | null = null;
  private driftHitWindows: { [t0: string]: boolean } = {};
  private driftHits = 0;
  private driftMisses = 0;
  private lines: BisectLine[] = [];
  /** Lines in the order they were last marked, so the latest mark can be taken back. */
  private markOrder: number[] = [];
  private lastMarkT = 0;
  private corrections = 0;
  private pausedAt: number | null = null;
  /** Seconds into the table task when the first hint came (null: none yet). For "found before the first hint". */
  private firstHintNearS: number | null = null;
  private pausedTotal = 0;
  private pauses = 0;
  /** Since when the round has waited for a hand the headset can't see, how often, and how long in all. */
  private handGoneAt: number | null = null;
  private handAsked = 0;
  private handWaited = 0;
  private comfortValue: Comfort | null = null;
  private soundCheckValue: SoundCheckResult | null = null;

  constructor(settings?: Partial<Settings>) {
    this.settings = withDefaults(settings);
    const p = PRESETS[this.settings.preset];
    const s = this.settings.seed;
    const k = this.settings.large ? LARGE_SCALE : 1;
    const kg = this.settings.large ? LARGE_GAP_SCALE : 1;
    this.fields = {
      near: this.makeField(
        NEAR_FIELD,
        this.settings.check
          ? checkItems(this.settings.check, this.settings.side, k)
          : generateLayout(NEAR_FIELD, p.near, p.near, s, p.nearSizeCm * k, p.nearGapCm * kg),
      ),
      far: this.makeField(FAR_FIELD, this.settings.far ? generateLayout(FAR_FIELD, p.far, p.far, s, FAR_SIZE_CM, FAR_GAP_CM) : []),
    };
    this.cues = new CueTracker(this.settings.hintDelayS, this.settings.beamStart, this.settings.side, {
      adaptive: this.settings.adaptiveDelay,
      light: this.settings.cueMode !== "sound",
      alertEvery: this.settings.alertTone && this.settings.cueMode !== "light" ? 2 : 0,
    });
    if (this.settings.bisect) {
      this.tasks.push("bisect");
      this.lines = planBisection(s);
    }
    if (this.settings.drift) {
      this.tasks.push("drift");
      this.driftPlan = planDrift(s, this.settings.driftS, this.settings.side);
    }
    this.tasks.push("near");
    if (this.settings.far) this.tasks.push("far");
  }

  private makeField(field: Field, items: Item[]): FieldState {
    return { field, items, lit: [], touched: {}, again: 0, last: null, events: [], endedBy: null };
  }

  get phase(): Phase {
    return this._phase;
  }
  get beamLevel(): number {
    return this.cues.beamLevel;
  }
  get hint1Count(): number {
    return this.cues.hint1Count;
  }
  get hint2Count(): number {
    return this.cues.hint2Count;
  }

  /** Item size on the near table (cm), bigger in large mode. */
  get nearSizeCm(): number {
    return PRESETS[this.settings.preset].nearSizeCm * (this.settings.large ? LARGE_SCALE : 1);
  }

  get paused(): boolean {
    return this.pausedAt !== null;
  }

  /** The line-halving lines, with marks so far. */
  bisectLines(): BisectLine[] {
    return this.lines.map((l) => ({ x0: l.x0, x1: l.x1, u: l.u, mark: l.mark }));
  }

  /** Seconds of practice in this session so far, pauses excluded. */
  activeSeconds(t: number): number {
    if (this._phase === "setup") return 0;
    const end = this.endT !== null ? this.endT : this.pausedAt !== null ? this.pausedAt : this.handGoneAt !== null ? this.handGoneAt : t;
    return Math.max(0, end - this.sessionStartT - this.pausedTotal - this.handWaited);
  }

  /** Current layout of a field (empty for the far board unless it's on). */
  items(space: Space): Item[] {
    return this.fields[space].items;
  }

  /** Ids of lit whole ones on a field, in the order they were lit. */
  litIds(space: Space): number[] {
    return this.fields[space].lit.slice();
  }

  /** Seconds since the current task started (0 outside tasks). */
  taskTime(t: number): number {
    return this.isTask(this._phase) ? (this.handGoneAt !== null ? this.handGoneAt : t) - this.taskStartT : 0;
  }

  private isTask(p: Phase): p is TaskPhase {
    return p === "bisect" || p === "drift" || p === "near" || p === "far";
  }

  private frame(changed: boolean, cue: Cue): EngineFrame {
    const f: EngineFrame = {
      phase: this._phase,
      phaseChanged: changed,
      cue,
      cueSide: this.settings.side,
      beamLevel: this.cues.beamLevel,
      cueSound: this.settings.cueMode !== "light",
      cueLight: this.settings.cueMode !== "sound",
      cueDelayS: this.cues.currentDelayS,
      paused: this.pausedAt !== null,
      breakDue: this.settings.priorActiveS + this.activeSeconds(this.lastT) >= BREAK_AFTER_S,
    };
    if (this._phase === "bisect") f.bisectLine = this.nextLine();
    return f;
  }

  private nextLine(): number {
    for (let i = 0; i < this.lines.length; i++) if (this.lines[i].mark === null) return i;
    return -1;
  }

  /**
   * `there` false: the person was just asked to lift their hand, because the headset sees none (Unseen.ts). True: it sees one
   * again, or they have another way to press. In between the round waits. No hint comes and no time runs out, because a lamp
   * nobody could press isn't one they missed. Where they look is still kept: that they can do without a hand.
   */
  hand(t: number, there: boolean): void {
    if (!there && this.handGoneAt === null && this.pausedAt === null && this.isTask(this._phase)) {
      this.handGoneAt = t;
      this.handAsked++;
    } else if (there && this.handGoneAt !== null) {
      const dt = Math.max(0, t - this.handGoneAt);
      this.handGoneAt = null;
      this.handWaited += dt;
      this.taskStartT += dt;
      this.cues.shift(dt);
    }
  }

  /** Pauses the current task: nothing counts down and no hint fires until resume(). */
  pause(t: number): EngineFrame {
    this.hand(t, true);
    this.lastT = t;
    if (this.isTask(this._phase) && this.pausedAt === null) {
      this.pausedAt = t;
      this.pauses++;
    }
    return this.frame(false, "none");
  }

  resume(t: number): EngineFrame {
    this.lastT = t;
    if (this.pausedAt !== null) {
      const dt = Math.max(0, t - this.pausedAt);
      this.pausedAt = null;
      this.pausedTotal += dt;
      this.taskStartT += dt;
      this.cues.shift(dt);
    }
    return this.frame(false, "none");
  }

  /** The one-tap check after a session: how did that feel? Saved in the report. */
  setComfort(c: Comfort): void {
    if (c === "fine" || c === "tired" || c === "dizzy") this.comfortValue = c;
  }

  /** The sound check done before this session, if any. Saved in the report for the therapist. */
  setSoundCheck(r: SoundCheckResult): void {
    this.soundCheckValue = {
      leftCorrect: r.leftCorrect, leftTotal: r.leftTotal, rightCorrect: r.rightCorrect, rightTotal: r.rightTotal,
      wrongSide: r.wrongSide, missed: r.missed, suggested: r.suggested,
    };
  }

  start(t: number): EngineFrame {
    if (this._phase !== "setup") return this.frame(false, "none");
    this.sessionStartT = t;
    this.lastT = t;
    this.enterTask(0, t);
    return this.frame(true, "none");
  }

  private enterTask(index: number, t: number): void {
    this.taskIndex = index;
    this._phase = this.tasks[index];
    this.taskStartT = t;
    if (this._phase === "near" || this._phase === "far") this.cues.startTask(t);
  }

  private limitFor(p: TaskPhase): number {
    if (p === "bisect") return this.settings.bisectS;
    return p === "drift" ? this.settings.driftS : p === "near" ? this.settings.nearS : this.settings.farS;
  }

  private endTask(t: number, endedBy: EndedBy): void {
    const p = this._phase as TaskPhase;
    // The frame that brings this can come late, by hours if the page was left. What's past the limit was never part of the round.
    this.sessionStartT += Math.max(0, t - this.taskStartT - this.limitFor(p));
    if (p === "near" || p === "far") this.fields[p].endedBy = endedBy;
    if (this.taskIndex + 1 < this.tasks.length) {
      this.enterTask(this.taskIndex + 1, t);
    } else {
      this._phase = "replay";
      this.endT = t;
    }
  }

  /** Whole ones still dark on the neglected side: hints only fire while there are some. */
  private darkSideWhole(space: Space): number {
    const st = this.fields[space];
    const side = this.settings.side;
    let n = 0;
    for (const it of st.items) if (it.kind === "whole" && it.side === side && st.lit.indexOf(it.id) < 0) n++;
    return n;
  }

  private allWholeLit(space: Space): boolean {
    const st = this.fields[space];
    for (const it of st.items) if (it.kind === "whole" && st.lit.indexOf(it.id) < 0) return false;
    return true;
  }

  /** Call every frame with the current time and head yaw (degrees, positive = left). */
  tick(t: number, yawDeg: number): EngineFrame {
    const p = this._phase;
    if (this.pausedAt !== null) {
      this.lastT = t;
      return this.frame(false, "none");
    }
    this.lastT = t;
    if (!this.isTask(p)) return this.frame(false, "none");
    if (t - this.lastYawSampleT >= YAW_SAMPLE_S && isFinite(yawDeg)) {
      this.yawSamples.push({ t, yaw: heading(yawDeg) });
      if (p === "near") this.tableYaw.push({ yaw: heading(yawDeg) });
      this.lastYawSampleT = t;
    }
    if (this.handGoneAt !== null) return this.frame(false, "none");
    const elapsed = t - this.taskStartT;
    if (p === "bisect" && this.nextLine() < 0 && t - this.lastMarkT >= BISECT_GRACE_S) {
      this.endTask(t, "complete");
      return this.frame(true, "none");
    }
    if ((p === "near" || p === "far") && this.allWholeLit(p)) {
      this.endTask(t, "complete");
      return this.frame(true, "none");
    }
    if (elapsed >= this.limitFor(p)) {
      this.endTask(t, "timeout");
      return this.frame(true, "none");
    }
    if (p === "bisect") return this.frame(false, "none");
    if (p === "drift") {
      const f = this.frame(false, "none");
      f.drift = this.driftFrame(elapsed);
      return f;
    }
    // A check has no hints: they'd find for the person what the check is there to see.
    const cue = this.settings.check ? "none" : this.cues.update(t, this.darkSideWhole(p));
    if (cue === "hint1" && p === "near" && this.firstHintNearS === null) this.firstHintNearS = Math.round(elapsed * 10) / 10;
    const f = this.frame(false, cue);
    if (cue === "hint1" && this.cues.lastHintCentre) {
      f.cueCentre = true;
      f.cueLight = false;
    }
    return f;
  }

  private driftFrame(elapsed: number): DriftFrameItem[] {
    const plan = this.driftPlan;
    if (!plan) return [];
    const out: DriftFrameItem[] = [];
    for (const it of plan.items) {
      if (!driftVisible(plan, it, elapsed)) continue;
      out.push({ id: it.id, x: driftX(it, elapsed), u: it.u, flicker: flickerAt(plan, it.id, elapsed) !== null });
    }
    return out;
  }

  /**
   * Line halving: the person marks where they think line `index`'s middle is (x in cm, table coordinates).
   * Marking a line that already has a mark moves it (counted as a correction). The warm-up ends
   * BISECT_GRACE_S after every line is marked, or after bisectS seconds.
   */
  mark(t: number, index: number, xCm: number): PinchKind {
    if (this._phase !== "bisect" || this.pausedAt !== null) return "ignored";
    const l = this.lines[index];
    if (!l || !isFinite(xCm)) return "ignored";
    if (l.mark !== null) this.corrections++;
    l.mark = Math.round(xCm * 10) / 10;
    this.markOrder = this.markOrder.filter((i) => i !== index);
    this.markOrder.push(index);
    this.lastMarkT = t;
    this.lastT = t;
    return "marked";
  }

  /** Takes back the latest line-halving mark, so that line can be marked again. Returns its index, or -1. */
  undoMark(t: number): number {
    if (this._phase !== "bisect" || this.pausedAt !== null) return -1;
    const index = this.markOrder.pop();
    if (index === undefined) return -1;
    this.lines[index].mark = null;
    this.corrections++;
    this.lastMarkT = t;
    this.lastT = t;
    return index;
  }

  /** Ends the current task early (Finish / Done). */
  finish(t: number): EngineFrame {
    if (!this.isTask(this._phase)) return this.frame(false, "none");
    if (this.pausedAt !== null) this.resume(t);
    this.hand(t, true);
    this.endTask(t, "finish");
    return this.frame(true, "none");
  }

  /** A pinch on an item. Returns what happened so the Lens can light, tick or do nothing. */
  pinch(t: number, itemId: number, yawDeg: number, hand?: Hand): PinchKind {
    const p = this._phase;
    if (this.pausedAt !== null) return "ignored";
    this.hand(t, true);                                  // however it was pressed, there's a way
    if (this.isTask(p) && t - this.taskStartT > this.limitFor(p)) return "ignored";      // the time was up, and no frame has come to say so
    if (p === "drift") {
      const plan = this.driftPlan;
      const w = plan ? flickerAt(plan, itemId, t - this.taskStartT) : null;
      if (w && !this.driftHitWindows[String(w.t0)]) {
        this.driftHitWindows[String(w.t0)] = true;
        this.driftHits++;
        return "drift-hit";
      }
      this.driftMisses++;
      return "drift-miss";
    }
    if (p !== "near" && p !== "far") return "ignored";
    const st = this.fields[p];
    let item: Item | null = null;
    for (const it of st.items) if (it.id === itemId) item = it;
    if (!item) return "ignored";
    const tt = t - this.taskStartT;
    const yaw = heading(yawDeg);
    const twice = st.last !== null && st.last.id === item.id && tt - st.last.t < SAME_PRESS_S;
    st.last = { id: item.id, t: tt };
    if (twice) return "ignored";
    if (st.lit.indexOf(item.id) >= 0 || st.touched[item.id]) {
      if (st.again++ < MAX_AGAIN) st.events.push(withHand({ t: tt, id: item.id, r: "revisit", yaw }, hand));
      return "revisit";
    }
    if (item.kind === "whole") {
      st.lit.push(item.id);
      const ev: PinchEvent = withHand({ t: tt, id: item.id, r: "lit", yaw }, hand);
      // Found after a hint in this stuck spell, or on the person's own: kept apart, so the two can be compared.
      if (this.cues.hintedThisSpell) ev.cued = true;
      st.events.push(ev);
      this.cues.onLit(t, item.side);
      return "lit";
    }
    st.touched[item.id] = true;
    const ev: PinchEvent = withHand({ t: tt, id: item.id, r: "chipped", yaw }, hand);
    // Right after lighting a neighbour, a chipped pinch may be the hand slipping, not attention.
    const prev = st.events.length ? st.events[st.events.length - 1] : null;
    if (prev && prev.r === "lit" && tt - prev.t <= SLIP_S) {
      let pi: Item | null = null;
      for (const it of st.items) if (it.id === prev.id) pi = it;
      if (pi && Math.sqrt((pi.x - item.x) * (pi.x - item.x) + (pi.u - item.u) * (pi.u - item.u)) <= SLIP_CM) ev.slip = true;
    }
    st.events.push(ev);
    return "chipped";
  }

  /** The table's replay: lit order, and the whole ones that were never lit. */
  replay(): { order: number[]; missed: number[] } {
    const st = this.fields.near;
    const missed: number[] = [];
    for (const it of st.items) if (it.kind === "whole" && st.lit.indexOf(it.id) < 0) missed.push(it.id);
    return { order: st.lit.slice(), missed };
  }

  private result(space: Space): FieldResult {
    const st = this.fields[space];
    return fieldResult(st.field, st.items, st.events, st.endedBy || "finish");
  }

  private head() {
    const h = headStats(this.yawSamples);
    h.attention = attentionMap(this.tableYaw, this.fields.near.field);
    return h;
  }

  /** Where the head pointed on the table so far (share of time per 5 cm strip, left first). For the Lens's light map. */
  attention(): number[] {
    return attentionMap(this.tableYaw, this.fields.near.field);
  }

  /** Builds the session JSON. Meant for the replay/report phase; works at any time for debugging. */
  report(startedAtIso: string, sessionId: string): SessionJson {
    const s = this.settings;
    const json: SessionJson = {
      schema: SESSION_SCHEMA,
      sessionId,
      lensVersion: LENS_VERSION,
      startedAt: startedAtIso,
      durationS: Math.round(this.activeSeconds(this.lastT) * 10) / 10,
      settings: {
        preset: s.preset, hintDelayS: s.hintDelayS, beamStart: s.beamStart, drift: s.drift, far: s.far, seed: s.seed,
        side: s.side, theme: s.theme, bisect: s.bisect, large: s.large, input: s.input,
        cueMode: s.cueMode, adaptiveDelay: s.adaptiveDelay, bellVolume: s.bellVolume, alertTone: s.alertTone, feedback: s.feedback, hand: s.hand,
      },
      near: this.result("near"),
      far: s.far ? this.result("far") : null,
      drift: s.drift ? { flickers: this.driftPlan ? this.driftPlan.flickers.length : 0, hits: this.driftHits, misses: Math.min(this.driftMisses, MAX_COUNT) } : null,
      head: this.head(),
      cues: {
        hint1: this.cues.hint1Count, hint2: this.cues.hint2Count, beamEnd: this.cues.beamLevel,
        waits: this.cues.waitsLog, delayEndS: this.cues.currentDelayS,
      },
      summary: "",
    };
    if (s.check) json.settings.check = s.check;
    json.cues.firstHintS = this.firstHintNearS;
    if (s.alertTone) json.cues.centreTones = this.cues.centreToneCount;
    if (s.bisect) json.bisection = bisectResult(this.lines, Math.min(this.corrections, MAX_COUNT));
    if (this.pauses > 0) json.rest = { pauses: Math.min(this.pauses, MAX_COUNT), pausedS: Math.min(Math.round(this.pausedTotal * 10) / 10, DAY_S) };
    if (this.handAsked > 0) json.hand = { asked: Math.min(this.handAsked, 100), waitedS: Math.min(Math.round(this.handWaited * 10) / 10, DAY_S) };
    if (this.comfortValue) json.comfort = this.comfortValue;
    if (this.soundCheckValue) json.soundCheck = this.soundCheckValue;
    json.summary = summarySentence(json);
    return json;
  }
}

/** A session id like "s_lx3k9q_8f2a" from a timestamp (ms) and a random number in [0, 1). */
export function makeSessionId(nowMs: number, rand: number): string {
  return "s_" + Math.floor(nowMs).toString(36) + "_" + Math.floor(rand * 1679616).toString(36);
}
