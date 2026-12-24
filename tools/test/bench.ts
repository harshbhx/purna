// Patient bench: scripted players drive the real engine (simulated, not clinical).
// leftHemianopia is a field cut without neglect, as described in the literature: the person knows the left is
// missing, so they search it with extra head turns and find everything, more slowly on the left, and halve
// lines toward the blind side (the hemianopic line bisection error), the opposite of neglect.
// Used by bench.test.ts to prove the report's measures separate different search styles.

import { BISECT_GRACE_S } from "../../Assets/Scripts/Core/Bisect";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { Cue, Item, NEAR_FIELD, Settings, yawFromForward } from "../../Assets/Scripts/Core/PurnaTypes";
import { SessionJson } from "../../Assets/Scripts/Core/Report";
import { rng, shuffled } from "../../Assets/Scripts/Core/Rng";

export type Player = "healthy" | "leftNeglect" | "objectNeglect" | "rightNeglect" | "leftHemianopia";

const DT = 0.1; // simulation step, seconds
const FIND_EVERY = 1.0; // a find takes about a second
const NEGLECT_EDGE = -12; // a left-neglect player doesn't attend left of this...
const CUED_REACH = -22; // ...unless just cued, and even then not past this
export const HEMI_LEFT_FIND = 1.8; // a hemianopia player takes longer per find on the blind (left) side...
export const HEMI_OVERSHOOT = 10; // ...and turns the head this many degrees further left to bring it into the seeing field

function yawTo(it: { x: number; u: number }): number {
  return yawFromForward(it.x, NEAR_FIELD.centerZ + it.u);
}

/** Healthy reading order: rows of 10 cm from far to near, left to right in each row. */
function sweepOrder(items: Item[]): Item[] {
  return items.slice().sort((a, b) => {
    const ra = Math.floor((a.u + 30) / 10);
    const rb = Math.floor((b.u + 30) / 10);
    return ra !== rb ? ra - rb : a.x - b.x;
  });
}

