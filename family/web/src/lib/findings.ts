// What the rounds show, in plain words. Every finding comes from one rule, written out beside it on the page, and says
// the numbers it used. A rule that hasn't enough to go on says nothing.
//
// These are observations about a search on a table, never a diagnosis. The limits below are ours: they're there so that
// one unlucky round can't make a finding, and they aren't cut-offs from any published test.
import { practiceOf } from "./checks";
import { fmtDate } from "./format";
import { answer, playedOn, sessionSide } from "./session";
import type { SessionJson } from "./types";
import { searchStart, thirdOf } from "../../../../Assets/Scripts/Core/Metrics";
import { NEAR_FIELD, PRESETS } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { foundBeforeHint } from "../../../../Assets/Scripts/Core/Report";

type Side = "L" | "R";
/** Rounds a finding looks at: the last five. Rounds it needs: three. */
export const RECENT = 5, NEED = 3;
/** Rounds before the start is compared with now. */
export const COMPARE = 4;

/** The small drawing beside a finding. The words always carry the same numbers. */
export type Picture =
  | { kind: "sides"; left: number; right: number; unit: "%" | "s" }
  | { kind: "map"; side: Side; items: { x: number; u: number; found: boolean }[] }
  | { kind: "rounds"; marks: boolean[] }
  | { kind: "share"; part: number; of: number }
  | { kind: "gaps"; left: number; right: number }
  | { kind: "line"; pct: number }
  | { kind: "change"; from: number; to: number; unit: "%" | "°" | ""; max: number };

export interface Finding {
  id: "side" | "opposite" | "both" | "everything" | "where" | "start" | "start-now" | "cued" | "waiting" | "alone" | "slower" | "objects" | "broken" | "halving" | "turns" | "turns-little" | "tidier" | "back"
    | "few" | "dizzy" | "tired" | "bell" | "level" | "screens" | "nothing";
  /** "search": what the search shows. "care": what to keep in mind while reading it. */
  group: "search" | "care";
  title: string;
  numbers: string;
  /** What it may mean, or what to check. Always a possibility, never a verdict. */
  read?: string;
  /** The rule, so anyone can check it. */
  rule: string;
  /** Its entry in the glossary. */
  term?: string;
  /** The round that shows it best. */
  round?: string;
  picture?: Picture;
}

const word = (s: Side) => (s === "R" ? "right" : "left");
const other = (s: Side): Side => (s === "R" ? "L" : "R");
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => sum(xs) / Math.max(1, xs.length);
const hits = (s: SessionJson, side: Side) => (side === "R" ? s.near.rightHits : s.near.leftHits);
const total = (s: SessionJson, side: Side) => (side === "R" ? s.near.rightTotal : s.near.leftTotal);
const most = (ss: SessionJson[], f: (s: SessionJson) => number) => ss.reduce((a, b) => (f(b) > f(a) ? b : a)).sessionId;
const last = (n: number) => `the last ${n} rounds`;
const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

/** The rounds a finding may use: on the side being practised now, and not stopped straight away. Newest first. */
export function usable(newestFirst: SessionJson[]): SessionJson[] {
  if (!newestFirst.length) return [];
  const side = sessionSide(newestFirst[0]);
  return newestFirst.filter((s) => sessionSide(s) === side && (s.near.leftHits + s.near.rightHits >= 2 || s.durationS >= 15));
}

/** Whole ones, found or not, with where they stood. */
function wholes(ss: SessionJson[]) {
  return ss.flatMap((s) => { const lit = new Set(s.near.events.filter((e) => e.r === "lit").map((e) => e.id)); return s.near.items.filter((i) => i.kind === "whole").map((i) => ({ x: i.x, u: i.u, side: i.side, found: lit.has(i.id) })); });
}

/** Broken ones touched, once each, without the ones that look like a slip of the hand. */
function touched(ss: SessionJson[]) {
  const out: { gap: Side; half: Side; round: string }[] = [];
  let slips = 0;
  for (const s of ss) {
    const seen = new Set<number>();
    for (const e of s.near.events) {
      const it = e.r === "chipped" ? s.near.items.find((i) => i.id === e.id) : undefined;
      if (!it || it.kind !== "chipped" || !it.chip || seen.has(it.id)) continue;
      seen.add(it.id);
      if (e.slip) slips++; else out.push({ gap: it.chip, half: it.side, round: s.sessionId });
    }
  }
  return { out, slips };
}

