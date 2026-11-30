// The sound check: a 20-second screen before the first session, so the therapist can choose how hints reach
// the person. Neglect can affect hearing as well as sight; with auditory neglect a bell from the neglected side
// may go unheard or be heard on the wrong side, and then pull attention the wrong way. So the bell plays six
// times, three from each side in a seeded order, and the person says (or points) which side it came from.
// If they place the bell on both sides reliably, the hint can use sound and light; if not, light only.
// This is a quick screen to choose a hint, not a test of hearing or of auditory neglect. Pure: no Lens globals.

import { CueMode, Side, otherSide } from "./PurnaTypes";
import { rng, shuffled } from "./Rng";

/** Bells per side. */
export const SOUND_CHECK_PER_SIDE = 3;
/** Placed correctly at least this many times per side → sound is safe to use. */
export const SOUND_CHECK_PASS = 2;

/** One answer: the side the person heard it on, or null for "didn't hear it". */
export type SoundAnswer = Side | null;

export interface SoundCheckResult {
  leftCorrect: number;
  leftTotal: number;
  rightCorrect: number;
  rightTotal: number;
  /** Heard on the opposite side (the case where a bell would point the wrong way). */
  wrongSide: number;
  /** Not heard at all. */
  missed: number;
  suggested: CueMode;
}

/** The order the bells play in: three left and three right, shuffled by the seed. */
export function soundCheckPlan(seed: number): Side[] {
  const sides: Side[] = [];
  for (let i = 0; i < SOUND_CHECK_PER_SIDE; i++) sides.push("L", "R");
  return shuffled(sides, rng((seed ^ 0x5bd1e995) >>> 0));
}

/**
 * Scores the answers against the plan. Sound is suggested only if the bell was placed correctly at least
 * SOUND_CHECK_PASS times on each side and never heard on the opposite side from the neglected side;
 * otherwise the beam alone.
 */
export function scoreSoundCheck(plan: Side[], answers: SoundAnswer[], neglected: Side): SoundCheckResult {
  const r: SoundCheckResult = { leftCorrect: 0, leftTotal: 0, rightCorrect: 0, rightTotal: 0, wrongSide: 0, missed: 0, suggested: "light" };
  let wrongFromNeglected = 0;
  for (let i = 0; i < plan.length; i++) {
    const side = plan[i];
    const a = i < answers.length ? answers[i] : null;
    if (side === "L") r.leftTotal++;
    else r.rightTotal++;
    if (a === side) {
      if (side === "L") r.leftCorrect++;
      else r.rightCorrect++;
    } else if (a === otherSide(side)) {
      r.wrongSide++;
      if (side === neglected) wrongFromNeglected++;
    } else r.missed++;
  }
  const enough = (c: number, t: number) => t > 0 && c >= Math.min(SOUND_CHECK_PASS, t);
  const ok = enough(r.leftCorrect, r.leftTotal) && enough(r.rightCorrect, r.rightTotal) && wrongFromNeglected === 0;
  r.suggested = ok ? "both" : "light";
  return r;
}

/** One plain sentence for the therapist and the family. */
export function soundCheckWords(r: SoundCheckResult): string {
  const base = `Placed the bell ${r.leftCorrect} of ${r.leftTotal} times on the left and ${r.rightCorrect} of ${r.rightTotal} on the right`;
  const extra = r.wrongSide > 0 ? `; heard ${r.wrongSide} on the wrong side` : "";
  return base + extra + (r.suggested === "both" ? ". Bell and beam suggested." : ". Beam only suggested: a bell might point the wrong way.");
}