export function runPlayer(player: Player, seed: number, settings?: Partial<Settings>): SessionJson {
  // A right-neglect player is the left-neglect player mirrored, on a session set up for the right side.
  const right = player === "rightNeglect";
  const neglect = player === "leftNeglect" || right;
  const hemi = player === "leftHemianopia";
  const m = right ? -1 : 1; // mirror x: a right-neglect player ignores the right of +12 cm
  const e = new PurnaEngine({ seed, ...(right ? { side: "R" as const } : {}), ...settings });
  const r = rng(seed * 31 + 7);
  e.start(0);
  let t0 = 0;
  // Line halving (if on): a typical searcher marks close to the middle; a neglect searcher marks away from
  // the neglected side by 10-25% of half the line (an object-neglect searcher by a little). One line every 3 s.
  if (e.phase === "bisect") {
    const lines = e.bisectLines();
    lines.forEach((l, i) => {
      const half = (l.x1 - l.x0) / 2;
      const shift = neglect
        ? m * (0.1 + 0.15 * r())
        : hemi
          ? -(0.05 + 0.1 * r()) // toward the blind side
          : player === "objectNeglect" ? 0.03 + 0.04 * r() : (r() - 0.5) * 0.08;
      t0 += 3;
      e.tick(t0, 0);
      e.mark(t0, i, (l.x0 + l.x1) / 2 + shift * half);
    });
    t0 += BISECT_GRACE_S + DT;
    e.tick(t0, 0);
  }
  // Warm-up (if on): catch every flicker about half a second after it starts (an item can flicker more than once).
  if (e.phase === "drift") {
    const flickerStart = new Map<number, number>();
    const caught = new Set<string>();
    for (; e.phase === "drift" && t0 < 120; t0 += DT) {
      const f = e.tick(t0, 0);
      for (const d of f.drift ?? []) {
        if (!d.flicker) {
          flickerStart.delete(d.id);
          continue;
        }
        if (!flickerStart.has(d.id)) flickerStart.set(d.id, t0);
        const start = flickerStart.get(d.id)!;
        const key = d.id + "@" + start.toFixed(1);
        if (!caught.has(key) && t0 - start >= 0.5) {
          caught.add(key);
          e.pinch(t0, d.id, 0);
        }
      }
    }
  }
  const items = e.items("near");
  const wholes = items.filter((i) => i.kind === "whole");
  const chippedLeftGap = items.filter((i) => i.kind === "chipped" && i.chip === "L");

  let queue: Item[];
  if (player === "healthy" || hemi) queue = sweepOrder(wholes);
  else if (player === "objectNeglect") queue = sweepOrder(wholes.concat(chippedLeftGap));
  else queue = shuffled(wholes.filter((i) => m * i.x > NEGLECT_EDGE), r);

  let next = t0 + FIND_EVERY;
  let lastHintT = -Infinity;
  let yaw = 0;
  const nearStart = t0;
  let clock = t0;
  for (let t = t0; e.phase === "near" && t < nearStart + 200; t += DT) {
    clock = t;
    const f = e.tick(t, yaw);
    if (f.cue !== "none") lastHintT = t;
    if (e.phase !== "near") break;
    if (t < next) continue;
    let target: Item | undefined;
    if (queue.length > 0) {
      target = queue.shift();
    } else if (neglect && t - lastHintT < 3) {
      // Cueing helps a little: the nearest unlit left diya that's still within reach.
      const lit = e.litIds("near");
      const reachable = wholes
        .filter((i) => m * i.x <= NEGLECT_EDGE && m * i.x > CUED_REACH && lit.indexOf(i.id) < 0)
        .sort((a, b) => m * b.x - m * a.x);
      target = reachable[0];
    }
    if (target) {
      // Yaw is positive to the left, so mirroring x mirrors yaw too.
      yaw = neglect && t - lastHintT >= 3 ? m * Math.min(m * yawTo(target), 8) : yawTo(target);
      if (hemi && target.x < 0) yaw += HEMI_OVERSHOOT;
      e.pinch(t, target.id, yaw);
      next = t + (hemi && queue.length > 0 && queue[0].x < 0 ? HEMI_LEFT_FIND : FIND_EVERY);
    } else {
      yaw = neglect ? -5 * m : 0;
    }
  }
  if (e.phase === "near") {
    clock = nearStart + 200;
    e.finish(clock);
  }
  // Far board (if on): everyone lights the board's whole diyas in reading order, one a second.
  if (e.phase === "far") {
    const board = sweepOrder(e.items("far").filter((i) => i.kind === "whole"));
    let t = clock;
    for (const it of board) {
      if (e.phase !== "far") break;
      t += FIND_EVERY;
      e.tick(t, 0);
      e.pinch(t, it.id, 0);
    }
    if (e.phase === "far") e.tick(t + DT, 0); // completion is detected on the next tick
    if (e.phase === "far") e.finish(t + 2 * DT);
  }
  return e.report("2026-12-03T00:00:00.000Z", "s_bench_" + player + "_" + seed);
}

/**
 * How one simulated person plays on one day. The players above search like clockwork, which is what the bench needs to
 * check the arithmetic. The example clinic (family/scripts/make-sample.ts) needs people: the same players, with a pace
 * that varies, a head that wanders while they're stuck, and a reach that can grow from week to week. Still simulated,
 * and still played by the real engine.
 */
export interface Habits {
  /** How far past the middle they look toward the missed side on their own, and just after a hint (cm; the table ends at 31). */
  edge: number;
  cued: number;
  /** Seconds from one find to the next: the quickest and the slowest. */
  pace: [number, number];
  /** Share of the whole ones within reach that they pass over. */
  passed?: number;
  /** Share of the ones broken on the missed side that an object-centred player takes for whole. */
  fooled?: number;
  /** How often they touch one already found, each time they're stuck (0 to 1). */
  repeats?: number;
  /** How often the hand brushes a broken neighbour just after a find (0 to 1): the engine marks those as possible slips. */
  strays?: number;
  /** Line halving: how far the marks lean away from the missed side, as a share of half the line (negative: toward it). */
  lean?: number;
  /** They say they're done after this long with nothing found (s). */
  patience?: number;
}

/**
 * Plays one round the way a person with these habits might. Same arguments, same round. `watch` is told, ten times a second,
 * where the head points (degrees, positive to the left) and whether a hint came just then; it changes nothing.
 */
