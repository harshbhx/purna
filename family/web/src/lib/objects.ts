// Words for what sits on the table. The task and every measure are the same for each theme; only the look and
// the words change. Lamps are clay oil lamps (diyas), the first choice; daisies lose petals on one side; cups are
// handleless tea cups; apples and biscuits are whole or bitten, as in the Apples Test. Shared by /play and /xr.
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

const gap = (one: string, what: string) => (s: Side | null) => `${one}, ${what} on the ${s === "L" ? "left" : "right"}`;
export const OBJECTS: Record<Theme, ObjectWords> = {
  lamps: { label: "Clay lamps", one: "lamp", many: "lamps", verb: "light", done: "Lit lamp", flawed: "broken ones", flawedLabel: gap("Broken lamp", "gap") },
  flowers: { label: "Daisies", one: "daisy", many: "daisies", verb: "open", done: "Open daisy", flawed: "ones with petals missing", flawedLabel: gap("Daisy with petals missing", "gap") },
  cups: { label: "Teacups", one: "cup", many: "cups", verb: "fill", done: "Filled cup", flawed: "broken ones", flawedLabel: gap("Broken cup", "gap") },
  apples: { label: "Apples", one: "apple", many: "apples", verb: "pick", done: "Picked apple", flawed: "bitten ones", flawedLabel: gap("Bitten apple", "bite") },
  biscuits: { label: "Biscuits", one: "biscuit", many: "biscuits", verb: "ice", done: "Iced biscuit", flawed: "bitten ones", flawedLabel: gap("Bitten biscuit", "bite") },
};

export const sideWord = (s: Side) => (s === "R" ? "right" : "left");
