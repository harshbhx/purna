// Plays every round behind /results and writes down what came out: web/public/data/results.json for the page, and
// web/public/data/purna-simulated-rounds.csv, one row a round, for anyone who wants to check. The players are the test
// bench's (tools/test/bench.ts), on the engine everybody uses, and what's said about them comes from the same rules as on the
// family's page and the therapist's. Simulated players, not people.
//
// Run: npm run results (about ten minutes). The same code always writes the same bytes: every bit of luck here has a fixed seed.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runPerson, type Habits, type Player } from "../../tools/test/bench";
import { searchStart } from "../../Assets/Scripts/Core/Metrics";
import { checkReach } from "../../Assets/Scripts/Core/Check";
import { CHECK_FORMS, NEAR_FIELD, type CheckForm, type Preset } from "../../Assets/Scripts/Core/PurnaTypes";
import { foundBeforeHint, type SessionJson } from "../../Assets/Scripts/Core/Report";
import { rng, type Rand } from "../../Assets/Scripts/Core/Rng";
import { COLUMNS } from "../web/src/components/results/columns";
import { DAYS, DAYS_OFF, DROPS, DROPS_AFTER, FAMILIES, GROWS_OVER, GROWTHS, LIMITS, MARKS, ONCE, PLAYERS, ROUNDS, SAID_AFTER, SITTERS, SITTING, TABLES, TIED, TIRES, WOBBLE, WOBBLES, type Range } from "../web/src/components/results/limits";
import type { MeasureId, PairId, Results, Seen } from "../web/src/components/results/data";
import { changeOf, ENOUGH } from "../web/src/lib/change";
import { missingMore } from "../web/src/lib/clinic";
import { findings } from "../web/src/lib/findings";
import { nextRound } from "../web/src/lib/play-settings";
import { toCard } from "../web/src/lib/session";
import type { SessionCard } from "../web/src/lib/types";
import { secondRule } from "./second-rule";

const to = (d: number) => (v: number) => { const x = Math.round(v * 10 ** d) / 10 ** d; return x === 0 ? 0 : x; };
const r0 = to(0), r1 = to(1), r2 = to(2), r3 = to(3);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0), mean = (xs: number[]) => sum(xs) / Math.max(1, xs.length);
const times = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const known = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);
const quantile = (xs: number[], q: number) => { const a = xs.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };
/** One draw from a bell curve. */
const bell = (r: Rand) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

// ---------- The players ----------

const oneSided = (p: Player) => p === "leftNeglect" || p === "rightNeglect";
/** The habits of simulated person `n` who searches like `p`. */
export function person(p: Player, n: number): Habits {
  const r = rng(n * 7919 + PLAYERS.indexOf(p as (typeof PLAYERS)[number]) * 104729 + 11), draw = ([a, b]: Range) => a + (b - a) * r();
  const quick = draw(LIMITS.quick), reach = draw(LIMITS.reach);
  return {
    pace: [quick, quick + draw(LIMITS.slowest)], passed: draw(LIMITS.passed), patience: draw(LIMITS.patience), strays: draw(LIMITS.strays), repeats: draw(LIMITS.repeats), fooled: draw(LIMITS.fooled),
    // Past the end of the table: they look everywhere.
    ...(oneSided(p) ? { edge: reach, cued: reach + draw(LIMITS.helped) } : { edge: 40, cued: 40 }),
  };
}
/** The same person on a day when they reach `by` cm further than usual, or less far. */
const onDay = (h: Habits, by: number): Habits => ({ ...h, edge: h.edge + by, cued: h.cued + by });
/** A round as it's played at home: the wait before a hint follows the person. */
const round = (p: Player, table: number, h: Habits, set: { preset?: Preset; hintDelayS?: number } = {}, watch?: Parameters<typeof runPerson>[4]) => runPerson(p, table, h, { adaptiveDelay: true, ...set }, watch);

