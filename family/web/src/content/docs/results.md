---
menu: Results so far
group: research
order: 3
description: "What we've tested, how, and the numbers: simulated players, automated tests, accessibility, and what only people and real devices can show."
reviewed: 2026-12-23
summary:
  - The measures separate four simulated search styles on 200 layouts each, right neglect included.
  - Hundreds of automated tests run on every change.
  - Tested so far only with simulated players. The first pilot with people who have neglect is in preparation.
related: [evidence, measures, architecture]
keywords: results bench simulated tests numbers accuracy validation
---
# Results so far

What we've tested, how, and the numbers. They show that the software works and that its measures behave as intended, not that Purna helps anyone. [Test results](/results) draws them, goes further, and has the data to download.

> [!WARNING]
> **What simulated players can show, and what they can't**
>
> They're scripts that play the real Purna engine, each with its own way of searching. They can show that the measures tell those ways apart. They say nothing yet about people: that's for the [first pilot](/pilot) and the studies after it.

## The test bench

Three scripted searchers each played the real engine on the same 200 table layouts (Standard level: 12 whole and 12 broken ones):

- **Typical:** searches the whole table, row by row, and turns the head toward each one.
- **Left neglect:** doesn't attend past 12 cm left of centre unless a hint just fired, and even then not past 22 cm; turns the head left at most 8° unless cued.
- **Object neglect:** searches like the typical player but treats things with the gap on their left as whole, and picks them.

| Average over 200 layouts | Typical | Left neglect | Object neglect |
|---|---|---|---|
| Whole ones found on the left | 100% | 64.8% | 100% |
| Hints needed per session | 0 | 2.92 | 0.01 |
| Centre of Cancellation | 0.000 | 0.198 | 0.000 |
| Egocentric asymmetry | 0.000 | 0.223 | 0.000 |
| Broken ones picked with the gap on their left | 0 | 0 | 5.63 |
| Furthest head turn left | 27.1° | 16.4° | 28.9° |
| Time the head pointed at the left half of the table | 49.9% | 4.4% | 51.9% |
| Layouts where at least one on the left was missed | 0 of 200 | 196 of 200 | 0 of 200 |

![Bar charts over 200 simulated sessions per player. Found on the left: typical 100%, left neglect 65%, object neglect 100%. Hints needed: 0, 2.9, 0. Picked with the gap on their left: 0, 0, 5.6. Head turned left: 27, 16 and 29 degrees.](figure:bench)

**What it shows:** the left-neglect searcher stands out on what's found on the left, hints, Centre of Cancellation, head turn and the attention map. The object-neglect searcher finds every whole one but stands out on broken ones with the gap on their left. On 4 of 200 layouts the left-neglect searcher found everything on the left thanks to the hints, and the hint count and head turn still gave it away.

### Right neglect, the mirror image

A fourth searcher is the left-neglect searcher mirrored, on sessions set for the right side, over the same 200 layouts. It found 64.8% on the right (and everything on the left), needed 2.89 hints a session, and scored a Centre of Cancellation of −0.198 and an egocentric asymmetry of −0.224: the same size as the left-neglect searcher, with the sign flipped. Its furthest turn right averaged 16.6° against the typical searcher's 23.1°, and its head pointed at the right half of the table 5.9% of the time against 50.4%. On 195 of 200 layouts it missed at least one on the right. Every hint it heard came from the right.

### A missing visual field, without neglect

A fifth searcher has a left field cut but no neglect. It knows that side is missing, turns further toward it, and takes longer there. Over 50 layouts it finds everything on the left and needs no hints. Its head points left about 50% of the time, against about 40% for a typical searcher and 4% for neglect, and it halves lines about 10% toward the blind side, the opposite of neglect. So the measures don't read it as neglect. Whether that holds for real people with hemianopia takes a study that includes them.

### The check

A [check](measures.md#the-check) has four fixed tables, so finding more must never mean an easier table. Two tests hold them to that on every change. Wherever a search stops, anywhere from the middle to the edge, the count of whole ones is the same on all four tables and on both sides, give or take one. And the simulated searchers get the same answer on every table: the typical one finds all twenty, and the left-neglect one misses the left on each. How much a check moves by chance with a real person can't be simulated.

### Line halving

On 100 layouts with the line-halving warm-up, the typical searcher marked the middles −0.1% from true on average, the left-neglect searcher +17.4% (to the right), the object-neglect searcher +5.0%, and the right-neglect searcher −17.4% (to the left). The table task that follows runs as normal.

The checks run on every change: for example, on every layout the left-neglect searcher's Centre of Cancellation is at least the typical searcher's, it needs at least one hint, and it spends less time turned left.

## Automated tests

Hundreds of tests run before any change goes live.

| Part | What they cover |
|---|---|
| The engine, the logic every version shares | Table layouts on 500 random seeds at every level, hint timing to the frame, the wait that follows someone's pace, bell and light, left and right sides, every measure, line halving, pauses and breaks, possible slips, Look to pick, and the choice of the next round. 99% of its lines run under test |
| The server and database | Every route and every error, field-by-field checks on every round, rate limits, clean-up, and the therapist's choice of the next round |
| The website's parts | Charts, the search on the table, the family's and the therapist's pages, the printed report, a round in the browser, and all five languages |
| The website from end to end, on a phone and a desktop | Chrome, Safari's engine and Firefox against the real site: playing a round, saving it, sharing with a therapist, notes, choosing the next round, printing, deleting everything, a keyboard-only walk, a server that is down, blocked storage, and a 320 px screen |
| The guides and these help pages | Every link and every heading they point to. A link that goes nowhere stops the release |

A change to the engine everything shares runs every test. The live site is checked after each release and once a day.

## Accessibility checks

- Automated WCAG 2.1 A and AA checks (axe) on every screen and dialog, in light and dark mode.
- A keyboard-only walk through the site.
- No sideways scrolling from 320 to 1440 pixels wide.
- Reduced motion respected everywhere.

See [Accessibility](accessibility.md) for what these checks can't catch.

## What only people and real devices can show

- **Whether people with neglect can use it safely and comfortably, at home.** That's the one question of the [first pilot](/pilot), now in preparation.
- **How it feels on real glasses, or in a real headset.** Both versions are waiting for their first test on the real thing.
- **Whether Purna's measures agree with standard assessments,** and whether practice changes anything in daily life. Those take bigger studies.

[Evidence and limits](evidence.md#what-comes-next) says what comes first, and what after that.
