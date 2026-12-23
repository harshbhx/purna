// Hint timing and beam fading (docs/01-PRD.md L4-L6).
// A "stuck spell" starts at task start or at the last found one. While whole ones on the neglected side
// (left by default, right when the setup says so) are still dark: Hint 1 after `delay` seconds, Hint 2
// after 2 x `delay`, then silence until a thing is lit.
// Hints only point to the side; nothing here knows which thing is missing, on purpose.
//
// Adaptive wait (Settings.adaptiveDelay): there is no evidence for one fixed wait, so the wait can follow the
// person's own pace. Every thing found with no hint in its spell is a sample of how long this person takes on
// their own. After each one the wait moves halfway toward twice the median of the last few such samples,
// and stays between half and double the therapist's starting wait (never under 2 s, unless the therapist started
// lower, and never over 30 s).
// Every wait a hint actually used is logged, so the timing can be studied rather than assumed.
//
// Centre tone (CueOptions.alertEvery): alerting alone, with no direction, may also reduce the bias, and some
// people find a plain tone calming rather than guiding. When on, every `alertEvery`-th Hint 1 is a tone from
// the middle instead of the bell from the neglected side, and the beam doesn't rise for it. Each one is
// counted, so a therapist can compare spells that started with a centre tone against spells that didn't.

import { Cue, Side, clamp, round1 } from "./PurnaTypes";

/** 0 = no hint due, 1 = Hint 1 due, 2 = Hint 2 due. Pure function of the stuck time. */
export function cueLevel(idleS: number, darkSideWhole: number, delayS: number): 0 | 1 | 2 {
  if (darkSideWhole <= 0) return 0;
  if (idleS >= 2 * delayS) return 2;
  if (idleS >= delayS) return 1;
  return 0;
}

/** Finds on the neglected side without a hint needed before the beam dims one step. */
export const UNCUED_LEFT_FINDS_PER_STEP = 4;

/** Adaptive wait: how many recent unhinted finds the median looks at. */
export const ADAPT_SAMPLES = 5;
/** Adaptive wait: the wait aims at this many times the person's median time per find. */
export const ADAPT_FACTOR = 2;
/** Adaptive wait: the absolute limits, seconds. */
export const ADAPT_MIN_S = 2;
export const ADAPT_MAX_S = 30;
/** At most this many waits are kept in the session log. */
export const MAX_WAITS_LOGGED = 100;

export function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const a = xs.slice().sort((p, q) => p - q);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/** The limits an adaptive wait stays inside, for a therapist's starting wait. */
export function adaptBounds(startS: number): { min: number; max: number } {
  // A starting wait under ADAPT_MIN_S (a therapist's choice) is never pushed up past what they chose.
  return { min: Math.max(Math.min(ADAPT_MIN_S, startS), startS / 2), max: Math.min(ADAPT_MAX_S, startS * 2) };
}

/** One adaptive step: the next wait after a new unhinted find, from the current wait and the recent find times. */
export function nextWait(currentS: number, startS: number, recentFindS: number[]): number {
  if (recentFindS.length < 2) return currentS;
  const target = ADAPT_FACTOR * median(recentFindS.slice(-ADAPT_SAMPLES));
  const b = adaptBounds(startS);
  return round1(clamp(currentS + 0.5 * (target - currentS), b.min, b.max));
}

export interface CueOptions {
  /** Follow the person's pace (see above). Default false: the wait stays at delayS. */
  adaptive?: boolean;
  /** False when the hint is the bell alone: the beam stays off and hints never raise it. Default true. */
  light?: boolean;
  /** Every this-many-th Hint 1 is a centre tone (no direction, no beam). 0 = never (the default). */
  alertEvery?: number;
}

