# 06 — Testing

Four layers: **vitest** proves the logic, **a stand-in for Lens Studio** proves the Lens's scripts run, **the Lens's own test** proves them in Lens Studio, and **people** prove the feel. Label every claim "logic proven" or "feel unproven".

---

## 1. Core unit tests (`tools/test`, vitest)

Run: `cd tools && npm ci && npx vitest run --coverage`. Gate: all green, core line coverage ≥ 85%.

| File | Tests |
|---|---|
| `layout.test.ts` | For seeds 1–500 × each preset: whole count per side exact; chipped per side exact; chip sides balanced within each side; every pair ≥ min gap; every item ≥ margin from edges; no item with \|x\| < band; same seed → identical layout; different seeds → different layouts |
| `cue.test.ts` | No hint before `delay`; hint1 exactly once at `delay`; hint2 exactly once at `2·delay`; nothing after hint2 until a lit diya; lighting a diya resets the spell; no hint when `darkLeftWhole = 0`; chipped pinches don't reset; beam −1 after 4 un-hinted left finds; +1 on hint1; clamp 0–3; hint1 with beam at 0 still reports a pulse |
| `path.test.ts` | pearson of a line = ±1, of constants = 0; crossing square diagonals = 1; touching endpoints = 0; zig-zag example = known count |
| `metrics.test.ts` | All lit → CoC ≈ 0, egoAsym 0; only right half lit → CoC > 0.3; known chipped pinches → fp counts; revisit counted once per repeat; timeByColumn on a hand-built event list |
| `engine.test.ts` | Scripted session: start → near (complete) → replay; timeout ends at 90 s; finish() ends early; no phase outlasts its limit, however late the frame; settings drift/far add phases in order; report validates against the schema shape in 03-ARCHITECTURE §5; JSON size < 64 KB for Hard + far + drift |
| `drift.test.ts` | Every drift item's x strictly decreases over time (DRIFT_DIRECTION = −1); flicker windows don't overlap; pinch during flicker = drift-hit, else drift-miss |
| `report.test.ts` | Summary sentence for 0, 1 and several hints; `logLine` starts with `PURNA_SESSION ` and parses back |
| `wellbeing.test.ts` | Line halving: five lines inside the field, deviation sign and size, unmarked lines, the bisect phase ends by marks or time and adds nothing to the table; pause freezes phase and hints and `durationS` is active time; `breakDue` after 600 s including `priorActiveS`; comfort in the report and in `suggestNext` (tired keeps the level, dizzy drops to Easy, a therapist plan gains the rest line); a chipped pinch within 1 s and 12 cm of a lit one is a slip, others aren't; the large layout fits every seed at every level; dwell needs no engine change |

| `check.test.ts` | The four fixed tables of a check: ten whole and ten broken ones on each side, inside the table, never too close, gaps split evenly; everything at the same distances from the middle on every table, so wherever a search stops the count is the same, give or take one; four different tables, mirrored for the right side. No hint, however long someone is stuck, and it ends by itself after five minutes. The simulated players get the same answer on every table. A check doesn't move the level, but how it felt still counts. `npm run forms` made the tables; they're kept as data, so no change to the layout code can move them |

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

## 3. The Lens

Lens Studio runs only on a Mac or Windows with its window open, so the Lens is checked in three steps, each nearer the real thing.

**In Node, on every change** (`cd tools && npm test`, and in CI). `tools/lens/studio.ts` is a stand-in for Lens Studio: a scene with real positions, sizes, meshes, materials, timers, storage and a pretend network. It's as strict as Lens Studio about using something after it's destroyed. The Lens's own scripts run in it, unchanged:

