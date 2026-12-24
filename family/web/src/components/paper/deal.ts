// Deals a sheet of paper: which things stand on it, and where. The dealing is the engine's own (Core/Layout.ts, the same as
// for a round on the screen), on a field the size of a sheet: half of the whole ones on each side, half of the broken ones on
// each side, their gaps as often on the left as on the right, nothing too close to anything else, and nothing on the middle.
import { generateLayout } from "../../../../../Assets/Scripts/Core/Layout";
import { PRESETS, THEMES, type Field, type Item, type Side, type Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";

/** Three steps. `each`: whole ones on the sheet, and as many broken ones: the same as on Easy, Standard and Dense on a screen.
 *  `size`: how big a thing is, and `apart`: the least there is from the middle of one to the middle of the next, in centimetres. */
export const STEPS = [
  { name: "Few and big", each: PRESETS.easy.near, size: 2.8, apart: 3.7 },
  { name: "In between", each: PRESETS.standard.near, size: 2.3, apart: 3 },
  { name: "Many and small", each: PRESETS.dense.near, size: 1.7, apart: 2.2 },
] as const;
export type Step = 1 | 2 | 3;

/** What the things stand on, in centimetres. It fits on A4 and on Letter, so a sheet's number gives the same sheet on both. */
export const FIELD = { width: 24.5, depth: 15 };
/** The least a thing keeps from the middle line, so that each one plainly belongs to a side. */
export const CLEAR = 0.3;
const fieldFor = (size: number): Field => ({ space: "near", centerX: 0, centerY: 0, centerZ: 0, width: FIELD.width, depth: FIELD.depth, upright: false, marginCm: size / 2, bandCm: size / 2 + CLEAR });

/** The numbers a sheet can have. */
export const FIRST = 1000, LAST = 9999;
const dealt = new Map<string, Item[]>();
/** Everything on one sheet, in centimetres from its middle. The same step and number always give the same places. */
export function deal(step: Step, number: number): Item[] {
  const key = `${step} ${number}`, had = dealt.get(key);
  if (had) return had;
  const { each, size, apart } = STEPS[step - 1], items = generateLayout(fieldFor(size), each, each, number, size, apart);
  dealt.set(key, items);
  return items;
}
export const count = (items: Item[], side: Side, kind: Item["kind"], chip?: Side) => items.filter((i) => i.side === side && i.kind === kind && (!chip || i.chip === chip)).length;

/** What a sheet is, in the number at its foot: "D2-4827" is daisies, step 2, the 4827th. */
export interface SheetId { thing: Theme; step: Step; number: number }
const LETTER: Record<Theme, string> = { flowers: "D", cups: "C", apples: "A", biscuits: "B", lamps: "L" };
export const nameOf = (s: SheetId) => `${LETTER[s.thing]}${s.step}-${s.number}`;
export function readName(text: string): SheetId | null {
  const m = /^\s*([a-z])\s*([123])\s*-?\s*(\d{4})\s*$/i.exec(text), thing = m && THEMES.find((t) => LETTER[t] === m[1].toUpperCase());
  return m && thing && Number(m[3]) >= FIRST ? { thing, step: Number(m[2]) as Step, number: Number(m[3]) } : null;
}
/** `many` sheets in a row, all different. */
export const pile = (s: SheetId, many: number): SheetId[] => Array.from({ length: many }, (_, i) => ({ ...s, number: FIRST + ((s.number - FIRST + i) % (LAST - FIRST + 1)) }));
/** Another number, far enough from `now` that a whole pile is new. */
export const another = (now: number, chance = Math.random): number => { const all = LAST - FIRST + 1, far = 10; return FIRST + ((now - FIRST + far + Math.floor(chance() * (all - far * 2 + 1))) % all); };
