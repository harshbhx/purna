// The session report: the one JSON shape shared by the Lens, the Logger and Purna Family
// (purna.session.v1, docs/03-ARCHITECTURE.md §5), plus the plain-language summary.

import { FieldResult, HeadStats } from "./Metrics";
import { BisectResult } from "./Bisect";
import { BellVolume, CheckForm, HandChoice, Comfort, CueMode, Feedback, InputMode, Preset, Side, Theme } from "./PurnaTypes";
import { SoundCheckResult } from "./SoundCheck";

export const SESSION_SCHEMA = "purna.session.v1";
export const LENS_VERSION = "0.1.0";
export const LOG_PREFIX = "PURNA_SESSION ";

export interface DriftResult {
  /** How many glowed, how many of those were touched, and presses on one that didn't glow. */
  flickers: number;
  hits: number;
  misses: number;
  /** In a browser (family/web/src/lib/follow.ts): how long it took (s), how it felt, which is asked before the table too, and
   *  when it ended. If they stopped there, it goes along with the next round, so that can be another day. */
  s?: number;
  felt?: Comfort;
  at?: string;
}

export interface SessionJson {
  schema: string;
  sessionId: string;
  lensVersion: string;
  startedAt: string;
  durationS: number;
  /** `side` and `theme` arrived after the first sessions: absent means "L" and "lamps". */
  settings: {
    preset: Preset; hintDelayS: number; beamStart: number; drift: boolean; far: boolean; seed: number;
    side?: Side; theme?: Theme; bisect?: boolean; large?: boolean; input?: InputMode;
    /** How hints reached the person; absent (older builds) means "both". */
    cueMode?: CueMode;
    /** Whether the wait before a hint followed the person's pace; absent means fixed. */
    adaptiveDelay?: boolean;
    /** How loud the bell rang; absent (older builds) means "normal". */
    bellVolume?: BellVolume;
    /** The hand the person meant to use; absent (older builds) means it wasn't asked. */
    hand?: HandChoice;
    /** What the person saw at the end; absent (older builds) means "replay". */
    feedback?: Feedback;
    /** Whether every second Hint 1 was a centre tone; absent (older builds) means off. */
    alertTone?: boolean;
    /** Only on a check: which of its fixed tables it was (Check.ts). A check has no hints. */
    check?: CheckForm;
  };
  near: FieldResult;
  far: FieldResult | null;
  drift: DriftResult | null;
  head: HeadStats;
  /** `waits`: the wait each Hint 1 used (s, in order); `delayEndS`: the wait at the end. Absent in older builds.
   *  `firstHintS`: seconds into the table task when the first hint came; null when none came there; absent in older builds.
   *  `centreTones`: Hint 1s that were a centre tone; only when the centre tone was on. */
  cues: { hint1: number; hint2: number; beamEnd: number; waits?: number[]; delayEndS?: number; firstHintS?: number | null; centreTones?: number };
  summary: string;
  /** Line halving warm-up, when it was on. */
  bisection?: BisectResult | null;
  /** Pauses taken (open palm / Pause), when any. */
  rest?: { pauses: number; pausedS: number };
  /** The headset couldn't see a hand (Unseen.ts), when that happened: how often they were asked to lift it, and how long the
   *  round waited for it in all. */
  hand?: { asked: number; waitedS: number };
  /** The one-tap check at the end, when answered. */
  comfort?: Comfort;
  /** The sound check before the session, when one was done. */
  soundCheck?: SoundCheckResult;
}

function hintsText(n: number): string {
  if (n === 0) return "No hints.";
  if (n === 1) return "1 hint.";
  return n + " hints.";
}

export function summarySentence(s: SessionJson): string {
  const n = s.near;
  let out =
    (s.settings.check ? "Check, table " + s.settings.check + ". " : "") +
    "Found " +
    n.leftHits +
    " of " +
    n.leftTotal +
    " on the left and " +
    n.rightHits +
    " of " +
    n.rightTotal +
    " on the right. ";
  if (s.far) {
    out +=
      "On the far board, " +
      s.far.leftHits +
      " of " +
      s.far.leftTotal +
      " left and " +
      s.far.rightHits +
      " of " +
      s.far.rightTotal +
      " right. ";
  }
  out += s.settings.check ? "No hints are given in a check." : hintsText(s.cues.hint1 + s.cues.hint2);
  const right = s.settings.side === "R";
  const deg = Math.round(right ? s.head.maxRightDeg : s.head.maxLeftDeg);
  const way = right ? "right" : "left";
  out += deg > 0 ? " Turned up to " + deg + "° " + way + "." : " Didn't turn " + way + ".";
  const b = s.bisection;
  if (b && b.meanDevPct !== null) {
    const d = Math.round(Math.abs(b.meanDevPct));
    out += d === 0 ? " Marked line middles on centre." : " Marked line middles " + d + "% to the " + (b.meanDevPct > 0 ? "right" : "left") + ".";
  }
  return out;
}