| File | What it proves |
|---|---|
| `lens.test.ts` | The Lens's own self-test passes. The whole loop works by pinching, for all five things and both sides. Look and hold works. The choice, the side and the last rounds are remembered, and nonsense in the store does no harm. The therapist's round is played once, and nobody is asked for one until a round has been sent. A check they ask for has lamps, the rule again and no bell, on the table after the last one, and then the person's own things are back. Nothing is sent until the button is pressed, then every round of the sitting. Dizzy shows rest and nothing to press. The round waits when the glasses are put down. Nothing follows the head. With **still** on, nothing moves. **Every screen but the round fits in 30 by 34 degrees with nothing on top of anything else,** on a high, a usual and a low table, for both sides (`tools/lens/view.ts` measures what's seen from the chair). A button's four states differ in what's drawn. A broken one answers with something to see. The demo plays to its end |
| `shapes.test.ts` | Every shape, coded or from Blender: sound triangles that face outward, the right size, under 2,400 triangles; whole ones have no left or right; a broken one is the whole one less a piece from its own half, in the same colours. The flower's petals never meet, however many there are, and each is lit for the way it points. Every sentence has its letters in both typefaces, fits the view, and says none of the words we don't use |
| `flower.test.ts` | One petal for each whole one, on its own side, and the same flower as the website draws |
| `look.test.ts` | A look counts once, forgives a shaky head, and lets go when it moves off |

`npm run typecheck` also checks the Lens against `tools/lens/globals.d.ts`, our own description of the parts of Lens Studio it uses. **None of this shows how it looks or feels.**

**In Lens Studio** (`docs/laptop/LENS-CHECK.md`). Switch the object `Debug` on and read the Logger: `PurnaSelfTest` runs these with the real meshes, materials and Interaction Kit, and prints PASS or FAIL.

| ID | What it checks |
|---|---|
| c1, c2 | What's on the table; a pinch finds a whole one and not a broken one, and each is logged |
| c3, c6 | The first and second hint, from the left and from the right, each with its words; none once that side is done |
| c4 | The search played back: the right order, never early, the missed ones glowing, the light coming in slowly |
| c5 | How it felt, the record in the Logger, resting when dizzy, and sending with no network |
| c7 | The whole loop, first time: place, choose, move the table, learn, round, pause, the flower and its counts, another round |
| c8 | Every mesh and every sentence can be built |
| c9 | The same with looks alone |
| c10 | Feel neglect, mild, strong and strongest, both sides, and the family's view |

