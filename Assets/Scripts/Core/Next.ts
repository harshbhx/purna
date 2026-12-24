// What to try next time, from the last few sessions. The setup panel preselects it; the carer can always change it.
// Rules are deliberately simple and explainable: two clean sessions in a row → a step harder; a hard session
// (under half the neglected side found and 2+ hints) → a step easier; otherwise stay. "Harder" means a bigger table, then
// less help (a longer wait before the hint). Rounds follow each other, and the end of a sitting is tired: it may take the level down for that
// evening, but the next sitting begins where the last one went well. Pure: no Lens globals, ES2019.
import { nextForm } from "./Check";
import { CheckForm, Comfort, Preset, Side } from "./PurnaTypes";
import { SessionJson } from "./Report";

/** The few numbers the Lens needs to keep from each session (small enough for persistent storage). */
export interface SessionBrief {
  preset: Preset;
  hintDelayS: number;
  leftHits: number;
  leftTotal: number;
  rightHits: number;
  rightTotal: number;
  hints: number;
  /** The neglected side the session was set for; absent means left. */
  side?: Side;
  /** How it felt, from the question at the end; absent if not answered. */
  comfort?: Comfort;
  /** Only on a check: the table it used (Check.ts). It says nothing about the next level of practice. */
  check?: CheckForm;
  /** When it began (ms); absent on rounds kept before Dec 2026. */
  at?: number;
}

export interface NextStep {
  preset: Preset;
  hintDelayS: number;
  change: "harder" | "easier" | "same" | "start" | "therapist";
  /** One short sentence for the setup panel, in the same plain words as the report card. */
  reason: string;
  /** The neglected side to preselect: the therapist's choice, else the last session's, else left. */
  side?: Side;
  /** Only when the therapist asked for a check: the table to use. */
  check?: CheckForm;
}

/** The practice ladder suggestNext() climbs and descends. */
export const PRESET_ORDER: Preset[] = ["easy", "standard", "hard"];
/** Every level a therapist or carer can choose: the ladder, Dense (a finer measure set by hand) and Challenge. */
export const PRESET_CHOICES: Preset[] = ["easy", "standard", "hard", "dense", "challenge"];
/** The setup panel's hint delays, most help first. */
export const HINT_DELAYS = [4, 6, 10];

export function briefOf(s: SessionJson): SessionBrief {
  const b: SessionBrief = {
    preset: s.settings.preset,
    hintDelayS: s.settings.hintDelayS,
    leftHits: s.near.leftHits,
    leftTotal: s.near.leftTotal,
    rightHits: s.near.rightHits,
    rightTotal: s.near.rightTotal,
    hints: s.cues.hint1 + s.cues.hint2,
    side: s.settings.side === "R" ? "R" : "L",
    comfort: s.comfort,
  };
  if (s.settings.check) b.check = s.settings.check;
  const at = Date.parse(s.startedAt);
  if (isFinite(at)) b.at = at;
  return b;
}

function clean(b: SessionBrief): boolean {
  return b.leftHits === b.leftTotal && b.rightHits === b.rightTotal && b.hints === 0;
}

/** Two hints are enough: somebody who finds the right side and then nothing more gets no third one in the whole round. With one, or
 *  none, they may only have stopped early. */
function hard(b: SessionBrief): boolean {
  const hits = b.side === "R" ? b.rightHits : b.leftHits;
  const total = b.side === "R" ? b.rightTotal : b.leftTotal;
  return total > 0 && hits / total < 0.5 && b.hints >= 2;
}

/** Nearest offered hint delay, so an odd stored value still steps sensibly. */
function delayIndex(d: number): number {
  let best = 0;
  for (let i = 1; i < HINT_DELAYS.length; i++) if (Math.abs(HINT_DELAYS[i] - d) < Math.abs(HINT_DELAYS[best] - d)) best = i;
  return best;
}

/** After this long without a round they've had a rest, and the next round begins another sitting (ms). Nobody here knows when their day
 *  begins, so it goes by the hours in between. */
export const RESTED_MS = 4 * 3600 * 1000;

/** How far up the ladder a level is, the wait for a hint included; below zero when it isn't on it. */
function rung(b: { preset: Preset; hintDelayS: number }): number {
  const p = b.preset === "challenge" ? PRESET_ORDER.length : PRESET_ORDER.indexOf(b.preset);
  return p < 0 ? -1 : p * HINT_DELAYS.length + delayIndex(b.hintDelayS);
}

/** Where the last sitting went well: the hardest of its rounds that wasn't hard work. Null when that isn't known. Newest first in. */
function wentWell(rounds: SessionBrief[]): SessionBrief | null {
  let best: SessionBrief | null = null;
  for (let i = 0; i < rounds.length; i++) {
    const b = rounds[i], after = rounds[i - 1];
    if (after && (after.at === undefined || b.at === undefined || after.at - b.at >= RESTED_MS)) break;
    if (!hard(b) && rung(b) > (best ? rung(best) : -1)) best = b;
  }
  return best;
}