/** What the page asks of one round. Null where the round can't say. */
export const MEASURES: Record<MeasureId, (s: SessionJson) => number | null> = {
  left: (s) => s.near.leftHits, right: (s) => s.near.rightHits, coc: (s) => s.near.coc,
  gapLeft: (s) => s.near.fpChipLeft, gapRight: (s) => s.near.fpChipRight,
  start: (s) => searchStart(NEAR_FIELD, s.near.items, s.near.events),
  turn: (s) => s.head.maxLeftDeg,
  extra: (s) => { const [l, , r] = s.near.timeByColumnS; return l === null || r === null ? null : r1(l - r); },
  hints: (s) => s.cues.hint1 + s.cues.hint2,
};
/** The two that point at a side, turned round for someone who misses the right. */
const TO_THE_RIGHT: Partial<typeof MEASURES> = { turn: (s) => s.head.maxRightDeg, extra: (s) => { const v = MEASURES.extra(s); return v === null ? null : -v; } };

// ---------- 1. Five ways of searching ----------

/** Table `n`, searched by one of the five. The table is the same for all of them, and so is the luck. */
export const searched = (p: Player, n: number, watch?: Parameters<typeof runPerson>[4]) => round(p, n, person(p, n), {}, watch);

/** The table to draw, so that nobody picks it by eye: the one on which the five, taken together, come closest to the middle of
 *  what each of them does over all the tables. */
function middleTable(all: Record<Player, SessionJson[]>): number {
  const off = times(TABLES, () => 0), cued = (s: SessionJson) => s.near.cuedFinds!.left + s.near.cuedFinds!.right;
  for (const p of PLAYERS) for (const f of [...Object.values(MEASURES), cued, (s: SessionJson) => s.durationS]) {
    const v = all[p].map(f), k = known(v), m = quantile(k, 0.5), wide = Math.max(quantile(k, 0.75) - quantile(k, 0.25), (quantile(k, 0.95) - quantile(k, 0.05)) / 3);
    v.forEach((x, i) => { off[i] += x === null ? 9 : wide ? ((x - m) / wide) ** 2 : x === m ? 0 : 1; });
  }
  return off.indexOf(Math.min(...off)) + 1;
}

/** One search, small enough for the page: what was touched when, the hints, and where the head pointed, twice a second. */
export function seen(p: Player, table: number): Seen {
  const yaw: number[] = [], hints: number[] = [];
  let tick = 0;
  const s = searched(p, table, (t, y, cue) => { if (tick++ % 5 === 0) yaw.push(r0(y)); if (cue !== "none") hints.push(r1(t)); }), n = s.near;
  return {
    touched: n.events.map((e) => [r1(e.t), e.id, e.r === "lit" ? (e.cued ? 2 : 1) : e.r === "chipped" ? 3 : 0]), hints, yaw, faced: s.head.attention!.map(r3), seconds: s.durationS,
    left: [n.leftHits, n.leftTotal], right: [n.rightHits, n.rightTotal], gaps: [n.fpChipLeft, n.fpChipRight], turned: [r0(s.head.maxLeftDeg), r0(s.head.maxRightDeg)], each: n.timeByColumnS as Seen["each"], start: r2(MEASURES.start(s) ?? 0), coc: r2(n.coc ?? 0),
  };
}

// ---------- 2. What each measure catches, and which tells two apart ----------

/** Where each measure's bars start, how wide one is, and how many there are. Anything outside goes in the nearest. */
const BINS: Record<MeasureId, [from: number, step: number, n: number]> = {
  left: [0, 1, 7], right: [0, 1, 7], coc: [-0.825, 0.05, 33], gapLeft: [0, 1, 7], gapRight: [0, 1, 7], start: [-1, 0.1, 20], turn: [8, 2, 20], extra: [-5.25, 0.5, 27], hints: [0, 1, 9],
};

/** How often one round of `a` and one of `b`, drawn at random, come out in the right order: the area under the ROC curve,
 *  read the way round that works better. A tie counts half. */
