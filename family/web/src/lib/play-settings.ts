// What a therapist (or the family) can change about a round on /play. The usual settings suit a first round, so nobody
// has to open them. They stay on this device, except Feel neglect, which is something to try once, not a way to practise.
import { briefOf, suggestNext } from "../../../../Assets/Scripts/Core/Next";
import { PRESETS, type BellVolume, type CueMode, type HandChoice, type Preset, type Side, type Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";
import type { FeelLevel } from "./feel-neglect";
import type { SessionJson } from "./types";

export type Level = "auto" | Preset;
export interface PlaySettings {
  level: Level; side: Side; theme: Theme;
  /** The real table, or a flat drawing from above. */
  view: "table" | "drawing";
  /** Learn the rule on two lamps first. Turns itself off once done. */
  practice: boolean;
  bisect: boolean; dwell: boolean; large: boolean;
  cueMode: CueMode; adaptive: boolean; alertTone: boolean; bellVolume: BellVolume;
  hand: HandChoice; simple: boolean; neglect: FeelLevel;
}

export const USUAL: PlaySettings = {
  level: "auto", side: "L", theme: "lamps", view: "table", practice: true, bisect: false, dwell: false, large: false,
  cueMode: "both", adaptive: true, alertTone: false, bellVolume: "normal", hand: "either", simple: false, neglect: "off",
};
const CHOICES: { [K in keyof PlaySettings]: readonly PlaySettings[K][] } = {
  level: ["auto", "easy", "standard", "hard", "dense"], side: ["L", "R"], theme: ["lamps", "cups", "apples"], view: ["table", "drawing"],
  practice: [true, false], bisect: [true, false], dwell: [true, false], large: [true, false], cueMode: ["both", "sound", "light"],
  adaptive: [true, false], alertTone: [true, false], bellVolume: ["soft", "normal", "loud"], hand: ["L", "R", "either"], simple: [true, false],
  neglect: ["off"],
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

/**
 * The level and the wait before a hint for the next round. Automatic starts at Easy, then follows the same rules as the
 * glasses (Core/Next): two clean rounds go a step up, a hard one a step down, and dizziness goes back to Easy.
 */
export function nextRound(level: Level, played: SessionJson[]): { preset: Preset; hintDelayS: number } {
  if (level !== "auto") return { preset: level, hintDelayS: 6 };
  if (!played.length) return { preset: "easy", hintDelayS: 6 };
  const n = suggestNext(played.map(briefOf));
  return { preset: n.preset, hintDelayS: n.hintDelayS };
}

/** Whether the next automatic round has more or fewer to find than the one just played. */
export function stepAfter(level: Level, played: SessionJson[]): "more" | "fewer" | null {
  if (level !== "auto" || !played.length) return null;
  const d = PRESETS[nextRound(level, played).preset].near - PRESETS[played[0].settings.preset].near;
  return d > 0 ? "more" : d < 0 ? "fewer" : null;
}
