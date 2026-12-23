# 06 — Testing

Three layers: **vitest** proves the logic, **LEAF** proves the Lens in the preview, **people** prove the feel. Label every claim "logic proven" or "feel unproven".

---

## 1. Core unit tests (`tools/test`, vitest)

Run: `cd tools && npm ci && npx vitest run --coverage`. Gate: all green, core line coverage ≥ 85%.

| File | Tests |
|---|---|
| `layout.test.ts` | For seeds 1–500 × each preset: whole count per side exact; chipped per side exact; chip sides balanced within each side; every pair ≥ min gap; every item ≥ margin from edges; no item with \|x\| < band; same seed → identical layout; different seeds → different layouts |
| `cue.test.ts` | No hint before `delay`; hint1 exactly once at `delay`; hint2 exactly once at `2·delay`; nothing after hint2 until a lit diya; lighting a diya resets the spell; no hint when `darkLeftWhole = 0`; chipped pinches don't reset; beam −1 after 4 un-hinted left finds; +1 on hint1; clamp 0–3; hint1 with beam at 0 still reports a pulse |
| `path.test.ts` | pearson of a line = ±1, of constants = 0; crossing square diagonals = 1; touching endpoints = 0; zig-zag example = known count |
| `metrics.test.ts` | All lit → CoC ≈ 0, egoAsym 0; only right half lit → CoC > 0.3; known chipped pinches → fp counts; revisit counted once per repeat; timeByColumn on a hand-built event list |
| `engine.test.ts` | Scripted session: start → near (complete) → replay; timeout ends at 90 s; finish() ends early; settings drift/far add phases in order; report validates against the schema shape in 03-ARCHITECTURE §5; JSON size < 64 KB for Hard + far + drift |
| `drift.test.ts` | Every drift item's x strictly decreases over time (DRIFT_DIRECTION = −1); flicker windows don't overlap; pinch during flicker = drift-hit, else drift-miss |
| `report.test.ts` | Summary sentence for 0, 1 and several hints; `logLine` starts with `PURNA_SESSION ` and parses back |
| `wellbeing.test.ts` | Line halving: five lines inside the field, deviation sign and size, unmarked lines, the bisect phase ends by marks or time and adds nothing to the table; pause freezes phase and hints and `durationS` is active time; `breakDue` after 600 s including `priorActiveS`; comfort in the report and in `suggestNext` (tired keeps the level, dizzy drops to Easy, a therapist plan gains the rest line); a chipped pinch within 1 s and 12 cm of a lit one is a slip, others aren't; the large layout fits every seed at every level; dwell needs no engine change |

## 2. Patient bench (`tools/test/bench.test.ts`) — simulated, not clinical

Three scripted players run the same engine on seeds 1–200 (Standard):

| Player | Behaviour |
|---|---|
| Healthy | Sweeps rows left → right, front to back; lights every whole diya; never pinches chipped; turns head toward each target |
| Left neglect | Never attends to items with x < −12 cm unless a hint fired in the last 3 s (then finds one, as patients do with cueing); random order on the right; head stays > −5° |
| Object neglect | Searches like Healthy but treats chipped-on-left diyas as whole (lights them) |

Left neglect details: never attends left of x = −12 cm unless a hint fired in the last 3 s, and even then not past −22 cm; head turns left at most 8° unless just cued.

Assertions (as implemented in `tools/test/bench.test.ts`):
- Healthy, every seed: finds everything; no chipped mistakes; no hints; |CoC| < 0.2; bestR > 0.6.
- Left neglect vs Healthy on the **same layout**, every seed: CoC ≥ Healthy's; less time turned left; at least one hint.
- Left neglect, across 200 seeds: misses at least one left diya in ≥ 95% (measured: 196/200); mean CoC shift > 0.15 (measured 0.198); mean egoAsym > 0.15 (measured 0.223).
- Object neglect, every seed: finds every whole diya; fpChipLeft ≥ 2; fpChipRight = 0; alloAsym ≥ 2; |CoC| < 0.2.

