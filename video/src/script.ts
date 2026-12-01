// The narration, scene by scene: one source for the voice (scripts/voice.py), the captions and each scene's length.
import data from "./script.json";

export type SceneId =
  | "hook" | "title" | "problem" | "paper" | "lift" | "task" | "hint" | "replay" | "report"
  | "glasses" | "family" | "plan" | "asked" | "changed" | "bench" | "built" | "try" | "close";

export interface SceneScript {
  id: SceneId;
  /** Narration, one caption per entry. */
  vo: string[];
  /** Seconds the pictures need even with no narration. */
  min: number;
}

export const SCRIPT = data.scenes as SceneScript[];
export const byId = (id: SceneId) => SCRIPT.find((s) => s.id === id)!;
