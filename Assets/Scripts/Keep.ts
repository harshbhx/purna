// What the glasses remember between rounds, on the glasses only: the choice of things, the side, the last few rounds' numbers, and when one
// last felt tired or dizzy, so the next round is as hard as it should be. No names and nothing else about the person. If storage isn't there, nothing breaks: the
// Lens starts as if it were the first time.

import { nextForm } from "./Core/Check";
import { SessionBrief } from "./Core/Next";
import { CheckForm, PRESETS, Side, THEMES, Theme } from "./Core/PurnaTypes";

export function keep(key: string, value: string) {
  try { global.persistentStorageSystem.store.putString("purna." + key, value); } catch (e) { /* it just isn't remembered */ }
}
export function kept(key: string): string {
  try { return global.persistentStorageSystem.store.getString("purna." + key) || ""; } catch (e) { return ""; }
}

/** A theme's name, checked; lamps when it isn't one. */
export function themeOf(name: string): Theme {
  const i = THEMES.indexOf(name as Theme);
  return i >= 0 ? THEMES[i] : "lamps";
}
export const keptSide = (): Side => (kept("side") === "R" ? "R" : "L");

/** A whole sitting, because the next one begins where this one went well. */
const ROUNDS = 12;
/** The last few rounds, newest first (Core/Next.ts decides the next one from them). */
export function keptRounds(): SessionBrief[] {
  try {
    const list = JSON.parse(kept("rounds") || "[]") as SessionBrief[];
    return list.filter((b) => b && PRESETS[b.preset] !== undefined && isFinite(b.leftTotal) && isFinite(b.rightTotal)).slice(0, ROUNDS);
  } catch (e) {
    return [];
  }
}
export function keepRound(b: SessionBrief) {
  keep("rounds", JSON.stringify([b].concat(keptRounds()).slice(0, ROUNDS)));
  // Two checks are weeks apart, so the last one's table is kept by itself: by then its round is long gone from the list.
  if (b.check) keep("check", b.check);
}
/** The table for the next check. */
export const nextCheckTable = (): CheckForm => nextForm(kept("check") as CheckForm);