/**
 * The one plain line the person sees when the therapist chose simple feedback. It counts what was found, never
 * what was missed, and names no side: someone with severe neglect may not take in a replay or a left/right split,
 * and immediate cues during the task already did the guiding.
 */
/** Whole items on the neglected side found before the first hint on the table (all of them when no hint came).
 *  A clinician suggested tracking this across sessions: more found before the cue means the person is starting
 *  to explore that side on their own. Null for a check, which gives none, and for older sessions that had a hint but
 *  didn't record when it came. */
export function foundBeforeHint(s: SessionJson): { found: number; total: number; side: Side } | null {
  if (s.settings.check) return null;
  const side: Side = s.settings.side === "R" ? "R" : "L";
  const n = s.near;
  const first = s.cues.firstHintS;
  if (first === undefined && s.cues.hint1 + s.cues.hint2 > 0) return null;   // an older session: when the hint came wasn't recorded
  // The first find after a hint is marked as one, so whatever was found before that came before any hint. When the hint came is only
  // kept to a tenth of a second, too coarse for somebody who presses just as the bell rings: it's for rounds from before finds were marked.
  const marked = !!n.cuedFinds;
  const until = typeof first === "number" ? first : Infinity;
  let total = 0;
  const onSide: { [id: number]: boolean } = {};
  for (const it of n.items) {
    if (it.kind === "whole" && it.side === side) {
      total++;
      onSide[it.id] = true;
    }
  }
  let found = 0;
  for (const e of n.events) {
    if (e.r !== "lit") continue;
    if (marked ? e.cued === true : e.t >= until) break;
    if (onSide[e.id]) found++;
  }
  return { found, total, side };
}

/** Table finds on each side that came after a hint, and all finds there. Null for older sessions, which didn't keep it.
 *  A researcher suggested reporting cued and uncued finds apart: if the person starts waiting for the bell rather than
 *  searching, the cued share rises while the totals look fine. */
export function findsAfterHint(s: SessionJson): { left: number; leftHits: number; right: number; rightHits: number } | null {
  const c = s.settings.check ? undefined : s.near.cuedFinds;
  if (!c) return null;
  return { left: c.left, leftHits: s.near.leftHits, right: c.right, rightHits: s.near.rightHits };
}

/** What one of them is called in the closing line. */
const ONE: { [t in Theme]: string } = { lamps: "lamp", flowers: "flower", cups: "cup", apples: "apple", biscuits: "biscuit" };

export function simpleLine(s: SessionJson): string {
  const found = s.near.leftHits + s.near.rightHits + (s.far ? s.far.leftHits + s.far.rightHits : 0);
  const total = s.near.leftTotal + s.near.rightTotal + (s.far ? s.far.leftTotal + s.far.rightTotal : 0);
  const one = ONE[s.settings.theme || "lamps"] || ONE.lamps;
  if (total > 0 && found === total) return "You found all " + total + " " + one + "s. Well done.";
  if (found === 0) return "Thank you for practising today.";
  return "You found " + found + " " + one + (found === 1 ? "" : "s") + " today. Well done.";
}

/** One Logger line: prefix + compact JSON. The web app's import box accepts it as is. */
export function logLine(s: SessionJson): string {
  return LOG_PREFIX + JSON.stringify(s);
}

/** Parses a Logger line or bare JSON back into a session (no validation beyond the schema tag). */
export function parseLogLine(text: string): SessionJson | null {
  const t = text.trim();
  const body = t.indexOf(LOG_PREFIX) === 0 ? t.slice(LOG_PREFIX.length) : t;
  try {
    const obj = JSON.parse(body) as SessionJson;
    return obj && obj.schema === SESSION_SCHEMA ? obj : null;
  } catch (e) {
    return null;
  }
}
