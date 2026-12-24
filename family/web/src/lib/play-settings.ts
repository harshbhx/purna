// What a therapist (or the family) can change about a round on /play. The usual settings suit a first round, so nobody
// has to open them. They stay on this device, except Feel neglect, which is something to try once, not a way to practise.
import { briefOf, suggestNext, UNWELL_MS, type SessionBrief } from "../../../../Assets/Scripts/Core/Next";
import { PRESETS, THEMES, type BellVolume, type CueMode, type HandChoice, type Preset, type Side, type Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";
import type { FeelLevel } from "./feel-neglect";
import { dizzySince, FOLLOWS, plannedFollow, type Follow } from "./follow";
import { patientSide } from "./session";
import type { Plan, SessionCard, SessionJson } from "./types";

export type Level = "auto" | Preset;
export interface PlaySettings {
  level: Level; side: Side; theme: Theme;
  /** The real table, or a flat drawing from above. */
  view: "table" | "drawing";
  /** Learn the rule on three lamps first. Turns itself off once done. */
  practice: boolean;
  bisect: boolean; dwell: boolean; large: boolean;
  /** Start a sitting with things to follow (lib/follow): off, or the side that's missed, said when it was switched on. */
  follow: Follow;
  cueMode: CueMode; adaptive: boolean; alertTone: boolean; bellVolume: BellVolume;
  hand: HandChoice; simple: boolean; neglect: FeelLevel;
  /** Read the words of a round aloud. */
  aloud: boolean;
}

export const USUAL: PlaySettings = {
  level: "auto", side: "L", theme: "lamps", view: "table", practice: true, bisect: false, dwell: false, large: false,
  follow: "off", cueMode: "both", adaptive: true, alertTone: false, bellVolume: "normal", hand: "either", simple: false, neglect: "off", aloud: true,
};
const CHOICES: { [K in keyof PlaySettings]: readonly PlaySettings[K][] } = {
  level: ["auto", "easy", "standard", "hard", "dense"], side: ["L", "R"], theme: THEMES, view: ["table", "drawing"],
  practice: [true, false], bisect: [true, false], dwell: [true, false], large: [true, false], follow: FOLLOWS, cueMode: ["both", "sound", "light"],
  adaptive: [true, false], alertTone: [true, false], bellVolume: ["soft", "normal", "loud"], hand: ["L", "R", "either"], simple: [true, false],
  neglect: ["off"], aloud: [true, false],
};
const KEY = "purna.settings";

export function readSettings(): PlaySettings {
  const out: PlaySettings = { ...USUAL };
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || "{}") as Partial<PlaySettings>;
    const take = <K extends keyof PlaySettings>(k: K) => { const v = kept[k] as PlaySettings[K]; if (CHOICES[k].includes(v)) out[k] = v; };
    (Object.keys(USUAL) as (keyof PlaySettings)[]).forEach(take);
  } catch { /* private mode, or something else wrote there */ }
  return out;
}
export function keepSettings(s: PlaySettings): void {
  try { localStorage.setItem(KEY, JSON.stringify({ ...s, neglect: undefined })); } catch { /* fine */ }
}

/** The side their rounds were for, on a device where nobody has set anything yet: a second phone, an app on the home screen, a browser that
 *  was cleared. The level goes on from their page, and so does this: left, where every device starts, may be the side they notice. Null
 *  where it's been said here, and where there's no round to go by. */
export function sideOfTheirs(saved: SessionCard[] | undefined): Side | null {
  try { return localStorage.getItem(KEY) === null && saved?.length ? patientSide(saved) : null; } catch { return null; }
}

/** This device's settings for a round, with the therapist's choices for it on top. */
export function withPlan(s: PlaySettings, p: Plan | null): PlaySettings {
  if (!p) return s;
  if (p.check) return { ...s, side: p.side ?? "L", simple: p.feedback === "simple" };
  const follow = plannedFollow(p, s.follow);
  return { ...s, level: p.preset, side: p.side ?? "L", follow, cueMode: p.cueMode ?? "both", adaptive: p.adaptiveDelay !== false, bellVolume: p.bellVolume ?? "normal", simple: p.feedback === "simple" };
}

/** What a check fixes about a round, whatever this device is set to (Core/PurnaTypes, withDefaults). The rule is shown again
 *  each time, so everyone starts from the same place. */
export const forCheck = (s: PlaySettings): PlaySettings => ({ ...s, theme: "lamps", practice: true, bisect: false, follow: "off", adaptive: false, alertTone: false, neglect: "off" });

/** The last few rounds, newest first: the ones played in this tab and the ones on the family's page. */
export function recent(played: SessionJson[], saved: SessionCard[]): SessionBrief[] {
  const here = new Set(played.map((s) => s.sessionId));
  const all = played.map((s) => ({ at: s.startedAt, brief: briefOf(s) }));
  for (const c of saved) {
    if (!here.has(c.id)) all.push({ at: c.startedAt, brief: { preset: c.preset as Preset, hintDelayS: c.hintDelayS ?? 6, leftHits: c.leftHits, leftTotal: c.leftTotal, rightHits: c.rightHits, rightTotal: c.rightTotal, hints: c.hints, side: c.side, comfort: c.comfort ?? undefined, ...(c.check ? { check: c.check } : {}) } });
  }
  // A check doesn't move the level (Core/Next), but how the last one felt still counts.
  return all.sort((a, b) => b.at.localeCompare(a.at)).map((x) => x.brief).filter((b, i) => i === 0 || !b.check).slice(0, 4);
}

/**
 * The level and the wait before a hint for the next round. Automatic starts at Easy, then follows the same rules as the
 * glasses (Core/Next): two clean rounds go a step up, a hard one a step down, and dizziness goes back to Easy. With a
 * family page on this device it goes on from the rounds saved there, so nobody starts over each day.
 */
export function nextRound(level: Level, played: SessionJson[], saved: SessionCard[] = []): { preset: Preset; hintDelayS: number } {
  const last = recent(played, saved);
  // After "Dizzy" it's an easy one, also when the warm-up felt so, and whatever level was picked here.
  if (last[0]?.comfort === "dizzy" || dizzySince(new Date(Date.now() - UNWELL_MS).toISOString())) return { preset: "easy", hintDelayS: 6 };
  if (level !== "auto") return { preset: level, hintDelayS: 6 };
  if (last.every((b) => b.check)) return { preset: "easy", hintDelayS: 6 };
  const n = suggestNext(last);
  return { preset: n.preset, hintDelayS: n.hintDelayS };
}

/** Whether the next automatic round has more or fewer to find than the one just played. */
export function stepAfter(level: Level, played: SessionJson[], saved: SessionCard[] = []): "more" | "fewer" | null {
  if (level !== "auto" || !played.length || played[0].settings.check) return null;
  const d = PRESETS[nextRound(level, played, saved).preset].near - PRESETS[played[0].settings.preset].near;
  return d > 0 ? "more" : d < 0 ? "fewer" : null;
}