/** First and latest rounds of practice to compare, three each at most, never the same round in both. Null under four rounds. */
export function ends(all: SessionJson[]): { k: number; first: SessionJson[]; now: SessionJson[] } | null {
  const newestFirst = practiceOf(all);
  if (newestFirst.length < COMPARE) return null;
  const k = Math.min(3, Math.floor(newestFirst.length / 2));
  return { k, first: newestFirst.slice(-k), now: newestFirst.slice(0, k) };
}
/** The same task at both ends: level, and the wait and kind of hint. */
const sameTask = (ss: SessionJson[]) => new Set(ss.map((s) => `${s.settings.preset} ${s.settings.hintDelayS} ${s.settings.cueMode ?? "both"} ${!!s.settings.adaptiveDelay}`)).size === 1;

/** The order findings are read in: which side and where, what's taken for whole, how the search goes, then what has changed. */
const ORDER: Finding["id"][] = ["side", "opposite", "both", "everything", "where", "objects", "broken", "start", "start-now", "waiting", "cued", "slower", "alone", "halving", "turns-little", "turns", "tidier", "back", "nothing", "few", "dizzy", "bell", "level", "tired", "screens"];

/** What the sound check found, after "they" or "In the sound check on 5 Dec,". */
export const bellsPlaced = (c: NonNullable<SessionJson["soundCheck"]>) => `placed ${c.leftCorrect} of ${c.leftTotal} bells on the left and ${c.rightCorrect} of ${c.rightTotal} on the right${c.wrongSide ? `, and heard ${c.wrongSide} on the wrong side` : ""}`;

/** Everything the rounds of practice can say, most useful first. Newest round first in; empty when there are none. Checks
 *  are read by themselves (components/clinic/check-part.tsx), but how one felt still counts here. */
