// /results: the numbers on the page are what the engine and the rules still do, the words agree with the numbers, every
// picture says it's simulated, and the two files to download are there and say the same.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { stepOf, outOf100 } from "@/components/results/apart";
import { DATA, type MeasureId } from "@/components/results/data";
import { FAMILIES, GROWTHS, LIMITS, MARKS, PLAYERS, ROUNDS, STARS, TABLES, TIED, WOBBLE, WOBBLES } from "@/components/results/limits";
import { COLUMNS } from "@/components/results/columns";
import { MEASURES, NAMES } from "@/components/results/names";
import { CAUGHT } from "@/components/results/strips";
import { CHANGES, runOf, told, type At, type Which } from "@/components/results/wrong";
import { lowerLately } from "@/lib/change";
import { headline } from "@/lib/findings";
import { COC_REFERENCE, toCard } from "@/lib/session";
import type { SessionCard } from "@/lib/types";
import { compared, oneIn, Results } from "@/pages/Results";
import { library } from "../scripts/markdown";
import { answers, CHANGES as COUNTED, csvRow, CSV_HEADER, family, firstRule, inOrder, onTable, person, ruleNow, saidAbout, searched, seen, twoChecks, type Said } from "../scripts/results";
import { setReducedMotion } from "./setup";

const pub = join(process.cwd(), "web", "public"), csv = readFileSync(join(pub, "data", "purna-simulated-rounds.csv"), "utf8").trimEnd().split("\n"), rows = csv.slice(1).map((l) => l.split(","));
const col = (name: string) => CSV_HEADER.indexOf(name), of = (study: string, kind?: string) => rows.filter((r) => r[1] === study && (!kind || r[2] === kind)), n = (r: string[], name: string) => (r[col(name)] === "" ? null : Number(r[col(name)]));

describe("the numbers are the engine's", () => {
  it("plays the five searches on the table that's drawn exactly as they're drawn", () => {
    expect(DATA.five.players).toEqual(PLAYERS.map((p) => seen(p, DATA.five.table)));
    expect(DATA.five.items.filter(([, , k]) => k === 0)).toHaveLength(12);
  });

  it("plays rounds from every part of the file again and gets the same rows", () => {
    for (const n of [1, 2, 417, TABLES]) for (const p of PLAYERS) {
      const again = csvRow("five ways", p, n, 1, p === "leftNeglect" || p === "rightNeglect" ? person(p, n).edge : null, searched(p, n));
      expect(csv, `${p}, table ${n}`).toContain(again);
    }
    for (const n of [1, 500]) { const { a, b, by } = twoChecks(n, WOBBLE); [a, b].forEach((s, k) => expect(csv).toContain(csvRow("two checks", "leftNeglect", n, k + 1, person("leftNeglect", n).edge + by[k], s))); }
  });

  it.each(DATA.change)("tells families the same, by both rules: $level, $grow cm further, days that differ by $wobble cm and are tied by $tie", { timeout: 60_000 }, (run) => {
    const SENTENCE: Record<Said, RegExp> = { m: /^Finding more on the left(?! without)/, h: /^Finding more on the left without a hint/, l: /^Finding less on the left/, s: /^No clear change on the left/, a: /^Finding everything on the left/ };
    for (const f of [1, 250, FAMILIES]) {
      const { rounds, reach } = family(f, run), cards = rounds.map(toCard), now = answers(cards, ruleNow);
      expect([answers(cards, firstRule), now], `family ${f}`).toEqual([run.before.map((x) => x[f - 1]), run.now.map((x) => x[f - 1])]);
      // The therapist reads the same answer as the family, or that nearly everything is found and something else stands out.
      MARKS.forEach((n, k) => { const { line } = headline(rounds.slice(ROUNDS - n)); if (!/^Finds (nearly )?everything on both sides, but /.test(line)) expect(line, `family ${f} after ${n}`).toMatch(SENTENCE[now[k].toLowerCase() as Said]); });
      if (run.level === "home" && run.wobble === WOBBLE && !run.tie && [0, 10].includes(run.grow)) rounds.slice().reverse().forEach((s, k) => expect(csv).toContain(csvRow(run.grow ? "reach grows 10 cm" : "nothing changes", "leftNeglect", f, k + 1, reach[k], s)));
    }
  });

  it("finds the same on a whole table of the check, and says the same about a whole kind of player", { timeout: 120_000 }, () => {
    expect(onTable("leftNeglect", 2)).toEqual({ form: DATA.check.forms[1][2], places: DATA.check.places[2] });
    expect(saidAbout("healthy")).toEqual(DATA.said.players[0]);
  });
});

