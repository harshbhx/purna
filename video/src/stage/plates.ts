// Where everything is on each plate: written by scripts/plates.py (the pictures themselves go to public/plates/).
import type { PlateMeta } from "./gl";
import desk from "./meta/desk.json";
import hero from "./meta/hero.json";
import macro from "./meta/macro.json";
import pair from "./meta/pair.json";
import paper from "./meta/paper.json";

export type PlateId = "hero" | "paper" | "macro" | "pair" | "desk";
export const PLATES = { hero, paper, macro, pair, desk } as unknown as Record<PlateId, PlateMeta>;