export function findings(every: SessionJson[]): Finding[] {
  const newestFirst = practiceOf(every);
  const newest = newestFirst[0];
  if (!newest) return [];
  const all = usable(newestFirst), ss = all.slice(0, RECENT), n = ss.length, side = sessionSide(newest), miss = word(side), good = word(other(side));
  const pair = ends(all), out: Finding[] = [], add = (f: Finding) => { out.push(f); };

  if (n >= NEED) {
    // Which side things are missed on.
    const [found, of, found2, of2] = [sum(ss.map((s) => hits(s, side))), sum(ss.map((s) => total(s, side))), sum(ss.map((s) => hits(s, other(side)))), sum(ss.map((s) => total(s, other(side))))];
    const gone = of - found, gone2 = of2 - found2, rate = gone / Math.max(1, of), rate2 = gone2 / Math.max(1, of2);
    const bars = { kind: "sides" as const, unit: "%" as const, left: (side === "L" ? found / of : found2 / of2) * 100, right: (side === "L" ? found2 / of2 : found / of) * 100 };
    const tally = `Not found: ${gone} of ${of} on the ${miss}, ${gone2} of ${of2} on the ${good}, in ${last(n)}.`, sideRule = `Shown when at least 3 more were missed on one side than the other, and the share missed differs by 15 points or more, over the last ${RECENT} rounds.`;

    // Time to find one, by the outer thirds of the table.
    const timed = ss.filter((s) => s.near.timeByColumnS[0] !== null && s.near.timeByColumnS[2] !== null), sec = (s: SessionJson, x: Side) => s.near.timeByColumnS[x === "L" ? 0 : 2] as number;
    const [tl, tr] = [mean(timed.map((s) => sec(s, "L"))), mean(timed.map((s) => sec(s, "R")))], slow: Side = tl >= tr ? "L" : "R", [hi, lo] = [Math.max(tl, tr), Math.min(tl, tr)];
    const longer = timed.filter((s) => sec(s, slow) > sec(s, other(slow))).length, slower = timed.length >= NEED && hi >= 1.4 * lo && hi - lo >= 0.8 && longer / timed.length >= 2 / 3;
    const complete = gone + gone2 === 0;

    if (rate - rate2 >= 0.15 && gone - gone2 >= 3) add({ id: "side", group: "search", title: `Misses more on the ${miss}`, numbers: tally, rule: sideRule, term: "egocentric-asymmetry", round: most(ss, (s) => total(s, side) - hits(s, side)), picture: bars });
    else if (rate2 - rate >= 0.15 && gone2 - gone >= 3) add({ id: "opposite", group: "search", title: `Misses more on the ${good}, not on the side being practised`, numbers: tally, read: `The wrong side may be set, or the search may lean too far to the ${miss} now.`, rule: sideRule, term: "egocentric-asymmetry", round: most(ss, (s) => total(s, other(side)) - hits(s, other(side))), picture: bars });
    else if (gone >= 2 && gone2 >= 2) add({ id: "both", group: "search", title: "Misses some on both sides", numbers: tally, read: "Missing things everywhere can come from tiredness or attention in general, not only from one side.", rule: "Shown when at least 2 were missed on each side and neither side stands out.", term: "egocentric-asymmetry", round: most(ss, (s) => total(s, "L") + total(s, "R") - hits(s, "L") - hits(s, "R")), picture: bars });
    else if (complete && !slower) add({ id: "everything", group: "search", title: "Finds everything, on both sides", numbers: `${found} of ${of} on the ${miss} and ${found2} of ${of2} on the ${good}, in ${last(n)}.`, read: "Scores at the top can’t show change. A harder level can.", rule: `Shown when nothing whole was missed in the last ${RECENT} rounds.`, round: newest.sessionId, picture: bars });

    // Where on that side.
    const at = out.some((f) => f.id === "opposite") ? other(side) : side, there = wholes(ss).filter((i) => i.side === at), lost = there.filter((i) => !i.found).length;
    if (lost >= 4) {
      const split = (test: (i: { x: number; u: number }) => boolean) => { const a = there.filter(test), b = there.filter((i) => !test(i)), g = (x: typeof a) => x.filter((i) => !i.found).length; return { a: g(a), of: a.length, b: g(b), of2: b.length, by: a.length >= 6 && b.length >= 6 ? g(a) / a.length - g(b) / b.length : 0 }; };
      const edge = split((i) => Math.abs(i.x) > 17), far = split((i) => i.u < 0), e = edge.by >= 0.25, d = Math.abs(far.by) >= 0.25, depth = far.by > 0 ? "far" : "near";
      if (e || d) add({
        id: "where", group: "search",
        title: e && d ? `What’s missed is mostly in the ${depth} ${word(at)} corner` : e ? `What’s missed is mostly toward the ${word(at)} edge` : `On the ${word(at)}, misses more on the ${depth} side of the table`,
        numbers: `Not found on the ${word(at)}: ${[e && `${edge.a} of ${edge.of} toward the edge, ${edge.b} of ${edge.of2} toward the middle`, d && `${far.a} of ${far.of} on the far side, ${far.b} of ${far.of2} on the near side`].filter(Boolean).join("; ")}.`,
        rule: "Shown when the share missed differs by 25 points or more between the outer and inner half of that side, or between its far and near half, with at least 4 missed and 6 whole ones in each half.",
        round: most(ss, (s) => total(s, at) - hits(s, at)), picture: { kind: "map", side: at, items: wholes(ss).map(({ x, u, found: f }) => ({ x, u, found: f })) },
      });
    }

    // Where the search starts. Only for the left: people who read from left to right start on the left anyway.
    if (side === "L") {
      const third = (s: SessionJson) => { const x = searchStart(NEAR_FIELD, s.near.items, s.near.events); return x === null ? null : thirdOf(x); };
      const known = ss.filter((s) => third(s) !== null), away = known.filter((s) => third(s) === "right");
      if (known.length >= NEED && away.length / known.length >= 2 / 3) add({
        id: "start", group: "search", title: "Starts on the right, away from the side they miss",
        numbers: `The first find was in the right third of the table in ${away.length} of ${last(known.length)}.`,
        read: "On paper tests, where a search starts is among the more sensitive signs (Azouvi and colleagues, 2002). Someone who reads from right to left may start there anyway.",
        rule: `Shown when at least two thirds of the last ${RECENT} rounds began in the right third. Never shown for the right side, because people who read from left to right usually start on the left.`,
        term: "cancellation-task", round: away[0].sessionId, picture: { kind: "rounds", marks: known.map((s) => third(s) === "right").reverse() },
      });
      else if (pair && pair.k === 3) {
        const left = (x: SessionJson[]) => x.filter((s) => third(s) === "left").length, a = left(pair.first), b = left(pair.now);
        if (b - a >= 2) add({ id: "start-now", group: "search", title: "Now starts on the left more often", numbers: `In ${a} of the first 3 rounds, and ${b} of the last 3.`, rule: "Shown when at least 2 more of the last 3 rounds began in the left third than of the first 3.", term: "cancellation-task", round: newest.sessionId, picture: { kind: "rounds", marks: all.map((s) => third(s) === "left").reverse() } });
      }
    }

    // What the hint did.
    const kept = ss.filter((s) => s.near.cuedFinds), cued = (x: SessionJson[], k: Side) => sum(x.map((s) => (k === "R" ? s.near.cuedFinds!.right : s.near.cuedFinds!.left)));
    const foundKept = sum(kept.map((s) => hits(s, side))), after = kept.length ? cued(kept, side) : 0;
    const both = pair && [...pair.first, ...pair.now].every((s) => s.near.cuedFinds) ? pair : null;
    const part = (x: SessionJson[]) => ({ cued: cued(x, side), of: sum(x.map((s) => hits(s, side))), share: sum(x.map((s) => hits(s, side))) / Math.max(1, sum(x.map((s) => total(s, side)))) });
    const [p, q] = both ? [part(both.first), part(both.now)] : [null, null];
    if (p && q && both && both.k === 3 && p.of >= 4 && q.of >= 4 && q.cued / q.of - p.cued / p.of >= 0.25 && q.share >= p.share - 0.05) add({
      id: "waiting", group: "search", title: `More of the ${miss} now comes only after a hint`, numbers: `${p.cued} of ${p.of} finds there in the first 3 rounds, ${q.cued} of ${q.of} in the last 3.`,
      read: "They may be waiting for the hint instead of searching.", rule: "Shown when the share found after a hint rose by 25 points or more from the first 3 rounds to the last 3, while the total found there didn’t fall.",
      term: "hint", round: most(both.now, (s) => cued([s], side)), picture: { kind: "share", part: q.cued, of: q.of },
    });
    else if (kept.length >= NEED && after >= 3 && after / foundKept >= 0.2) {
      const b = kept.map(foundBeforeHint).filter((x) => x !== null), alone = b.length === kept.length ? ` Before the first hint of a round: ${sum(b.map((x) => x.found))} of ${sum(b.map((x) => x.total))}.` : "";
      add({
        id: "cued", group: "search", title: `Finds ${after / foundKept >= 0.5 ? "most" : "some"} of the ${miss} only after a hint`,
        numbers: `${after} of ${foundKept} finds on the ${miss} came after a hint, and ${cued(kept, other(side))} of ${sum(kept.map((s) => hits(s, other(side))))} on the ${good}, in ${last(kept.length)}.${alone}`,
        rule: `Shown when at least 3 finds on the side they miss, and at least a fifth of them, came after a hint in the last ${RECENT} rounds.`, term: "hint", round: most(kept, (s) => cued([s], side)), picture: { kind: "share", part: after, of: foundKept },
      });
    }
    if (pair && sameTask([...pair.first, ...pair.now])) {
      const b = (x: SessionJson[]) => { const y = x.map(foundBeforeHint).filter((v) => v !== null); return y.length === x.length ? { found: sum(y.map((v) => v.found)), of: sum(y.map((v) => v.total)) } : null; };
      const a = b(pair.first), c = b(pair.now);
      if (a && c && c.found / c.of - a.found / a.of >= 0.2 && c.found - a.found >= 3) add({
        id: "alone", group: "search", title: `Finds more of the ${miss} before any hint`, numbers: `${a.found} of ${a.of} in the first ${pair.k} rounds, ${c.found} of ${c.of} in the last ${pair.k}, at the same level with the same wait.`,
        rule: "Shown when at least 3 more, and 20 points more, were found there before the first hint in the latest rounds than in the first ones, and the level, the wait and the kind of hint were the same.", term: "hint", round: newest.sessionId, picture: { kind: "change", from: (a.found / a.of) * 100, to: (c.found / c.of) * 100, unit: "%", max: 100 },
      });
    }

    if (slower) add({
      id: "slower", group: "search", title: complete ? `Finds everything, but takes longer on the ${word(slow)}` : `Takes longer on the ${word(slow)}`,
      numbers: `${hi.toFixed(1)} s to find one in the ${word(slow)} third of the table, ${lo.toFixed(1)} s in the ${word(other(slow))}. Slower there in ${longer} of ${last(timed.length)}.`,
      ...(complete ? { read: "Slow but complete searching is also seen with a visual field cut. Purna can’t tell that from neglect, so it’s worth checking their visual fields." } : {}),
      rule: "Shown when one outer third takes at least 0.8 s and 40% longer per find than the other, in at least two thirds of the rounds. The time runs from one find to the next, so waiting for a hint counts.",
      term: complete ? "hemianopia" : "time-by-third", round: most(timed, (s) => sec(s, slow) / Math.max(0.1, sec(s, other(slow)))), picture: { kind: "sides", left: tl, right: tr, unit: "s" },
    });

    // Broken ones taken for whole.
    const t = touched(ss), gl = t.out.filter((x) => x.gap === "L").length, gr = t.out.length - gl, gap: Side = gl >= gr ? "L" : "R", a = Math.max(gl, gr), b = Math.min(gl, gr);
    const slips = t.slips ? ` ${t.slips === 1 ? "One more looks" : `${t.slips} more look`} like a slip of the hand and ${t.slips === 1 ? "isn’t" : "aren’t"} counted.` : "";
    if (a >= 4 && a >= 3 * b) {
      const mine = t.out.filter((x) => x.gap === gap), here = mine.filter((x) => x.half === "L").length, wide = here >= 2 && mine.length - here >= 2;
      add({
        id: "objects", group: "search", title: `Takes things broken on their ${word(gap)} for whole`,
        numbers: `Touched ${a} with the gap on the ${word(gap)} and ${b} with the gap on the ${word(other(gap))}, in ${last(n)}. ${here} stood on the left of the table and ${mine.length - here} on the right.${slips}`,
        read: wide ? "Possible object-centred neglect: one side of each thing is missed, wherever it stands. The Apples or Ota test looks at this properly." : `They all stood on one half of the table, so this may be part of missing that side.`,
        rule: "Shown when at least 4 broken ones with the gap on one side were touched, and at least 3 times as many as with the gap on the other. “Possible object-centred neglect” is only said when they stood on both halves of the table.",
        term: "allocentric-neglect", round: most(ss, (s) => mine.filter((x) => x.round === s.sessionId).length), picture: { kind: "gaps", left: gl, right: gr },
      });
    } else if (a + b >= 6) add({
      id: "broken", group: "search", title: "Touches broken ones of both kinds", numbers: `${gl} with the gap on the left and ${gr} with the gap on the right, in ${last(n)}.${slips}`,
      read: "Worth checking that the task is clear, and that they can see the gaps.", rule: "Shown when at least 6 broken ones were touched and neither side of the gap stands out.", term: "broken-lamp", round: most(ss, (s) => s.near.fpChipLeft + s.near.fpChipRight), picture: { kind: "gaps", left: gl, right: gr },
    });

    const back = sum(ss.map((s) => s.near.revisits));
    if (back >= 2 * n) add({ id: "back", group: "search", title: "Goes back to ones already found", numbers: `${back} times in ${last(n)}.`, rule: `Shown when ones already found were touched again at least twice a round on average, over the last ${RECENT} rounds.`, term: "revisit", round: most(ss, (s) => s.near.revisits) });
  }

  // Line halving isn't in every round, so it looks further back.
  const lines = all.filter((s) => s.bisection && s.bisection.meanDevPct !== null && s.bisection.lines.filter((l) => l.mark !== null).length >= 3).slice(0, RECENT), dev = mean(lines.map((s) => s.bisection!.meanDevPct!));
  const way: Side = dev > 0 ? "R" : "L", same = lines.filter((s) => (s.bisection!.meanDevPct! > 0) === (dev > 0)).length;
  if (lines.length >= 2 && Math.abs(dev) >= 5 && same / lines.length >= 2 / 3) add({
    id: "halving", group: "search", title: `Marks the middle of lines too far to the ${word(way)}`,
    numbers: `${Math.round(Math.abs(dev))}% of half the line to the ${word(way)} on average, the same way in ${same} of ${lines.length} rounds with lines.`,
    read: way === side ? `That’s toward the side being practised. With a visual field cut on the ${miss}, marks often fall that way; with ${miss} neglect they usually fall to the ${good}.` : `With ${miss} neglect, marks usually fall that way.`,
    rule: "Shown when the marks lie at least 5% of half the line from the true middle on average, over 2 rounds or more, and the same way in at least two thirds of them. It agrees only loosely with search tests.",
    term: "line-halving", picture: { kind: "line", pct: dev },
  });

  if (pair && new Set([...pair.first, ...pair.now].map(playedOn)).size === 1) {
    const deg = (s: SessionJson) => (side === "R" ? s.head.maxRightDeg : s.head.maxLeftDeg), a = mean(pair.first.map(deg)), b = mean(pair.now.map(deg)), hand = playedOn(newest) === "browser" ? " On a screen it’s the view that turns, moved by hand." : "";
    if (b - a >= 8) add({ id: "turns", group: "search", title: `Turns further to the ${miss}`, numbers: `Up to ${Math.round(a)}° in the first ${pair.k} rounds, ${Math.round(b)}° in the last ${pair.k}.`, rule: `Shown when the furthest turn to that side grew by 8° or more.${hand}`, term: "head-turn", round: newest.sessionId, picture: { kind: "change", from: a, to: b, unit: "°", max: 45 } });
    const near = all.slice(0, 3);
    if (near.every((s) => deg(s) <= 6)) add({ id: "turns-little", group: "search", title: `Hardly turns to the ${miss}`, numbers: `At most ${Math.round(Math.max(...near.map(deg)))}° in each of the last 3 rounds. The end of the table is at about 25°.`, rule: `Shown when none of the last 3 rounds had a turn of more than 6° to that side.${hand}`, term: "head-turn", round: newest.sessionId });
  }
  if (pair) {
    const r = (x: SessionJson[]) => x.map((s) => s.near.bestR).filter((v): v is number => v !== null), a = r(pair.first), b = r(pair.now);
    if (a.length >= 2 && b.length >= 2 && mean(b) - mean(a) >= 0.2) add({ id: "tidier", group: "search", title: "Searches in a tidier order", numbers: `${mean(a).toFixed(2)} in the first ${pair.k} rounds, ${mean(b).toFixed(2)} in the last ${pair.k}, where 0 is scattered and 1 is row by row.`, rule: "Shown when best r, how closely the order of finds follows their place on the table, rose by 0.2 or more.", term: "best-r", round: newest.sessionId, picture: { kind: "change", from: mean(a), to: mean(b), unit: "", max: 1 } });
  }
  if (n >= NEED && !out.length) add({ id: "nothing", group: "search", title: "Nothing stands out", numbers: `None of the rules found a pattern in ${last(n)}. Every number is at the end of this page.`, rule: "Shown when no other finding is.", round: newest.sessionId });

  // What to keep in mind.
  if (newestFirst.length < COMPARE) add({ id: "few", group: "care", title: "Too few rounds to say much yet", numbers: `${newestFirst.length} of ${COMPARE} rounds before Purna compares the start with now.${n < NEED ? ` Findings start at ${NEED}.` : ""}`, rule: "One round says little about a person: tiredness, mood and the day all play a part." });
  const recent = every.slice(0, RECENT), dizzy = recent.filter((s) => s.comfort === "dizzy"), tired = recent.filter((s) => s.comfort === "tired"), on = (x: SessionJson[]) => x.map((s) => fmtDate(s.startedAt)).reverse().join(" and ");
  if (dizzy.length) add({ id: "dizzy", group: "care", title: `Felt dizzy ${recent[0].comfort === "dizzy" ? "in the latest round" : "in a recent round"}`, numbers: `${times(dizzy.length)[0].toUpperCase()}${times(dizzy.length).slice(1)} in the last ${recent.length} rounds: ${on(dizzy)}.`, read: "Purna told them to stop for the day, and suggests an easy round next.", rule: `Shown when any of the last ${RECENT} rounds ended with “Dizzy”.`, term: "comfort-check", round: dizzy[0].sessionId });
  if (tired.length >= 2) add({ id: "tired", group: "care", title: "Often tired afterwards", numbers: `${tired.length} of the last ${recent.length} rounds: ${on(tired)}.`, read: "Tiredness lowers scores. You can leave those rounds out of the chart.", rule: `Shown when at least 2 of the last ${RECENT} rounds ended with “Tired”.`, term: "post-stroke-fatigue", round: tired[0].sessionId });
  const heard = every.find((s) => s.soundCheck), c = heard?.soundCheck;
  if (heard && c && c.suggested === "light") add({ id: "bell", group: "care", title: "A bell may point the wrong way", numbers: `In the sound check on ${fmtDate(heard.startedAt)}, ${bellsPlaced(c)}.`, read: (newest.settings.cueMode ?? "both") === "light" ? "Hints are light alone, as the check suggests." : "The latest round still used the bell. Light alone may suit them better.", rule: "Shown when fewer than 2 of 3 bells were placed right on either side, or one from the side they miss was heard on the other.", term: "hint" });
  if (pair) {
    const name = (x: SessionJson[]) => [...new Set(x.map((s) => s.settings.preset))].map((v) => v[0].toUpperCase() + v.slice(1)).reverse().join(" and "), a = name(pair.first), b = name(pair.now);
    if (a !== b) add({ id: "level", group: "care", title: "The level changed", numbers: `${a} in the first ${pair.k} rounds, ${b} in the last ${pair.k}.`, read: "The first and the latest rounds aren’t the same task, so compare them with care.", rule: "Shown when the first and the latest rounds weren’t all at the same level." });
  }
  const where = new Map<string, number>();
  newestFirst.forEach((s) => { const w = { browser: "on a screen", headset: "in a headset", glasses: "on glasses" }[playedOn(s)]; where.set(w, (where.get(w) ?? 0) + 1); });
  if (where.size > 1) add({ id: "screens", group: "care", title: "Played on more than one kind of screen", numbers: `${[...where].map(([w, k]) => `${k} ${w}`).join(", ")}.`, read: "How much of the table is in view, and what turning means, differ. Compare like with like.", rule: "Shown when the rounds weren’t all played the same way." });
  return out.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
}

