# 03 — Architecture

One engine, three places to play, one data contract:

1. **The engine** (`Assets/Scripts/Core`). Pure TypeScript: where the lamps go, when a hint comes, what counts. Everything below runs these files.
2. **Purna Family** (`family/`, Cloudflare Worker + static assets + D1). The website, a round in the browser (`/play`) and in a headset's browser (`/xr`), the family's page and the therapist's. It keeps the rounds people save.
3. **The Lens** for Snap SPECS (Lens Studio project, built by CLAD). Thin scene components around the engine.

The contract between them is the session JSON, `purna.session.v1` (§5).

---

## 1. Repo layout

```
purna/                                  ← the Lens Studio project folder = the repo root
├── purna.esproj                        (Lens Studio, created by Harsh with Save As)
├── Assets/
│   ├── Scripts/
│   │   ├── Core/                       ← pure TS, no Lens Studio globals (written before CLAD)
│   │   │   ├── PurnaTypes.ts           types, fields, presets, settings, yawFromForward
│   │   │   ├── Rng.ts                  seeded PRNG
│   │   │   ├── Layout.ts               diya placement
│   │   │   ├── CueEngine.ts            hint timing + beam fading + the adaptive wait
│   │   │   ├── SoundCheck.ts           six bells, three per side → bell and beam, or beam only
│   │   │   ├── Drift.ts                warm-up plan (leftward only)
│   │   │   ├── PathMetrics.ts          pearson, segment crossing
│   │   │   ├── Metrics.ts              per-field results, head stats
│   │   │   ├── Report.ts               session JSON, summary sentence, Logger line
│   │   │   ├── Next.ts                 suggestNext(): next session's level and hint delay
│   │   │   ├── Flower.ts               a round as a flower: one petal for each whole thing, in its direction
│   │   │   ├── Look.ts                 look and hold, for anyone who can't pinch
│   │   │   ├── Unseen.ts               a hand the headset can't see: when to ask for it, when to offer another way
│   │   │   └── PurnaEngine.ts          the one object the Lens talks to
│   │   ├── PurnaController.ts          the loop on the glasses: feeds the engine, draws its output
│   │   ├── Kit.ts, Place.ts, Chooser.ts, ThingView.ts, BeamView.ts, ReplayView.ts, FlowerView.ts
│   │   ├── Shapes.ts, Letters.ts, Models.ts, Data/   everything drawn, as plain numbers (no Lens calls)
│   │   ├── Meshes.ts, Brand.ts, Things.ts, Keep.ts, Site.ts, FamilySender.ts
│   │   └── Debug/PurnaSelfTest.ts, Demo*.ts   (off by default)
│   └── Audio/                          light, tick, bell, ui, replay .wav (original, from tools/scripts/sounds.ts)
├── tools/                              ← Node tests for Core and the Lens (vitest) + patient bench
│   ├── package.json, vitest.config.ts, tsconfig.json (Core, ES2019), tsconfig.test.json
│   ├── test/*.test.ts, test/bench.ts
│   └── scripts/bench-chart.ts         draws docs/img/bench.svg from the bench
│       scripts/sounds.ts, make-sounds.ts   synthesise Assets/Audio/*.wav (npm run sounds)
├── family/                             ← Purna Family (Cloudflare)
│   ├── wrangler.toml, package.json, tsconfig*.json, vitest.config.ts, vitest.web.config.ts, vite.config.ts
│   ├── migrations/                    0001 to 0013, applied in order
│   ├── src/worker.ts (entry), src/api.ts (all /api/v1 routes), src/lib/   the server
│   ├── web/     the React app (Vite root): one html file per page, and two templates for the guides and the help pages
│   │   ├── public/   _headers (CSP), logos/, media/ (kit, story, scenes, shots, table, devices), models/, og/, print/, demo/, theme.js
│   │   └── src/      pages/, content/{docs,guides} (Markdown), hooks/, styles.css (Tailwind v4 tokens),
│   │                 components/{brand, site, reading, family, clinic, purna, ui}, lib/ (below), lib/site-text and lib/words (every word)
│   ├── versions/                      saved versions of the whole site (README.md there)
│   ├── scripts/                       what the build adds: pages.ts, head.ts, site.ts, markdown.ts, guides.ts, versions.ts;
│   │   ├── brand/                     what turns the renders into the site's pictures, and makes the logo kit, share pictures, PDFs, screenshots
│   │   ├── make-sample.ts, example-clinic.ts   demo rounds from the real engine and simulated players
│   │   └── move-house.mjs             the day the address changes (docs/15-MOVING-HOUSE.md)
│   ├── samples/*.json                 the same demo rounds, one file each (also used by tests)
│   ├── test/      Worker tests: api, validate, crypto, contract, notify, cleanup (+ helpers, migrations setup)
│   ├── scripts/voice/  records the voice that reads a round aloud (web/public/voice), and listens to it
│   ├── web-test/  component, page and library tests in jsdom
│   └── e2e/       Playwright specs (real Chrome against wrangler dev, phone + desktop)
├── design/blender/                     the scenes every picture and 3D model is made from, as Python for Blender (README.md there)
├── docs/                               start at docs/README.md; docs/img has the README's pictures and the bench chart
├── devpost/                            how the first version was planned and shown: the brief, the story, the film, the build log
├── .github/workflows/ci.yml            core, family, e2e and script checks on every push / PR
├── .github/workflows/live.yml          after each push to main and daily: checks the live site, then opens it in Chrome and plays a round (deploys run in Cloudflare Workers Builds)
├── .github/workflows/switch-version.yml  one button: show everyone a saved version of the site, or today's
├── AGENTS.md, README.md, LICENSE (MIT), .gitignore
```

Core files are imported by Lens scripts with relative paths (`import { PurnaEngine } from "./Core/PurnaEngine"`) and by tests as `../../Assets/Scripts/Core/...`. Lens Studio creates `.meta` files next to them; commit those.

**Core code rules** (so it compiles in Lens Studio and Node): no `window`, `document`, `require`, Node APIs or Lens globals; no `Array.prototype.at`, `structuredClone`, `Object.hasOwn`; no top-level side effects; numbers in cm, seconds, degrees.

---

## 2. Coordinates

- 1 unit = 1 cm. Head starts at (0, 0, 0) looking down −z. +x right, +y up.
- **Field-relative coordinates** `(x, u)`: `x` along the field's width (left negative); `u` along its depth. On the flat table, world = (center.x + x, center.y, center.z + u) (u negative = farther away). On the upright board, world = (center.x + x, center.y + u, center.z).
- **Yaw:** `yawFromForward(fx, fz) = atan2(−fx, −fz)` in degrees; 0 = straight ahead, **positive = turned left**. In Lens Studio the camera looks down its local −Z, so the forward direction is `cameraTransform.back` (verify the sign once in the preview: turning left must give positive yaw).
- **Left / right:** an item is "left" if x < −3 cm, "right" if x > 3 cm (the band between is always empty).

| Field | Centre (cm) | Size (cm) | Lies | Margin | Band |
|---|---|---|---|---|---|
| `NEAR_FIELD` (table) | (0, −30, −65) | 70 × 45 | flat | 4 | 3 |
| `FAR_FIELD` (board) | (0, 0, −200) | 200 × 90 | upright | 12 | 9 |

| Preset | Table whole + chipped | Diya | Min gap | Board whole + chipped |
|---|---|---|---|---|
| easy | 8 + 8 | 6 cm | 8 cm | 6 + 6 |
| standard | 12 + 12 | 6 cm | 8 cm | 8 + 8 |
| hard | 16 + 16 | 5 cm | 7 cm | 10 + 10 |

Board diyas are 18 cm with a 22 cm gap for every preset (24 cm could not fit Hard reliably).

---

## 3. Core API (`Assets/Scripts/Core`)

```ts
// PurnaTypes.ts
export type Side = "L" | "R";
export type ItemKind = "whole" | "chipped";
export type Space = "near" | "far";
export type Phase = "setup" | "bisect" | "drift" | "near" | "far" | "replay" | "report";
export type Cue = "none" | "hint1" | "hint2";
export type PinchKind = "lit" | "chipped" | "revisit" | "marked" | "drift-hit" | "drift-miss" | "ignored";
export type Comfort = "fine" | "tired" | "dizzy"; export type InputMode = "pinch" | "dwell";
export const DWELL_S = 1.5, LARGE_SCALE = 1.3, LARGE_GAP_SCALE = 1.05, BREAK_AFTER_S = 600;

export interface Item { id: number; space: Space; x: number; u: number;
  kind: ItemKind; chip: Side | null; side: Side; sizeCm: number; }
export interface Settings { seed: number; preset: "easy"|"standard"|"hard"|"dense"|"challenge"; hintDelayS: number;
  beamStart: number /*0..3*/; drift: boolean; far: boolean; share: boolean;
  driftS: number /*45*/; nearS: number /*90*/; farS: number /*60*/;
  side: Side; theme: "lamps"|"flowers"|"cups"|"apples"|"biscuits";
  bisect: boolean; bisectS: number /*40*/;      // line-halving warm-up before the table
  large: boolean;                               // items ×1.3, gaps ×1.05, brighter, louder bell
  input: InputMode;                             // "dwell" = look to light (1.5 s)
  priorActiveS: number;                         // active seconds already spent this sitting (break nudge)
  cueMode: "both"|"sound"|"light";              // bell and beam, bell only, beam only (default "both")
  adaptiveDelay: boolean;                       // the wait follows the person's pace from hintDelayS (default false; the Lens and /play turn it on)
  bellVolume: "soft"|"normal"|"loud";           // how loud the bell rings (BELL_GAIN 0.5 / 1 / 1.6; default "normal")
  hand: "L"|"R"|"either";                       // the hand the person means to use (default "either"); each pinch also records its own
  feedback: "replay"|"simple";                  // what the person sees at the end: the replay, or one plain line (default "replay")
  check?: "A"|"B"|"C"|"D"; }                    // a check on this fixed table: see Check.ts. withDefaults then settles the rest
// Challenge = Dense's table; withDefaults also turns drift on and makes hintDelayS at least CHALLENGE_MIN_DELAY_S (10).
export const DEFAULT_SETTINGS: Settings; export function withDefaults(s?: Partial<Settings>): Settings;
export const NEAR_FIELD: Field; export const FAR_FIELD: Field; export const PRESETS: {...};
export function yawFromForward(fx: number, fz: number): number;

// Layout.ts
export function generateLayout(field: Field, whole: number, chipped: number, seed: number,
  sizeCm: number, gapCm: number): Item[];   // deterministic; throws only if 20 reseeds fail

// Check.ts: a table that stays the same, so two results can be laid side by side
export const CHECK_PER_SIDE = 10;                                       // whole ones on each side, and as many broken ones
export function checkItems(form: CheckForm, side: Side, scale?: number): Item[]; // written out as data, mirrored for the right side
export function nextForm(last?: CheckForm | null): CheckForm;           // A, B, C, D and round again
export function checkReach(s): boolean[] | null;                        // which whole ones were found, far left to far right

// CueEngine.ts
export function cueLevel(idleS: number, darkLeftWhole: number, delayS: number): 0 | 1 | 2;
export class CueTracker {
  constructor(delayS: number, beamStart: number, side?: Side, opts?: { adaptive?: boolean; light?: boolean });
  startTask(t: number): void;             // resets the spell
  onLit(t: number, side: Side): void;     // ends the spell; counts un-hinted left finds; may dim beam; tunes an adaptive wait
  update(t: number, darkLeftWhole: number): Cue;   // "hint1"/"hint2" only on the frame it fires; logs the wait used
  readonly beamLevel: number; readonly hint1Count: number; readonly hint2Count: number;
  readonly currentDelayS: number; readonly waitsLog: number[];
}
export function nextWait(currentS: number, startS: number, recentFindS: number[]): number; // halfway to 2 × median, inside adaptBounds

// SoundCheck.ts
export function soundCheckPlan(seed: number): Side[];                  // 3 × "L" + 3 × "R", shuffled
export function scoreSoundCheck(plan: Side[], answers: (Side | null)[], neglected: Side): SoundCheckResult;
// suggested "both" only if ≥ 2 of 3 placed per side and no neglected-side bell heard on the other side; else "light"

// Drift.ts
export const DRIFT_SPEED_CMS = 10; export const DRIFT_DIRECTION = -1;   // leftward, never change
export function planDrift(seed: number, durationS: number): DriftPlan;
export function driftX(item: DriftItem, t: number): number;            // x at time t
export function flickering(plan: DriftPlan, id: number, t: number): boolean;

// Bisect.ts — the optional line-halving warm-up
export const BISECT_LINES = 5; export const BISECT_S = 40;
export interface BisectLine { x0: number; x1: number; u: number; mark: number | null }
export function planBisection(seed: number): BisectLine[];     // 18–30 cm lines, varied offsets, inside the near field
export function deviationPct(line: BisectLine, mark: number): number;   // % of half the line, + = right
export function bisectResult(lines: BisectLine[]): BisectResult;        // { lines, meanDevPct | null }

// PathMetrics.ts
export function pearson(a: number[], b: number[]): number;            // 0 when undefined
export function segmentsIntersect(p1, p2, p3, p4): boolean;          // proper crossings only
export function countCrossings(points: {x:number;u:number}[]): number;

// Metrics.ts
export function fieldResult(field: Field, items: Item[], events: PinchEvent[], endedBy: EndedBy): FieldResult;
export const SLIP_S = 1, SLIP_CM = 12;   // a chipped pinch this soon and this close after a lit one → slip: true
export function headStats(samples: {t:number; yaw:number}[]): HeadStats;

// Report.ts
export const SESSION_SCHEMA = "purna.session.v1";
export function summarySentence(s: SessionJson): string;
export function logLine(s: SessionJson): string;                     // "PURNA_SESSION {json}"

// Next.ts — what to try next time (setup panel preselects it)
export interface SessionBrief { preset; hintDelayS; leftHits; leftTotal; rightHits; rightTotal; hints; side?; comfort? }
export function briefOf(s: SessionJson): SessionBrief;               // keep the last 3 in persistent storage
export function suggestNext(recentNewestFirst: SessionBrief[]): NextStep;  // { preset, hintDelayS, side, change, reason }
// a hard round on Dense → the level from before it (or Hard); tired last time → same level; dizzy → Easy, "Felt dizzy last time. Rest first, then try Easy."
// chooseNext(plan, recent): a therapist plan wins, with " Felt dizzy last time: rest first." added after a dizzy session
// standingNow(plan, { dizzy, unwell }, recent): what a plan that stands comes to for the next round, or null for Purna's own (§6.2)
// A check doesn't move the level of practice, but how it felt still counts. nextCheck(recent): the table for the next one

// PurnaEngine.ts — the only object the Lens needs
export class PurnaEngine {
  constructor(settings?: Partial<Settings>);
  readonly settings: Settings; readonly phase: Phase;
  start(t: number): EngineFrame;                       // leaves setup, enters drift|near
  tick(t: number, yawDeg: number): EngineFrame;        // call every frame
  pinch(t: number, itemId: number, yawDeg: number): PinchKind;
  finish(t: number): EngineFrame;                      // ends the current task early (Finish/Done)
  pause(t: number): void; resume(t: number): void;     // open palm / panel; task and hint clocks stop
  activeSeconds(t: number): number;                    // time not paused; durationS uses it
  bisectLines(): BisectLine[]; mark(t: number, index: number, x: number): PinchKind;   // line halving
  setComfort(c: Comfort): void;                        // the end-of-session check
  nearSizeCm(): number;                                // item size after the large option
  items(space: Space): Item[];                          // current layout
  litIds(space: Space): number[];                       // lit whole + nothing else
  replay(): { order: number[]; missed: number[] };      // table only
  report(startedAtIso: string, sessionId: string): SessionJson;   // valid once phase is replay/report
}
export interface EngineFrame {
  phase: Phase; phaseChanged: boolean; cue: Cue; beamLevel: number;
  paused: boolean; breakDue: boolean; cueSide: Side;
  bisectLine?: { index: number; line: BisectLine };     // the line to mark, during "bisect"
  drift?: { id: number; x: number; u: number; flicker: boolean }[];
}
```