const NAME: { [k in Preset]: string } = { easy: "Easy", standard: "Standard", hard: "Hard", dense: "Dense", challenge: "Challenge" };

const DIZZY = "Felt dizzy last time. Rest first, then try Easy.";
const TIRED = "Felt tired last time. Same level; stop whenever you need.";

/** Suggests the next session's level and hint delay. `recentNewestFirst` may be empty, and has the whole of the last sitting. Checks in it
 *  don't move the level. `now` (ms): when the next one is about to be played. Without it, it's taken to follow straight on. */
export function suggestNext(recentNewestFirst: SessionBrief[], now?: number): NextStep {
  const last = recentNewestFirst[0];
  const rounds = recentNewestFirst.filter((b) => !b.check);
  let out = suggestLevel(rounds);
  // They've rested. How the last sitting ended was tiredness as much as anything, so it goes on from where it went well. Not after
  // "Tired" or "Dizzy": then it stays as easy as it was.
  if (now !== undefined && last && last.at !== undefined && now - last.at >= RESTED_MS && (!last.comfort || last.comfort === "fine") && rounds[0] && (!rounds[0].comfort || rounds[0].comfort === "fine") && rung(rounds[0]) >= 0) {
    const well = wentWell(rounds);
    if (well && rung(well) > rung(out)) {
      const hintDelayS = HINT_DELAYS[delayIndex(well.hintDelayS)];
      out = { preset: well.preset, hintDelayS, change: rung(well) > rung(rounds[0]) ? "harder" : "same", reason: `Rested since. Back to where it went well: ${NAME[well.preset]}, hint after ${hintDelayS} s.` };
    }
  }
  // Feeling dizzy or tired after a check counts all the same.
  if (last && last.check && last.comfort === "dizzy") out = { preset: "easy", hintDelayS: 6, change: rounds[0] && rounds[0].preset === "easy" ? "same" : "easier", reason: DIZZY };
  else if (last && last.check && last.comfort === "tired" && out.change === "harder") out = { preset: rounds[0].preset, hintDelayS: rounds[0].hintDelayS, change: "same", reason: TIRED };
  out.side = last && last.side === "R" ? "R" : "L";
  return out;
}

function suggestLevel(recentNewestFirst: SessionBrief[]): NextStep {
  const last = recentNewestFirst[0];
  // Safety first: dizziness last time means rest, then the easiest level with the longest-but-one hint.
  if (last && last.comfort === "dizzy") {
    return { preset: "easy", hintDelayS: 6, change: last.preset === "easy" ? "same" : "easier", reason: DIZZY };
  }
  if (last && last.comfort === "tired") {
    return { preset: last.preset, hintDelayS: last.hintDelayS, change: "same", reason: TIRED };
  }
  if (!last) return { preset: "standard", hintDelayS: 6, change: "start", reason: "First practice: Standard, hint after 6 s." };
  // Challenge sits above the ladder's top: a hard session there steps back to Hard; otherwise it stays.
  if (last.preset === "challenge") {
    if (hard(last)) return { preset: "hard", hintDelayS: 10, change: "easier", reason: "Last time was hard work. Try Hard." };
    return { preset: "challenge", hintDelayS: 10, change: "same", reason: "Same as last time: Challenge." };
  }
  const p = PRESET_ORDER.indexOf(last.preset);
  const d = delayIndex(last.hintDelayS);
  // Dense is off the ladder: it is chosen on purpose for a finer measure, so keep it. Unless it was too much: then it's back to the
  // level they had before it, or to Hard when that isn't known. A therapist may have asked for it once, for somebody at Easy.
  if (p < 0 && hard(last)) {
    let before: { preset: Preset; hintDelayS: number } = { preset: "hard", hintDelayS: last.hintDelayS };
    for (const b of recentNewestFirst) if (PRESET_ORDER.indexOf(b.preset) >= 0) { before = b; break; }
    return { preset: before.preset, hintDelayS: HINT_DELAYS[delayIndex(before.hintDelayS)], change: "easier", reason: `Last time was hard work. Try ${NAME[before.preset]}.` };
  }
  if (p < 0) return { preset: last.preset, hintDelayS: HINT_DELAYS[d], change: "same", reason: `Same as last time: ${NAME[last.preset]}, hint after ${HINT_DELAYS[d]} s.` };
  const prev = recentNewestFirst[1];
  const sameSetup = !!prev && prev.preset === last.preset && delayIndex(prev.hintDelayS) === d;

  if (sameSetup && clean(last) && clean(prev)) {
    if (p < PRESET_ORDER.length - 1) {
      const next = PRESET_ORDER[p + 1];
      return { preset: next, hintDelayS: HINT_DELAYS[d], change: "harder", reason: `Everything found without hints, twice in a row. Try ${NAME[next]}.` };
    }
    if (d < HINT_DELAYS.length - 1) {
      return { preset: last.preset, hintDelayS: HINT_DELAYS[d + 1], change: "harder", reason: `Everything found without hints, twice in a row. Try the hint after ${HINT_DELAYS[d + 1]} s.` };
    }
    // Clean twice at the top of the ladder: scores at the ceiling can't show change, so offer Challenge.
    return { preset: "challenge", hintDelayS: 10, change: "harder", reason: "Everything found on Hard with the longest wait, twice in a row. Try Challenge." };
  }

  if (hard(last)) {
    if (p > 0) {
      const next = PRESET_ORDER[p - 1];
      return { preset: next, hintDelayS: HINT_DELAYS[d], change: "easier", reason: `Last time was hard work. Try ${NAME[next]}.` };
    }
    if (d > 0) {
      return { preset: last.preset, hintDelayS: HINT_DELAYS[d - 1], change: "easier", reason: `Last time was hard work. Try the hint after ${HINT_DELAYS[d - 1]} s.` };
    }
    return { preset: last.preset, hintDelayS: HINT_DELAYS[d], change: "same", reason: "Same as last time. Easy, with the quickest hint." };
  }

  return { preset: last.preset, hintDelayS: HINT_DELAYS[d], change: "same", reason: `Same as last time: ${NAME[last.preset]}, hint after ${HINT_DELAYS[d]} s.` };
}