export class CueTracker {
  private delayS: number;
  private readonly startS: number;
  private readonly adaptive: boolean;
  private readonly light: boolean;
  private finds: number[] = [];
  private waits: number[] = [];
  private lastLitT = 0;
  private spellLevel: 0 | 1 | 2 = 0;
  private uncuedLeftStreak = 0;
  private beam: number;
  private h1 = 0;
  private h2 = 0;
  private side: Side;
  private readonly alertEvery: number;
  private centre = 0;
  private lastCentre = false;

  constructor(delayS: number, beamStart: number, side: Side = "L", opts: CueOptions = {}) {
    this.delayS = delayS;
    this.startS = delayS;
    this.adaptive = opts.adaptive === true;
    this.light = opts.light !== false;
    this.side = side;
    this.alertEvery = opts.alertEvery && opts.alertEvery > 0 ? Math.floor(opts.alertEvery) : 0;
    this.beam = this.light ? Math.round(clamp(beamStart, 0, 3)) : 0;
  }

  /** The wait before Hint 1 right now (seconds). Fixed unless adaptive. */
  get currentDelayS(): number {
    return this.delayS;
  }
  /** The wait each Hint 1 actually used, in order (seconds, 0.1 s). */
  get waitsLog(): number[] {
    return this.waits.slice();
  }

  get beamLevel(): number {
    return this.beam;
  }
  get hint1Count(): number {
    return this.h1;
  }
  get hint2Count(): number {
    return this.h2;
  }
  /** Hint 1s that were a centre tone. */
  get centreToneCount(): number {
    return this.centre;
  }
  /** True when the most recent Hint 1 was a centre tone. */
  get lastHintCentre(): boolean {
    return this.lastCentre;
  }
  /** True while the current stuck spell has already had a hint. */
  get hintedThisSpell(): boolean {
    return this.spellLevel > 0;
  }

  /** A new task (table or board) begins: a fresh stuck spell. Beam level carries over. */
  startTask(t: number): void {
    this.lastLitT = t;
    this.spellLevel = 0;
    this.uncuedLeftStreak = 0;
  }

  /** A whole one was lit. Ends the stuck spell; may dim the beam; an unhinted find tunes an adaptive wait. */
  onLit(t: number, side: Side): void {
    if (this.adaptive && this.spellLevel === 0) {
      const gap = t - this.lastLitT;
      if (gap > 0 && isFinite(gap)) {
        this.finds.push(gap);
        if (this.finds.length > ADAPT_SAMPLES) this.finds.shift();
        this.delayS = nextWait(this.delayS, this.startS, this.finds);
      }
    }
    if (side === this.side) {
      if (this.spellLevel === 0) {
        this.uncuedLeftStreak++;
        if (this.uncuedLeftStreak >= UNCUED_LEFT_FINDS_PER_STEP) {
          this.beam = Math.max(0, this.beam - 1);
          this.uncuedLeftStreak = 0;
        }
      } else {
        this.uncuedLeftStreak = 0;
      }
    }
    this.lastLitT = t;
    this.spellLevel = 0;
  }

  /** Moves every timer forward by `dt` seconds, after a pause, so a pause never counts as being stuck. */
  shift(dt: number): void {
    this.lastLitT += dt;
  }

  /** Call every frame. Returns "hint1"/"hint2" only on the frame the hint fires. */
  update(t: number, darkSideWhole: number): Cue {
    const due = cueLevel(t - this.lastLitT, darkSideWhole, this.delayS);
    if (due <= this.spellLevel) return "none";
    if (this.spellLevel === 0) {
      this.spellLevel = 1;
      this.h1++;
      if (this.waits.length < MAX_WAITS_LOGGED) this.waits.push(round1(this.delayS));
      this.lastCentre = this.alertEvery > 0 && this.h1 % this.alertEvery === 0;
      if (this.lastCentre) this.centre++;
      else if (this.light) this.beam = Math.min(3, this.beam + 1);
      return "hint1";
    }
    this.spellLevel = 2;
    this.h2++;
    return "hint2";
  }
}