LEAF (Snap's test package) is in the project, but no scenario was ever registered with it. This test does that job.

**On the glasses:** nothing yet. `docs/laptop/LENS-CHECK.md` lists what nobody has seen.

## 4. Purna Family tests (`family/test`, `family/web-test`, `family/e2e`)

| Suite | Command | What it proves |
|---|---|---|
| Engine, simulated players, sounds | `cd tools && npm test` | Layouts on every seed and level, hint timing, the adaptive wait, bell loudness, bell-only and beam-only hints, the sound check, both sides, every measure, line halving, pause, comfort, slips, large layout. 99% of the engine's lines |
| Worker and database | `cd family && npm test` | Every API route and error against the real Worker and a local D1; the validator, field by field; keys and links; rate limits; clean-up; the round a therapist chooses, from their page to the next round and used once |
| Website | `npm run test:web` | Pages and components in jsdom, in all six languages: a round without WebGL (the flat drawing), the headset page around a stand-in headset, the family's page, the therapist's page, the printed report, the CSV, how the table moves |
| What a headset's picture costs | `npm run cost` | Part of the website's tests, printed: a whole sitting in both rooms on a pretend Quest 2, every shader run and counted (`scripts/cost`). `COST=all npm run cost` lists every draw. `web-test/xr-light.test.ts` checks that the light that's kept, and the few flames each thing is lit by, come to what every lamp at every point would give |
| End to end | `npm run test:e2e` | Real Chrome, as a phone and as a computer, against the built site on `wrangler dev`: a whole round on the live table with touch, mouse and keyboard; hints from both sides; look to light; the sound check; Feel neglect; saving a round, pairing, inviting, sharing, deleting; the therapist choosing the next round and the family playing it; a whole sitting in a simulated Meta Quest 3 (IWER, injected by the test only): two rounds without leaving the headset, with a controller, with hands and with the head alone, in your own room and in the evening one, and what the fullest table costs to draw; *Turn with your head*, with a made-up head turning in front of Chrome's stand-in camera, and the camera going off with the round; six languages with nothing cut off from 320 px, and each of them fetched only by who reads it; the server down, storage blocked, a real 404; a whole round with the internet gone, saved when it's back; print; and axe (WCAG 2.1 A and AA) on every screen and dialog, light and dark |
| Safari and Firefox | `npm run test:browsers` | The same rounds, pages, families, therapists and breakdowns in Safari's engine, as an iPhone and an iPad, and in Firefox's: below |
| Every headset, simulated | `npm run headsets` | A whole sitting on eighteen pretend headsets, pairs of glasses and phones, and then what goes wrong on each of them: below |

In CI the phone and the computer halves of the end-to-end tests run side by side.

**Safari and Firefox** (`family/playwright.browsers.config.ts`). Purna is written in Chrome, and on an iPhone every browser is Safari underneath. The first time the end-to-end tests ran there, pressing an answer in the help search did nothing: Safari doesn't put the focus on a link that's pressed. Playwright's Safari is Apple's own only on a Mac; the one built for Linux does put it there and passed. So CI runs Safari's on a Mac, and Firefox's on Linux, where it draws the table quicker without a graphics chip. What only Chrome can do for a test is left to it: printing to a file, a stand-in camera, two pages with a fade between them where the browser has none. An engine isn't a phone: how a round feels under a thumb on a real iPhone, and what iOS does with sound, nobody has checked yet.

**Small and sideways** (`family/e2e/covered.spec.ts`). A phone sold as 360 x 800 shows 360 x 680 of a page once the browser's own bars are there, and 740 x 330 when it's held sideways. At both sizes this goes down every page and asks of every word whether it's in view and whether anything lies on it.

**How evenly the home page moves** is measured on a Mac, because GitHub's Linux machines have no graphics chip (`.github/workflows/smooth.yml`, on pull requests that touch the film). Chrome scrolls through the live page and through the new one, as a phone with a processor four times slower and as a laptop, and the job's summary shows how many frames came late, how much script each one took, and which pictures weren't there yet. It only reports. To run it on your own computer: `cd family && npm run smooth -- http://localhost:4173` beside `npx vite preview --port 4173`.

**Looking through a headset** (`family/e2e/look.spec.ts`). A whole sitting on `/look` with the mouse alone, both ends of the table through the narrowest glasses and on a Vision Pro, a drag and a tap on a phone, and the arrow keys. The pretend headset is the page's own there, so nothing is put in its place. Where the lamps are drawn is read from the scene three.js announces to its developer tools, and which of them are whole from the same engine with the same seed. Safari's engine and Firefox open it, change the headset, and say what's wrong when the picture doesn't come or can't be drawn. `web-test/look-through.test.ts` holds its sixteen headsets to the ones the headset tests play on, and checks the sums that turn a mouse into a head and a hand.

**Every word, side by side** (`/words`): `web-test/every-word.test.ts` holds that no line is missing in any language, that each one made from a name or a number has an example, and that every line marked as said aloud has its sound. `web-test/words-page.test.tsx` and `e2e/words.spec.ts` write a better line, come back to it, and copy it.

**Watching along** is tested from both ends. `test/along.test.ts` runs the room itself, in Cloudflare's own runtime: who gets in, what's passed on and what closes a line, a page that drops off and comes back, the end after two minutes and after two hours, and that nothing is left in it. `web-test/along.test.ts` has the messages, what a watcher makes of them and what the page that plays sends when; `web-test/along-page.test.tsx` the page and the card. `e2e/along.spec.ts` plays a round on one browser and watches it on another, on a screen and in a pretend headset, through the built site and its real Worker, and checks that all of it fits on small phones. Two people in two towns, on two real phones, nobody has tried yet.

### Every headset, simulated (`family/e2e/headsets.spec.ts`)

Nobody on the project has held one of these yet, so each is pretended, as closely as its maker describes it: Quest 3, 3S, 2 and Pro, Meta VR Glasses, Galaxy XR, XREAL Aura, Vision Pro, PICO 4 Ultra, Vive Focus Vision, Magic Leap 2, HoloLens 2, Spectacles, SPECS, Steam Frame, a headset on a PC, an Android phone, and the same phone in a cardboard viewer. `headsets/devices.ts` has the view, the frame rate, the features and the way of pressing of each, with the page every number came from, and says what isn't published and how it was read.

The rest is real: Chrome, the built site, three.js and Purna. Meta's emulator (IWER) stands in for the headset, and `headsets/pretend.ts` adds what it can't do: narrow and lopsided views, clear lenses, eyes with a pinch, a phone's tap, a cardboard viewer's button, a table to find, controllers with the joints of a hand, a browser that says what it runs on, and everything that can fail. A pretend person (`headsets/person.ts`) looks for each button and lamp where it's drawn, turns to it and presses. They never ask Purna where it is.

| Played on each | What has to hold |
|---|---|
| A whole sitting of two rounds, with everything it can be pressed with | The table is set where theirs is, and somebody who has never played goes from there straight to trying one lamp. What's on the table is asked before the second round. Words and buttons fit in the view, with the main one in the middle. Every whole lamp lights and no other does. The page has both rounds, press by press. No picture costs more than a headset can draw |
| Hands | A pinch on the thing itself, a fingertip on a button, and a tap on Finish, but not a hand that rests on it. The hand that isn't searching marks nothing. A weak one that lies there and twitches presses nothing and isn't in the record, and with *Hand they'll use* the other hand can do nothing at all. From the table's edge, the lamp that's meant lights and not one in front of it |
| Their own table | Twenty seconds of reading with both hands in the lap set nothing, and neither does a press while they look at somebody beside them. It can be set down again before a round and from its pause. `web-test/xr-place.test.ts` has the rule by itself |
| Nobody presses | Looking and holding still does all of it, and never presses what has only just come up |
| Clear lenses | A lamp shows whole or not at all, so none looks broken because the view ends there |
| Things that happen | Opened by one person and worn by another, who faces another way (`web-test/xr-sitting.test.ts` has what must not turn the room, and the words that come to somebody who leans back); the graphics taken away in the middle of a round, for a moment or for good; the menu, a headset taken off, pictures that stop without a word, tracking lost, hands gone and back, the view brought back, the session closed |
| Browsers that say no | No permission, no extras, layers that can't be made, or that are given and stay black, hands and controllers that nobody announces, a Safari that says it can show the room and can't, files that come late or never. What the page then says, and that it offers the rounds once more after it was loaded again, is in `web-test/xr-page.test.tsx` and `xr-slow.test.tsx` |
| A phone's camera that fails | Every way we could think of ends in a round on its screen: Block, no permission, no AR service of Google's, a wait that never ends, a camera that closes by itself, a phone or a browser that has none of it (`web-test/camera-fails.test.tsx`). A phone that can't tell where it is, before a round, in the middle of one or for good (`web-test/phone-lost.test.ts`). Where the table lands when a phone is pointed down at it, from 25 degrees to straight down (`web-test/xr-place.test.ts`) |
| A check, and the test of the headset itself | Forty lamps with no hint; the report says what was measured |

`npm run headsets -- -g "Magic Leap 2"` plays one device. `HEADSETS_LOOK=/tmp/look npm run headsets -- -g ...` keeps a picture of every step. Time is stepped by hand, so a sitting takes seconds. A run of all of a device's tests renews its entry in `family/web/public/data/headsets.json`, with the day and the commit, for the Devices page. To add a device, add an entry to `devices.ts`.

**Simulated means simulated.** It shows that Purna opens, fits and can be played to the end on what's written down about a device. It says nothing about how the words read through real lenses, whether a real camera sees the hand, or whether anyone feels sick (§6).

**Only what a change affects.** CI (`.github/workflows/ci.yml`) starts with a job that reads which files a pull request changes and runs only the suites they reach: `tools/` or `Assets/` runs Core, the bench and the Lens, `family/` runs the Worker, web and end-to-end suites, and anything in `Assets/Scripts/Core/` (the engine the Lens, the server and the browser share) or the workflow itself runs everything. Docs-only and film-only changes run none. Every push to main and every manual run still runs all of them before Workers Builds deploys. The job summary lists what ran and why. Locally, `npm run test:changed` in `tools/` or `family/` asks vitest for just the test files whose imports reach a file changed since `origin/main` (for example, a change to the try-a-round widget runs 4 of the 14 web test files and no server tests).

**Under ten minutes.** The browser jobs start at once, beside the unit tests, and are shared out by how long the journeys take, so none has more than about seven minutes. In 28 runs in December 2026 they waited three minutes for the unit tests, and then for one share of sixteen. `web-test/shares.test.ts` holds that no journey falls between two shares.

**Journeys that mean what they say.** In 331 browser jobs of those runs, 49 journeys failed: all but six passed when they were played again. 22 of the 49 were the test driver's doing: in Firefox and in Safari's engine it sometimes misses that a page has loaded, and waits until the time is up. `e2e/test.ts` asks the page itself after fifteen seconds, so journeys take `test` from there. Others were luck: every round has a new table, and on about one in a hundred there's hardly a whole lamp in the middle, so `lightSome` and `darkInView` (`e2e/helpers.ts`) look around, as somebody would. Write a journey so that it can only fail when a person would be stuck.

**On a cheap phone.** `npm run build && npm run cheap-phone` opens six pages the way a cheap phone on a weak line does (360 by 640, a processor six times slower, Chrome's "Slow 4G", files served as Cloudflare serves them) and says when there's something to read, when the first touch does what it should, what held the page up, and how evenly a round moves. Give it two builds and they take turns: `npm run cheap-phone -- /tmp/before dist`.

The **contract test** runs the real engine with the simulated players through every preset × far board × warm-up and checks each session passes the server's validator and fits in 64 KB, so the Lens and Purna Family can't drift apart.

API coverage:

| Area | Tests |
|---|---|
| Sessions | valid session → 201 + pairCode for unknown device; same device again → same code; linked device → `linked: true`; wrong schema → 400; > 64 KB → 413; non-finite number → 400; bad deviceId → 400 |
| Pairing | good code → familyKey + patient; past sessions linked; expired → 404; reused → 409; name trimmed and capped |
| Me | no/bad key → 401; cards newest first; detail returns full JSON; import works and validates |
| Shares | create → token works on /doctor; expired → 410; revoked → 410; days clamped 1–14; notes 1–1000 chars, appear in /me |
| Delete | DELETE /me with wrong confirm → 400; correct → 204, and every table has no rows for that patient. One round: another family's key → 404, a therapist's link → 401, their own → 204 and only that round is gone |
| Static | `/api/unknown` 404 JSON (the CSP is checked end to end, since `_headers` is applied by the assets layer) |

## 5. The Lens, by hand (after each change in Lens Studio)

The whole list is in `docs/laptop/LENS-CHECK.md`. The short one:

- [ ] Interactive Preview: from the seat, the words, the buttons and the middle of the table are in view together.
- [ ] Turning left with right-drag brings the left lamps into view; turning back hides them.
- [ ] No text, score or timer appears during the task.
- [ ] The bell clearly comes from the left (headphones).
- [ ] The broken rims are readable at 65 cm; nothing is dark.
- [ ] The flower and its two counts are in view together, and read easily.

## 6. What tests can't tell

Automatic tests can't say how any of this feels. Purna has been tested so far only with simulated players, and the first pilot with people who have neglect is in preparation. Still to check, on the real thing:

- **Any headset:** [the day one arrives](headset-first-hour.md) is one page, in order: a round first, then "Test this headset first", which takes two minutes and says what works. Then the words' size through its lenses, where the lamps sit on a real table, pinching from a chair, a fingertip on the shelf's buttons, the bell's direction, the frame rate, and comfort over ten minutes.
- **Clear lenses (Spectacles, SPECS, Magic Leap 2):** whether the lamps are bright enough by day, and how steady they stay on the table.
- **An Android phone on `/xr`:** the one real device most people already have. Finding the table, tapping things through the camera, and whether an arm tires.
- **What each one adds to that** is in `family/e2e/headsets/devices.ts`, under `notes`.
- **An iPhone in Safari:** the live table, the sound and the camera. CI has Safari's engine, and no phone.
- **Turn with your head, with real faces:** glasses, beards, headscarves, all skin tones, a lamp behind the chair, a head that already rests to one side. So far it has only seen films of 31 made-up people, light to dark, near and far, under one bulb and before a window: it finds 29.
- **People:** first anyone over 65, then a therapist, then people with neglect in a pilot led by a clinic.