export function inOrder(a: number[], b: number[]): number {
  if (!a.length || !b.length) return 0.5;
  let w = 0;
  for (const x of a) for (const y of b) w += x < y ? 1 : x === y ? 0.5 : 0;
  const p = w / (a.length * b.length);
  return Math.max(p, 1 - p);
}
const PAIRS: Record<PairId, [Player, Player]> = {
  left: ["leftNeglect", "healthy"], right: ["rightNeglect", "healthy"], object: ["objectNeglect", "healthy"],
  field: ["leftNeglect", "leftHemianopia"], kinds: ["leftNeglect", "objectNeglect"], fieldOnly: ["leftHemianopia", "healthy"],
};

// ---------- 3. The check ----------

/** One check: person `n` of a kind, on one of the four tables, on a day when they reach `by` cm further. */
export const checked = (p: Player, n: number, form: CheckForm, time: number, by = 0) => runPerson(p, n * 10 + time, onDay(person(p, n), by), { check: form });

/** What a thousand of one kind find on one of the four tables, on average; and how often each whole one is found, from the far
 *  left to the far right. */
export function onTable(p: Player, k: number): { form: { left: number; right: number; gaps: number }; places: number[] } {
  const s = times(TABLES, (i) => checked(p, i + 1, CHECK_FORMS[k], k)), reached = s.map((x) => checkReach(x)!), of = (f: (x: SessionJson) => number) => r2(mean(s.map(f)));
  return { form: { left: of((x) => x.near.leftHits), right: of((x) => x.near.rightHits), gaps: of((x) => x.near.fpChipLeft) }, places: reached[0].map((_, j) => r3(mean(reached.map((x) => (x[j] ? 1 : 0))))) };
}
/** Two checks by the same person on two of the tables, when nothing has changed but the day. `by`: what each day added to
 *  their reach (cm). */
export function twoChecks(n: number, wobble: number): { a: SessionJson; b: SessionJson; by: [number, number] } {
  const r = rng(n * 31337 + 5), by: [number, number] = [bell(r) * wobble, bell(r) * wobble], form = (k: number) => CHECK_FORMS[(n - 1 + k) % 4];
  return { a: checked("leftNeglect", n, form(0), 1, by[0]), b: checked("leftNeglect", n, form(1), 2, by[1]), by };
}
const twice = (wobble: number) => times(TABLES, (i) => ({ n: i + 1, ...twoChecks(i + 1, wobble) }));
const ofDifferences = (ds: number[]) => times(11, (d) => ds.filter((x) => Math.abs(x) === d).length);
/** The average left count of `each` checks on days of their own, from the `from`th day of person `n` on; `grow` as above. */
function average(n: number, each: number, from: number, grow = 0): number {
  const r = rng(n * 48611 + from * 131 + 9);
  return mean(times(each, (i) => checked("leftNeglect", n, CHECK_FORMS[(n + from + i) % 4], 4 + (from + i) % 6, bell(r) * WOBBLE + grow).near.leftHits));
}
/** The smallest change that fewer than 1 in 20 pairs make by themselves. */
export const meansSomething = (counts: number[]) => times(12, (d) => d).find((d) => sum(counts.slice(d)) < 0.05 * sum(counts))!;

// ---------- 4. How often is Purna wrong? ----------

export interface How { /** How much further they really come to look over the first rounds (cm). */ grow: number; /** How much less far they look (cm), all at once, after DROPS_AFTER rounds. */ drop?: number; wobble: number; /** How much of each day is left over from the one before. */ tie: number; /** The level Purna picks by itself, or Standard all the way. */ level: "home" | "standard" }
export interface Family { /** Newest first, as everywhere. */ rounds: SessionJson[]; /** How far past the middle they'd look by themselves on each day, oldest first. */ reach: number[] }

