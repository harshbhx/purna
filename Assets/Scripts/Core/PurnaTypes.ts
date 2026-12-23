// Shared types and fixed numbers for Purna. Pure TypeScript: no Lens Studio globals,
// so the same file runs in the Lens and in the Node tests (tools/).
// Units: centimetres, seconds, degrees. The head starts at (0, 0, 0) looking down -z.

export type Side = "L" | "R";
export type ItemKind = "whole" | "chipped";
export type Space = "near" | "far";
export type Phase = "setup" | "bisect" | "drift" | "near" | "far" | "replay" | "report";
export type Cue = "none" | "hint1" | "hint2";
/**
 * How the hint reaches the person. Neglect can affect hearing as well as sight, and a bell may then point the
 * wrong way, so the therapist picks the sense that still works: the bell and the beam, the bell alone, or the
 * beam alone. The sound check (SoundCheck.ts) suggests one.
 */
export type CueMode = "both" | "sound" | "light";
export const CUE_MODES: CueMode[] = ["both", "sound", "light"];
/** A hand. On the glasses each pinch records the hand that made it. */
export type Hand = "L" | "R";
/** The hand the person means to use, said at setup; "either" when it isn't fixed. Each hand can perform differently. */
export type HandChoice = Hand | "either";
/** How loud the bell rings. The therapist sets it: some people need it softer, some louder. */
export type BellVolume = "soft" | "normal" | "loud";
export const BELL_VOLUMES: BellVolume[] = ["soft", "normal", "loud"];
/** Gain for each loudness (1 = as recorded); large and clear multiplies it again. */
export const BELL_GAIN: { [k in BellVolume]: number } = { soft: 0.5, normal: 1, loud: 1.6 };
export type PinchKind = "lit" | "chipped" | "revisit" | "drift-hit" | "drift-miss" | "marked" | "ignored";
/** How the session felt, from the one-tap check at the end. */
export type Comfort = "fine" | "tired" | "dizzy";
/** How a target is chosen: a pinch, or holding the view on it ("look to light"). */
export type InputMode = "pinch" | "dwell";
/** Holding the view this long on a target lights it in "look to light". */
export const DWELL_S = 1.5;
/** Large mode makes every table item this much bigger (and spaces them to match). */
export const LARGE_SCALE = 1.3;
/** …and the minimum spacing between centres by this much: more would not fit Standard's 24 items on every layout. */
export const LARGE_GAP_SCALE = 1.05;
/** After this much practice in one sitting (seconds, pauses excluded) the Lens suggests a break. */
export const BREAK_AFTER_S = 600;
export type EndedBy = "complete" | "timeout" | "finish";
export type Preset = "easy" | "standard" | "hard" | "dense" | "challenge";
/**
 * What the person sees at the end. "replay" draws their search back on the table, then the report card;
 * "simple" shows one plain line instead. Someone with severe neglect may miss the replay's neglected side
 * too, and clinicians value immediate feedback over a summary, so the therapist can keep it short.
 * The therapist's view keeps every number either way.
 */
export type Feedback = "replay" | "simple";
export const FEEDBACKS: Feedback[] = ["replay", "simple"];
/** Challenge's hint wait is at least this long (s). */
export const CHALLENGE_MIN_DELAY_S = 10;
/**
 * What stands on the table: clay lamps (the first choice), or whatever feels like home. The task and every measure are
 * identical; only the look changes. A session that doesn't say had lamps.
 */
export type Theme = "lamps" | "flowers" | "cups" | "apples" | "biscuits";
export const THEMES: Theme[] = ["lamps", "flowers", "cups", "apples", "biscuits"];

/** The tables of a check (Check.ts), taken in turn. */
export type CheckForm = "A" | "B" | "C" | "D";
export const CHECK_FORMS: CheckForm[] = ["A", "B", "C", "D"];
/** A check ends when they say they're done. If nobody does, it ends after this long (s). */
export const CHECK_LIMIT_S = 300;

/** The other side. */
export function otherSide(s: Side): Side {
  return s === "L" ? "R" : "L";
}

/** One thing on a field, in field-relative coordinates (docs/03-ARCHITECTURE.md §2). */
export interface Item {
  id: number;
  space: Space;
  x: number; // across the field, left negative
  u: number; // along the field's depth (table: + is nearer the user; board: + is up)
  kind: ItemKind;
  chip: Side | null; // which side of the thing is missing (object-centred), null if whole
  side: Side; // which half of the field it sits in (egocentric)
  sizeCm: number;
}

/** A rectangle the things sit on: the near table (flat) or the far board (upright). */
export interface Field {
  space: Space;
  centerX: number;
  centerY: number;
  centerZ: number;
  width: number;
  depth: number;
  upright: boolean;
  marginCm: number; // item centres stay this far inside the edges
  bandCm: number; // item centres stay this far from the centre line
}

export const NEAR_FIELD: Field = {
  space: "near",
  centerX: 0,
  centerY: -30,
  centerZ: -65,
  width: 70,
  depth: 45,
  upright: false,
  marginCm: 4,
  bandCm: 3,
};