Line halving (100 layouts each, `bisect: true`): healthy −0.1%, left neglect +17.4%, object neglect +5.0%, right neglect −17.4% mean shift; the test checks |healthy| < 3 and |neglect| > 12 with the right sign.

Honest note: with cueing, a mild left-neglect searcher sometimes finds every left diya (4 of 200 seeds). The head-turn and hint measures still separate it on every seed.

## 3. LEAF scenarios (`Assets/Tests`, run in Lens Studio)

All use `PurnaController.seed = 4127`, `autoStart = true`, and the yaw override; c3 uses `fastHints` (delay 1 s). Read results through `getState()`. Run each at least 3 times after a change to the Lens.

| ID | Criterion | Steps | Asserts |
|---|---|---|---|
| c1 | Table sets up | Start (Standard) | 24 items; 6 whole + 6 chipped per side; chipped gaps 3 L + 3 R per side; all \|x\| ≥ 3; table centre (0, −30, −65) ± 0.5 cm; beam at x = −35 |
| c2 | Pinches | Pinch a whole, a chipped, the same whole again | litIds contains the whole; flame enabled; chipped not lit; log has `lit`, `chipped`, `revisit` with side and t |
| c3 | Hints | Light 2 right whole; wait 1.1 s → hint1; wait 1.1 s → hint2; light all left whole; wait 3 s | `hint1Count` 1 then `hint2Count` 1; bell AudioComponent played; no further hints after left complete |
| c4 | Replay | Light 5 diyas in a known order, finish | Replay segment count = 4; segment order matches; missed whole ids pulsing |
| c5 | Report + send | Finish; endpoint = `https://invalid.example/api` | Tiles show the engine's numbers; Logger contains one `PURNA_SESSION ` line that parses; "Couldn't send. Saved to the Logger." visible |
| c7 | Line halving | `bisect: true`; mark each of the five lines at its true middle with a test hook | Lines appear one at a time; phase moves to near after the fifth; Logger session has `bisection.meanDevPct` ≈ 0 |
| c8 | Pause and comfort | `fastHints`; pause during near; wait 3 s; resume; finish; choose Dizzy | No hint and no phase change while paused; resume continues; dizzy text visible; Logger session has `comfort: "dizzy"` and `rest.pauses: 1` |
| c9 | Look to light + large | `input: "dwell"`, `large: true`; yaw override on a whole diya for 1.6 s, then on a chipped one | The whole diya lights, the chipped one only ticks; diyas are `engine.nearSizeCm()` wide; Logger settings have `input: "dwell"`, `large: true` |
| c6 | Right side + objects | Setup Side = Right, Objects = Apples; `fastHints`; light every left whole item only | Beam and bell at the table's right edge; a hint fires while a right whole apple is dark; Logger session has `settings.side = "R"` and `settings.theme = "apples"` |
| a1 | Drift (add-on) | Run drift 5 s at fixed timestep | Every drift item's x decreases each frame; a pinch during a flicker counts |
| a2 | Far board (add-on) | Enable far; light 2 board diyas with far pinch | Report JSON `far` present; Left vs right tile shows Table and Board rows |

If LEAF can move the preview camera in this Lens Studio version, add one extra check to c3 that rotates the camera left and sees yaw > 0. Never depend on it.

## 4. Purna Family tests (`family/test`, `family/web-test`, `family/e2e`)