/** The rounds of one simulated person who misses the left, one a day. The tables and the days' luck are the same whatever `how` says. */
export function family(f: number, { grow, drop = 0, wobble, tie, level }: How, rounds = ROUNDS, p: Player = "leftNeglect"): Family {
  const h = person(p, f + TABLES), r = rng(f * 6151 + 3), out: SessionJson[] = [], reach: number[] = [];
  let day = 0;
  for (let i = 0; i < rounds; i++) {
    const luck = bell(r);
    day = i ? tie * day + Math.sqrt(1 - tie * tie) * luck : luck;      // as wide a spread, however much is left over
    const by = day * wobble + (grow * Math.min(i, GROWS_OVER - 1)) / (GROWS_OVER - 1) - (i >= DROPS_AFTER ? drop : 0), set = level === "home" ? nextRound("auto", out.slice(0, 3), [], Date.UTC(2026, 0, 1 + i, 9)) : { preset: "standard" as const, hintDelayS: 6 };
    const s = round(p, 100_000 + f * 100 + i, oneSided(p) ? onDay(h, by) : h, set);
    s.startedAt = new Date(Date.UTC(2026, 0, 1 + i, 9)).toISOString();
    s.sessionId = `s_${f}_${i}`;
    s.lensVersion += "-web";                                         // as if on a screen, where most families start
    out.unshift(s);
    reach.push(h.edge + by);
  }
  return { rounds: out, reach };
}

/** What both pages say about change, as one letter: more found, more of it found without a hint, less found, no clear change, or
 *  everything found. */
export type Said = "m" | "h" | "l" | "s" | "a";
/** Newest first in, as everywhere. */
export type Rule = (rounds: SessionCard[]) => Said;
/** The rule Purna has now, the same one on the family's page and the therapist's (lib/change.ts). */
export const ruleNow: Rule = (rounds) => { const c = changeOf(rounds); return !c ? "s" : c.is === "more" ? (c.by === "alone" ? "h" : "m") : c.is === "less" ? "l" : c.is === "all" ? "a" : "s"; };
/** The rule the family's page had until 23 December 2026, kept only to show what the change did. The first three rounds were held
 *  against the last three, whatever their level, and it was "more" or "less" as soon as they differed by over 5 points and by more
 *  than one round usually differs from the next. */
export const firstRule: Rule = (rounds) => {
  const share = (cs: SessionCard[]) => sum(cs.map((c) => c.leftHits)) / Math.max(1, sum(cs.map((c) => c.leftTotal))), k = Math.min(3, Math.floor(rounds.length / 2)), from = share(rounds.slice(-k)), to = share(rounds.slice(0, k));
  const each = rounds.slice().reverse().map((c) => share([c])), steps = each.slice(1).map((v, i) => Math.abs(v - each[i])).sort((a, b) => a - b), mid = steps.length >> 1, usual = steps.length % 2 ? steps[mid] : (steps[mid - 1] + steps[mid]) / 2;
  return from >= 0.995 && to >= 0.995 ? "a" : Math.abs(to - from) <= Math.max(usual, 0.05) ? "s" : to > from ? "m" : "l";
};
/** What a rule answers after each of MARKS rounds. It's asked after every round from the fourth on, as someone does who looks each
 *  time: a capital letter means that by then it had said "more" or "less" at least once. */
export function answers(rounds: SessionCard[], rule: Rule): string[] {
  const out: string[] = [];
  let ever = false;
  for (let n = ENOUGH; n <= rounds.length; n++) {
    const v = rule(rounds.slice(rounds.length - n));
    ever ||= v === "m" || v === "h" || v === "l";
    if ((MARKS as readonly number[]).includes(n)) out.push(ever ? v.toUpperCase() : v);
  }
  return out;
}
/** What the therapist's list went by until 23 December 2026, kept only to show what the change did: the last round against the three
 *  before it, all at one level, lower by two or more and by more than one round usually differs from the next. */
export function firstList(rounds: SessionJson[]): boolean {
  const [last, ...before] = rounds, three = before.slice(0, 3), of = (s: SessionJson) => s.near.leftHits / s.near.leftTotal;
  if (before.length < 4 || three.some((s) => s.settings.preset !== last.settings.preset)) return false;
  const each = before.slice().reverse().map(of), steps = each.slice(1).map((v, i) => Math.abs(v - each[i])).sort((a, b) => a - b), mid = steps.length >> 1, usual = steps.length % 2 ? steps[mid] : (steps[mid - 1] + steps[mid]) / 2;
  const drop = mean(three.map(of)) - of(last);
  return drop >= 2 / last.near.leftTotal - 0.001 && drop > usual;
}
/** "Missing more than usual" beside a name, looked at after every round from the fifth on: how many of those looks it's up at, how
 *  many families had it at least once, and how many had it at least once in the first 1, 2, 3 ... rounds after DROPS_AFTER. */