export const FAR_FIELD: Field = {
  space: "far",
  centerX: 0,
  centerY: 0,
  centerZ: -200,
  width: 200,
  depth: 90,
  upright: true,
  marginCm: 12,
  bandCm: 9,
};

export interface PresetSpec {
  near: number; // whole ones on the table (chipped = the same number)
  nearSizeCm: number;
  nearGapCm: number;
  far: number; // whole ones on the board (chipped = the same number)
}

export const PRESETS: { [k in Preset]: PresetSpec } = {
  easy: { near: 8, nearSizeCm: 6, nearGapCm: 8, far: 6 },
  standard: { near: 12, nearSizeCm: 6, nearGapCm: 8, far: 8 },
  hard: { near: 16, nearSizeCm: 5, nearGapCm: 7, far: 10 },
  // More, smaller lamps for a finer Centre of Cancellation when the therapist wants a closer measure.
  // Not part of the easy → standard → hard ladder (Next.ts). 20 + 20 at 4.5 cm fits every seed tested, large too.
  dense: { near: 20, nearSizeCm: 4.5, nearGapCm: 6, far: 10 },
  // For people who find everything on Hard: Dense's table, the drifting-lamps warm-up and a hint wait of at least
  // CHALLENGE_MIN_DELAY_S (withDefaults turns those on). Clean scores at the top of a task hide change (a ceiling).
  challenge: { near: 20, nearSizeCm: 4.5, nearGapCm: 6, far: 10 },
};

export const FAR_SIZE_CM = 18;
export const FAR_GAP_CM = 22; // 24 cm can't fit Hard's 20 board things reliably; 22 fits every seed tested

export interface Settings {
  seed: number;
  preset: Preset;
  hintDelayS: number; // seconds stuck before Hint 1; Hint 2 after the same delay again (the starting wait when adaptive)
  beamStart: number; // 0 (off) .. 3 (full)
  /** Bell and beam, bell only, or beam only. */
  cueMode: CueMode;
  /** Let the wait before a hint follow the person's own pace (CueEngine.ts), starting from hintDelayS. */
  adaptiveDelay: boolean;
  /** How loud the bell rings (BELL_GAIN). */
  bellVolume: BellVolume;
  /** Every second Hint 1 is a plain tone from the middle (alerting, no direction) instead of the side bell. Needs sound. */
  alertTone: boolean;
  /** The hand the person means to use. */
  hand: HandChoice;
  /** What the person sees at the end: the replay, or one plain line. */
  feedback: Feedback;
  drift: boolean;
  far: boolean;
  share: boolean;
  driftS: number;
  nearS: number;
  farS: number;
  /** The side that's harder to notice (the neglected side). Hints, the beam and the warm-up all point there. */
  side: Side;
  theme: Theme;
  /** Line halving warm-up before the table (30-40 s). */
  bisect: boolean;
  bisectS: number;
  /** Bigger items with higher contrast and a louder bell, for people who also see less well. */
  large: boolean;
  input: InputMode;
  /** Practice already done in this sitting (seconds); with this session it decides when to suggest a break. */
  priorActiveS: number;
  /** A check on this table instead of a round of practice (Check.ts); null for practice. */
  check: CheckForm | null;
}

