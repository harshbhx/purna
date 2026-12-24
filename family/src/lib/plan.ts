// What a therapist can choose for the next round, and nothing else. The server takes it (src/api.ts), and so does a page
// that's kept on one device (web/src/lib/on-device.ts).
import { HttpError } from "./http";

const PRESETS = ["easy", "standard", "hard", "dense", "challenge"] as const;
const DELAYS = [4, 6, 10];
export const CUES = ["both", "sound", "light"] as const;
export const BELLS = ["soft", "normal", "loud"] as const;
const FEEDBACK = ["replay", "simple"];
const one = (list: readonly string[], v: unknown) => typeof v === "string" && list.indexOf(v) >= 0;

export interface Choice {
  preset: (typeof PRESETS)[number]; hintDelayS: number; side: "L" | "R"; cueMode: (typeof CUES)[number]; adaptiveDelay: boolean;
  bellVolume: (typeof BELLS)[number]; feedback: "replay" | "simple"; check: boolean;
  /** Start with things to follow, toward `side`. Missing: the plan doesn't say. */
  follow?: boolean;
}

export function cleanPlan(given: Record<string, unknown>): Choice {
  if (given.check !== undefined && typeof given.check !== "boolean") throw new HttpError(400, "bad_check", "check must be true or false.");
  // A check is the same for everyone (Core/Check.ts): only the side is theirs to choose.
  const check = given.check === true, v: Record<string, unknown> = check ? { preset: "dense", hintDelayS: 6, side: given.side, feedback: given.feedback } : given;
  if (!one(PRESETS, v.preset)) throw new HttpError(400, "bad_preset", "preset must be easy, standard, hard, dense or challenge.");
  if (typeof v.hintDelayS !== "number" || DELAYS.indexOf(v.hintDelayS) < 0) throw new HttpError(400, "bad_delay", "hintDelayS must be 4, 6 or 10.");
  if (v.side !== undefined && v.side !== "L" && v.side !== "R") throw new HttpError(400, "bad_side", "side must be L or R.");
  if (v.cueMode !== undefined && !one(CUES, v.cueMode)) throw new HttpError(400, "bad_cue", "cueMode must be both, sound or light.");
  if (v.adaptiveDelay !== undefined && typeof v.adaptiveDelay !== "boolean") throw new HttpError(400, "bad_adaptive", "adaptiveDelay must be true or false.");
  if (v.bellVolume !== undefined && !one(BELLS, v.bellVolume)) throw new HttpError(400, "bad_volume", "bellVolume must be soft, normal or loud.");
  if (v.feedback !== undefined && !one(FEEDBACK, v.feedback)) throw new HttpError(400, "bad_feedback", "feedback must be replay or simple.");
  if (v.follow !== undefined && typeof v.follow !== "boolean") throw new HttpError(400, "bad_follow", "follow must be true or false.");
  // It goes toward the missed side, and the other way may do harm: so that side has to be named, never assumed.
  if (v.follow === true && v.side === undefined) throw new HttpError(400, "bad_follow", "follow needs a side.");
  return {
    ...(typeof v.follow === "boolean" ? { follow: v.follow } : {}),
    preset: v.preset as Choice["preset"], hintDelayS: v.hintDelayS, side: v.side === "R" ? "R" : "L", cueMode: (v.cueMode as Choice["cueMode"] | undefined) ?? "both", adaptiveDelay: v.adaptiveDelay !== false,
    bellVolume: (v.bellVolume as Choice["bellVolume"] | undefined) ?? "normal", feedback: v.feedback === "simple" ? "simple" : "replay", check,
  };
}