export function listed(many: Family[], rule: (rounds: SessionJson[]) => boolean): { looks: number; ever: number; since: number[] } {
  const up = many.map((x) => times(ROUNDS + 1, (n) => n > ENOUGH && rule(x.rounds.slice(ROUNDS - n))));
  return { looks: sum(up.map((u) => u.filter(Boolean).length)), ever: up.filter((u) => u.some(Boolean)).length, since: times(ROUNDS - DROPS_AFTER, (k) => up.filter((u) => u.slice(DROPS_AFTER + 1, DROPS_AFTER + 2 + k).some(Boolean)).length) };
}
/** The findings that say what kind of search it is. */
const KINDS: [id: string, test: (f: ReturnType<typeof findings>[number]) => boolean][] = [
  ["left", (f) => /^Misses more on the left/.test(f.title)], ["right", (f) => /^Misses more on the right/.test(f.title)], ["start", (f) => f.id === "start"],
  ["objects", (f) => f.id === "objects" && /on their left/.test(f.title)], ["slowLeft", (f) => f.id === "slower" && /on the left$/.test(f.title)], ["slowRight", (f) => f.id === "slower" && /on the right$/.test(f.title)],
];
/** The share of players of one kind for whom the therapist's page shows each of them after a few rounds at home, and none. */
export function saidAbout(p: Player): { share: number[]; none: number } {
  const each = times(FAMILIES, (i) => { const fs = findings(family(i + 1, { grow: 0, wobble: WOBBLE, tie: 0, level: "home" }, SAID_AFTER, p).rounds); return KINDS.map(([, test]) => fs.some(test)); });
  return { share: KINDS.map((_, k) => r3(mean(each.map((x) => (x[k] ? 1 : 0))))), none: r3(mean(each.map((x) => (x.some(Boolean) ? 0 : 1)))) };
}
/** The findings that say something has changed, in the order components/results/wrong.tsx names them. */
export const CHANGES = ["alone", "tidier", "turns", "start-now", "waiting"] as const;

// ---------- 5. When a day is a sitting ----------

export interface Sits { /** As in How, over the first half of the days. */ grow: number; /** One or two rounds a day in the first half, as it was before rounds followed each other. */ few: boolean }
/** The rounds of one simulated person who misses the left and practises in sittings: newest first, as everywhere, and how many there were on
 *  each day. They look less far from round to round, and begin the next day rested. Purna picks every level. */
export function sitter(f: number, { grow, few }: Sits): { rounds: SessionJson[]; days: number[] } {
  const h = person("leftNeglect", f + TABLES + FAMILIES), r = rng(f * 9151 + 7), between = ([a, b]: readonly number[]) => a + Math.floor(r() * (b - a + 1)), tires = TIRES[0] + (TIRES[1] - TIRES[0]) * r(), rounds: SessionJson[] = [], days: number[] = [];
  for (let d = 0; d < DAYS; d++) {
    const half = d < DAYS / 2, luck = bell(r) * WOBBLE, off = r() < DAYS_OFF, n = between(few && half ? ONCE : SITTING), start = Date.UTC(2026, 0, 1 + d, 9);
    if (off && d) continue;
    days.push(n);
    for (let k = 0; k < n; k++) {
      const by = luck + grow * Math.min(1, d / (DAYS / 2 - 1)) - (tires * k) / 9, at = start + k * 90_000;
      const s = round("leftNeglect", 1_000_000 + f * 1000 + rounds.length, onDay(h, by), nextRound("auto", rounds.slice(0, 24), [], at));
      s.startedAt = new Date(at).toISOString();
      s.sessionId = `t_${f}_${rounds.length}`;
      s.lensVersion += "-web";
      rounds.unshift(s);
    }
  }
  return { rounds, days };
}
/** What a rule says after the last day, asked at the end of every day: a capital letter as in `answers`. Before there's anything to compare
 *  it's "no clear change". */