/** How hard the table is: how many whole ones stand on it. */
const load = (ss: SessionJson[]) => mean(ss.map((s) => PRESETS[s.settings.preset]?.near ?? 12));

/**
 * The first sentence of someone's page. It's `answer` (lib/session.ts), except when that would miss the point: when the
 * two ends weren't the same level, or when nearly everything is found and something else stands out.
 */
export function headline(all: SessionJson[], name: string): { line: string; why: string } {
  const newestFirst = practiceOf(all);
  const said = answer(newestFirst, name), pair = ends(newestFirst);
  if (!pair) return said;
  const side = sessionSide(newestFirst[0]), share = (ss: SessionJson[], x: Side) => sum(ss.map((s) => hits(s, x))) / Math.max(1, sum(ss.map((s) => total(s, x))));
  const top = ([side, other(side)] as Side[]).every((x) => share(pair.first, x) >= 0.9 && share(pair.now, x) >= 0.9);
  if (top) {
    const f = findings(newestFirst), whole = ([side, other(side)] as Side[]).every((x) => share(pair.first, x) === 1 && share(pair.now, x) === 1), lead = `Finds ${whole ? "" : "nearly "}everything on both sides`;
    const objects = f.find((x) => x.id === "objects"), slower = f.find((x) => x.id === "slower");
    if (objects) return { line: `${lead}, but ${objects.title[0].toLowerCase()}${objects.title.slice(1)}.`, why: "The score for each side can’t show that. The findings below do." };
    if (slower) return { line: `${lead}, but takes longer on the ${/on the (left|right)/.exec(slower.title)![1]}.`, why: "Scores at the top can’t show change. The time each find takes can, and so can a harder level." };
  }
  const a = load(pair.first), b = load(pair.now), before = share(pair.first, side), now = share(pair.now, side);
  if (a === b || (before >= 0.995 && now >= 0.995)) return said;
  const harder = b > a, better = now > before, pct = (v: number) => `${Math.round(v * 100)}%`, clear = /^Finding (more|less)/.test(said.line);
  if (!clear) return { line: said.line, why: harder ? "The level went up in between, so the same score may already be a step forward." : "The level went down in between, so the same score may mean less than it did." };
  if (harder === better) return { line: said.line, why: `And the level is ${harder ? "harder" : "easier"} than at the start, so the table doesn’t explain it. It says nothing yet about daily life.` };
  return {
    line: `Not a fair comparison yet: ${pct(before)} found on the ${word(side)} in the first ${pair.k} rounds, ${pct(now)} in the last ${pair.k}.`,
    why: `The level went ${harder ? "up" : "down"} in between, so ${harder ? "a lower score may only mean a harder table" : "a higher score may only mean an easier table"}.`,
  };
}