Engine rules (match `01-PRD.md` L2–L14):
- `tick` ends a task when every whole item in it is lit (`endedBy: "complete"`) or its time limit passes (`"timeout"`); `finish` gives `"finish"`. After the last task the phase goes to `replay`; the Lens moves to `report` when the replay ends (`engine.showReport()` is not needed: the Lens just shows the card).
- Hints run only in `near` and `far`. `darkLeftWhole` counts whole items with `side === "L"` not yet lit in the current field.
- Yaw samples are recorded at most 10 times a second.
- `bisect` runs first when `settings.bisect`: one line at a time, ends after the last mark or `bisectS`. It gives no hints and adds nothing to the table measures.
- While paused, `tick` returns `paused: true` and changes nothing; `resume` shifts the task start and the cue timers by the paused time. `breakDue` turns true once `priorActiveS + activeSeconds ≥ BREAK_AFTER_S`.
- However late a frame comes, no phase lasts longer than its own limit: what's past it isn't part of `durationS`, and a press after it is `ignored`. The record holds at most what Purna Family takes (400 presses on ones already pressed, a day of pauses), so no round the engine makes is ever turned away; `family/test/contract.test.ts` holds it to that.
- `check` makes the round a check: always lamps, the Dense level's sizes, one of the four tables in `Check.ts`, no hints at all (no bell, no beam, no centre tone), no warm-up, and 300 s (`CHECK_LIMIT_S`) instead of 90. It ends when everything is found, on `finish`, or then. `seed` is the table's number, so nothing in it is random. The person is shown the rule again before every one, and nothing on the screen counts.
- `input: "dwell"` changes nothing in the engine: the Lens calls `pinch` after 1.5 s of gaze on an item, and the session records `input` so the therapist knows.

---

## 4. Lens scene and components

The scene file holds almost nothing: the camera, Snap's Interaction Kit, a stand-in table that marks the table's place while building (hidden when the Lens runs), and one object, `Purna`, with `PurnaController`. `Demo` and `Debug` are switched off. Everything else is made by scripts at run time:

```
Purna                          PurnaController
Table                          where the person put it, turned to them once
├── Shelf                      Kit.ts: the title, the line and the buttons, past the far edge
├── Front                      Chooser, the lesson or FlowerView, where they're easiest to see with the words
└── Round                      ThingView × 16 to 40, BeamView, ReplayView, one corner button
```

**The loop** is `PurnaController.screen`: `place` → `choose` → `learn` (once) → `round` ⇄ `paused` → `replay` → `feel` → `flower` (or `rest`, when dizzy) → `choose` again, or `bye`. If the first screen can't be made, a plain round starts by itself, so there's always something to practise with.

**In a round, every frame:**
1. `yaw` = the head's direction from straight at the table (`yawFromForward`, less the way the table faces), or `yawOverrideDeg` in tests.
2. `f = engine.tick(now(), yaw)`.
3. `BeamView.setLevel(f.beamLevel)`. On `hint1`: the bell and two swells of the light, as far as the cue mode allows; on `hint2`: the light goes to the middle and back. Each shows its words.
4. When the phase turns to `replay`, `ReplayView` plays `engine.replay()` and `engine.attention()`.

**A pinch** (or a look held on something) calls `engine.pinch(t, id, yaw, hand)`: `lit` → `ThingView.find()`, `chipped` → a tick, `revisit` → nothing.

**After "How did that feel?"** `engine.report()` makes the session: one line in the Logger, kept for *Send to family*, and its flower from `Core/Flower.ts`.

**What stands for each thing** is one table, `Meshes.ts`: the model from Blender in `Data/Models.ts`, or the shape made in code. Both are plain triangles in the same format, so either can stand in for the other.

**Snap's Interaction Kit** does all the pointing and pinching: a button or a thing is a collider and an `Interactable`. Nothing is destroyed inside one of its events; it waits for the next frame.

**For tests** `PurnaController` has `useYawOverride` and `yawOverrideDeg`, `seed`, `autoStart`, `showIntro`, `fastHints` (hints after 1 s) and `lookOverride`; `getState()` says everything that's on the glasses, as words and numbers.

---

## 5. Data contract: `purna.session.v1`

Printed to the Logger as one line `PURNA_SESSION {json}` and POSTed to Purna Family. All coordinates are field-relative cm, rounded to 0.1. Max size 64 KB.

`lensVersion` also says where a round was played: `0.1.0` on glasses, `0.1.0-web` on a screen (`/play`), `0.1.0-web-head` there when the camera turned the view with the head, `0.1.0-webxr` in a headset's browser (`/xr`). On a screen the yaw is the view, not the head: turned by hand, or by the camera, which goes 1.2 times as far as the head did. The therapist's page, the CSV (`played_on`) and the printed report say which it was (`playedOn` in `lib/session.ts`).

```json
{
  "schema": "purna.session.v1",
  "sessionId": "s_lx3k9q_8f2a",
  "lensVersion": "0.1.0",
  "startedAt": "2026-12-03T09:30:12.000Z",
  "durationS": 131.4,
  "settings": { "preset": "standard", "hintDelayS": 6, "beamStart": 3, "drift": false, "far": false, "seed": 4127, "side": "L", "theme": "lamps",
                "bisect": true, "large": false, "input": "pinch", "cueMode": "both", "adaptiveDelay": true, "bellVolume": "normal", "alertTone": false, "hand": "R", "feedback": "replay" },
  "near": {
    "endedBy": "complete",
    "items": [ { "id": 0, "x": -24.6, "u": 8.2, "kind": "whole", "chip": null, "side": "L" } ],
    "events": [ { "t": 3.42, "id": 7, "r": "lit", "yaw": 3.1 }, { "t": 4.01, "id": 9, "r": "chipped", "yaw": 3.0, "slip": true },
                { "t": 38.2, "id": 2, "r": "lit", "yaw": -21.4, "cued": true } ],
    "leftHits": 9, "leftTotal": 12, "rightHits": 12, "rightTotal": 12,
    "fpChipLeft": 2, "fpChipRight": 0, "revisits": 1,
    "egoAsym": 0.143, "alloAsym": 2, "coc": 0.21,
    "bestR": 0.82, "crossings": 1, "meanStepCm": 14.3,
    "timeByColumnS": [9.8, 3.1, 2.4], "possibleSlips": 1, "cuedFinds": { "left": 2, "right": 0 }
  },
  "far": null,
  "drift": null,
  "head": { "maxLeftDeg": 24.1, "maxRightDeg": 17.9, "pctTimeLeft": 0.38,
            "attention": [0, 0, 0.01, 0.02, 0.04, 0.08, 0.15, 0.2, 0.18, 0.14, 0.1, 0.05, 0.02, 0.01] },
  "cues": { "hint1": 2, "hint2": 1, "beamEnd": 2, "waits": [6, 4.5], "delayEndS": 4.5, "firstHintS": 31.4 },
  "soundCheck": { "leftCorrect": 3, "leftTotal": 3, "rightCorrect": 3, "rightTotal": 3, "wrongSide": 0, "missed": 0, "suggested": "both" },
  "bisection": { "lines": [ { "x0": -20.1, "x1": 4.9, "u": 6, "mark": -4.2 } ], "meanDevPct": 18.4, "corrections": 1 },
  "rest": { "pauses": 1, "pausedS": 12.5 },
  "hand": { "asked": 1, "waitedS": 6.2 },
  "comfort": "tired",
  "summary": "Found 9 of 12 on the left and 12 of 12 on the right. 3 hints. Turned up to 24° left. Marked line middles 18% to the right."
}
```