/** A next session chosen by the therapist from the doctor link (GET /api/v1/devices/:id/next). */
export interface TherapistPlan {
  preset: Preset;
  hintDelayS: number;
  /** When the therapist set it, ISO 8601. */
  setAt: string;
  /** The neglected side; absent means left. */
  side?: Side;
  /** They asked for a check, not a round of practice. */
  check?: boolean;
  /** For every round, until they change it. Absent: for the next one only. A check never stands. */
  stands?: boolean;
  /** Start with things to follow, which only a browser has. */
  follow?: boolean;
  /** It has been made easier than what they chose, because of how the last day felt (standingNow). */
  eased?: boolean;
}

/** How long a round that felt tired or dizzy is remembered as today's (ms). A day and a night, because nobody here knows when their
 *  day began. */
export const UNWELL_MS = 24 * 3600 * 1000;

/**
 * What a choice that stands comes to for the next round, or null when Purna's own suggestion goes instead.
 * `dizzy`: a round, or the warm-up before one, has made them dizzy since it was set. Then it steps aside until the therapist has set it
 * again: rest comes first, and then an easy one. `unwell`: something in the last day felt tired or dizzy (UNWELL_MS). Then it's never
 * harder than what Purna would give by itself: no bigger table, no longer a wait for help, and no warm-up.
 */
export function standingNow<P extends TherapistPlan>(plan: P, felt: { dizzy: boolean; unwell: boolean }, recentNewestFirst: SessionBrief[]): P | null {
  if (felt.dizzy) return null;
  if (!felt.unwell) return plan;
  let played = false;
  for (const b of recentNewestFirst) if (!b.check) played = true;
  const own = played ? suggestNext(recentNewestFirst) : { preset: "easy" as Preset, hintDelayS: 6 };
  const preset = PRESET_CHOICES.indexOf(own.preset) < PRESET_CHOICES.indexOf(plan.preset) ? own.preset : plan.preset, hintDelayS = Math.min(own.hintDelayS, plan.hintDelayS);
  if (preset === plan.preset && hintDelayS === plan.hintDelayS && !plan.follow) return plan;
  return { ...plan, preset, hintDelayS, eased: true, ...(plan.follow ? { follow: false } : {}) };
}

/** The table for the next check: the one after the last. */
export function nextCheck(recentNewestFirst: SessionBrief[]): CheckForm {
  for (const b of recentNewestFirst) if (b.check) return nextForm(b.check);
  return nextForm();
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function validPlan(p: TherapistPlan | null | undefined): p is TherapistPlan {
  return !!p && PRESET_CHOICES.indexOf(p.preset) >= 0 && typeof p.hintDelayS === "number" && isFinite(p.hintDelayS);
}

/**
 * What the setup panel preselects: the therapist's plan when there is one, otherwise suggestNext().
 * The carer can still change either. The server only returns a plan until the next session arrives.
 */
export function chooseNext(recentNewestFirst: SessionBrief[], plan?: TherapistPlan | null, now?: number): NextStep {
  if (!validPlan(plan)) return suggestNext(recentNewestFirst, now);
  const delay = HINT_DELAYS[delayIndex(plan.hintDelayS)];
  const d = new Date(plan.setAt);
  const when = isNaN(d.getTime()) ? "" : " on " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()];
  const side: Side = plan.side === "R" ? "R" : "L";
  const dizzy = recentNewestFirst.length && recentNewestFirst[0].comfort === "dizzy" ? " Felt dizzy last time: rest first." : "";
  if (plan.check) {
    return {
      preset: "dense", hintDelayS: delay, change: "therapist", side, check: nextCheck(recentNewestFirst),
      reason: "Set by your therapist" + when + ": a check" + (side === "R" ? ", right side." : ".") + dizzy,
    };
  }
  return {
    preset: plan.preset,
    hintDelayS: delay,
    change: "therapist",
    reason:
      "Set by your therapist" + when + ": " + NAME[plan.preset] + ", hint after " + delay + " s" + (side === "R" ? ", right side." : ".") + dizzy,
    side,
  };
}