describe("whoever downloads the file can work it out again", () => {
  it("has every round, says it's simulated, and says what's in each column", () => {
    expect(csv[0].split(",")).toEqual(CSV_HEADER);
    expect(rows).toHaveLength(DATA.rows);
    expect(rows.every((r) => r[0] === "simulated" && r.length === CSV_HEADER.length)).toBe(true);
    expect([of("five ways").length, of("two checks").length, of("nothing changes").length, of("reach grows 10 cm").length]).toEqual([TABLES * 5, TABLES * 2, FAMILIES * ROUNDS, FAMILIES * ROUNDS]);
    for (const [level, whole] of Object.entries({ easy: 8, standard: 12, hard: 16, check: 20 })) expect(new Set(rows.filter((r) => r[col("level")] === level).map((r) => n(r, "whole_left")! + n(r, "whole_right")!)), level).toEqual(new Set([whole]));
    for (const [name, what] of COLUMNS) expect(what, name).toMatch(/^[A-Z].*\.$/);
  });

  it("tells every one of the families what the page says they were told, by both rules, from what's in the file alone", { timeout: 60_000 }, () => {
    // Everything either rule reads: the day, the level, the wait for a hint, and what was found on each side, with a hint and without.
    const card = (r: string[]) => ({ id: `${r[3]}-${r[4]}`, startedAt: new Date(2026, 0, n(r, "round")!, 9).toISOString(), leftHits: n(r, "found_left"), leftTotal: n(r, "whole_left"), rightHits: n(r, "found_right"), rightTotal: n(r, "whole_right"), alone: n(r, "found_without_hint"), hintDelayS: n(r, "hint_wait_s"), preset: r[col("level")], side: "L", on: "browser", adaptive: true }) as SessionCard;
    for (const [study, grow] of [["nothing changes", 0], ["reach grows 10 cm", 10]] as const) {
      const cards = of(study).map(card), families = Array.from({ length: FAMILIES }, (_, f) => cards.slice(f * ROUNDS, (f + 1) * ROUNDS).reverse()), run = runOf(grow);
      const first = families.map((c) => answers(c, firstRule)), last = families.map((c) => MARKS.map((m) => ruleNow(c.slice(ROUNDS - m))));
      MARKS.forEach((m, k) => {
        expect(first.map((x) => x[k]).join(""), `${study}, the first rule after ${m}`).toBe(run.before[k]);
        expect(last.map((x) => x[k]).join(""), `${study}, now, after ${m}`).toBe(run.now[k].toLowerCase());
      });
      // Whoever looks after every round: the capitals, for the first hundred.
      families.slice(0, 100).forEach((c, f) => expect(answers(c, ruleNow), `${study}, family ${f + 1}`).toEqual(run.now.map((x) => x[f])));
    }
  });

  it("puts the same families on the therapist's list, from what's in the file alone", { timeout: 60_000 }, () => {
    const families = Array.from({ length: FAMILIES }, (_, f) => of("nothing changes").slice(f * ROUNDS, (f + 1) * ROUNDS).map((r) => ({ at: new Date(2026, 0, n(r, "round")!, 9).toISOString(), kind: r[col("level")], value: n(r, "found_left")! / n(r, "whole_left")! })));
    const up = families.map((p) => Array.from({ length: ROUNDS - 4 }, (_, i) => lowerLately(p.slice(0, i + 5)))), { looks, ever, since } = runOf(0).list.now;
    expect([up.flat().filter(Boolean).length, up.filter((u) => u.some(Boolean)).length, up.filter((u) => u.slice(8).some(Boolean)).length]).toEqual([looks, ever, since[11]]);
  });

  it("finds the Centre of Cancellation past the paper tests' line as often as the help page says, though nothing was missed", () => {
    const whole = of("five ways").concat(of("nothing changes"), of("reach grows 10 cm")).filter((r) => r[col("level")] === "standard" && n(r, "found_left") === n(r, "whole_left") && n(r, "found_right") === n(r, "whole_right"));
    const past = whole.filter((r) => Math.abs(n(r, "centre_of_cancellation")!) > COC_REFERENCE).length / whole.length;
    expect(whole.length).toBeGreaterThan(3000);
    expect(readFileSync(join(process.cwd(), "web/src/content/docs/measures.md"), "utf8")).toContain(`${Math.round(past * 100)} in 100 lie further from 0 than ${COC_REFERENCE}`);
  });

  it("gives as many false alarms on their other side as the help page says", { timeout: 60_000 }, () => {
    const right = Array.from({ length: FAMILIES }, (_, f) => of("nothing changes").slice(f * ROUNDS, (f + 1) * ROUNDS).map((r) => ({ at: new Date(2026, 0, n(r, "round")!, 9).toISOString(), kind: r[col("level")], value: n(r, "found_right")! / n(r, "whole_right")! })));
    const ever = right.filter((p) => Array.from({ length: ROUNDS - 4 }, (_, i) => lowerLately(p.slice(0, i + 5))).some(Boolean)).length;
    expect(readFileSync(join(process.cwd(), "web/src/content/docs/measures.md"), "utf8")).toContain(`${Math.round((ever / FAMILIES) * 100)} in 100 had that line at least once in ${ROUNDS} rounds`);
  });

  it("gives the same differences between two checks", () => {
    const two = of("two checks"), counts = Array.from({ length: 11 }, () => 0);
    for (let i = 0; i < two.length; i += 2) { expect([two[i][3], two[i + 1][4]]).toEqual([two[i + 1][3], "2"]); counts[Math.abs(n(two[i + 1], "found_left")! - n(two[i], "found_left")!)]++; }
    expect(DATA.check.again.find((a) => a.wobble === WOBBLE)!.counts).toEqual(counts);
  });

  it("gives the same middles, bars and orders, for every measure and every pair", () => {
    const extra = (r: string[]) => { const [l, m] = [n(r, "seconds_per_find_left_third"), n(r, "seconds_per_find_right_third")]; return l === null || m === null ? null : Math.round((l - m) * 10) / 10; };
    const read: Record<MeasureId, (r: string[]) => number | null> = {
      left: (r) => n(r, "found_left"), right: (r) => n(r, "found_right"), coc: (r) => n(r, "centre_of_cancellation"), gapLeft: (r) => n(r, "broken_touched_gap_left"), gapRight: (r) => n(r, "broken_touched_gap_right"),
      start: (r) => n(r, "search_start"), turn: (r) => n(r, "turned_left_deg"), extra, hints: (r) => n(r, "hints"),
    };
    const kinds = [...new Set(of("five ways").map((r) => r[2]))].map((k) => of("five ways", k)), known = (rs: string[][], f: (r: string[]) => number | null) => rs.map(f).filter((v): v is number => v !== null);
    expect(kinds).toHaveLength(5);
    const pairs = { left: [1, 0], right: [2, 0], object: [3, 0], field: [1, 4], kinds: [1, 3], fieldOnly: [4, 0] };
    MEASURES.forEach(({ id }, i) => {
      const s = DATA.spread[i], v = kinds.map((k) => known(k, read[id]));
      expect(s.id).toBe(id);
      v.forEach((xs, k) => {
        const sorted = xs.slice().sort((a, b) => a - b), [middle, bars] = [sorted[Math.floor(sorted.length / 2)], s.counts[k]];
        expect(s.usual[k][2], `${id}, ${NAMES[k].id}`).toBeCloseTo(middle, 1);
        expect([bars.reduce((a, b) => a + b, 0), s.blank[k]]).toEqual([xs.length, TABLES - xs.length]);
        if (s.step === 1) expect(bars).toEqual(bars.map((_, x) => xs.filter((y) => Math.min(y, bars.length - 1) === x).length));
      });
      // For whoever misses the right, the two that point at a side are turned round.
      const there = id === "turn" ? (r: string[]) => n(r, "turned_right_deg") : id === "extra" ? (r: string[]) => { const x = extra(r); return x === null ? null : -x; } : read[id];
      for (const [pair, [a, b]] of Object.entries(pairs)) {
        const f = pair === "right" ? there : read[id];
        expect(DATA.apart.find((x) => x.id === pair)!.right[i], `${pair}, ${id}`).toBeCloseTo(inOrder(known(kinds[a], f), known(kinds[b], f)), 2);
      }
    });
  });
});

