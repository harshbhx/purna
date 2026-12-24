// Turns one task's pinch log into the measures on the report (docs/03-ARCHITECTURE.md §5).
// Egocentric = which half of the table; object-centred = which side of each thing's gap.

import { EndedBy, Field, Hand, Item, clamp, round1, round3, usableX } from "./PurnaTypes";
import { Pt, bestR, countCrossings, meanStep } from "./PathMetrics";

export type PinchResult = "lit" | "chipped" | "revisit";

export interface PinchEvent {
  t: number; // seconds since the task started
  id: number;
  r: PinchResult;
  yaw: number;
  /** A chipped item pinched right after, and next to, a lit one: maybe a slip of the hand, not an attention error. */
  slip?: boolean;
  /** The hand that pinched, when the glasses could tell (older builds and the browser leave it out). */
  hand?: Hand;
  /** On a lit event: the find came after a hint in its stuck spell (left out when the person found it on their own). */
  cued?: boolean;
}

export interface ItemJson {
  id: number;
  x: number;
  u: number;
  kind: "whole" | "chipped";
  chip: "L" | "R" | null;
  side: "L" | "R";
}

export interface FieldResult {
  endedBy: EndedBy;
  items: ItemJson[];
  events: PinchEvent[];
  leftHits: number;
  leftTotal: number;
  rightHits: number;
  rightTotal: number;
  fpChipLeft: number;
  fpChipRight: number;
  /** Touches on ones already found. Rounds from before 24 Dec 2026 counted a second press on a broken one too: read `wentBack`. */
  revisits: number;
  egoAsym: number;
  alloAsym: number;
  coc: number | null;
  bestR: number | null;
  crossings: number;
  meanStepCm: number | null;
  timeByColumnS: (number | null)[];
  /** Chipped items pinched within SLIP_S seconds of, and SLIP_CM of, the item lit just before. */
  possibleSlips?: number;
  /** Pinches by each hand, when any pinch recorded its hand. */
  hands?: { left: number; right: number };
  /** Whole items found after a hint, by side (the rest were found with no hint). Absent in older sessions. */
  cuedFinds?: { left: number; right: number };
}

/** A chipped pinch this soon after a lit one, this close to it, is flagged as a possible slip. */
export const SLIP_S = 1;
export const SLIP_CM = 12; // neighbours: items sit at least 7-8 cm apart, so 12 cm is the next one over

export interface HeadStats {
  maxLeftDeg: number;
  maxRightDeg: number;
  pctTimeLeft: number;
  /** Share of table-task time the head pointed at each strip of the table, left edge first (ATTENTION_BINS strips). */
  attention?: number[];
}

/** The attention map splits the table into this many strips, 5 cm each on the 70 cm table. */
export const ATTENTION_BINS = 14;

/** Degrees of yaw that count as "turned left" for pctTimeLeft. */
export const LEFT_TURN_DEG = 5;

function byId(items: Item[]): { [id: number]: Item } {
  const m: { [id: number]: Item } = {};
  for (const it of items) m[it.id] = it;
  return m;
}

/**
 * Where the search started: the normalised x of the first thing lit, -1 (left edge) .. +1 (right edge), or null
 * if nothing was lit. In cancellation tests the starting point is among the most sensitive signs of neglect:
 * typical searchers usually start on the left, people with left neglect on the right, sometimes even with no
 * omissions (Azouvi et al., 2002). Computed from the session's own events, so older sessions have it too.
 */
export function searchStart(field: Field, items: { id: number; x: number }[], events: { id: number; r: string }[]): number | null {
  const first = events.find((e) => e.r === "lit");
  if (!first) return null;
  const it = items.find((i) => i.id === first.id);
  if (!it) return null;
  const ux = usableX(field);
  return round3((2 * (it.x - ux.min)) / (ux.max - ux.min) - 1);
}

/** The third of the table a normalised x falls in. */
export function thirdOf(x: number): "left" | "middle" | "right" {
  return x < -1 / 3 ? "left" : x > 1 / 3 ? "right" : "middle";
}

/** Centre of Cancellation: mean normalised x of lit whole ones, -1 (left edge) .. +1 (right edge). */
export function centreOfCancellation(field: Field, xs: number[]): number | null {
  if (xs.length === 0) return null;
  const ux = usableX(field);
  let s = 0;
  for (const x of xs) s += (2 * (x - ux.min)) / (ux.max - ux.min) - 1;
  return s / xs.length;
}

/**
 * Absolute Centre of Cancellation: how far the finds sat from the middle, whichever way, 0 .. 1. Read with the
 * signed CoC: a large absolute value with a CoC toward the neglected side is the expected bias; a large one the
 * other way may be overcompensation (Hamers, Strauch, Naber & Ten Brink, 2026, J Neuropsychol, doi:10.1111/jnp.70087:
 * direction-independent scores catch it). Derived from `coc`, so every session has it, older ones too.
 */
export function absoluteCoc(coc: number | null): number | null {
  return coc === null ? null : round3(Math.abs(coc));
}

/** What `brokenAgain` and `wentBack` read of a round. Not every record has all of it. */
interface Pressed { items?: { id: number; kind: string }[]; events?: { id: number; r: string }[] }

/**
 * Presses on a broken one that had been pressed before. It never lights, so whoever takes it for whole may try again: that's close
 * to the opposite of going back to one that was found, and it's told apart from it.
 */
export function brokenAgain(n: Pressed): number {
  const broken: { [id: number]: boolean } = {};
  for (const it of n.items || []) if (it.kind === "chipped") broken[it.id] = true;
  return (n.events || []).filter((e) => e.r === "revisit" && broken[e.id]).length;
}