export function atTheEnd({ rounds, days }: ReturnType<typeof sitter>, rule: Rule): string {
  const cards = rounds.map(toCard);
  let ever = false, v: Said = "s", n = 0;
  for (const some of days) { n += some; v = rule(cards.slice(cards.length - n)); ever ||= v === "m" || v === "h" || v === "l"; }
  return ever ? v.toUpperCase() : v;
}
/** "Missing more than usual", looked at at the end of every day. */
export const upOn = ({ rounds, days }: ReturnType<typeof sitter>): number => { let n = 0; return days.filter((some) => missingMore(rounds.slice(rounds.length - (n += some)))).length; };

// ---------- The rounds, one row each ----------

const NAMES: Record<Player, string> = { healthy: "typical", leftNeglect: "misses the left", rightNeglect: "misses the right", objectNeglect: "misses the left of each thing", leftHemianopia: "missing left field" };
export const CSV_HEADER = COLUMNS.map(([name]) => name);
/** One round as a row. Empty where there's nothing to say: a player who looks everywhere has no reach. */
export function csvRow(study: string, p: Player, who: number, nth: number, reach: number | null, s: SessionJson): string {
  const n = s.near, b = foundBeforeHint(s);
  return ["simulated", study, NAMES[p], who, nth, s.settings.check ?? s.settings.seed, s.settings.check ? "check" : s.settings.preset, s.settings.check ? "" : s.settings.hintDelayS, reach === null ? "" : r1(reach), n.leftTotal, n.leftHits, n.rightTotal, n.rightHits, n.fpChipLeft, n.fpChipRight, n.coc ?? "", MEASURES.start(s) ?? "",
    s.head.maxLeftDeg, s.head.maxRightDeg, ...n.timeByColumnS.map((t) => t ?? ""), s.cues.hint1 + s.cues.hint2, s.cues.firstHintS ?? "", b ? b.found : "", s.settings.check ? "" : toCard(s).alone ?? "", n.bestR ?? "", n.crossings, n.revisits, s.durationS].join(",");
}

// ---------- All of it ----------

