// The narration, scene by scene: one source for the voice (scripts/voice.py), the captions and each scene's length.
import data from "./script.json";

export type SceneId =
  | "hook" | "title" | "problem" | "paper" | "lift" | "task" | "hint" | "turn" | "replay" | "report"
  | "glasses" | "family" | "plan" | "asked" | "changed" | "thanks" | "bench" | "built" | "try" | "close";

/** How a scene arrives (and how the scene before it leaves): one family of moves, all from Purna's world.
 *  seam: two halves part from a lamp-light seam · sweep: light arrives right side first · iris: a flame opens
 *  the frame · lift: the page tilts away like the paper test lying down · cut: a hard cut. */
export type Into = "cut" | "seam" | "sweep" | "iris" | "lift";

export interface SceneScript {
  id: SceneId;
  /** Narration, one caption per entry. */
  vo: string[];
  /** Seconds the pictures need even with no narration. */
  min: number;
  into: Into;
}

export const SCRIPT = data.scenes as SceneScript[];
export const byId = (id: SceneId) => SCRIPT.find((s) => s.id === id)!;