/** Touches on ones already found, in older rounds too: those counted both kinds in `revisits`. */
export function wentBack(n: Pressed & { revisits: number }): number {
  const both = (n.events || []).filter((e) => e.r === "revisit").length;
  return n.revisits - (n.revisits === both ? brokenAgain(n) : 0);
}

export function fieldResult(field: Field, items: Item[], events: PinchEvent[], endedBy: EndedBy): FieldResult {
  const map = byId(items);
  const lit: Item[] = [];
  const litTimes: number[] = [];
  let cuedL = 0;
  let cuedR = 0;
  const chippedSeen: { [id: number]: boolean } = {};
  let fpL = 0;
  let fpR = 0;
  let revisits = 0;
  for (const e of events) {
    const it = map[e.id];
    if (!it) continue;
    if (e.r === "lit" && it.kind === "whole") {
      lit.push(it);
      litTimes.push(e.t);
      if (e.cued === true) {
        if (it.side === "L") cuedL++;
        else cuedR++;
      }
    } else if (e.r === "chipped" && it.kind === "chipped" && !chippedSeen[it.id]) {
      chippedSeen[it.id] = true;
      if (it.chip === "L") fpL++;
      else if (it.chip === "R") fpR++;
    } else if (e.r === "revisit" && it.kind === "whole") {
      revisits++;
    }
  }
  let leftTotal = 0;
  let rightTotal = 0;
  for (const it of items) {
    if (it.kind !== "whole") continue;
    if (it.side === "L") leftTotal++;
    else rightTotal++;
  }
  let leftHits = 0;
  let rightHits = 0;
  for (const it of lit) {
    if (it.side === "L") leftHits++;
    else rightHits++;
  }
  const hits = leftHits + rightHits;
  const path: Pt[] = lit.map((it) => ({ x: it.x, u: it.u }));
  const coc = centreOfCancellation(
    field,
    lit.map((it) => it.x),
  );
  const br = bestR(path);
  const step = meanStep(path);

  // Mean time to find, by thirds of the usable width.
  const ux = usableX(field);
  const third = (ux.max - ux.min) / 3;
  const sums = [0, 0, 0];
  const counts = [0, 0, 0];
  let prev = 0;
  for (let i = 0; i < lit.length; i++) {
    const col = lit[i].x < ux.min + third ? 0 : lit[i].x < ux.min + 2 * third ? 1 : 2;
    sums[col] += litTimes[i] - prev;
    counts[col]++;
    prev = litTimes[i];
  }

  const out: FieldResult = {
    endedBy,
    items: items.map((it) => ({ id: it.id, x: round1(it.x), u: round1(it.u), kind: it.kind, chip: it.chip, side: it.side })),
    events: events.map((e) => {
      const o: PinchEvent = { t: Math.round(e.t * 100) / 100, id: e.id, r: e.r, yaw: round1(e.yaw) };
      if (e.slip) o.slip = true;
      if (e.hand === "L" || e.hand === "R") o.hand = e.hand;
      if (e.cued === true) o.cued = true;
      return o;
    }),
    leftHits,
    leftTotal,
    rightHits,
    rightTotal,
    fpChipLeft: fpL,
    fpChipRight: fpR,
    revisits,
    egoAsym: hits === 0 ? 0 : round3((rightHits - leftHits) / hits),
    alloAsym: fpL - fpR,
    coc: coc === null ? null : round3(coc),
    bestR: br === null ? null : round3(br),
    crossings: countCrossings(path),
    meanStepCm: step === null ? null : round1(step),
    timeByColumnS: [0, 1, 2].map((c) => (counts[c] === 0 ? null : round1(sums[c] / counts[c]))),
    possibleSlips: events.filter((e) => e.slip === true).length,
    cuedFinds: { left: cuedL, right: cuedR },
  };
  const leftHand = events.filter((e) => e.hand === "L").length;
  const rightHand = events.filter((e) => e.hand === "R").length;
  if (leftHand + rightHand > 0) out.hands = { left: leftHand, right: rightHand };
  return out;
}

export function headStats(samples: { t: number; yaw: number }[]): HeadStats {
  if (samples.length === 0) return { maxLeftDeg: 0, maxRightDeg: 0, pctTimeLeft: 0 };
  let maxL = 0;
  let maxR = 0;
  let left = 0;
  for (const s of samples) {
    if (s.yaw > maxL) maxL = s.yaw;
    if (-s.yaw > maxR) maxR = -s.yaw;
    if (s.yaw > LEFT_TURN_DEG) left++;
  }
  return { maxLeftDeg: round1(maxL), maxRightDeg: round1(maxR), pctTimeLeft: round3(left / samples.length) };
}

/**
 * Where the head pointed during the table task, as a share of time per strip of the table.
 * The head sits at the origin and the table's centre line is `field.centerZ` cm ahead, so a yaw of
 * θ (positive = left) points at x = centerZ · tan(θ) on that line (centerZ is negative). Points past
 * the edges count for the edge strip, also those from a head turned further than sideways, toward somebody
 * beside them: tan(θ) starts again from the other side there. Samples are evenly spaced (YAW_SAMPLE_S), so a count is time.
 */
export function attentionMap(samples: { yaw: number }[], field: Field, bins: number = ATTENTION_BINS): number[] {
  const out: number[] = [];
  for (let i = 0; i < bins; i++) out.push(0);
  if (samples.length === 0) return out;
  const half = field.width / 2;
  const dist = Math.abs(field.centerZ);
  for (const s of samples) {
    const x = field.centerX - dist * Math.tan((clamp(s.yaw, -89, 89) * Math.PI) / 180);
    let b = Math.floor(((x + half - field.centerX) / field.width) * bins);
    if (b < 0) b = 0;
    if (b > bins - 1) b = bins - 1;
    out[b]++;
  }
  return out.map((c) => round3(c / samples.length));
}