export const DEFAULT_SETTINGS: Settings = {
  seed: 4127,
  preset: "standard",
  hintDelayS: 6,
  beamStart: 3,
  cueMode: "both",
  adaptiveDelay: false,
  bellVolume: "normal",
  alertTone: false,
  hand: "either",
  feedback: "replay",
  drift: false,
  far: false,
  share: false,
  driftS: 45,
  nearS: 90,
  farS: 60,
  side: "L",
  theme: "lamps",
  bisect: false,
  bisectS: 40,
  large: false,
  input: "pinch",
  priorActiveS: 0,
  check: null,
};

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function withDefaults(s?: Partial<Settings>): Settings {
  const out: Settings = {
    seed: DEFAULT_SETTINGS.seed,
    preset: DEFAULT_SETTINGS.preset,
    hintDelayS: DEFAULT_SETTINGS.hintDelayS,
    beamStart: DEFAULT_SETTINGS.beamStart,
    cueMode: DEFAULT_SETTINGS.cueMode,
    adaptiveDelay: DEFAULT_SETTINGS.adaptiveDelay,
    bellVolume: DEFAULT_SETTINGS.bellVolume,
    alertTone: DEFAULT_SETTINGS.alertTone,
    hand: DEFAULT_SETTINGS.hand,
    feedback: DEFAULT_SETTINGS.feedback,
    drift: DEFAULT_SETTINGS.drift,
    far: DEFAULT_SETTINGS.far,
    share: DEFAULT_SETTINGS.share,
    driftS: DEFAULT_SETTINGS.driftS,
    nearS: DEFAULT_SETTINGS.nearS,
    farS: DEFAULT_SETTINGS.farS,
    side: DEFAULT_SETTINGS.side,
    theme: DEFAULT_SETTINGS.theme,
    bisect: DEFAULT_SETTINGS.bisect,
    bisectS: DEFAULT_SETTINGS.bisectS,
    large: DEFAULT_SETTINGS.large,
    input: DEFAULT_SETTINGS.input,
    priorActiveS: DEFAULT_SETTINGS.priorActiveS,
    check: DEFAULT_SETTINGS.check,
  };
  if (s) {
    if (typeof s.seed === "number" && isFinite(s.seed)) out.seed = Math.floor(s.seed);
    if (s.preset === "easy" || s.preset === "standard" || s.preset === "hard" || s.preset === "dense" || s.preset === "challenge") out.preset = s.preset;
    if (typeof s.hintDelayS === "number" && isFinite(s.hintDelayS)) out.hintDelayS = s.hintDelayS;
    if (typeof s.beamStart === "number" && isFinite(s.beamStart)) out.beamStart = s.beamStart;
    if (s.cueMode === "both" || s.cueMode === "sound" || s.cueMode === "light") out.cueMode = s.cueMode;
    if (typeof s.adaptiveDelay === "boolean") out.adaptiveDelay = s.adaptiveDelay;
    if (s.bellVolume === "soft" || s.bellVolume === "normal" || s.bellVolume === "loud") out.bellVolume = s.bellVolume;
    if (typeof s.alertTone === "boolean") out.alertTone = s.alertTone;
    if (s.hand === "L" || s.hand === "R" || s.hand === "either") out.hand = s.hand;
    if (s.feedback === "replay" || s.feedback === "simple") out.feedback = s.feedback;
    if (typeof s.drift === "boolean") out.drift = s.drift;
    if (typeof s.far === "boolean") out.far = s.far;
    if (typeof s.share === "boolean") out.share = s.share;
    if (typeof s.driftS === "number" && isFinite(s.driftS)) out.driftS = s.driftS;
    if (typeof s.nearS === "number" && isFinite(s.nearS)) out.nearS = s.nearS;
    if (typeof s.farS === "number" && isFinite(s.farS)) out.farS = s.farS;
    if (s.side === "L" || s.side === "R") out.side = s.side;
    if (s.theme !== undefined && THEMES.indexOf(s.theme) >= 0) out.theme = s.theme;
    if (typeof s.bisect === "boolean") out.bisect = s.bisect;
    if (typeof s.bisectS === "number" && isFinite(s.bisectS) && s.bisectS > 0) out.bisectS = s.bisectS;
    if (typeof s.large === "boolean") out.large = s.large;
    if (s.input === "pinch" || s.input === "dwell") out.input = s.input;
    if (typeof s.priorActiveS === "number" && isFinite(s.priorActiveS) && s.priorActiveS >= 0) out.priorActiveS = s.priorActiveS;
    if (s.check && CHECK_FORMS.indexOf(s.check) >= 0) out.check = s.check;
  }
  // A check is the same every time: one level, one kind of thing, no warm-ups, no hints, and nobody hurried.
  if (out.check) {
    out.seed = CHECK_FORMS.indexOf(out.check);
    out.preset = "dense";
    out.theme = "lamps";
    out.drift = out.far = out.bisect = false;
    out.beamStart = 0;
    out.adaptiveDelay = out.alertTone = false;
    out.nearS = CHECK_LIMIT_S;
  }
  // Challenge always brings the drifting lamps and a longer wait before a hint.
  if (out.preset === "challenge") {
    out.drift = true;
    if (out.hintDelayS < CHALLENGE_MIN_DELAY_S) out.hintDelayS = CHALLENGE_MIN_DELAY_S;
  }
  out.hintDelayS = clamp(out.hintDelayS, 0.5, 30);
  out.beamStart = Math.round(clamp(out.beamStart, 0, 3));
  // Bell only: there is no beam to show, at the start or after a hint.
  if (out.cueMode === "sound") out.beamStart = 0;
  out.driftS = clamp(out.driftS, 5, 300);
  out.nearS = clamp(out.nearS, 5, 600);
  out.farS = clamp(out.farS, 5, 600);
  return out;
}

/** Usable x range for item centres on a field. */
export function usableX(field: Field): { min: number; max: number } {
  const half = field.width / 2 - field.marginCm;
  return { min: -half, max: half };
}

/** Usable u range for item centres on a field. */
export function usableU(field: Field): { min: number; max: number } {
  const half = field.depth / 2 - field.marginCm;
  return { min: -half, max: half };
}

/** Which half an x position belongs to. Positions inside the band count as neither. */
export function sideOf(x: number, field: Field): Side | null {
  if (x < -field.bandCm) return "L";
  if (x > field.bandCm) return "R";
  return null;
}

/**
 * Head yaw in degrees from the camera's forward direction (x, z).
 * 0 = straight ahead (-z). Positive = turned LEFT. Range -180..180.
 */
export function yawFromForward(fx: number, fz: number): number {
  return (Math.atan2(-fx, -fz) * 180) / Math.PI;
}

/** World position (cm) of a field-relative point. */
export function toWorld(field: Field, x: number, u: number): { x: number; y: number; z: number } {
  if (field.upright) return { x: field.centerX + x, y: field.centerY + u, z: field.centerZ };
  return { x: field.centerX + x, y: field.centerY, z: field.centerZ + u };
}

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}