export function runPerson(player: Player, seed: number, h: Habits, settings?: Partial<Settings>, watch?: (t: number, yaw: number, cue: Cue) => void): SessionJson {
  const right = player === "rightNeglect", hemi = player === "leftHemianopia", neglect = player === "leftNeglect" || right;
  const m = right ? -1 : 1; // mirrors x and yaw for the right side
  const e = new PurnaEngine({ seed, ...(right ? { side: "R" as const } : {}), ...settings });
  const r = rng(seed * 101 + 13), between = (a: number, b: number) => a + (b - a) * r();
  e.start(0);
  // Challenge's drifting lamps are for glasses. In a browser, where these people play, it goes straight to the table.
  if (e.phase === "drift") e.finish(0);
  let t = 0;
  const step = (yaw: number) => { t = Math.round((t + DT) * 10) / 10; const f = e.tick(t, yaw); watch?.(t, yaw, f.cue); return f; };
  if (e.phase === "bisect") {
    e.bisectLines().forEach((l, i) => {
      const until = t + between(2.4, 4.2), half = (l.x1 - l.x0) / 2;
      while (t < until) step(0);
      e.mark(t, i, (l.x0 + l.x1) / 2 + m * ((h.lean ?? 0) + between(-0.05, 0.05)) * half);
    });
    while (e.phase === "bisect") step(0);
  }
  const items = e.items("near"), wholes = items.filter((i) => i.kind === "whole"), done = new Set<number>();
  // Each one has its own luck: a little easier or harder to notice than where it stands would say.
  const luck = new Map(items.map((i) => [i.id, between(-3, 3)])), skip = new Set(wholes.filter(() => r() < (h.passed ?? 0)).map((i) => i.id));
  const fooled = player === "objectNeglect" ? items.filter((i) => i.kind === "chipped" && i.chip === "L" && r() < (h.fooled ?? 1)) : [];
  const targets = wholes.concat(fooled), rows = sweepOrder(targets).map((i) => i.id);
  const away = (i: Item) => -m * i.x + luck.get(i.id)!;  // cm past the middle, toward the missed side
  let here = { x: m * 27, u: between(-8, 12) }, yaw = 0, aim = neglect ? yawTo(here) : 14, lastHint = -Infinity, lastFind = t, next = t + between(1.2, 2.4);
  let brush: { at: number; id: number } | null = null;
  while (e.phase === "near") {
    const f = step(yaw);
    if (brush && t >= brush.at) { e.pinch(t, brush.id, yaw); brush = null; }
    if (f.cue !== "none") { lastHint = t; next = Math.min(next, t + between(0.9, 1.8)); aim = m * between(14, 24); }
    if (e.phase !== "near") break;
    yaw += (aim - yaw) * 0.32 + between(-0.7, 0.7);
    if (t < next) continue;
    const helped = t - lastHint < 3.6, reach = helped ? h.cued : h.edge;
    const open = targets.filter((i) => !done.has(i.id) && !skip.has(i.id) && away(i) < reach);
    if (open.length) {
      const cost = (i: Item) => (helped && neglect ? -away(i) * 0.4 : 0) + Math.hypot(i.x - here.x, (i.u - here.u) * 1.15) + luck.get(i.id)! * 1.6;
      const it = neglect ? open.reduce((a, b) => (cost(b) < cost(a) ? b : a)) : open.reduce((a, b) => (rows.indexOf(b.id) < rows.indexOf(a.id) ? b : a));
      done.add(it.id);
      here = it;
      aim = yawTo(it) + (hemi && it.x < 0 ? HEMI_OVERSHOOT : 0);
      yaw += (aim - yaw) * 0.7;
      e.pinch(t, it.id, yaw);
      if (it.kind === "whole") lastFind = t;
      const beside = r() < (h.strays ?? 0) ? items.find((i) => i.kind === "chipped" && !done.has(i.id) && Math.hypot(i.x - it.x, i.u - it.u) < 11) : undefined;
      if (beside) { done.add(beside.id); brush = { at: t + 0.7, id: beside.id }; }
      const then = rows.map((id) => targets.find((i) => i.id === id)!).find((i) => !done.has(i.id));
      next = t + between(h.pace[0], h.pace[1]) * (hemi && then && then.x < 0 ? HEMI_LEFT_FIND : 1);
      continue;
    }
    // Stuck: the head wanders over the part they attend to, and a hand may go back to one already found.
    if (t - lastFind > (h.patience ?? 26)) { e.finish(t); break; }
    aim = yawTo({ x: -m * between(-30, Math.max(-6, h.edge)), u: between(-12, 12) });
    const lit = e.litIds("near");
    if (lit.length && r() < (h.repeats ?? 0)) {
      const id = lit[Math.floor(r() * lit.length)];
      aim = yawTo(items.find((i) => i.id === id)!);
      e.pinch(t, id, aim);
    }
    next = t + between(1.1, 2.2);
  }
  return e.report("2026-12-03T00:00:00.000Z", `s_bench_${player}_${seed}`);
}