describe("the players", () => {
  it("keeps every player inside the limits the page describes", () => {
    for (const p of PLAYERS) for (let n = 1; n <= 200; n++) {
      const h = person(p, n), inside = (v: number, [a, b]: readonly [number, number]) => expect(v >= a && v <= b, `${p} ${n}: ${v}`).toBe(true);
      if (p === "leftNeglect" || p === "rightNeglect") { inside(h.edge, LIMITS.reach); inside(h.cued - h.edge, LIMITS.helped); } else expect(h.edge).toBeGreaterThan(31);
      inside(h.pace[0], LIMITS.quick); inside(h.pace[1] - h.pace[0], LIMITS.slowest); inside(h.passed!, LIMITS.passed); inside(h.patience!, LIMITS.patience); inside(h.fooled!, LIMITS.fooled);
    }
  });
});

describe("the words agree with the numbers", () => {
  it("what's said under each of the five tables is so on the table that's drawn", () => {
    const [typical, left, right, object, field] = DATA.five.players, whole = (s: typeof left) => s.left[0] + s.right[0];
    expect([whole(typical), typical.hints.length, typical.start < 0]).toEqual([12, 0, true]);
    expect([left.start > 0, left.left[0] < left.left[1], left.right[0]]).toEqual([true, true, left.right[1]]);
    expect([right.start < 0, right.right[0] < right.right[1], right.left[0]]).toEqual([true, true, right.left[1]]);
    expect([whole(object), object.gaps[0] > 0, object.gaps[1]]).toEqual([12, true, 0]);
    expect([whole(field), field.turned[0] > typical.turned[0], field.each[0]! > field.each[2]!]).toEqual([12, true, true]);
  });

  /** Whose row stands out in each chart: what its sentence says. */
  const STANDS_OUT: Record<MeasureId, string[]> = { left: ["left"], right: ["right"], coc: ["left", "right"], gapLeft: ["object"], gapRight: [], start: ["left"], turn: ["left", "field"], extra: ["left", "right", "field"], hints: ["left", "right"] };
  it.each(MEASURES.map((m) => m.id))("%s catches whom its sentence says it does", (id) => {
    const s = DATA.spread.find((x) => x.id === id)!;
    expect(NAMES.filter((_, i) => s.typical[i] >= CAUGHT).map((p) => p.id).sort()).toEqual([...STANDS_OUT[id]].sort());
  });

  it("no measure catches everyone, and together they do", () => {
    const others = NAMES.slice(1).map((p) => p.id), caught = DATA.spread.map((s) => others.filter((_, i) => s.typical[i + 1] >= CAUGHT));
    expect(Math.max(...caught.map((c) => c.length))).toBeLessThan(others.length);
    expect(new Set(caught.flat())).toEqual(new Set(others));
  });

  it("the measures it calls useless are, and the ones it trusts can be", () => {
    const at = (pair: string, m: MeasureId) => outOf100(DATA.apart.find((a) => a.id === pair)!.right[MEASURES.findIndex((x) => x.id === m)]);
    expect(stepOf(at("object", "left"))).toBe(3);
    expect(at("object", "gapLeft")).toBeGreaterThan(90);
    expect(at("field", "turn")).toBeGreaterThan(90);
    expect(at("field", "extra")).toBeLessThan(70);
    // Whoever misses the left of each thing is caught by one measure, and that one catches nobody else.
    expect(MEASURES.filter((m) => at("object", m.id) >= CAUGHT * 100).map((m) => m.id)).toEqual(["gapLeft"]);
    expect(DATA.spread.find((s) => s.id === "gapLeft")!.typical.map((v) => stepOf(outOf100(v)))).toEqual([3, 3, 3, 0, 3]);
    const turn = DATA.spread.find((s) => s.id === "turn")!.usual.map((u) => u[2]);
    expect(turn[1] < turn[0] && turn[0] < turn[4]).toBe(true);
    const mildest = DATA.mild[DATA.mild.length - 1];
    expect(mildest.check).toBeGreaterThan(mildest.right[0] + 0.2);   // a check sees what a round can't
    DATA.mild.slice(1).forEach((b, i) => expect(b.right[0], `${b.from} cm`).toBeLessThan(DATA.mild[i].right[0]));   // the milder, the harder
  });

  it("the same player comes out the same on all four tables of the check", () => {
    for (const f of DATA.check.forms) for (const side of ["left", "right"] as const) expect(Math.max(...f.map((x) => x[side])) - Math.min(...f.map((x) => x[side]))).toBeLessThan(0.15);
  });

  it("a difference between two checks means something where it says it does", () => {
    for (const a of DATA.check.again) {
      const from = (k: number) => a.counts.slice(k).reduce((x, y) => x + y, 0) / TABLES;
      expect([from(a.needs) < 0.05, from(a.needs - 1) < 0.05], `${a.wobble} cm`).toEqual([true, false]);
    }
    // The middle day is the one that matches the paper test: 26 stars of 54 between the most and the least two tests can differ.
    const paper = (STARS.more + STARS.fewer) / 2 / STARS.of;
    expect(Math.abs(DATA.check.again.find((a) => a.wobble === WOBBLE)!.limits / 20 - paper)).toBeLessThan(0.02);
    const [one, , three] = DATA.check.several, ten = GROWTHS.indexOf(10);
    expect(one.needs).toBe(DATA.check.again.find((a) => a.wobble === WOBBLE)!.needs);
    expect(three.noticed[ten]).toBeGreaterThan(one.noticed[ten] * 1.5);
  });

  it("names the findings about change as the therapist reads them", () => {
    expect(Object.keys(CHANGES)).toEqual([...COUNTED]);
    const source = readFileSync(join(process.cwd(), "web/src/lib/findings.ts"), "utf8").split("\n");
    for (const [id, title] of Object.entries(CHANGES)) expect(source.some((l, i) => `${l}${source[i + 1]}`.includes(`id: "${id}"`) && [title, title.replace("left", "${miss}")].some((t) => `${l}${source[i + 1]}`.includes(t))), title).toBe(true);
  });

  const share = (grow: number, rule: Which, at: At, what: "more" | "less" | "wrong" | "ever" = "more", more: Parameters<typeof runOf>[2] = {}, level: "home" | "standard" = "home") => { const t = told(runOf(grow, level, more), rule, at); return (what === "wrong" ? t.more + t.less : t[what]) / FAMILIES; };
  it("the rule it has now is wrong far less often, whatever an ordinary day is like", () => {
    for (const at of [0, 1] as const) {
      expect(share(0, "now", at, "wrong") * 3).toBeLessThan(share(0, "before", at, "wrong"));
      expect(share(0, "now", at, "wrong")).toBeLessThan(0.05);
      expect(share(0, "now", at, "ever") * 3).toBeLessThan(share(0, "before", at, "ever"));
      expect(share(0, "now", at, "ever")).toBeGreaterThan(share(0, "now", at, "wrong"));                    // it still adds up
    }
    const each = WOBBLES.map((wobble) => share(0, "now", 1, "wrong", { wobble }));
    expect(Math.max(...each) - Math.min(...each)).toBeLessThan(0.03);                                          // "it hardly matters"
    // Days that hang together fool it more often, though still less than they fooled the first.
    const runs = (rule: Which) => share(0, rule, 1, "wrong", { tie: TIED });
    expect(runs("now")).toBeGreaterThan(share(0, "now", 1, "wrong") * 1.5);
    expect(runs("now") * 2).toBeLessThan(runs("before"));
  });
  it("and it says what that costs", () => {
    for (const grow of [10, 20]) expect(share(grow, "now", 0)).toBeLessThan(share(grow, "before", 0));         // slower at first
    expect(share(10, "now", 1)).toBeLessThan(share(10, "before", 1));
    expect(share(10, "now", 1)).toBeGreaterThan(share(10, "now", 0) * 1.5);                                    // and then it comes
    const seen = GROWTHS.map((g) => share(g, "now", 1));
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    // The first rule told some people who got better that they got worse, and this one nobody. (It looked like 20 in 100 while the
    // simulated players handed in Challenge empty.) A step back is noticed no sooner than a step forward.
    expect(share(20, "before", 1, "less")).toBeGreaterThan(share(20, "now", 1, "less"));
    expect(share(20, "now", 1, "less")).toBeLessThan(0.01);
    expect(share(-10, "now", 1, "less")).toBeLessThan(share(10, "now", 1) + 0.05);
    expect(share(10, "now", 1, "more", {}, "standard")).toBeGreaterThan(share(10, "now", 1));                  // a steady level sees more
    expect([compared(27, 20), compared(21, 20), compared(10, 20)]).toEqual(["more often", "about as often", "less often"]);
  });
  it("the therapist's list is quiet when nothing changes, and still hears a sudden drop", { timeout: 60_000 }, () => {
    for (const level of ["home", "standard"] as const) {
      const { before, now } = runOf(0, level).list;
      expect(now.looks / (FAMILIES * (ROUNDS - 4)), `${level}: looks`).toBeLessThan(0.02);
      expect(now.ever / FAMILIES, `${level}: at least once`).toBeLessThan(0.165);                             // about 15 in 100
      expect(now.ever * 3).toBeLessThan(before.ever);
    }
    for (const { drop, level, list } of DATA.drops) {
      expect(list.now.since[5] - runOf(0, level).list.now.since[5], `${drop} cm, ${level}`).toBeGreaterThan(list.before.since[5] - runOf(0, level).list.before.since[5]);   // above what chance gives, it hears more
      expect(list.now.since[0], `${drop} cm, ${level}: on the first day`).toBeLessThan(list.before.since[0]);                                                               // and the price
      const again = [family(1, { grow: 0, drop, wobble: WOBBLE, tie: 0, level }), family(2, { grow: 0, drop, wobble: WOBBLE, tie: 0, level })];
      expect(again[0].reach[12] + drop).toBeCloseTo(family(1, { grow: 0, wobble: WOBBLE, tie: 0, level }).reach[12], 6);
    }
  });
  it("says a share as people can picture it", () => {
    expect([oneIn(0.2), oneIn(0.21), oneIn(0.5), oneIn(0.09), oneIn(0.034), oneIn(0.05)]).toEqual(["1 in 5", "1 in 5", "1 in 2", "1 in 11", "about 1 in 30", "about 1 in 20"]);
    for (const c of DATA.change) for (const rule of ["before", "now"] as const) for (const at of [0, 1] as const) { const t = told(c, rule, at); expect([t.more + t.less + t.quiet, c[rule][at].length]).toEqual([FAMILIES, FAMILIES]); }
  });
});

