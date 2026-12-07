# For judges

Everything you need to judge Purna in a few minutes, with links to the evidence. If you only have one minute, read the first section and press **See an example** on the site.

## In one minute

- **Who it's for:** people who miss the left half of the world after a right-hemisphere stroke (left spatial neglect), practising at home with a carer. Their family follows along; their therapist gets the numbers.
- **The one spatial moment:** you light clay diyas on your own dining table, stall on the right, and a soft bell rings **from your left**. Your head turns. The hint points to the side, never to the answer.
- **Why glasses:** at the table the view is about 45 cm wide and the table is 70 cm, so finding every diya needs the head turn the therapist is retraining, and the glasses can measure how far it went. Paper and tablets only see where you tapped.
- **Try it without glasses:** [purna.byharsh.cv/play](https://purna.byharsh.cv/play) runs the Lens's own engine in your browser, with a view as narrow as the glasses'. Thirty seconds, no install.
- **Honest status:** the logic, the family site and the measures are built and tested; the Lens is built by CLAD in Lens Studio and runs in the preview; nothing has been tried with patients yet.

**The film (2 min 59 s):** [https://youtu.be/00wMHZuHJaA](https://youtu.be/00wMHZuHJaA), with English captions.

**Reading the glasses' view for the first time?** In the Preview, the lit lamps are whole, the dark ones with a piece of rim missing are broken (leave them), the soft light at the left edge means "look this way", and the avatar across the table stands in for the person. Four annotated stills: [How to read the glasses' view](README.md#how-to-read-the-glasses-view); the talk-through: [`devpost/EXPLAIN.md`](devpost/EXPLAIN.md).

## Try it in two minutes

| Step | Where | What you'll see |
|---|---|---|
| 1 | [**Try the table**](https://purna.byharsh.cv/play) (headphones on) | The Lens's engine in your browser, in a 3D dining room seen through simulated Spectacles: diyas appear only inside the display's frame; stall on the right and the bell rings in your left ear; then your replay, the warm attention map and the report. Then pick **Feel neglect: Strong** for a second go: the left half of every lamp is gone and the view keeps sliding back right. Try **Line halving first** and **Pause**, and tap how it felt at the end |
| 2 | [purna.byharsh.cv](https://purna.byharsh.cv) | The night table: the right half lights, the left stays dark, the bell, then whole |
| 3 | **See an example** on the home page | A family's dashboard from 9 simulated sessions, clearly labelled; open any session for its replay |
| 4 | **Three ways to search the same table** on the home page | One layout played by three simulated searchers; switch them and watch which measures give each one away |
| 5 | [The example therapist view](https://purna.byharsh.cv/doctor#demo) | Every session's numbers, the trend with its day-to-day band, where the time went, published references as context, and **Set the next session** (try it: it isn't saved in the example) |
| 6 | The Lens in Lens Studio (below) | The table, the pinch, the bell from the left, the replay, the report |

**Running the Lens:** open [purna.byharsh.cv/install](https://purna.byharsh.cv/install); it says exactly what will be downloaded and changed, then gives one line that downloads the project and opens it in Lens Studio: `curl -fsSL https://purna.byharsh.cv/install.sh | bash` on macOS, or `irm https://purna.byharsh.cv/install.ps1 | iex` in Windows PowerShell (or [download the project](https://github.com/harshbhx/purna/releases/download/lens/Purna-Lens.zip) and open `purna.esproj`). By hand: open the repo folder in Lens Studio and press Preview. The project was saved with Lens Studio 5.25.0; an older version asks to upgrade it, and if it will not open, the demo video shows the whole session. A whole session first plays by itself (the `DemoDirector` object, autoRun on), which is what the film records. To play yourself, select `DemoDirector` in the Scene Hierarchy and untick **autoRun**; the level, side and hint settings are on `PurnaController` (the `Purna` object), and the round starts by itself when you press Preview again. Light the right-side diyas and wait for the bell from the left (6 s at first; the wait then follows your pace). Light everything, watch the replay, read the report. In Interactive Preview, right-drag turns your head and a click is a pinch.

**Clinicians:** I cold-emailed researchers and clinicians who study neglect: 200 personal emails to 26 countries and regions by 2 Dec. Twenty-one researchers and clinicians wrote back in those first days, and replies kept coming (28 by 7 Dec). Their feedback became 18 merged pull requests, most the same day: a sound check, the therapist's choice of hint, an adaptive wait, the attention map over time, a simulated hemianopia check, a "search started" measure, line-halving marks that can be corrected, a bell loudness the therapist sets, a Dense level for a finer Centre of Cancellation, the hand behind every pinch, one plain line at the end instead of the replay, a Challenge level above Hard, the absolute Centre of Cancellation, a clip of what the glasses show with three plain steps for families, how much of the neglected side is found before the first hint, a steady chair with free head and body turns, a pilot plan that checks for task learning and for lamps drifting between sessions, finds after a hint kept apart from finds on the person's own, an optional bell from the middle, longer line-halving lines centred on the table, and whole and chipped lamps that differ only in shape. Dr. Sylvia Latarnik and Dr. Shay Ofir-Geva have since agreed to be named. Who they are, what they said and what changed: [README: Built with the people who study neglect](https://github.com/harshbhx/purna#built-with-the-people-who-study-neglect).

**Before and after:** v1 as tested before any feedback runs at [v1.purna.byharsh.cv](https://v1.purna.byharsh.cv); the current version is [purna.byharsh.cv](https://purna.byharsh.cv); [the full diff](https://github.com/harshbhx/purna/compare/v1.0-before-feedback...v2.0-after-feedback).

**Numbers and research:** [Results so far](https://purna.byharsh.cv/docs#results) has every number we've measured (the patient bench, 401 tests, accessibility); [Research](https://purna.byharsh.cv/docs#research) has every source and a pilot proposal; [Evidence and limits](https://purna.byharsh.cv/docs#evidence) has the research behind each choice; the [glossary](https://purna.byharsh.cv/docs#glossary) explains the terms.

## Where each criterion is answered

| Criterion | Evidence |
|---|---|
| **Stage One: planned with plan-lens** | [`devpost/plan-lens-answers.md`](devpost/plan-lens-answers.md) and the brief it produced, [`devpost/design-brief.md`](devpost/design-brief.md) |
| **Stage One: built with CLAD and the Lens Studio MCP, runs in the preview** | The Lens Studio project at the repo root; CLAD's prompts in [`docs/05-PROMPTS.md`](docs/05-PROMPTS.md); LEAF scenarios in `Assets/Tests` |
| **Design** | One moment done well; layout in centimetres for a seated person; colours for an additive display; no score, timer or failure sound during the task; sounds made for it ([design](docs/02-DESIGN.md)) |
| **Technical** | Logic in plain TypeScript shared by the Lens and Node, tested before Lens Studio opened; a contract test proves every session the engine can produce passes the server; the same engine runs in the browser at /play; rate limits, hashed keys, a strict CSP; 401 automated tests; each pull request runs only the tests its change affects, and main runs all of them ([testing](docs/06-TESTING.md)) |
| **Innovation** | Cancellation-test measures from a pinch log and head yaw on real furniture; chipped diyas that separate "my left" from "each object's left"; a replay and an **attention map** that show a person their own blind half; the **therapist sets the next session** from a read-only link; anyone can **play the table in a browser** and **feel neglect** ([research](docs/10-RESEARCH.md)) |
| **Presentation** | This page, the [README](README.md), the [Devpost story](devpost/STORY.md), the video, and a live site with labelled examples |

## Status, honestly

| Part | State |
|---|---|
| Core logic (layout, hints, beam fading, metrics, attention map, report, next-session choice) | Logic proven: unit tests, 99.0% line coverage |
| Do the measures tell search styles apart? | Logic proven on **simulated players** (200 layouts each); not yet on patients |
| Purna Family (site, API, database, therapist view) | Works end to end in Chrome on phone and desktop; WCAG 2.1 AA checked with axe; the family's screens in English, Español, Français, Português and हिन्दी; a one-page printed summary for the therapist |
| The Lens | Built by CLAD; LEAF results are in the README |
| How it feels to a stroke survivor | **Feel unproven.** Not yet tried with patients or therapists |

Purna is a practice tool, not a medical device. It doesn't diagnose or treat. The site's [docs](https://purna.byharsh.cv/docs) cover safety, setup on the glasses, guides for carers and therapists, privacy, terms and accessibility.

## Questions you might have

**Why not a phone or tablet?** A phone is held in the good hand and shows the table through a small window, so the head never has to turn. Neglect is about where attention goes in space; on glasses the whole table is the canvas, the hands are free, and head yaw is measured for free.

**Is this a medical claim?** No. Purna says "practice", never "treatment", and every result is labelled "Practice result, not a diagnosis". The evidence that neglect training changes daily life is still uncertain, and the docs say so.

**How do you know the measures mean anything?** They follow published cancellation-test scoring: Centre of Cancellation (Rorden and Karnath) and the Apples Test's egocentric and allocentric asymmetry (Bickerton and colleagues). The patient bench shows the report separates three scripted search styles on every seed. Published cut-offs are shown only as context, because they come from paper tests with more targets.

**Why diyas?** Lighting a lamp is a calm act in many homes and cultures, nothing like a test. Families who'd rather see something else can pick tea cups or apples (the Apples Test's own object); the task and every number stay the same. The chipped ones let the same task measure whether someone misses one side of each object.

**Only the left?** No. Neglect of the left after a right-hemisphere stroke is more common, more severe and lasts longer, so left is the default. Right neglect after a left-hemisphere stroke is real and under-studied, partly because those patients often have aphasia and can't do word-based tests. Purna needs no reading or speech, and a single setting (or the therapist's plan) mirrors the hints, the beam and the warm-up to the right. Tests run a simulated right-neglect player on 200 layouts.

**Why do hints never point at a diya?** The searching is the exercise. A hint that points at the answer would do the work for them.

**Why does the warm-up only move left?** Leftward motion has been found to reduce neglect, while rightward motion may worsen it. A unit test fails the build if that ever changes.

**What happens to the data?** Nothing identifying leaves the glasses. Sharing is off by default. Keys are stored as one-way hashes, doctor links expire, data from glasses that are never paired is deleted after 30 days, and one button deletes everything. Details: [privacy](https://purna.byharsh.cv/docs#privacy).

**Is it safe for stroke survivors?** It's designed to be gentle: seated, about four minutes, a carer nearby, pause any time at /play (an open-palm pause on the glasses is next), a break suggested after 10 minutes, a Fine / Tired / Dizzy check after every session (dizzy shows stop advice and makes the next session Easy), no flashing (nothing changes brightness more than three times a second, because seizures are common after stroke), and a reminder in the safety guide. The [safety guide](https://purna.byharsh.cv/docs#safety) says who should ask a doctor first and when to stop. It hasn't been tried with patients.

**What did AI tools do?** Claude (Anthropic) helped write the code, tests and docs, with Harsh directing, reviewing and testing every change; CLAD built the Lens scene in Lens Studio. Third-party code and fonts are credited in [`family/THIRD_PARTY.md`](family/THIRD_PARTY.md).

## Run the tests

```bash
cd tools && npm ci && npm test            # Core, patient bench, sounds
cd family && npm ci && npm test           # Worker + local D1, contract, rate limits
npm run test:web && npm run test:e2e      # React app; real Chrome on phone and desktop sizes
```