Field definitions:
- `settings.side` (optional; older builds leave it out, meaning `"L"`): the neglected side, `"L"` | `"R"`. Hints, the beam and the warm-up point there; every measure below is the same either way, so left and right sessions compare directly. The summary's last clause names the turn toward that side.
- `settings.theme` (optional; absent means `"lamps"`): what sits on the table, `"lamps"` | `"flowers"` | `"cups"` | `"apples"` | `"biscuits"`. Only the look changes: chipped lamps and cups, daisies with torn petals, bitten apples and biscuits, with the gap on the left or right exactly as before.
- `settings.check` (optional; only on a check): the table it was on, `"A"` to `"D"`. Then `preset` is `"dense"`, `theme` is `"lamps"`, and every hint count is 0: the validator refuses a check with a hint in it. Two checks can be compared as they stand; a check and a round of practice can't, so the pages keep them apart (`checksOf` and `practiceOf` in `lib/checks.ts`).
- `events[].r`: `lit` | `chipped` | `revisit` (one that was pressed before, whole or broken; the same one again within 0.8 s is the same press, and isn't kept). `revisits` counts only the whole ones; until 24 December 2026 it counted both, and `wentBack` (Core `Metrics.ts`) reads either. `t` = seconds since that task started.
- `leftHits/rightHits`: lit whole diyas per side; `*Total`: whole diyas per side.
- `fpChipLeft/Right`: chipped diyas pinched, by the side the **gap** is on (object-centred).
- `egoAsym = (rightHits − leftHits) / (leftHits + rightHits)`, 0 if no hits. Positive = right bias.
- `alloAsym = fpChipLeft − fpChipRight`. Positive = missing the left of objects.
- `coc` (Centre of Cancellation) = mean over lit whole diyas of `2·(x − xmin)/(xmax − xmin) − 1`, where xmin/xmax are the field's usable edges. −1..+1; positive = found mostly on the right. `null` if nothing lit. The therapist view and CSV also show the **absolute CoC**, `|coc|` (Core `absoluteCoc`, 0..1): the size of the bias whichever way it points. Read together, a large absolute CoC with a CoC away from the neglected side may be overcompensation. Derived, so it isn't stored.
- `bestR` = max(|pearson(order, x)|, |pearson(order, u)|) over lit whole diyas; `null` if fewer than 3.
- `crossings` = proper intersections between non-adjacent segments of the lit path.
- `meanStepCm` = mean distance between consecutive lit diyas.
- `timeByColumnS` = mean seconds to find a lit diya in the left / centre / right third (time since the previous lit, or task start); `null` entries if none.
- `drift` (add-on): `{ "flickers": 12, "hits": 9, "misses": 2 }`: how many glowed, how many of those were touched, and presses on one that didn't glow. From a browser (`family/web/src/lib/follow.ts`) it also has `s` (how long it took, without pauses), `felt` (the same three answers as `comfort`, asked before the table) and `at` (when it ended). It's played before the round and goes along in the next round's record. `durationS` counts it, unless that round was in another sitting or was stopped within 15 seconds. If it made them dizzy there was no round, and it comes with a later one. A check never has it.
- `head.pctTimeLeft` = share of yaw samples during tasks with yaw > 5°.
- `settings.bisect`, `settings.large` (optional booleans) and `settings.input` (optional, `"pinch"` | `"dwell"`): which options the carer turned on. Absent means off and pinch.
- `events[].slip` (optional, only ever `true`) and `near.possibleSlips` / `far.possibleSlips` (optional integers): a chipped pinch within `SLIP_S` = 1 s and `SLIP_CM` = 12 cm of the previous lit pinch. It still counts in `fpChip*`; the flag only tells the therapist it may be a slip of the hand.
- `bisection` (optional): the line-halving warm-up. Up to 12 lines with `x1 > x0`, `mark` in cm or `null` if not marked; `meanDevPct` = mean over marked lines of `(mark − mid) / half-length × 100`, positive = right, `null` if none marked. The summary adds "Marked line middles N% to the right/left." when it isn't null. `corrections` (optional, 0 or more): how many marks were moved (a line marked again) or taken back with Undo before the warm-up ended, which only ends 3 s after the last line is marked so that mark can still be fixed.
- `rest` (optional): `pauses` taken and `pausedS` spent paused. `durationS` counts active time only.
- `hand` (optional; only from a headset or glasses, and only when it happened): the headset saw no hand for 10 s while a hand was all there was to press with, so the person was `asked` to lift it, and the round waited `waitedS` in all (Core `Unseen.ts`). While it waits no hint comes and no time runs out, so a lamp nobody could press never reads as one they didn't notice. It ends when a hand is seen, when anything is pressed, or after 8 s, when look and hold is offered instead. `durationS` and every `t` leave the wait out.
- `comfort` (optional): the end-of-session check, `"fine"` | `"tired"` | `"dizzy"`. The session card on the family site shows tired and dizzy; the therapist can leave those sessions out of the trend; `Next.ts` uses it.
- `settings.hand` (optional; absent means it wasn't asked): `"L"`, `"R"` or `"either"`, the hand the person said they would use. `near.events[].hand` (optional, `"L"` or `"R"`): the hand that made that pinch, as Spectacles Interaction Kit reported it; the browser and look to light leave it out. `near.hands` (optional, `{ left, right }`): pinch counts per hand, present only when at least one pinch recorded its hand.
- `settings.cueMode` (optional; absent means `"both"`): how hints reached the person, `"both"` (bell and beam), `"sound"` (bell only; Hint 2 rings again, the beam stays off) or `"light"` (beam only, no bell). `settings.adaptiveDelay` (optional; absent means fixed): whether the wait before a hint followed the person's pace, starting from `hintDelayS` (Core `CueEngine.ts`, PRD L4b). `settings.bellVolume` (optional; absent means `"normal"`): `"soft"`, `"normal"` or `"loud"`. `settings.feedback` (optional; absent means `"replay"`): what the person saw at the end, the replay then the report card, or `"simple"`, one plain line from Core `simpleLine` that counts what was found and names no side. `settings.preset` may also be `"challenge"` (from Dec 2026).
- `cues.waits` (optional): the wait each Hint 1 actually used, seconds to 0.1, in order (up to 100). `cues.delayEndS` (optional): the wait at the end of the session. Logged so the timing can be studied rather than assumed. `cues.firstHintS` (optional): seconds into the table task when the first hint came, or `null` when none came there; absent in older sessions. With the pinch log it gives "found before the first hint": whole items on the neglected side lit before then (`foundBeforeHint` in `Report.ts`).
- `events[].cued` (optional, only ever `true`, on `lit` events) and `near.cuedFinds` / `far.cuedFinds` (optional, `{ left, right }`; every new session has them): a find that came after a hint in its stuck spell, rather than on the person's own. Kept apart so a person who learns to wait for the bell instead of searching shows up as a rising cued share, even while the totals look fine (Core `findsAfterHint`; therapist view "Found after a hint"; CSV `cued_left`, `cued_right`). Absent in older sessions.
- `settings.alertTone` (optional; absent means off) and `cues.centreTones` (optional, only when it was on): with the centre tone on, every second Hint 1 is the bell from straight ahead with no beam, an alerting cue with no direction, instead of the bell from the neglected side (PRD L4c). `centreTones` counts them, at most `hint1`. Ignored when hints are the beam alone.
- `soundCheck` (optional): the 20-second check before the session (Core `SoundCheck.ts`): bells placed correctly per side out of three, how many were heard on the opposite side (`wrongSide`) or not heard (`missed`), and the hint it suggested (`"both"` or `"light"`). A quick screen to choose the hint, not a hearing test.
- `head.attention` (optional; older builds leave it out) = Core `attentionMap`: during the table task only, the share of yaw samples whose view centre landed on each of 14 strips of the table (5 cm each, left edge first). A yaw θ points at x = −65·tan θ on the table's centre line; turns past an edge count for the edge strip. The validator accepts 1–32 numbers from 0 to 1.

---

## 6. Purna Family

### 6.1 Cloudflare setup (`family/wrangler.toml`)

```toml
name = "purna-family"
main = "src/worker.ts"
compatibility_date = "2026-11-01"
routes = [
  { pattern = "purna.byharsh.cv", custom_domain = true },
  { pattern = "purna.tech", custom_domain = true },             # the next address: docs/15-MOVING-HOUSE.md
  { pattern = "www.purna.tech", custom_domain = true },         # goes to purna.tech (web/public/theme.js)
  { pattern = "purna.dualmindlab.tech", custom_domain = true }, # the earlier address, kept for sent links and older Lens builds
]

[assets]
directory = "./public"
run_worker_first = ["/api/*", "/hackathon/*"]                 # saved versions run in a box of their own (src/worker.ts)

[[d1_databases]]
binding = "DB"
database_name = "purna"
database_id = "<filled by the laptop agent>"
migrations_dir = "migrations"

[[durable_objects.bindings]]                    # the rooms for watching along (§6.5)
name = "ROOMS"
class_name = "WatchRoom"

[exports.WatchRoom]
type = "durable-object"
storage = "sqlite"
```

Once a version with `WatchRoom` in it is live, Cloudflare can't roll the Worker back to one from before it. To go back, deploy older code with the class still in it. The button that switches between versions of the site (`family/versions`) isn't affected: every version is in the same Worker.

The Worker answers `/api/*` only; everything else is static assets (`env.ASSETS.fetch(request)`).

### 6.2 API (`/api/v1`)

Auth: `Authorization: Bearer <familyKey>` for `/me/*`; `Bearer <shareToken>` for `/doctor*`. Keys and tokens are 32 random bytes, base64url; only their SHA-256 is stored.

| Method + path | Auth | Body | Response |
|---|---|---|---|
| `POST /sessions` | none (from the Lens) | `{ deviceId, session }` | `201 { sessionId, linked, pairCode? , pairExpiresAt? }` |
| `POST /pair` | none | `{ code, name, key? }`: the key the page will have, 32 random bytes in base64url, if whoever asks has chosen one | `200 { familyKey, patient: { name } }`, and the same again for the same code with the same `key` · `404` bad/expired code · `409` already paired · `429 many_wrong` while typed codes have to wait (below) |
| `GET /me` | family | – | `{ patient, sessions: [SessionCard], total, notes: [Note], shares: [Share], ended: [Share], noticed: [{ day, kinds }], plan, standing, amount }` (the last three: what a therapist set, below): the newest 200 rounds, 100 notes and 90 days (`LISTED` in `src/lib/round.ts`), and `total`, how many rounds there are in all. `ended` are the links that ran out in the last 30 days and weren't stopped |
| `GET /me/all` | family | – | The same with nothing left out, for a file of the whole page; 10/min per family |
| `GET /me/sessions/:id` | family | – | `{ session }` (full JSON) |
| `DELETE /me/sessions/:id` | family | – | `204`: that one round is gone, for the family and for the therapist's link · `404` when it isn't on this page |
| `POST /me/import` | family | `{ session, now? }`: `now` is what time the device thinks it is | `201 { sessionId }`, or `200` with `duplicate: true` when it's on the page already; a round played after the therapist's plan was set uses the plan up, also when the device's clock is hours off |
| `PUT /me/noticed` | family | `{ day, kinds }`: a calendar day (`YYYY-MM-DD`) in the last 60 days, or tomorrow; kinds from `plate`, `bumped`, `person`, `dressing`, `reading`, `pills`, or `none` alone | `200 { day, kinds }`: that day is now exactly this set; `[]` clears it. `400 bad_day`, `400 bad_kinds`; 20/min per family |
| `POST /me/shares` | family | `{ days?: 7 }` (1–90) | `201 { id, token, expiresAt }` (token shown once) |
| `PATCH /me/shares/:id` | family | `{ days?: 7 }` (1–90, from now) | `200 { id, expiresAt }`: the same link, for longer, or again after it ran out. `404` once it was stopped |
| `DELETE /me/shares/:id` | family | – | `204` |
| `DELETE /me` | family | `{ confirm: <display name> }` | `204` (everything removed) |
| `GET /doctor` | share | – | `{ patient: { name }, sessions: [full JSON], total, notes, noticed, plan, standing, amount }`, as much of each as `GET /me` lists · `410` expired/revoked |
| `POST /doctor/notes` | share | `{ text }` (1–1000 chars) | `201 { id, createdAt }`. The same words through the same link within ten minutes are the same note, sent again because the answer got lost: `200`, with the first one's |
| `DELETE /doctor/notes/:id` | share | – | `204`: a therapist takes a note back. Only the link that wrote it can, for as long as it works; `GET /doctor` marks those `mine: true`. `204` also when it's gone already. `404` for any other |
| `POST /doctor/plan` | share | `{ preset, hintDelayS, side?, cueMode?, adaptiveDelay?, bellVolume?, feedback? }` (easy/standard/hard/dense/challenge; 4, 6 or 10; side "L" or "R", default "L"; cueMode "both", "sound" or "light", default "both"; adaptiveDelay default true; bellVolume "soft", "normal" or "loud", default "normal"; feedback "replay" or "simple", default "replay"), and `stands?: true` for every round until they change it | `201 { plan, standing }`: what comes next now, and the one that stands. A plan is `{ preset, hintDelayS, setAt, side, cueMode, adaptiveDelay, bellVolume, feedback, check, follow?, stands? }`. It replaces an earlier one of the same kind and leaves the other |
| `POST /doctor/plan`, for a check | share | `{ check: true, side?, feedback? }` | `201 { plan, standing }`, the plan with `check: true`; the rest of it is what a check fixes. `400 bad_stands` with `stands: true`: a check is for one round |
| `DELETE /doctor/plan` | share | `{ stands }`: the one that stands, or the one for the next round. Without a word, as pages from before 25 December 2026 ask: the one that comes next | `200 { plan, standing }`, as they are after it |
| `PUT /doctor/amount` | share | `{ minutes, days }`: 5, 10, 15, 20 or 30, on 1 to 7 days a week | `200 { amount: { minutes, days, setAt } }`; 10/min per link |
| `DELETE /doctor/amount` | share | – | `204`: Purna's own suggestion again |
| `GET /devices/:deviceId/next` | none (from the Lens) | – | `{ plan, standing }`, each `null` when there is none; 20/min per device, counted apart from its uploads. No CORS: the Lens asks through Lens Studio's `InternetModule`, which isn't a browser, so no website has to read it |
| `POST /notify` | none | `{ email, device, lang? }` (quest, specs, galaxy or metaglasses) | `200 { ok: true }`, the same for an address already on the list; 10/min per caller |
| `DELETE /notify` | none | `{ email, device }` | `204`, the same whether or not it was there |
| `POST /headsets` | none | a report from `/xr?test`, `purna.headset.v1` (`lib/xr-report.ts`) | `201 { ok: true }` · `400 bad_report`; 10/min per caller |
| `POST /along` | none | – | `201 { room, key, until }`: six letters for whoever may watch, and a key only the page that plays keeps · `503` when no free letters turned up; 10/min per caller |
| `GET /along/ABCDEF`, `GET /along/ABCDEF/own` | the letters; `/own` also shows its key in its first message | WebSocket | What's said on it is in `web/src/lib/along.ts`. Only a page from this site may open one (`Origin`); 10/min per caller for each of the two |
| `GET /health` | none | – | `{ ok: true, db, version }`: it asks the database. `db` is `ok`, or `empty` when nobody's page is in it, which on the live site means it's the wrong one (`live.yml` fails then). `503 { ok: false, db: "down" }` when it doesn't answer or has no tables, and `503` with `shut: true` while the door is shut |

**A shut door:** with the variable `SHUT` set to `yes` (`wrangler.toml`), every address but `/health` answers `503 shut`. The pages take that for a line that's down: a round somebody saves waits on their device, and goes once the door is open. **What was deleted** (a page, a round, a note, a link that was stopped) leaves its random name in `gone`, in the same transaction, for 30 days: if Cloudflare ever puts the database back to an earlier minute, `scripts/put-back.ts` deletes the same things again. When either is needed: [`18-IF-SOMETHING-GOES-WRONG.md`](18-IF-SOMETHING-GOES-WRONG.md).

`SessionCard` = `{ id, startedAt, preset, hintDelayS, summary, leftHits, leftTotal, rightHits, rightTotal, leftPct, rightPct, coc, hints, maxLeftDeg, maxRightDeg, side, comfort, endedBy, petals, check, alone, on, large, adaptive, cueMode, durationS }`. `alone` is how many of those on the side they miss were found without a hint (`null` for a check and for older rounds), and `on` is where it was played (`browser`, `headset` or `glasses`); both are worked out in `src/lib/round.ts`, for the server and the pages alike. `check` is the table's letter, or `null` for a round of practice. `petals` is the round's flower as text, `"110111/111111"`: which of the whole ones were found, the left side then the right, each from the far edge of the table to the near one (`src/lib/petals.ts`, kept in `sessions.petals` since `migrations/0009_petals.sql`; `null` on rounds saved before that, whose flower is drawn from the counts). `GET /me` and `GET /doctor` also return `plan` (or `null`).

**What the family noticed:** six things a family can tap for a day (food left on one side, bumped into something, missed someone or something on that side, missed a sleeve or half the face, missed words when reading, missed pills), or "nothing today". One row per family, day and kind in `noticed` (`migrations/0008_noticed.sql`), so sending a day again changes nothing; if two people save the same day at once, the later set stands, whole. `noticed` in `GET /me` and `GET /doctor` is the last 90 days, newest first, kinds always in the order above; a day nobody said anything about isn't in it, and `["none"]` means someone looked. These are the family's own notes, not a validated scale: nothing adds them up into a score. Removed by Delete everything.

**Therapist plan:** the doctor link can set the next session's level, hint delay and neglected side (`side`, added in `migrations/0003_plan_side.sql`; existing plans are left). The Lens asks `GET /devices/:deviceId/next` when its setup panel opens and preselects it with Core `chooseNext(briefs, plan)` ("Set by your therapist on 3 Dec: Easy, hint after 4 s." or "…, right side."); without a plan, or offline, it falls back to `suggestNext`. In the browser, `/play` asks `GET /me` when the device has a family key, offers the plan before the next round (`withPlan` in `lib/play-settings.ts`) and plays it once. The next session from that patient's glasses, or the first round saved from a browser that was played after the plan was set, uses the plan up: `used_by` (`migrations/0012_plan_used.sql`) names that round, and nobody is offered the plan again. If the family deletes the round, because a grandchild played it, say, the plan waits again; a page on one device does the same (`used` in `lib/on-device.ts`). The next plan replaces it. A plan for a check (`plans.check_next`, `migrations/0010_check.sql`) is used up only by a check, and a plan for practice only by practice. The plan can also set what the person sees at the end, the replay or one plain line (`feedback`, `migrations/0006_plan_feedback.sql`). One row per patient in `plans` (`migrations/0002_plans.sql`), removed by Delete everything.

**What a therapist sets that lasts** (`migrations/0015_lasts.sql`). A weekly visit and a round most days: a plan for the next round alone decides one round in seven. So there are two more things, each a column of JSON on `patients`, empty until somebody sets it: `standing`, a plan for every round, and `amount`, how much to practise. They're read with the page's own row, so they cost no question of their own, and they go with it (Delete everything, and again after a put-back).

- **What comes next is worked out in one place,** `chosen` in `src/api.ts`: the plan for the next round while it waits, and otherwise the one that stands, as `standingNow` (Core) lets it. Everybody finds it in `plan`, so glasses and pages from before follow it without knowing the word. `standing` is the choice as it was set, with `aside` or `unwell` when it isn't followed just now. Nothing uses it up.
- **After a dizzy round it steps aside.** A round, or the warm-up before one, that felt dizzy and came in after it was set puts it aside until it's set again: anything else would undo "rest first, then Easy". Until then it still says how hard a round may be at most: where Purna's own would be harder, the choice comes with `eased`, at Purna's level or its own, whichever is easier. A round that felt fine doesn't bring it back, and neither does a note. It counts from when a round **came in** (`received_at`): a tablet's clock can be wrong, and a round that was played before and sent after is one the therapist hadn't seen.
- **For 24 hours after a round that felt tired or dizzy** it's never harder than what Purna itself would give: the smaller table and the shorter wait of the two, and no warm-up (`eased: true`). Twenty-four hours, because the server doesn't know the family's day.
- **None of that is stored.** It's read off the rounds each time. So when the family deletes a dizzy round that was a grandchild's, it never happened.
- **A device knows of rounds the server doesn't.** `standingHere` (`lib/use-family.ts`) adds those of this tab and those that wait to be sent. When a dizzy round isn't saved at all, its time stays in `purna.here` until the choice is set again, because people close the page after "Stop for today". The glasses remember the same (`Keep.ts`).
- **It ends with the link it was set with:** at once when the family stops that link, and with its record, 30 days after it ran out (`src/cleanup.ts`). Nobody could change it any more.
- **The amount** stands in place of "about ten minutes, most days" wherever the family reads one, and beside what they did on the therapist's page. `amountFor` in `lib/ten-minutes.ts` is the one place that knows which. A rest is suggested after ten minutes all the same, and nothing says that a day was missed. The glasses aren't told, because nothing there speaks of an amount.

**Pairing flow:** a session from an unknown `deviceId` is stored unlinked; the device gets a code of six characters (alphabet `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, 72 h). It's kept as `PETAL-7K3P9W` and sent as `7K3 P9W`: two threes to read out, on one line of the glasses. With a word in front it would be wider than the 27 degrees that older Spectacles show, and on two lines taller than their view (`tools/test/lens.test.ts` holds it to both). The Lens shows whatever it's sent. Later sends from the same unpaired device get the same code until it expires, then a fresh one. `POST /pair` accepts the code typed loosely (`7k3p9w`, `7K3-P9W`, and the older `PETAL-7K3P` and `DIYA-7K3P` until their 72 hours are over), creates the patient, links the device and all its earlier sessions. The code is **kept** on the paired device so a second attempt gets `409 Already paired` rather than `404`. A weak line can swallow the answer to `POST /pair`, and with it would go the only key there is. So our own pages choose the key and write it down before they ask (`lib/making.ts`, `purna.making`): the same code with the same key opens the same page again, also from another window or after a reload. Later sessions from that device link automatically. A resend of the same `sessionId` from the same device is a no-op `200`, and so is a round that's on the page these glasses belong to already. From another device it's `409`, with one exception: the same round, word for word, that's on nobody's page yet moves to the new device. That's a browser whose first save was cut off between `POST /sessions` and `POST /pair`, trying again. `POST /me/import` takes such a round onto the page in the same way.

**Two things at the same moment:** which page a round goes to is looked up in the statement that keeps it (`insertSession`), never before. So a round that's sent while somebody types the glasses' code is on their page, and the same round sent twice at once is kept once, and both hear that it's there. The answer is read back in the same transaction: it says what's there, not what was meant. Whatever a therapist keeps through a link asks in the same statement whether the link still works (`WORKS`): what a stopped link had set for every round, nobody could change any more. And when a page is deleted while something is on its way to it, the database refuses the row (a foreign key), and the router says what that means: `401` with the family's key, `410` with a link. `test/at-once.test.ts` does the second thing before each question the first one asks the database (`during` in `test/helpers.ts`); a new route that writes belongs in there too.

**Guessing codes:** six characters from 31 make 887 million codes, each good for 72 h. One caller gets 20 tries a minute (§6.4), and everybody together 300 wrong ones in ten minutes. After that every typed code is refused for an hour, right or wrong, with the same answer (`countTry` in `src/api.ts`). So somebody who keeps at it for all 72 hours, from any number of addresses, gets about 21,600 tries at a code that's more than ten minutes old: 1 chance in 41,000.

- **Honest families don't pay for it.** A code less than ten minutes old always goes in, so a browser that saves its first round (it sends its code straight back) and a family that types what the glasses show now never wait for somebody else's guessing. Only a family that comes back to its code later may have to wait, an hour at most. Nobody can shut the others out alone: one address gets 200 tries in those ten minutes. The price: for its first ten minutes a code can still be guessed at 20 tries a minute from each address, so somebody with a thousand of them would have 1 chance in 4,400 at it.
- **Not by code:** whoever guesses tries each code once, so a count per code would never reach two.
- **Where it's counted:** in one Durable Object (`another` in `src/room.ts`), because Cloudflare's rate limits count per location. It's the class the rooms use, under a name no room can have: a class of its own would be one more thing the Worker couldn't be rolled back past. If it can't be reached, only codes less than ten minutes old go in.
- **The codes of four** from before 24 December 2026 work until their 72 hours are over, the last of them on the 27th. They have a count of their own that stops after ten (1 chance in 1,280 over all 72 hours). Then `isOldPairCode` and what hangs on it can go.

**Device ID** (Lens): 16 random bytes hex, stored with persistent storage if the platform provides it (check on device; in the preview it may be new each run, which only means a new pairing code; fine for the demo).

**A key for each pair of glasses (how it would go; not built).** Today the `deviceId` is all it takes to add rounds to the page those glasses are linked to, and to read or use up the plan that waits there. It's 128 random bits and no answer ever contains it, so nobody guesses it. But it travels with every round, and nobody can change it. Before glasses are used in a clinic, each pair gets a key, and the contract with the Lens changes like this:

1. **Made once, by the server.** The first `POST /sessions` from a device the server doesn't know answers with `deviceKey`, 32 random bytes, beside the code. The server keeps its SHA-256 in `devices.key_hash` (a migration that only adds the column), the Lens keeps the key in its persistent storage. The glasses can't make it: their id comes from `Math.random`, which will do for a name and not for a key.
2. **Shown with every request.** `Authorization: Bearer <deviceKey>` on `POST /sessions` and `GET /devices/:deviceId/next`: in a header, because the body is what's kept as the round. A device that has a key and comes without it, or with another, gets `401 bad_device_key`. Nothing is stored then, and no plan is used up. The Lens then starts over with a new id and shows a code again.
3. **Glasses from before have none,** and whoever knows their id could ask for one first. So a key is never handed to a device that exists already: the new Lens begins with a new id, and the family types one more code. `POST /me/devices { code }` links those glasses to the page that's open, instead of making a second page.
4. **Taking glasses off a page.** `GET /me` lists them by the day they were linked, and `DELETE /me/devices/:id` ends their key. The rounds stay.
5. **In this order:** the server, which takes both kinds; then the Lens; then the words on the family's page, in six languages. Once no glasses without a key have sent anything for 90 days, uploads without one are refused.

A browser isn't touched by any of this: it makes up a device for its first round alone, pairs it in the same second, and saves every later round with the family's key.

### 6.3 D1 schema (`migrations/0001_init.sql`)

```sql
CREATE TABLE patients (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, key_hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL
);
CREATE TABLE devices (
  device_id TEXT PRIMARY KEY, patient_id TEXT REFERENCES patients(id) ON DELETE CASCADE,
  pair_code TEXT UNIQUE, pair_expires_at INTEGER, created_at INTEGER NOT NULL
);
CREATE TABLE sessions (
  id TEXT PRIMARY KEY, device_id TEXT, patient_id TEXT REFERENCES patients(id) ON DELETE CASCADE,
  received_at INTEGER NOT NULL, started_at TEXT NOT NULL, preset TEXT NOT NULL,
  left_hits INTEGER, left_total INTEGER, right_hits INTEGER, right_total INTEGER,
  coc REAL, hints INTEGER, max_left_deg REAL, ended_by TEXT, summary TEXT NOT NULL, json TEXT NOT NULL
);
CREATE INDEX sessions_patient ON sessions(patient_id, started_at DESC);
CREATE INDEX sessions_device ON sessions(device_id);
CREATE TABLE shares (
  id TEXT PRIMARY KEY, patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE notes (
  id TEXT PRIMARY KEY, patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  share_id TEXT, text TEXT NOT NULL, created_at INTEGER NOT NULL
);
```

Later: `plans` (0002 to 0006, `check_next` in 0010, `used_by` in 0012 and `follow` in 0014), `notify` (0007), `noticed` (0008, below), the column `sessions.petals` (0009), `headsets` (0011), `gone` (0013), and the columns `patients.standing` and `patients.amount` (0015).

```sql
CREATE TABLE noticed (
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  day TEXT NOT NULL CHECK (day GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  kind TEXT NOT NULL CHECK (kind IN ('plate', 'bumped', 'person', 'dressing', 'reading', 'pills', 'none')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (patient_id, day, kind)
);
```

D1 enforces foreign keys; `DELETE /me` still deletes child rows explicitly in one batch so nothing depends on cascade behaviour.

**The "tell me when it's ready" list** (`migrations/0007_notify.sql`) is its own table, `notify (email, device, lang, created_at)`, linked to nothing else. When Purna is ready for a device:

1. Read who's waiting: `npx wrangler d1 execute purna --remote --command "SELECT email, lang FROM notify WHERE device = 'quest'"`.
2. Send each person one email, in their language, one recipient per message.
3. Delete them, as the form promised: `… --command "DELETE FROM notify WHERE device = 'quest'"`.

**Reports about headsets** (`migrations/0011_headsets.sql`) have a table of their own, `headsets (id, created_at, model, ready, json)`, linked to nothing. One arrives when someone finishes the test at `/xr?test` and presses *Send us the report*: which browser and headset it was, what it offered, how steadily it ran, how they got on with three lamps and a bell, and what they answered. No measure of their body is in it: a headset also knows how far their eyes are apart, and that stays there. `src/lib/headset.ts` builds it up again from the fields it knows, so nothing else that was in the message is kept. To read them: `npx wrangler d1 execute purna --remote --command "SELECT datetime(created_at / 1000, 'unixepoch') AS day, model, ready, json FROM headsets ORDER BY created_at DESC LIMIT 20"`.

### 6.4 Validation and limits

- Body ≤ 64 KB; `Content-Type: application/json`.
- `session.schema === "purna.session.v1"`; ≤ 64 items and ≤ 600 events per field; every number finite; strings ≤ 300 chars; `preset` in the enum; `startedAt` parses as a date. One that's more than a day ahead, or from before November 2026, when nobody could have played yet (`FIRST_ROUNDS`), comes from a tablet whose clock is wrong, and is replaced by the time the round arrived.
- `deviceId` = 32 hex chars. `name` 1–40 chars, trimmed. Note text 1–1000 chars.
- `POST /sessions` allows CORS `*` (no cookies are ever used). All other routes are same-origin.
- Retention (`src/cleanup.ts`, daily cron `17 3 * * *`): sessions from glasses never paired are deleted 30 days after arriving; unpaired glasses with no sessions and an expired code are deleted; doctor links are deleted 30 days after the day they were due to end, also when they were stopped before it (notes stay; what the link had set for every round, and the amount, go: when it's stopped at once, and otherwise with its record). Addresses on the `notify` list and reports about headsets are deleted after two years. Paired families' data stays until they delete a round, or everything.
- HTTPS only: over plain `http` every `/api` address answers `403 https_only` (this computer's own address excepted), and the first script on every page (`theme.js`) moves the page to `https`.
- Rate limits (Cloudflare's Rate Limiting binding, `src/lib/limits.ts`): `POST /pair` 20 a minute per caller IP (`CF-Connecting-IP`, which Cloudflare sets and clients can't forge; an IPv6 caller is counted by its network, a /64, because it can use any address in it; without one nobody could be counted, so only this computer's own address is answered then, and anywhere else it's `403 no_address`), on top of the count for everybody together (§6.2), `POST /sessions` 20 a minute per `deviceId`, and 20 a minute per caller IP for glasses that belong to no family yet, because anybody can make up a new `deviceId` for every round, `GET /devices/:deviceId/next` 20 a minute per `deviceId`, `POST /doctor/notes` 10 a minute per doctor link on top of the 50-note cap, `POST /doctor/plan` and `PUT /doctor/amount` 10 a minute each per doctor link, `POST /me/import` and `PUT /me/noticed` 20 a minute each per family (every tap on something noticed is a request), `POST /me/shares` and `GET /me/all` 10 a minute each per family (the same binding, keys of their own), `/notify` and `/headsets` 10 a minute each per caller IP, and `/along` 10 a minute per caller IP for each of making a room, joining one and coming back to one's own. A line that's over the limit is closed with 4429, because a page can't read why one was refused. Over the limit elsewhere: `429 slow_down` with `Retry-After: 60` and a plain message. The binding counts per Cloudflare location and is approximate, so these slow down guessing and floods rather than set exact quotas.
- **What's written down:** Purna's own lines, in Cloudflare's Workers Logs, for 7 days at most (`[observability]` in `wrangler.toml`): an error's message and never what was sent, the nightly clean-up's counts, and that typed codes have to wait. Cloudflare adds the time, and for a line from a request the method and the address on the site. Its log of every request (`invocation_logs`) and its traces are off: they'd hold each caller's IP address, and the six letters of every round that's watched, which stand in the address of `GET /along/ABCDEF`. `npx wrangler tail` still shows requests as they come, to whoever runs it with Harsh's account, and keeps nothing.
- Responses never echo raw input in HTML; the web app renders all text with `textContent`.

**Pages nobody can open any more (a rule to decide on; nothing does this yet).** A family's page stays until somebody presses Delete everything. Once the last invite is lost nobody can, so what's on it stays for good, and results about somebody's health that nobody will ever read again are only a risk. A rule that would end that, in `src/cleanup.ts`:

1. **After 24 months without a sign of life** a page goes, the way Delete everything takes it.
2. **A sign of life** is a new round, a note, something noticed, or the page simply being opened by the family. For the last one `patients` needs a column, the day it was last opened, written at most once a day (a migration that only adds it). Opening counts because many families only look. So whoever still uses a page keeps it without doing anything, and nobody has to be warned on it: a warning could only be read by somebody who has just kept the page.
3. **Pages from before the rule** count from the day it goes live, never from their last round.
4. **It has to be known beforehand,** because we have no address to write to: on the privacy page, in the list of what's kept on `/trust`, and on the IT team's printed answers.
5. **To decide first:** whether a therapist's link may keep a page alive (it would let somebody hold on to a page that the family has let go of), and what the pilot's own plan says about Purna's copy, because its papers come before this rule.

### 6.5 Web app (`family/web`)

React 18 + Vite + Tailwind v4, built to `family/dist` and served by the same Worker (`[assets] directory = "./dist"`). Every page is its own html file and entry, so each loads only what it needs. Seven groups of components: `ui` (shadcn/ui patterns over Radix primitives), `brand` (the flower and the logo), `site` (the public pages: header, footer, language menu, pictures and the home page's parts), `reading` (guides and help), `family` (the family's page), `clinic` (the therapist's page) and `purna` (the round: table, sounds, settings, results, the headset).

**What the build adds** (`scripts/site.ts`). `scripts/pages.ts` lists every page once: its address, title, description, share picture and data for search engines. From that list come each page's `<head>`, the sitemap and `robots.txt`. A page has two sets of words: `title` and `description` for whoever searches, in the words people type, and `share` for whoever is sent the link (WhatsApp shows a name and about eighty letters). A guide's are its question and the first sentence of its answer. The public pages are also drawn at build time (`web/src/prerender.tsx`), so their words are in the HTML before any script runs, for search engines, slow phones and people without JavaScript; the browser takes over with `hydrateRoot`. `scripts/guides.ts` does the same for the guides (`/guides/<name>`) and the help pages (`/docs/<name>`), one file each, from the Markdown in `web/src/content` (`scripts/markdown.ts` reads and checks it: every link has to lead somewhere). `scripts/versions.ts` adds the saved versions last.

**Languages.** Purna opens in English for everyone. Another language comes when someone picks it in the menu, or follows a link with `?lang=es`, and that device remembers (`lib/lang.ts`). The home page and the page for families also have an address of their own in Hindi and Gujarati (`/hi`, `/gu/for-families`): the words, the name and the picture in a chat are in the HTML there, so a search engine and WhatsApp see them (`scripts/languages.ts`), and every version names the others (`hreflang`). `mountSite` wraps a page in `SiteProvider`, which holds the choice. The public pages' words are in `lib/site-text/<language>.ts`, fetched only when asked for; the family's page and a round are in `lib/words/<language>.ts`; a round in a headset in `lib/xr-text.ts`. `web-test/words.test.tsx` checks that every language says everything English says. The guides, the help pages and the therapist's page are in English.

**The film at the top of the home page** (`components/site/home/story.tsx`, `film.ts`, `painters.ts`, `lib/story.ts`). He left half his plate; turn it, and he eats the rest; then the view pulls back over the whole home, the dark comes over his left side, and the tablecloth grows into the page. Our own Blender pictures (`design/blender`, turned into web pictures by `scripts/brand/story.py`), drawn on one canvas by how far the page has been scrolled. The home is three pictures laid exactly over each other, each sharper and smaller than the last (the house, the table, his hands), so it stays sharp all the way out; the house comes in two shapes, wide and tall, and `homeFor` picks one: `momentAt` says what turns, fades and moves at each point, and is only numbers, so it's tested without a screen. The plate can also be turned by hand, or with a button. The first picture is an ordinary `<img>` in the HTML and the canvas takes over in place, so nothing waits for the film.

On a tall screen the pictures stand under the words. How much room there is depends on the phone, the language and the size of the letters, so the page measures where each line's words end and the camera leaves that free (`shotAt`, `flowerAt`): on a short phone the plate and the flower go off the bottom of the screen instead of over a button. The still picture is placed by the same sum in CSS, so the film starts exactly where it was. "Short" is the usual case: a phone that's sold as 360 x 800 shows 360 x 680 of a page, and an iPhone 15 shows 393 x 659. `e2e/home.spec.ts` checks those sizes.

It has to move evenly under a finger on a cheap phone, so every picture is handed to the graphics chip once, in strips that never take more than a few milliseconds of a frame, and after that a frame is about ten numbers (`painters.ts`; without a chip a plain canvas draws the same film). The plates are fetched first, then the home: a few dots of it are in the page's own script (`tiny.ts`), so the camera never pulls back over nothing, then the small pictures, then the sharp ones on a wide screen. When the film has what it needs, the pictures further down the page are fetched from the top down (`lib/ahead.ts`; every other public page does the same once it's quiet), and not at all with data saver on. The stage is as tall as the screen ever gets and the words stand in the part that's always in view, so nothing is measured again when a phone's address bar slides away. `npm run smooth` measures all of it.

From one page to the next there's a short fade with the header standing still (`@view-transition` in `styles.css`; nothing for people who ask for less motion, and in a browser that doesn't know it the page just changes). A browser that reads `speculation.json` fetches a page of ours as soon as somebody reaches for a link to it, never the API, a download or a saved version.

With less motion asked for, data saver on or no JavaScript, the same four moments stand under each other as pictures.

**The family's page** (`pages/Family.tsx`, `pages/FamilyApp.tsx`, `components/family`): four tabs kept in the address, so links and Back work: `#today` (or nothing), `#rounds`, `#therapist`, `#family`, and `#rounds/<id>` for one round, opened over whichever tab it came from, with a quiet way to delete it at its foot; the example's are the same after `#example`. A bar along the bottom on a phone, in the top bar on a wide screen.

- **Today:** this week as a flower of seven petals, how much their therapist suggests if they've said, Start a round (and what the therapist chose, or why it isn't followed just now), the latest round, what they noticed, one piece of Kessler Foundation's advice, the newest note, and a short list of first steps on a new page.
- **Rounds:** from four rounds on, whether the side they miss is changing (`changeOf` in `lib/change.ts`: only rounds played the way the latest one was, and the same reading as the therapist's `answer()`; a test keeps them agreeing), one line for that side with the other one quiet behind it, and the garden, every round as its flower. Before four, only how many there are to go.
- **Therapist:** a link for a week, a month or three (`SPANS`), as a code to scan, by the device's own share menu, WhatsApp or email. Never by a chat's website: its address would carry the key to its maker (`components/family/send-link.tsx`); notes; questions for the next visit.
- **Family:** the invite, a reminder as a calendar file, everything as a spreadsheet or as JSON (`GET /me/all`, so also what the page is too short to list), language, light or dark, sign out, delete.

A tap on something noticed shows at once and is kept on the device (`lib/noticed.ts`) until the server has it: offline, or when the server is busy, it waits and goes out later; only a tap the server refuses is taken back, and the page says so. What waits is kept as taps, not as the day's set, so it adds to what someone else saved in the meantime. `lib/here.ts` holds that, the links made on this device, the steps done and the questions ticked, in one entry (`purna.here`) tied to the family key and gone with it. The QR code (`uqr`), the calendar file, the diary and the JSON are all made in the browser.

**The key on this device** (`pages/Family.tsx`, `lib/invite.ts`, `components/family/which-page.tsx`) may be the only one there is, so it never goes by itself. The key in an invite waits in this tab's `sessionStorage` (`purna.invite`) while `GET /me` is asked what it opens. On a device without a page, that page simply opens. One that has a page, or a page of its own, says whose page is here and whose the link is for, and the new key takes the old one's place only when somebody picks it, with the new page already in hand. A link that doesn't work changes nothing. When the server answers 401 to the key that's here, `/family` says so and offers to try again, and so does Save: the key, the links made here and the rounds that wait stay until somebody presses **Forget this page**, or asks for a new page in its place. A browser that won't keep the key opens the page for that visit, and says so; after a round, the way there takes the key along behind the `#`. When a browser clears all it keeps, which Purna never does itself, a page that's open still has its key, stays open and says how to save it. A page that's open in another tab, or that Back brings out of the browser's memory, starts again when the key has changed since it was drawn; `/doctor#here` and `/doctor#played` do the same when what they show was deleted.

**The therapist's page** (`pages/Doctor.tsx`, `components/clinic`). A family's link opens one person's page and puts them on a list that this browser keeps (`lib/clinic.ts`): there's no account, and the list never leaves the device. Looked at again after a minute or more, it asks for everybody anew, as the family's page does; a link that has stopped meanwhile takes everything of theirs off the screen. The page answers in the order a therapist asks. Has it changed: the first and latest rounds as flowers and one sentence. What the rounds show: findings, each from one rule with its numbers (`lib/findings.ts`). How they search: one or two rounds played back on one clock (`lib/search-time.ts`, `search-player.tsx`), by pointer, keys or in words. Then the weeks, what the family noticed at home, the next round or every round and how much to practise (`next-round.tsx`, `how-much.tsx`), notes, a progress note to paste (`lib/progress-note.ts`), one page to print and every number as CSV. `#demo` is an example clinic of four simulated players (`scripts/example-clinic.ts`).

**The live table** (`components/purna/table`): the same table, drawn from any seat. `shapes.ts` builds the lamp, daisy, cup, apple and biscuit (whole, or with a piece missing on either side); `camera.ts` decides what's in view (37 cm of the 70 cm table, what the glasses show at 65 cm) and lifts the view straight up for the result; `shaders.ts` and `scene.ts` draw it in WebGL2: the wood (made once), lamplight and bowl shadows on the table from above (only when a lamp changes), the shine of each flame, the room, the objects, the flames, then the glow and tone curve (`lib/gl.ts`). `table-view.tsx` runs it in React: easing, drags and presses. Hands shake, so a press may slide up to 32 px while it stays on the lamp it came down on, and a thumb that only rests on the glass doesn't stop the next finger. `pace.ts` watches how long frames take: a device that can't keep up gets a softer picture, but never so soft that a broken edge is hard to see. If even that's too slow, the flames hold still and the table is drawn only when something changes: soft while it turns, sharp when it rests. Anyone who asked for less motion gets it drawn that way from the start. `drawing.tsx` is the flat version, used without WebGL2 or when chosen. `search-on-table.tsx` shows a finished round on either one, lamp by lamp: the result on `/play` and a round opened on the family page use it. No library: about 13 KB gzipped, loaded when the page needs it. Until it has drawn, `first-picture.tsx` shows a photograph of the same table (about 10 KB), and the live one fades in over it: `npm run posters` takes those pictures, one for each thing and each shape of screen, and has to run again when the table's look or `lib/show-table.ts` changes.

**A round** (`pages/Play.tsx`): `intro` → `practice` (three lamps, the first time) → `task` → `feel` → `result`, plus `check` for the sound check. `/play?check` and `/xr?check` play a check instead (Core `Check.ts`), as does a therapist's request for one: `lib/checks.ts` picks the table and says when the next is due (every 14 days, first after 4 rounds; ours, no study says so). When the engine's time is up, the page says that the round is over before it asks anything. The browser's Back button undoes one step at a time (`lib/back.ts`, on `/xr` too): it closes the settings, pauses the round, goes from the pause to the first screen, and only from there leaves. A round also pauses by itself when the page is hidden (a call, another tab), or when a frame comes more than 4 s late (a lid that was closed), from the last moment there was somebody to search. The history entries for that are added when Start is pressed, never by a timer, because browsers skip an entry that nobody pressed for. The page tells the engine the time and where you're looking (yaw = atan(−x/65)) once a frame and acts on what comes back. `lib/play-settings.ts` keeps the settings on the device and picks the next level, from the rounds in this tab and those on the family page; `lib/play-text.ts` has the words. Afterwards the round's flower opens first, with one sentence (`play/result.tsx`). From *Another round* on, `feel` leads back to `task` instead: the flower stands over the question (`play/feel.tsx`), and `lib/in-a-row.ts` says whether there's still time today and keeps each round on the page the first one went to. It writes it down on this device before sending it (`lib/unsent.ts`), so a page closed right after the answer loses nothing; `Dizzy` waits there until the slip of a finger can no longer be taken back. On the page after a round Save, another round, the search and the numbers come under it. The tab keeps every round until it's saved (`unsaved` in `lib/session.ts`): the next Save takes the earlier ones along, and the first screen offers them after a reload. On a page that was there already, the card asks whose round it was: a daughter who tries it on her father's phone says "No, I was trying it", and her round leaves the tab, the level and a therapist's waiting choice as they were. `components/purna/play/save-card.tsx` is Save: with a family key it calls `POST /me/import`; without one it sends the round as a new random device (`POST /sessions`), pairs that device's code with the name typed (`POST /pair`) and keeps the key.

**The voice** (`lib/voice.ts`, `lib/spoken.ts`). A round is read aloud in the language someone picked, from recordings in `public/voice/<lang>`, each named after a hash of its own words. `spoken.ts` is the whole list, and says why the words of a hint aren't in it. The voice stops for the bell. `scripts/voice` makes the recordings and listens to them.

**A page only on one device** (`lib/own.ts`, `lib/on-device.ts`). `HERE` stands where a page's key would, and `api()` hands every question with it to `answer(method, path, body)`, which answers what the server answers, from this browser's `localStorage` and by the server's own rules (`src/lib/validate.ts`, `src/lib/plan.ts`). So the family's page, the therapist's and a round work as they do online, and none of them asks the network for anything. `purna.own` holds the name, the notes, the plans, the amount, what was noticed and the page's mark; each round has an entry of its own, `purna.own.<mark>.r.<id>`, about 3 KB, so there's room for more than a thousand. The browser is asked not to clear them (`navigator.storage.persist`). The file from "Take a copy" is `everything()` in `lib/my-data.ts`, and `openCopy` reads it back: each round through the validator, written under the new page's mark, and only then `purna.own` itself, which makes it a page. So it's all of it or nothing, and a page that's there is never touched. Anyone can change a file: notes that came with one say so, and the therapist's page, the progress note and the printed report say when the page was opened from it. `HERE` is too short to be a key, so no link can carry one. `e2e/offline.spec.ts` makes such a page, shows it to a therapist, copies it, deletes it and opens the copy with the internet gone, and counts what was sent: nothing.

**Without the internet** (`web/sw.js`, `scripts/offline.ts`, `lib/offline.ts`, `lib/unsent.ts`). `/play` and `/family` put a service worker in place, a moment after they've loaded and never on a device that's set to save data. It holds one build's copy of `/play`, `/paper`, `/family`, `/doctor`, `/docs/safety`, a page that says there's no internet, and the 90 or so files they all need (1.5 MB), listed by the build from its own output. For the language somebody reads Purna in, it adds that language's words and letters (up to 0.4 MB) and its voice (2 to 3 MB), and nothing of the others. For a page the network comes first, and the copy only when it fails, answers with an error of its own (5xx) or takes over 3.5 s; or when a new build's page comes and its scripts don't within 8 s, because an empty page is no use to anybody. A new build is fetched whole or not at all, and takes over when the last tab of the old one is closed. It leaves the API, saved versions, invites and the therapist's page alone, and keeps no round. A save whose answer doesn't come within half a minute counts as one without a connection (`lib/api.ts`). A round saved without a connection waits in `purna.unsent` with the key of the page it belongs to, or the name of the page it should make, and goes out when a page of Purna opens, comes back into view or hears that the internet is back. One whose key the server doesn't know stays, and is asked about once each time a page is opened. To take the worker off every device, deploy a `web/sw.js` that deletes the `purna-` caches and calls `self.registration.unregister()` when it activates.

**On a weak line** a page may get only some of its parts. Each part that's fetched later goes through `part()` (`lib/part.ts`), which names what stands there when it can't be had: the simple drawing for the live table, "We can't reach Purna just now" for the family's page. Asking a second time is no use, because browsers remember that it failed until the page is opened anew. So **Try again** is one button (`components/site/anew.tsx`), and `anew()` opens the page again once every part can be had. It fetches them itself first: Safari goes on remembering a part that failed for as long as the old page is around, and tells the new page so without asking anybody. The guides and the help pages can be read without any of their code. Whatever else goes wrong while a page is drawn, `components/site/safe.tsx` puts a plain page with a way on in its place, so nobody is left with an empty screen. The same goes for a page that was open when a new version of the site went out and asks for a file that's gone.

**On the home screen** (`lib/install.ts`, `public/manifest.webmanifest`). Where the browser offers to install, the family's page has a button for it; on an iPhone it says which two taps to make. An app that Safari makes has a memory of its own, apart from Safari's, so in Safari the manifest is written anew in the page, with `#home=<key>` in the address the app opens (`lib/point-home.ts`), and `lib/home-app.ts` takes it from there. That's why the content security policy has `manifest-src 'self' data:`.

**Turn with your head** (`/play`): `lib/use-head.ts` opens the camera while there's a table to look along and closes it with the round, the switch or the page. `lib/follow-head.ts`, a chunk of its own that loads once it's switched on, runs the face tracker (Jeeliz FaceFilter with its light face model, about 0.5 MB from this site) on the graphics card; it needs no `eval`, worker or other host, so the CSP is unchanged. `lib/look.ts` turns its readings into where to look: only numbers, tested without a camera. `Permissions-Policy` allows the camera on `/play` alone. No picture is drawn, kept or sent.

Fonts are bundled with the site: Gabarito for headlines and figures, Atkinson Hyperlegible Next and Mono for reading, Mukta for Devanagari. CSP keeps `script-src 'self'` with no inline scripts; `style-src` allows `'unsafe-inline'` because Radix's scroll lock sets inline styles. All user text is rendered by React as text. Loading: the family's page is a lazy chunk (fetched after pairing or "See an example"); three.js loads in its own chunk only on `/xr`, once a headset can use it. Media under `/media/`, and the headset's models under `/models/`, are cached for a week; hashed files under `/assets/` for a year.

| Page | Purpose |
|---|---|
| `/` | Home: the plate, a round, what neglect is, how a round goes, devices, who it's for, the people behind it, what isn't known. Links into the old one-page site (`/#families`, `/#k=<key>` and so on) are sent to the page that replaced them |
| `/for-families`, `/for-therapists`, `/science`, `/devices`, `/about`, `/updates`, `/brand` | One public page each. `/science` has the studies behind Purna and what nobody knows yet; `/devices` what works today and what's coming; `/about#feedback` every reply and what it changed; `/updates` every change people can see; `/brand` the logo, the colours and the facts |
| `/results` | **What the simulated players show**, in English: five ways of searching, what each measure catches, the check, how often Purna is wrong, and how to run it all again. `npm run results` (`scripts/results.ts`) plays every round on the real engine and writes `public/data/results.json` and the CSV anyone can take away; the page reads every number from there |
| `/pilot` | **The first pilot**, in preparation, in English, for the doctor who could lead it: the hours, what could go wrong, four weeks with one person, what's measured and what stops it, and thirteen papers to print. Every fact is in `components/pilot/plan.ts`, which the printed papers read too |
| `/trust` | **What anyone can check**, in English: what Purna is and isn't, the risks, where the data goes, how it's tested, what isn't solved, and an IT department's questions. The words live in `components/trust`, and `web-test/trust.test.tsx` holds each one to the code it speaks of |
| `/partners` | **One link for a clinic, a funder, a university or a company**, in English: a table to try, how big the problem is, what's real today, who shaped it, what we're looking for, and everything to take away |
| `/testers` | **Twenty minutes with someone over sixty**, in English: who to ask, what to say, six things to ask for, one sheet to print, and an email that fills itself in. Nothing is sent from the page. Its words and the paper's live in `components/testers/kit.ts` |
| `/guides`, `/guides/<name>` | Seventeen plain guides for the people at home, each with its sources and a picture of its own to share. The drawn pictures (`web/src/lib/guide-art.ts`) are the same on the page and on the card a shared link shows. **Listen**, here and on the help pages, reads a page aloud with a voice that lives on the device (`localService`), never one that would be sent the words (`lib/aloud.ts`, `components/reading/listen.tsx`) |
| `/family` | The code form (code + name) and **See an example**; with a key in localStorage, the family's page (below). `#example` opens the same page for a made-up family (`lib/example.ts`: the demo rounds, moved to end today, labelled); `#k=<key>` is an old invite, and works like a new one |
| `/join#k=<key>` | Hands the key in an invite to `/family`, which opens its page or asks first (above) |
| `/doctor#t=<token>` | The therapist's page (above). The token moves from the address to this browser's list on load; `#p/<id>` is someone already on the list |
| `/docs`, `/docs/<name>` | The help centre: first steps, safety, the measures, your data, research, for developers. Search runs in the browser. Old addresses like `/docs#safety` are sent on by `public/help-links.js` |
| `/doctor#demo`, `#demo/<id>` | The example clinic, from `demo/clinic.json`: simulated players, labelled, nothing saved. No API call |
| `/play` | **A round in the browser** on the real `PurnaEngine` (below). Sessions stay in sessionStorage, and in the tab's own history beside it (`history.state.tab`, `public/theme.js`), because Chrome on Android closes behind another app and then brings a tab back with its history alone; **Save** sends one, and only when pressed. The ones that follow it in the same sitting go along |
| `/paper` | **A round on paper.** `generateLayout` deals each sheet on a field of its own, 24.5 by 15 cm (`components/paper/deal.ts`), which fits A4 and Letter. The sheet is an SVG in millimetres, and the browser's own print does the rest (`paper.css`; the `@page` size follows the paper that's picked). The number at its foot, like `D2-4827`, holds the thing, the step and the seed, so it's all it takes to print the same one again, and `/paper#D2-4827` opens it. `print/purna-on-paper.pdf` comes out of `scripts/papers/on-paper.print.ts` |
| `/docs/glossary#<slug>` | One glossary entry. `web/src/data/glossary.ts` holds every term; `lib/terms.tsx` wraps the first use of each on a page in `<Term>` (a link with `aria-describedby` and a hover/focus/tap card in a portal) |
| `/xr` | **A sitting in a headset**, in its own browser over WebXR (Meta Quest, Android XR, an Android phone). The page is `/play`'s: `lib/round.ts` sets the table and keeps the record for both, and `play/feel.tsx` and `play/result.tsx` end both. The page owns the settings, deals each table and keeps each round the moment it ends; `components/purna/xr/index.ts` opens one session for the whole sitting and runs the frame, and `lib/xr-flow.ts` says which screen comes next. **Start** waits until that part has been fetched, because a browser opens a headset only within some seconds of a press. `lib/sitting.ts` remembers which rounds were played since **Start**, so a page that was loaded again, as headsets do when their memory runs short, offers them once more; and that a round was on, so the page can say that this one is gone. The first screen names any round of this tab that nobody has saved, as `/play` does, so a sitting that came to nothing doesn't take the one before it along. The screens (`placing`, `choosing`, `round`, `flower`), the shelf (`shelf`, `pill`, `layout`), the table and its light (`table`, `shaders`, `models`), pointing (`pointing`, `hands`, `aim`) and sound are a file each. The same `PurnaEngine` decides everything in a round. Two sessions: passthrough (`immersive-ar`), with the table set on a real surface by hit-test, or laid on it by eye where the headset can't find one: 65 cm ahead, and as far down as they look (`placeByLook` in `lib/xr-math.ts`), and never while they look ahead or aside (`xr/placing.ts`), or the evening room (`immersive-vr`): the headset paints a sketch of it for itself (`evening.ts`), and the rendered one takes over when it has arrived (`room.ts`): six sides of a cube in one picture, laid on the chip a strip a frame, looked up from a cast of the room with every wall and chair at its true distance (`public/models/room.*`, made by `design/blender/room/room.py`). Hands, controllers, eyes with a pinch and a phone's tap all arrive as WebXR selects; they're announced by an event, and because browsers sometimes forget it, the session's own list is looked at once a second as well; look and hold needs no hands, and offers itself when nothing is pressed. **Any headset:** nothing goes by a name. `opening.ts` asks for a session with the extras (hit-test, hands, layers), and once more without them if that's refused. Pictures go to it as layers only where the session says it has them, or in Meta's and Pico's browsers (`takesLayers` in `lib/xr-support.ts`): Chrome on a PC and on an Android phone offers layers, takes them, and shows nothing. Whether it's a phone in the hand is what the open session says (`heldInHand`), not the browser's name; `lib/xr-view.ts` reads the size and sharpness of the view from the two eyes' projections on the first frame, and `layout.ts` fits the shelf to it; `environmentBlendMode: "additive"` means clear lenses, and `stage.ts` and the shaders (`uAdds`) then draw light only; `lib/xr-pace.ts` counts late frames and makes the picture easier to draw. A headset whose first session is refused in AR is offered VR. The round pauses when the headset's menu opens, and when the graphics are taken away (`webglcontextlost`): once they're back the session gets a new layer, and what's painted once is painted again (`again()` in `opening`, `table`, `room` and `sheet`). Answering *How did that feel?* inside means the page doesn't ask again, and its Save takes the sitting's earlier rounds along. **Cost:** words and flat marks share one sheet and one draw, things of a kind are instanced, nothing that can't be seen is drawn, and nothing goes through all the lamps at every point ("What a picture in a headset costs", below). `?seed=` repeats a layout. Checked in an emulated Quest 3 (IWER) only |
| `/look`, `/look?on=<headset>` | **Looking through a headset nobody has to own.** The page runs `components/purna/xr`, the sitting a real headset runs, on a pretend one: `components/look/pretend.ts` puts `iwer/host`, Meta's WebXR emulator, in the browser's place and tells it what one of sixteen devices is like (`lib/look-devices.ts`; `web-test/look-through.test.ts` holds that list to the one the headset tests use). Two canvases lie on each other: `look/room.ts` draws a photo of a room with a wooden table in it, and the headset's own picture goes on top, as wide as its view is on the page's scale (`lib/look-around.ts`), over the room for cameras, added to it (`mix-blend-mode: screen`) for clear lenses, alone for the evening room. Both are drawn in the same frame from the same head, or the lamps would swim on the table. `look/view.ts` turns the mouse, a finger or the arrow keys into that head and a hand; the head follows the hand once it leaves the view. A press waits for two pictures, so a quick click isn't lost on a slow machine. Nothing is kept: no round, no settings. The emulator comes with this page alone, and it's taken out of the browser when the sitting ends |
| `/along`, `/along#ABCDEF` | **Watching along** (below): the letters, then the round as it happens. They stand behind the `#`, so asking for the page doesn't give them away. The line to the room has them in its address, and requests aren't logged (§6.4) |
| `/words`, `/words?in=gu` | **Every word, side by side:** what `lib/every-word.ts` reads out of the same files Purna speaks from, so it can't be out of date. Better lines somebody writes stay in the browser (`purna.words.<lang>`, `lib/better-words.ts`) until they copy them or send them by email. Nothing goes to the server |
| `/xr?test` | **A test of the headset itself**, in the same session as a sitting (`components/purna/xr/trial.ts`; the screens `see`, `reach`, `stand`, `hear`, `well` in `lib/xr-flow.ts`). `lib/xr-report.ts` makes the report and says what works; `play/headset-result.tsx` shows it. No round is played and none is kept |
| `/doctor#played` | The therapist view filled with the sessions played on `/play` or `/xr` in this tab |

**Watching along.** One page plays (`/play` or `/xr`), up to five watch (`/along`), and a room stands between them.

- **The room** (`family/src/room.ts`) is a Durable Object, one for each six letters. It takes one line from the page that plays, which shows its key first, and one from each that watches. It checks every message against the list both sides read (`web/src/lib/along.ts`: whole numbers and words from a list, no text anybody typed), passes it on, and writes none of it down. What it does store is the fingerprint of the key and the time it ends. It sleeps between messages (WebSocket hibernation), so a room nobody watches costs nothing.
- **It ends** when the page that plays says goodbye or closes, two minutes after its line broke without a word, and after two hours whatever happens. An alarm does the last two. Then all it stored goes. Before it closes any line it says why: a browser only tells its page that a line is closed once both ends have hung up, which took Safari's engine five seconds.
- **The page that plays** (`lib/along-own.ts`, class `Own`) never waits for any of this. With nobody watching, nothing about the round is sent. When somebody joins, the room asks for the whole table once, and after that only what changes goes: where they look, at most ten times a second and only when it moved by half a centimetre; a find; a hint; a strip that has now been looked at; a pause. A broken line is opened again after 0.5 to 8 seconds.
- **A line can go silent** without either end being told, for minutes: wifi out of reach, a phone in a lift. So with somebody watching, the page that plays says where they look at least every 5 seconds, however still they sit. Whoever has heard nothing for 12 seconds asks the room, which answers by itself without waking (`setWebSocketAutoResponse`): an answer means that the page that plays has dropped off, and the clock stops; none in 4 seconds means it's one's own line, and a new one is opened. The page that plays asks every 5 seconds too, and gives a line up when two questions go unanswered. It closes it with 4000 and never as a goodbye, because that would end the room.
- **What has been looked at:** the table's 70 cm are cut into 14 strips. One counts once its middle was within 18.5 cm of where they look for 0.4 seconds, while they search. That's the head in a headset and the middle of the view on a screen, never the eyes.
- **The page that watches** (`lib/along-watch.ts`, `components/along/live.tsx`) draws the same live table as `/play`, from above, and lays the light over it as a CSS gradient that turns round the chair (`lib/along-light.ts`). Without WebGL2 the flat drawing stands in.
- **What it may ask for** is a pause, carrying on, and the end, but the end only from a pause, and never in a check (`mayFinish` in `web/src/lib/along.ts`). The page that plays decides, and says who did it. The room holds to the same rule: it remembers whether the round is paused and whether it's a check, and passes no other request to finish on, whatever page or program sent it.
- **Older Safaris** open a WebSocket only to an address the policy names, so `connect-src` in `_headers` names ours beside `'self'`.

**What a picture in a headset costs** (`scripts/cost`, `npm run cost`). A Quest 2 draws 1440 × 1584 points for each eye ([Meta](https://developers.meta.com/vr/documentation/native/android/os-render-scale/)), 72 times a second, on a phone's chip from 2020. Nobody on the team has a headset, so the cost is counted without one. `glsl.ts` reads each shader and runs it here, counting its sums as a chip's compiler would: a product and the sum it goes into are one step, and what's the same for a whole draw is free. `chip.ts` stands in for three.js's renderer and finds which points each draw covers, nearest first, with the ones a chip works out besides because it always takes four at a time. `headset.ts` is a headset that isn't there, so a whole sitting runs in Node with the app's own code. `web-test/cost.test.ts` plays it and fails when a point costs more than 130 sums in the evening room or 80 on the person's own table, on average over the picture, or when lighting lamps makes it dearer.

| A Quest 2 picture, sums for each point (simulated) | Before 23 December 2026 | Now |
|---|---|---|
| Evening room, choosing | 209 | 118 |
| Evening room, 40 lamps, none lit | 148 | 87 |
| Evening room, 40 lamps, 19 lit | 617 | 111 |
| The same, while one more catches | 897 | 125 |
| Evening room, how it felt | 644 | 137 |
| Their own table, choosing | 124 | 76 |
| Their own table, 16 lamps, 7 lit | 96 | 41 |

It used to grow with every lamp somebody found. What changed, in `xr/table.ts` and `xr/shaders.ts`: **the light on the table** is kept in a small picture seen from above, and only the lamp that's catching is added to it; **the shine of the flames on the wood** is worked out once a frame in a picture of 360 × 108, for each eye, and only read by the wood; **each thing** is lit by its own flame and the strongest two or three beside it, and all the others together are six numbers (a curve through how far a surface faces them); **what's laid on the person's own table** is painted from above when something changes. Glows end where they're fainter than half a step of the display. The rendered evening room takes 30 sums at a point of it, 8 more over the whole picture than the painted one on a ball did. It looks the same: in ten frames drawn by the old code and the new, in both rooms and on clear lenses, a point differs by 0.04 to 1.2 steps of 255 on average.

**How rough it is.** It counts sums, not memory, heat or the smoothing of edges, and no headset has confirmed it. Two things are known from real ones, both in [three.js issue 21578](https://github.com/mrdoob/three.js/issues/21578): its standard material filling the view ran at about 70 pictures a second on a Quest 2, and cost about 97 instructions a point on a Quest 3. So about 100 to 130 sums at every point is what a Quest 2 can surely do, and what these limits hold to. Timed side by side in software, the table's top takes 1.4 times as long a point as that material and a lamp 4.7 times; before, with 8 lamps lit, it was 6.2 and 9.1 times. The counter agrees with those to within a factor of two. `lib/xr-pace.ts` still watches the real thing, and draws less when pictures come late.

**Memory and loading.** Six models are fetched as soon as the page knows there's a headset (1.7 MB), and the evening room when it's opened (0.26 MB). On the chip their pictures take 75 MB, the evening room 57 (its sketch, 8, is let go of when the picture has taken over), the boards 17, the words 6 and the light 2; all of it is given back when the sitting ends. The models' decoded pictures (57 MB) stay with the page for the next one. Pictures go to the chip one a frame and every program is made at the start, so nothing stops the picture when the first things rise or the first lamp catches. The voice is fetched a line at a time.

**Theme:** light and dark follow the system until a button in the footer is pressed; the choice is saved per device (`purna.theme`) and `public/theme.js` (a same-origin script, so the CSP holds) applies it before the page paints. CSS dark tokens apply under `[data-theme=dark]`, or under the system setting when no choice is saved.

Charts are drawn as SVG by React: left is always marigold's family and right violet's, and the shapes differ too.

---

## 7. Tests and CI

- `tools/`: vitest on Core + patient bench + sounds (each WAV checked against 02-DESIGN §6 and byte for byte against the committed file), coverage ≥ 85% on `Assets/Scripts/Core`.
- `family/`: vitest 4 with `@cloudflare/vitest-plugin` (the renamed `vitest-pool-workers`): real Worker + local D1, migrations applied in setup; jsdom unit tests for the browser code; Playwright end-to-end in Chrome.
- The Lens: its own scripts run in `tools/` against a stand-in for Lens Studio (`tools/lens`), in CI; `PurnaSelfTest` runs inside Lens Studio, by hand (`06-TESTING.md` §3).
- `.github/workflows/ci.yml`: every suite on push to `main` and on PRs, read-only permissions, coverage in the job summary, stale-artifact checks for the bench chart and demo data.
- `family/e2e/offline.spec.ts` pulls the plug: the site is reached through a small relay that stops answering, because the browser's own offline switch doesn't reach a service worker. Every other browser test blocks the worker, so nothing stands between it and the server.
- **CD is Cloudflare Workers Builds:** the Worker `purna-family` is connected to this repo (root `family/`, production branch `main`). Every push to `main` runs `npm run build`, which on Cloudflare starts with the types and every unit test (`scripts/tests-first.ts`): if one fails, the build ends and what was live stays live. A saved version put in front of everyone, or a commit whose first line ends with `[now]`, goes out without them. Every build says which commit it is at `/commit.txt` (`scripts/stamp.ts`). It runs on the Node of `family/.node-version`, like CI. Then a deploy command that writes the D1 id from the build variable `PURNA_D1_DATABASE_ID` into `wrangler.toml`, applies D1 migrations and runs `wrangler deploy`. No Cloudflare keys live in GitHub. `.github/workflows/live.yml` waits until the commit it stands for is live, and fails if that takes twenty minutes: then a build didn't go through. It checks the live site (health, every page, security headers) after each push and daily, and opens it in Chrome on a phone and a laptop: it plays a round to its flower, fails on any error in a page, stops anything that would write to the database, and keeps the pictures for a week (`family/e2e-live`, or `npm run look` by hand). The Lens has no CD: it ships from Lens Studio.
- **When the site is renewed, nobody is left with an empty page.** Every part of a page has a name that changes with what's in it (`/assets/play-BMzEnTel.js`), and Cloudflare answers with the files of one build only ([version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)). So a page that was opened before an update would ask for parts that are gone, and for up to half a minute after one, while it goes from server to server, a new page can ask a server that hasn't got its parts yet. A browser that's told "not here" by an address under `/assets` keeps that for a year (`public/_headers` can't tell a file from a missing one).
  - *An old page, a new build:* every build lists its files at `/files.json` (`scripts/older.ts`). The next one, as the last thing it does, reads that list from the live site and fetches the files it didn't make itself: for a week from the day they were replaced, 3,000 at most (about 35 updates; Cloudflare takes 20,000 files a version, 100,000 on the paid plan). It checks each against its checksum, takes a minute at most, and never fails a build. Only on Cloudflare: other builds just write their list.
  - *A new page, an old server:* `public/theme.js`, the one script whose address never changes, hears when the page's own script doesn't come. It asks for the page and everything it needs again, past what the browser remembers, and opens the page anew by itself once all of it is there, three times in five minutes at most. Meanwhile a public page can be read, because its words are in its HTML; a page that has none until its scripts run (a round, the family's page, the therapist's) says what's going on, in the language this device reads, with "Try again" and a way home (`components/site/late.tsx`). On a line that's only slow it says "Opening…" after eight seconds.
  - *"Not here" is never kept:* `src/worker.ts` answers for whatever isn't there (`not_found_handling = "none"`). Cloudflare's own answer carried the rule for `/assets` in `_headers`, so a browser that asked once during an update kept the miss for a year.
  - *A round's first screen* is in the file of `/play` as well, drawn at build time by the component itself (`drawRound` in `web/src/prerender.tsx`), because a cheap phone took three seconds to show anything. It's only a picture: the live page takes its place and doesn't grow out of it, since most of what's on it depends on the device. Start pressed on the picture says "Opening…" and is pressed once more when the page is awake. Whoever has choices, a page or rounds of their own on the device, or comes for a check, doesn't see it (`theme.js`).
  - *A part that's fetched later* (`lib/part.ts`): something simpler stands in for it, and "Try again" asks past the browser's memory too.

  `e2e/update.spec.ts` plays an update under an open round and under a page that's just opening.
- **Saved versions:** `family/versions/hackathon` is the site as it was entered in the hackathon, built once and served at `/hackathon` with a bar back to today's site. It's old code at the address where families' keys are kept, so the Worker sends it out in a box of its own (a CSP `sandbox` without `allow-same-origin`): it can't read this browser's storage or ask the API for anything. `family/versions/live` holds one word, `today` or a saved version's name; the build turns anything but `today` into redirects from every page to that version. The "Switch the live version" workflow changes that word. How to open, switch and save: [`family/versions/README.md`](../family/versions/README.md).

Details: `06-TESTING.md`.
