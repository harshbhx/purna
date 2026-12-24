// Following: a calm warm-up before the first round of a sitting. Things float slowly across the table, now and then one of them
// glows, and they follow it with their eyes and touch it. In small studies, following things that move toward the missed side did
// more than searching (docs/10-RESEARCH.md, E3). Nobody has tried it with Purna, so it's off until somebody switches it on, and it
// promises nothing.
//
// Following things the other way may make neglect worse. So the way it goes is never a setting of its own: whoever switches it on
// says which side is missed, Core/Drift turns that side into a direction, and when the round is for another side, it doesn't come.
import { driftDirection } from "../../../../Assets/Scripts/Core/Drift";
import { UNWELL_MS } from "../../../../Assets/Scripts/Core/Next";
import type { Comfort, Side } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { rng, shuffled } from "../../../../Assets/Scripts/Core/Rng";
import type { FeelLevel } from "./feel-neglect";
import type { Plan, SessionJson } from "./types";

/** From one edge of the picture to the other (s). On a laptop that's between 3 and 4 degrees of view a second, near the slow end of
 *  the trials (2.6 to 12.6); on a phone it's less. */
export const CROSS_S = 10;
/** One comes in this often (s), so four are on their way at most. */
export const EVERY_S = 2.5;
/** How many of them glow, one at a time, and how often the next one lets another go first. */
export const GLOWS = 14, WAITS = 6;
/** When the first comes in, and how long all of it takes: about two and a half minutes. */
const FIRST_S = 0.5;
export const FOLLOW_S = FIRST_S + GLOWS * CROSS_S + WAITS * EVERY_S;
/** Where on its way the glow begins and where it's full, as shares of the way. It takes two seconds to come up: nothing flashes. */
const GLOWS_FROM = 0.14, GLOWS_FULL = 0.34;
/** How soon after touching one another press may still be the same one (s): a hand that shakes, a key held down. */
const SAME_S = 1;

export interface Floating {
  id: number;
  /** When it comes in (s). */
  at: number;
  /** How far away it floats: 0 is the far side of the table, 2 the near one. */
  lane: 0 | 1 | 2;
  glows: boolean;
}

/** Who comes in when. The first one crosses the table alone and glows: that's the whole lesson. The next one to glow comes in only
 *  once the last has left, so there's never more than one to follow. */
export function planFollow(seed: number): Floating[] {
  const r = rng(seed), waits = shuffled(Array.from({ length: GLOWS - 1 }, (_, i) => (i < WAITS ? 1 : 0)), r), out: Floating[] = [];
  let lane = Math.floor(r() * 3);
  const add = (at: number, glows: boolean) => { lane = (lane + 1 + Math.floor(r() * 2)) % 3; out.push({ id: out.length + 1, at, lane: lane as Floating["lane"], glows }); };
  let at = FIRST_S;
  add(at, true);
  waits.forEach((w, i) => {
    const next = at + CROSS_S + w * EVERY_S;
    if (i > 0) for (let t = at + EVERY_S; t < next - 0.01; t += EVERY_S) add(t, false);
    at = next;
    add(at, true);
  });
  return out;
}

/** Where it is at a moment, across the picture: 0 is the left edge and 1 the right one. It comes in and leaves out of sight, `out`
 *  beyond them. Null before it comes and once it has gone. */
export function whereAt(f: Floating, t: number, side: Side, out: number): number | null {
  const p = (t - f.at) / CROSS_S, way = driftDirection(side);
  return p < 0 || p >= 1 ? null : (way > 0 ? -out : 1 + out) + way * p * (1 + 2 * out);
}

/** How strongly it glows at a moment, 0 to 1. It begins on the side they notice, and stays until it has left on the other. */
export function glowAt(f: Floating, t: number): number {
  const p = (t - f.at) / CROSS_S, k = Math.min(1, Math.max(0, (p - GLOWS_FROM) / (GLOWS_FULL - GLOWS_FROM)));
  return f.glows && p < 1 ? k * k * (3 - 2 * k) : 0;
}

/** What came of it. The first three are the record's own (Core/Report, `drift`). */
export interface Followed {
  /** How many glowed, how many of those they touched, and how often they pressed one that didn't glow. */
  flickers: number; hits: number; misses: number;
  /** How long it took (s), without pauses. It isn't in the round's own length. */
  s: number;
  /** How it felt, and when it ended. */
  felt?: Comfort; at: string;
}

/** One time through it. Give it the moment (s, without pauses), and it says what's on the table and what a touch came to. */
export class Following {
  readonly plan: Floating[];
  private caught = new Map<number, number>();
  private wrong = 0;

  constructor(seed: number, readonly side: Side) { this.plan = planFollow(seed); }

  on(t: number): Floating[] { return this.plan.filter((f) => t >= f.at && t < f.at + CROSS_S); }
  /** The one to follow just now, unless it's been touched already. */
  glowing(t: number): Floating | null { return this.plan.find((f) => glowAt(f, t) > 0 && !this.caught.has(f.id)) ?? null; }
  has(id: number): boolean { return this.caught.has(id); }
  get found(): number { return this.caught.size; }