describe("the page", () => {
  beforeEach(() => { setReducedMotion(false); render(<SiteProvider><Results /></SiteProvider>); });
  const words = () => document.getElementById("main")!.textContent!;

  it("says at the top what these are, and where the pilot stands", () => {
    expect(screen.getByRole("heading", { level: 1, name: "What the simulated players show" })).toBeTruthy();
    const top = screen.getByRole("region", { name: "What the simulated players show" }).textContent!;
    expect(top).toContain(`Tested so far only with simulated players: ${DATA.played.toLocaleString("en-GB")} rounds`);
    expect(top).toContain("How people search, only people can show.");
    expect(top.indexOf("First pilot in preparation.")).toBeGreaterThan(-1);
    expect(top.indexOf("First pilot in preparation.")).toBeLessThan(top.indexOf("How often is it wrong?"));   // on the first screen, before the buttons
    expect(screen.getByRole("link", { name: "Read the plan" }).getAttribute("href")).toBe("/pilot");
  });

  it("begins with what it all comes to, and each line leads to its part of the page", () => {
    const short = screen.getByRole("region", { name: "In short" }), links = within(short).getAllByRole("link");
    expect(short.textContent).toContain("All of it simulated.");
    expect(links).toHaveLength(5);
    for (const a of links) expect(document.querySelector(`section${a.getAttribute("href")}`), a.textContent!).toBeTruthy();
    const wrong = (rule: Which) => { const t = told(runOf(0), rule, 1); return oneIn((t.more + t.less) / FAMILIES); };
    expect(short.textContent).toContain(`We tried our own rule, and changed it. It told ${wrong("before")} simulated families that something had changed when nothing had. Now it’s ${wrong("now")}, and a real change takes longer to show.`);
  });

  it("shows the price as plainly as the gain", () => {
    const part = document.getElementById("wrong")!, heads = [...part.querySelectorAll("h3")], text = part.textContent!, pct = (n: number) => Math.round((n / FAMILIES) * 100);
    expect(heads.slice(0, 2).map((h) => h.textContent)).toEqual([expect.stringMatching(/^1 in \d was told something changed\. Now it’s about 1 in \d+$/), "The price: a real change takes longer to show"]);
    expect(new Set(heads.map((h) => /text-\[clamp[^\]]+\]/.exec(h.className)![0])).size).toBe(1);               // the same size
    const [at12, at24, was12, was24] = [told(runOf(10), "now", 0), told(runOf(10), "now", 1), told(runOf(10), "before", 0), told(runOf(10), "before", 1)].map((t) => pct(t.more));
    expect(text).toContain(`${at12} in 100 read “more” after twelve rounds and ${at24} after twenty-four. By the first rule it was ${was12} and ${was24}.`);
    expect(text).toContain(`${pct(told(runOf(-10), "now", 1).less)} in 100 read “less” after twenty-four rounds. So Purna is no alarm.`);
    // Every bar says its numbers for whoever listens: three sizes of change, two rules, after twelve rounds and after twenty-four.
    expect([...part.querySelectorAll(".rw-row")].map((r) => r.querySelector("dt")!.textContent)).toEqual(Array.from({ length: 6 }, () => ["Before", "Now"]).flat());
    for (const r of part.querySelectorAll(".rw-row .sr-only")) expect(r.textContent).toMatch(/^\d+% read “finding more”, \d+% “finding less”, and \d+% neither\.$/);
  });

  it("leads to headings that are there", () => {
    const pages = library().pages;
    for (const a of document.querySelectorAll<HTMLAnchorElement>('main a[href^="/docs/"][href*="#"]')) { const [path, id] = a.getAttribute("href")!.split("#"); expect(pages.find((p) => p.path === path)!.toc.map((t) => t.id), a.getAttribute("href")!).toContain(id); }
  });

  it("claims nothing about people, and keeps to the brand's words", () => {
    expect(words()).not.toMatch(/\bpatients?\b|\brehab|\btreat(s|ed|ment)?\b|\bcures?\b|\bgames?\b|\bproven\b|underway|starting soon|approved/i);
    expect(words()).not.toMatch(/[—·→]/);
  });

  it("describes every drawing in words, and labels what comes from simulation", () => {
    const pictures = screen.getAllByRole("img");
    expect(pictures.length).toBeGreaterThanOrEqual(18);
    for (const p of pictures) expect(p.getAttribute("aria-label")!.length, p.outerHTML.slice(0, 80)).toBeGreaterThan(30);
    const five = within(document.getElementById("five")!).getAllByRole("img");
    expect(five).toHaveLength(5);
    five.forEach((p) => expect(p.getAttribute("aria-label")).toMatch(/Simulated\.$/));
    for (const id of ["measures", "apart", "check", "wrong"]) expect(document.getElementById(id)!.textContent, id).toMatch(/simulated/i);
  });

  it("runs the five searches on one clock", () => {
    const slider = screen.getByRole("slider", { name: "Seconds since they sat down" }), lit = () => document.querySelectorAll("#five .lit").length, all = DATA.five.players.reduce((a, s) => a + s.left[0] + s.right[0], 0);
    // What's written beside each table is what's lit on it.
    const says = () => expect([...document.querySelectorAll("#five .rf figure")].map((f) => f.querySelector(".rf-count")!.textContent)).toEqual([...document.querySelectorAll("#five .rf figure")].map((f) => `${f.querySelectorAll(".lit").length} of 12`));
    expect(lit()).toBe(all);
    says();
    fireEvent.change(slider, { target: { value: "0" } });
    expect(lit()).toBe(0);
    fireEvent.change(slider, { target: { value: "10" } });
    expect(lit()).toBe(DATA.five.players.reduce((a, s) => a + s.touched.filter(([t, , w]) => t <= 10 && (w === 1 || w === 2)).length, 0));
    says();
    fireEvent.change(slider, { target: { value: (slider as HTMLInputElement).max } });
    expect(lit()).toBe(all);
    expect(screen.getByRole("button", { name: "Play all five" })).toBeTruthy();
    // On a phone there's room for "s" only; whoever listens hears the whole word, once.
    expect([...document.querySelectorAll(".rf-time > *:not([aria-hidden])")].map((e) => e.textContent)).toEqual([String((slider as HTMLInputElement).max), "seconds"]);
  });

  it("gives both files to download, and the way to make them again", () => {
    const files = [...document.querySelectorAll<HTMLAnchorElement>("#yourself a[download]")].map((a) => a.getAttribute("href")!);
    expect(files).toEqual(["/data/purna-simulated-rounds.csv", "/data/results.json"]);
    for (const f of files) expect(existsSync(join(pub, f)), f).toBe(true);
    expect(statSync(join(pub, files[0])).size).toBe(DATA.bytes);
    const scripts = (dir: string) => JSON.parse(readFileSync(join(process.cwd(), dir, "package.json"), "utf8")).scripts;
    expect(document.querySelector("#yourself pre")!.textContent).toContain("npm run results");
    expect(scripts(".").results && scripts("../tools").test).toBeTruthy();
    // The code it points to is where it says: the players, the script and the rule.
    const code = [...document.querySelectorAll<HTMLAnchorElement>('#yourself a[href*="/blob/main/"]')].map((x) => x.href.split("/blob/main/")[1]);
    expect(code).toHaveLength(4);
    for (const file of code) expect(existsSync(join(process.cwd(), "..", file)), file).toBe(true);
    expect(code).toContain("family/web/src/lib/change.ts");
  });
});