| Suite | Command | What it proves |
|---|---|---|
| Engine, simulated players, sounds | `cd tools && npm test` | Layouts on every seed and level, hint timing, the adaptive wait, bell loudness, bell-only and beam-only hints, the sound check, both sides, every measure, line halving, pause, comfort, slips, large layout. 99% of the engine's lines |
| Worker and database | `cd family && npm test` | Every API route and error against the real Worker and a local D1; the validator, field by field; keys and links; rate limits; clean-up; the round a therapist chooses, from their page to the next round and used once |
| Website | `npm run test:web` | Pages and components in jsdom, in all five languages: a round without WebGL (the flat drawing), the headset page around a stand-in headset, the family's page, the therapist's page, the printed report, the CSV, how the table moves |
| End to end | `npm run test:e2e` | Real Chrome, as a phone and as a computer, against the built site on `wrangler dev`: a whole round on the live table with touch, mouse and keyboard; hints from both sides; look to light; the sound check; Feel neglect; saving a round, pairing, inviting, sharing, deleting; the therapist choosing the next round and the family playing it; a whole sitting in a simulated Meta Quest 3 (IWER, injected by the test only): two rounds without leaving the headset, with a controller, with hands and with the head alone, in your own room and in the evening one, and what the fullest table costs to draw; *Turn with your head*, with a made-up head turning in front of Chrome's stand-in camera, and the camera going off with the round; five languages with nothing cut off from 320 px; the server down, storage blocked, a real 404; print; and axe (WCAG 2.1 A and AA) on every screen and dialog, light and dark |

In CI the phone and the computer halves of the end-to-end tests run side by side.

**Only what a change affects.** CI (`.github/workflows/ci.yml`) starts with a job that reads which files a pull request changes and runs only the suites they reach: `tools/` runs Core and the bench, `family/` runs the Worker, web and end-to-end suites, and anything in `Assets/Scripts/Core/` (the engine the Lens, the server and the browser share) or the workflow itself runs everything. Docs-only and film-only changes run none. Every push to main and every manual run still runs all of them before Workers Builds deploys. The job summary lists what ran and why. Locally, `npm run test:changed` in `tools/` or `family/` asks vitest for just the test files whose imports reach a file changed since `origin/main` (for example, a change to the try-a-round widget runs 4 of the 14 web test files and no server tests).

The **contract test** runs the real engine with the simulated players through every preset × far board × warm-up and checks each session passes the server's validator and fits in 64 KB, so the Lens and Purna Family can't drift apart.

API coverage:

| Area | Tests |
|---|---|
| Sessions | valid session → 201 + pairCode for unknown device; same device again → same code; linked device → `linked: true`; wrong schema → 400; > 64 KB → 413; non-finite number → 400; bad deviceId → 400 |
| Pairing | good code → familyKey + patient; past sessions linked; expired → 404; reused → 409; name trimmed and capped |
| Me | no/bad key → 401; cards newest first; detail returns full JSON; import works and validates |
| Shares | create → token works on /doctor; expired → 410; revoked → 410; days clamped 1–14; notes 1–1000 chars, appear in /me |
| Delete | DELETE /me with wrong confirm → 400; correct → 204, and every table has no rows for that patient |
| Static | `/api/unknown` 404 JSON (the CSP is checked end to end, since `_headers` is applied by the assets layer) |

## 5. The Lens, by hand (after each change in Lens Studio)

- [ ] Interactive Preview: from the seat, the start card and the middle of the table are in view with the head straight.
- [ ] Turning left with right-drag brings the left lamps into view; turning back hides them.
- [ ] No text, score or timer appears during the task.
- [ ] The bell clearly comes from the left (headphones).
- [ ] The broken rims are readable at 65 cm; nothing is dark.
- [ ] The report reads easily; the buttons are big.

## 6. What tests can't tell

Automatic tests can't say how any of this feels, and nothing here has been tried by someone with neglect. Still to check, on the real thing:

- **A Meta Quest 3 or 3S:** the words' size, where the lamps sit on a real table, pinching from a chair, a fingertip on the shelf's buttons, the bell's direction, the frame rate, comfort over a few minutes.
- **A Samsung Galaxy XR:** whether `/xr` opens at all.
- **An Android phone on `/xr`:** finding the table, tapping things through the camera, and the page's words and buttons over it. The emulator can only stand in for a headset.
- **Snap SPECS:** the same as Quest, and how steady the lamps stay on the table.
- **An iPhone in Safari:** the live table, the sound and the camera. CI has only Chrome.
- **Turn with your head, with real faces:** glasses, beards, headscarves, all skin tones, a lamp behind the chair, a head that already rests to one side. It has only seen a made-up head.
- **People:** first anyone over 65, then a therapist, then people with neglect in a pilot led by a clinic.
