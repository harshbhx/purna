// Small helpers every language builds its sentences with.
import type { Side } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import type { SessionJson } from "../types";

/** The word for one, or for any other number. */
export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
/** The word for the side someone misses. */
export const side = <T,>(s: Side, left: T, right: T) => (s === "R" ? right : left);
/** How far they turned to the side they miss, in whole degrees. */
export const turnOf = (s: SessionJson, right: boolean) => Math.round(right ? s.head.maxRightDeg : s.head.maxLeftDeg);