  /** They touched this one. `null`: a key, which stands for whichever glows. */
  touch(t: number, id: number | null): "caught" | "wrong" | "nothing" {
    const now = this.glowing(t);
    if (now && (id === null || id === now.id)) { this.caught.set(now.id, t); return "caught"; }
    if (id !== null ? this.caught.has(id) : [...this.caught.values()].some((at) => t - at < SAME_S)) return "nothing";
    this.wrong++;
    return "wrong";
  }

  /** How many of those that glowed went by untouched since the last one they touched. */
  missedLately(t: number): number {
    const last = Math.max(0, ...this.caught.keys());
    return this.plan.filter((f) => f.glows && f.id > last && t >= f.at + CROSS_S).length;
  }
  over(t: number): boolean { return t >= FOLLOW_S; }

  /** One that was still on its way when they stopped had no chance to be touched, so it isn't counted. */
  result(t: number, felt?: Comfort): Followed {
    const gone = this.plan.filter((f) => f.glows && (this.caught.has(f.id) || t >= f.at + CROSS_S)).length;
    return { flickers: gone, hits: this.caught.size, misses: Math.min(this.wrong, 1000), s: Math.round(Math.min(t, FOLLOW_S)), ...(felt ? { felt } : {}), at: new Date().toISOString() };
  }
}

/** "off", or the side they said is missed when they switched it on. */
export type Follow = "off" | Side;
export const FOLLOWS: readonly Follow[] = ["off", "L", "R"];

/** The side it goes toward before this round, or null when it doesn't come. The two have to agree: the side it was switched on for,
 *  and the side of the round. Trying out what neglect is like is for somebody else. */
export const followSide = (set: { follow: Follow; side: Side; neglect: FeelLevel }): Side | null => (set.follow !== "off" && set.follow === set.side && set.neglect === "off" ? set.follow : null);

/** What this device remembers: when it was last done, and what came of it, until a round takes that along to the therapist. */
interface Kept { done?: string; dizzy?: string; waiting?: Followed }
const KEY = "purna.follow";
/** Rounds of one sitting follow each other within minutes. After an hour it's another one. */
export const SITTING_MS = 3_600_000;
const read = (): Kept => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}") as Kept | null; return v && typeof v === "object" ? v : {}; } catch { return {}; } };
const write = (k: Kept) => { try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* storage is blocked: it comes again after a reload */ } };

/** Somebody else is on this device from now on. */
export function forgetFollowed(): void { try { localStorage.removeItem(KEY); } catch { /* storage is blocked, so there's nothing */ } }
/** The last warm-up felt like this, less than a day ago, and no round has taken it along yet. */
export const warmUpFelt = (...how: Comfort[]): boolean => { const w = read().waiting; return !!w?.felt && how.includes(w.felt) && Date.now() - Date.parse(w.at) < UNWELL_MS; };
/** Kept once it's over, and again once they've said how it felt. That can be taken back: then it didn't make them dizzy after all. */
export function rememberFollowed(r: Followed): void { const k = read(); write({ ...k, done: r.at, waiting: r, dizzy: r.felt === "dizzy" ? r.at : k.dizzy === r.at ? undefined : k.dizzy }); }
/** It's been done in this sitting. */
export function followedLately(now = Date.now()): boolean { const at = Date.parse(read().done ?? ""), ago = now - at; return ago >= 0 && ago < SITTING_MS; }
/** It made them dizzy after this moment: a choice from before that doesn't bring it back. */
export const dizzySince = (when: string): boolean => (read().dizzy ?? "") > when;
/** What a therapist's choice for a round makes of it: theirs if it says so, and otherwise as this device is set. It needs a side they named. */
export const plannedFollow = (p: Plan, own: Follow): Follow => (p.follow === undefined ? own : p.follow && p.side && !dizzySince(p.setAt) ? p.side : "off");
/** What came of it goes along with the next round that's kept, once. A round that isn't kept gives it back. */
export function takeFollowed(): Followed | null { const { waiting, ...rest } = read(); if (waiting) write(rest); return waiting ?? null; }
export function giveFollowedBack(r: Followed | null): void { if (r) write({ ...read(), waiting: r }); }
/** How much of a round's length the warm-up before it was (s). Its time counts as practice, so it's in there, as any warm-up is. Not when it
 *  was in another sitting. Nor in a round that was stopped straight away: the pages know such a one by how short it was (lib/change,
 *  stoppedAtOnce), and would take the warm-up for a long search that found nothing. */
function counted(s: SessionJson, r: { s: number; at: string }): number {
  const n = s.near, ago = Date.parse(s.startedAt) - Date.parse(r.at), stopped = n.endedBy === "finish" && n.leftHits + n.rightHits < 2 && s.durationS < 15;
  return ago >= 0 && ago < SITTING_MS && !stopped ? r.s : 0;
}
export const followedIn = (s: SessionJson): number => (s.drift?.s !== undefined && s.drift.at ? counted(s, { s: s.drift.s, at: s.drift.at }) : 0);
/** The round's record with it. A check stands alone. */
export const withFollowed = (s: SessionJson, r: Followed | null): SessionJson =>
  r && !s.settings.check ? { ...s, durationS: Math.round((s.durationS + counted(s, r)) * 10) / 10, settings: { ...s.settings, drift: true }, drift: r } : s;