function play(): { results: Results; csv: string } {
  const rows = [CSV_HEADER.join(",")], say = (words: string) => console.log(`${((performance.now() - t0) / 1000).toFixed(0).padStart(4)} s  ${words}`), t0 = performance.now();
  let played = 0;

  const all = Object.fromEntries(PLAYERS.map((p) => [p, times(TABLES, (i) => searched(p, i + 1))])) as Record<Player, SessionJson[]>;
  for (let i = 0; i < TABLES; i++) for (const p of PLAYERS) rows.push(csvRow("five ways", p, i + 1, 1, oneSided(p) ? person(p, i + 1).edge : null, all[p][i]));
  played += TABLES * PLAYERS.length;
  const table = middleTable(all);
  say(`five ways of searching, ${TABLES} tables; table ${table} is the one to draw`);

  const values = (p: Player, id: MeasureId, side: "L" | "R" = "L") => all[p].map((side === "R" && TO_THE_RIGHT[id]) || MEASURES[id]);
  const ids = Object.keys(MEASURES) as MeasureId[];
  const spread = ids.map((id) => {
    const [from, step, n] = BINS[id], each = PLAYERS.map((p) => values(p, id));
    return {
      id, from, step, blank: each.map((v) => TABLES - known(v).length),
      counts: each.map((v) => { const c = times(n, () => 0); known(v).forEach((x) => { c[Math.max(0, Math.min(n - 1, Math.floor((x - from) / step + 1e-6)))]++; }); return c; }),
      usual: each.map((v) => [0.05, 0.25, 0.5, 0.75, 0.95].map((q) => r2(quantile(known(v), q))) as [number, number, number, number, number]),
      typical: each.map((v, i) => (i ? r3(inOrder(known(v), known(each[0]))) : 0.5)),
    };
  });
  const apart = (Object.keys(PAIRS) as PairId[]).map((id) => {
    const [a, b] = PAIRS[id], side = id === "right" ? "R" : "L";
    return { id, right: ids.map((m) => r3(inOrder(known(values(a, m, side)), known(values(b, m, side))))) };
  });
  // The same question for the milder ones alone: five centimetres of reach at a time, from one round and from one check.
  const typical = ids.map((m) => known(values("healthy", m))), reaches = times(TABLES, (i) => person("leftNeglect", i + 1).edge);
  const oneCheck = (p: Player) => times(TABLES, (i) => checked(p, i + 1, CHECK_FORMS[i % 4], 3).near.leftHits), checks = { left: oneCheck("leftNeglect"), typical: oneCheck("healthy") };
  played += 2 * TABLES;
  const mild = times(5, (k) => {
    const mine = times(TABLES, (i) => i).filter((i) => Math.floor(reaches[i] / 5) === k), rounds = mine.map((i) => all.leftNeglect[i]);
    return { from: k * 5, to: k * 5 + 5, people: mine.length, left: r2(mean(rounds.map((s) => s.near.leftHits))), right: ids.map((m, j) => r3(inOrder(known(rounds.map(MEASURES[m])), typical[j]))), check: r3(inOrder(mine.map((i) => checks.left[i]), checks.typical)) };
  });

  // The check: everybody on all four tables; then the same person twice.
  const tables = PLAYERS.map((p) => CHECK_FORMS.map((_, k) => { played += TABLES; return onTable(p, k); })), forms = tables.map((t) => t.map((x) => x.form)), places = tables[PLAYERS.indexOf("leftNeglect")].map((x) => x.places);
  const again = WOBBLES.map((wobble) => {
    const two = twice(wobble), ds = two.map((x) => x.b.near.leftHits - x.a.near.leftHits), counts = ofDifferences(ds);
    const whole = two.map((x) => x.b.near.leftHits + x.b.near.rightHits - x.a.near.leftHits - x.a.near.rightHits), limits = 1.96 * Math.sqrt(mean(whole.map((v) => (v - mean(whole)) ** 2)));
    played += 2 * TABLES;
    if (wobble === WOBBLE) for (const x of two) for (const [k, s] of [x.a, x.b].entries()) rows.push(csvRow("two checks", "leftNeglect", x.n, k + 1, person("leftNeglect", x.n).edge + x.by[k], s));
    return { wobble, counts, needs: meansSomething(counts), limits: r1(limits) };
  });
  // One check before and one after, or the average of two or three each time. For one, the bar is the one just found.
  const several = [1, 2, 3].map((each) => {
    const before = times(TABLES, (i) => average(i + 1, each, 0)), after = (grow: number) => times(TABLES, (i) => average(i + 1, each, each, grow) - before[i]), still = after(0);
    const needs = each === 1 ? again[1].needs : times(10 * each + 1, (i) => i / each).find((c) => still.filter((d) => Math.abs(d) >= c - 1e-9).length < 0.05 * TABLES)!;
    played += (2 + GROWTHS.length) * each * TABLES;
    return { each, needs: r2(needs), noticed: GROWTHS.map((grow) => r3(mean(after(grow).map((d) => (d >= needs - 1e-9 ? 1 : 0))))) };
  });
  say("the check");

  const said = PLAYERS.map((p) => { played += FAMILIES * SAID_AFTER; return saidAbout(p); });
  say(`what the therapist's page says about each, after ${SAID_AFTER} rounds`);

  // Two dozen rounds in which nothing changes, or something does.
  const HOWS: How[] = [
    ...[0, ...GROWTHS, -10].map((grow) => ({ grow, wobble: WOBBLE, tie: 0, level: "home" as const })), ...[0, 10, 20].map((grow) => ({ grow, wobble: WOBBLE, tie: 0, level: "standard" as const })),
    ...WOBBLES.filter((w) => w !== WOBBLE).flatMap((wobble) => [0, 10].map((grow) => ({ grow, wobble, tie: 0, level: "home" as const }))), ...[0, 10].map((grow) => ({ grow, wobble: WOBBLE, tie: TIED, level: "home" as const })),
  ];
  const change = HOWS.map((how) => {
    const many = times(FAMILIES, (i) => family(i + 1, how));
    played += FAMILIES * ROUNDS;
    if (how.level === "home" && how.wobble === WOBBLE && !how.tie && (how.grow === 0 || how.grow === 10)) many.forEach((x, i) => x.rounds.slice().reverse().forEach((s, k) => rows.push(csvRow(how.grow ? "reach grows 10 cm" : "nothing changes", "leftNeglect", i + 1, k + 1, x.reach[k], s))));
    say(`${how.level === "home" ? "at home" : "kept on Standard"}, ${how.grow ? `reach changes by ${how.grow} cm` : "nothing changes"}, days differ by ${how.wobble} cm${how.tie ? ", and hang together" : ""}`);
    const cards = many.map((x) => x.rounds.map(toCard)), said = (rule: Rule) => { const each = cards.map((c) => answers(c, rule)); return MARKS.map((_, k) => each.map((v) => v[k]).join("")) as [string, string]; };
    const found = MARKS.map((n) => many.map((x) => new Set<string>(findings(x.rounds.slice(ROUNDS - n)).map((f) => f.id))));
    return {
      ...how, before: said(firstRule), now: said(ruleNow),
      findings: found.map((at) => CHANGES.map((id) => at.filter((f) => f.has(id)).length)) as [number[], number[]], anyFinding: found.map((at) => at.filter((f) => CHANGES.some((id) => f.has(id))).length) as [number, number],
      list: { before: listed(many, firstList), now: listed(many, missingMore) },
    };
  });

  // Or their reach is suddenly shorter: does the therapist's list notice?
  const drops = [...DROPS.map((drop) => ({ drop, level: "home" as const })), { drop: DROPS[0], level: "standard" as const }].map((how) => {
    const many = times(FAMILIES, (i) => family(i + 1, { grow: 0, wobble: WOBBLE, tie: 0, ...how }));
    played += FAMILIES * ROUNDS;
    say(`${how.level === "home" ? "at home" : "kept on Standard"}, ${how.drop} cm gone after ${DROPS_AFTER} rounds`);
    return { ...how, list: { before: listed(many, firstList), now: listed(many, missingMore) } };
  });

  // A sitting on most days.
  const sittings = ([[0, false], [0, true], [10, false], [20, false], [-10, false]] as const).map(([grow, few]) => {
    const many = times(SITTERS, (i) => sitter(i + 1, { grow, few })), n = sum(many.map((x) => x.rounds.length)), up = many.map(upOn);
    played += n;
    say(`${few ? "few rounds, then sittings" : "sittings"}, ${grow ? `reach changes by ${grow} cm` : "nothing changes"}`);
    return { grow, few, rounds: r0(n / SITTERS), second: many.map((x) => atTheEnd(x, secondRule)).join(""), now: many.map((x) => atTheEnd(x, ruleNow)).join(""), list: { up: sum(up), days: sum(many.map((x) => x.days.length)), ever: up.filter(Boolean).length } };
  });

  const items = all.healthy[table - 1].near.items.map((i): [number, number, 0 | 1 | 2] => [i.x, i.u, i.kind === "whole" ? 0 : i.chip === "L" ? 1 : 2]);
  const csv = rows.join("\n") + "\n", results: Results = {
    source: "simulated", played, rows: rows.length - 1, bytes: Buffer.byteLength(csv),
    five: { table, items, players: PLAYERS.map((p) => seen(p, table)) },
    spread, apart, mild, check: { forms, places, again, several }, said: { ids: KINDS.map(([id]) => id), players: said }, change, sittings, drops,
  };
  return { results, csv };
}

/** One line for each part, so that a change shows where it is. */
export const print = (r: Results) => `{\n${Object.entries(r).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`;

if (process.argv[1]?.endsWith("results.mjs")) {
  const dir = join(process.cwd(), "web", "public", "data"), { results, csv } = play();
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "results.json"), print(results));
  writeFileSync(join(dir, "purna-simulated-rounds.csv"), csv);
  console.log(`${results.played.toLocaleString("en")} rounds played; ${results.rows.toLocaleString("en")} of them in the CSV.`);
}
