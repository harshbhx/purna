// Words for what sits on the table. The task and every measure are the same for each theme; only the look and
// the words change. Lamps are clay oil lamps (diyas); cups are handleless tea cups; apples are whole or bitten, as in the
// Apples Test. Shared by the settings on /play and by /xr.
import type { Side, Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";

export interface ObjectWords {
  /** Picker label. */
  label: string;
  one: string;
  many: string;
  /** What a pinch does to a whole one. */
  verb: string;
  /** What a whole one is called once pinched. */
  done: string;
  /** The flawed kind, plural ("broken ones"). */
  flawed: string;
  /** Name of one flawed item with its gap side, for screen readers. */
  flawedLabel: (side: Side | null) => string;
}

export const OBJECTS: Record<Theme, ObjectWords> = {
  lamps: { label: "Lamps", one: "lamp", many: "lamps", verb: "light", done: "Lit lamp", flawed: "broken ones", flawedLabel: (s) => `Broken lamp, gap on the ${s === "L" ? "left" : "right"}` },
  cups: { label: "Cups", one: "cup", many: "cups", verb: "fill", done: "Filled cup", flawed: "broken ones", flawedLabel: (s) => `Broken cup, gap on the ${s === "L" ? "left" : "right"}` },
  apples: { label: "Apples", one: "apple", many: "apples", verb: "pick", done: "Picked apple", flawed: "bitten ones", flawedLabel: (s) => `Bitten apple, bite on the ${s === "L" ? "left" : "right"}` },
};

export const sideWord = (s: Side) => (s === "R" ? "right" : "left");
