# Purna: Devpost submission text

Paste-ready text for the Devpost form. Lines marked **[after CLAD]** are filled in once the Lens runs in the preview and LEAF has passed; nothing else changes. Keep the honest labels.

---

## Tagline (max 60 characters)

Practice that makes the world whole again.

## Elevator pitch (max 200 characters)

A SPECS Lens for people who miss the left side of the world after a stroke: light lamps on your own dining table, get a hint from the left, see your own search. Results go to family and therapist.

---

## Inspiration

![Purna: clay diyas light up on a dark table, the right half first, then a warm beam on the left edge, then the left half](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/readme/intro.gif)

After a stroke on the right side of the brain, many people stop noticing the left half of space. They eat the right half of the plate, read the right half of the page, bump the left door frame, and usually don't know it. It's called **left spatial neglect**, and it follows roughly 40% of right-hemisphere strokes.

Therapists train it with paper "cancellation" sheets: cross out every target on the page. It works in the clinic, but between visits there's little to practise with, therapy itself is scarce in much of the world (in one multicentre study in India, only **7.6%** of stroke survivors got occupational therapy), and paper can't see where your head turns.

We wanted that exercise at home, on the person's own dining table, in something that feels like lighting lamps rather than taking a test. Purna (पूर्ण) means "whole".

## What it does

![The real Purna Lens in the Lens Studio Preview: what the patient sees beside what the family sees](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/readme/lens.gif)

*The real Lens in the Lens Studio Preview. Left: what the patient sees through the glasses. Right: what the family sees across the table.*

**On the glasses (Snap SPECS), built with CLAD and run end to end in the Lens Studio Preview:**

1. Small clay **diyas** appear across the real table, split exactly half left, half right. Some are **whole**; some are **chipped**, with a gap on their left or right side. The level (Easy, Standard or Hard), the neglected side (left or right), how the hint is given, the bell's loudness and the feedback at the end are set on the Lens's controller, the way a therapist's plan sets them.
2. Pinch a whole diya and it lights with a warm tone. Pinch a chipped one and nothing happens but a soft tick. Every pinch records which hand made it. There is no score, no timer and no failure sound.
3. Stuck on the right with dark diyas still on the left? A **bell rings from the left** and a soft beam pulses there; if nothing changes, the beam sweeps left. **The hint points to the side, never to the answer.** The beam fades as the person starts finding left diyas on their own, and the wait starts at 6 seconds and then follows the person's own pace.
4. When the table is done, a glowing **thread replays the search path**; the ones missed pulse where they were. Then warm light fades up across the table where the head pointed: an **attention map**. The half never looked at stays dark. (The therapist can choose one plain line instead.)
5. **How did that feel?** One tap: Fine, Tired or Dizzy. Dizzy shows stop-and-rest advice on the spot. Then a report card shows four measures in plain words, labelled "Practice result, not a diagnosis". One pinch sends it home.
6. **Feel neglect** has three strengths on the glasses too, for a family member: what is on the neglected side of the gaze fades, and on the strongest, the broken-side half of every diya goes.

![Feel neglect on Strong: the left half of every diya is missing and the view slides back to the right](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/readme/neglect.gif)

*Feel neglect at /play: on Strong, the left half of every lamp is gone and the view drifts back to the right.*

**In the engine and at /play, not yet on the glasses:** a setup panel that suggests the level (two clean sessions step it up, a dizzy one goes to Easy with "rest first") and loads the therapist's plan; **line halving** as a 40-second warm-up; **look to light** (a 1.5-second gaze instead of a pinch); **large and clear**; a **pause** with the clock stopped and a break after 10 minutes; a 20-second **sound check**; and **cups or apples** instead of lamps. All of them are in the shared engine and tested, so bringing them to the Lens is wiring, not new logic.

Every diya can be pinched with a ray from a hand resting in the lap, so nobody has to reach across the body with their stronger hand.

![/play in the browser: a clip of the glasses, three plain steps, then the 3D glasses view with the beam from the left](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/readme/play.gif)

*Try it at [purna.byharsh.cv/play](https://purna.byharsh.cv/play): the Lens's own engine in your browser.*

**Purna Family** ([purna.byharsh.cv](https://purna.byharsh.cv)) is the web side:

- **Families** type the code shown on the glasses once (like `DIYA-7K3P`). The dashboard switches to Español, Français, Português or हिन्दी with one menu. Then every session arrives as one plain sentence, two left/right bars and a trend line, and brothers and sisters join with an invite link.
- **Therapists** get a read-only link that lasts 7 days and can be stopped at any time: every session with the numbers a cancellation test gives (Centre of Cancellation, egocentric and allocentric asymmetry, search order, crossings, revisits, head turn), line halving, possible slips and how each session felt, a 2D replay, CSV export, a **one-page printed summary** to bring to an appointment, a switch to leave tired or dizzy days out of the trend, a notes box that sends a note back to the family, and **Set the next session**: the level and hint delay the glasses will load next time.
- The therapist view also shows each person's usual day-to-day change as a band on the trend (so a lucky day isn't read as recovery), where the searching time went across the table, and published cancellation-test references as context, never as a pass/fail line. Anyone can open [an example](https://purna.byharsh.cv/doctor#demo).
- **Try the table** ([purna.byharsh.cv/play](https://purna.byharsh.cv/play)): the Lens's own engine in a browser, so anyone can play without glasses. It opens in a 3D dining room (three.js) seen through simulated Spectacles, where diyas appear only inside the display's frame, with a top-down view one click away. Only a window as wide as the glasses' view shows its diyas; the mouse or arrow keys turn the head; the bell rings in the left ear; then the replay, the attention map and the report. **Feel neglect** shows a family what their father lives with: on Strong, the left half of every lamp is simply gone, the view keeps sliding back to the right whenever you stop turning, and the bell from the left is quieter.
- **Docs that explain themselves:** safety, setup, guides for carers and therapists, results so far, evidence with sources, and a 52-term glossary; every hard or medical word has a dotted underline that shows its meaning.
- **"Three ways to search the same table"** on the home page explains the measures: one layout, played by three simulated searchers through the real engine. Switch between them and the measures that give each one away light up.

![The family dashboard: one sentence per session, left and right bars, a trend and a note from the therapist](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/readme/dash-dark.png)

*What the family sees: one plain sentence per session, left and right bars, a trend and the therapist's note.*

![A session replay: numbered diyas joined by a thread, missed diyas dashed, and warm bands where the head pointed](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/readme/replay-dark.png)

*What the therapist sees for each session: the order the diyas were found, the ones missed, and where the head pointed.*

**Add-ons.** The warm-up with diyas drifting leftward only runs in the engine and in the Challenge level at /play. The far board at 2 m is on the roadmap, not built.

## Who it's for

- **The person practising:** an adult with spatial neglect after a stroke, usually on the left, who can sit at a table for a few minutes and whose therapist agrees home practice is right for them. No reading is needed: the task uses no words.
- **The family member beside them:** they put the glasses on the person and stay in the room. Their phone shows what happened in plain words, not scores.
- **The therapist:** they get a read-only link with the numbers a cancellation test gives, and set the next session from it.
- **Not for:** diagnosing neglect, replacing therapy, or anyone with a history of seizures. It hasn't been tried with patients yet.

## How we built it

**Planned with the skill pack.** We started in plan-lens: the brief, the user (Ramesh, 64, who had a right-side stroke in March and now misses the left half of his world), the single spatial moment ("stuck, a bell from the left, the head turns"), and five done criteria that can each be checked in the preview. All of it is in the repo's `devpost/` folder.

**One engine, three homes.** Every rule (layout, hint timing, beam fading, metrics, line halving, pause and breaks, the comfort check, slip flags, the report) lives in plain TypeScript in `Assets/Scripts/Core`, with no Lens Studio globals. The Lens calls `PurnaEngine` every frame; Node runs the same files in tests; the browser runs them at /play. 143 tests cover it at 99% line coverage: layout rules on 500 seeds × 3 levels (and the large layout on every seed), hint timing to the frame, beam fading, every metric, and the engine's phases.

**Built in Lens Studio with CLAD and the Lens Studio MCP.** CLAD built the scene from the brief: Spectacles Interaction Kit pinch on each diya with the hand recorded, a spatial bell at the table's left edge, the beam, the replay thread and attention map, a UI Kit report card (How did that feel?, four tiles, Replay / Send to family / Done), and head yaw from the camera every frame, with an override for tests. `PurnaController` is the only bridge to the engine. `PurnaSelfTest` checks the done criteria inside the Lens and prints PASS / FAIL to the Logger (C1 table setup, C2 pinches, C3 hints, C4 replay, C5 report and send, C6 and the feel-neglect view). The whole session runs end to end in the Lens Studio Preview; that recording is the Lens footage in the film. It has not been run on the glasses yet.

**Does it measure the right thing? The patient bench.** Three scripted searchers play the real engine on 200 layouts each: one who searches the whole table, one who misses the left of the table (left neglect), and one who misses the left of each object (object-centred neglect). Purna's report tells them apart on every seed: the left-neglect searcher finds 65% of left diyas, needs 2.9 hints and turns 16° left; the object-neglect searcher finds every whole diya but lights 5.6 diyas with the gap on the left. These are simulated players, not patients.

![How Purna is built: the Lens, PurnaEngine shared with /play and the tests, and Purna Family on Cloudflare](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/readme/arch-system.png)

![One session, end to end: light the diyas, a bell from the left, your search replayed, one pinch sends it home, the therapist sets the next one](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/readme/arch-flow.png)

![Purna's report tells three search styles apart, over 200 simulated sessions per player](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/bench.png)

*Simulated players, not patients.*

**Purna Family** is a Cloudflare Worker with D1. Family keys and doctor tokens are 32 random bytes and stored only as SHA-256 hashes. The web app is React with shadcn/ui, React Bits and Aceternity-style effects, behind a strict Content Security Policy (no third-party scripts). A **contract test** runs the real engine through every level, add-on and searcher and checks that each session passes the server's validator, so the glasses and the server can't drift apart.

**Tested like a product.** 391 automated tests: Core, bench and sounds 143, Worker and local D1 88, web components 94, and 66 end-to-end tests in real Chrome at phone and desktop sizes. The end-to-end suite runs axe accessibility checks (WCAG 2.1 AA) on every screen in light and dark mode, walks the keyboard path, and plays the whole family loop: pair, share with the doctor, note back, delete everything. On a pull request, GitHub Actions runs only the suites its change affects (anything that touches the shared engine runs everything that depends on it); every push to main runs all of them, and the site deploys after green CI on main.

**Safety and documentation, because it's health-adjacent.** The site has a [docs section](https://purna.byharsh.cv/docs): safety first (who shouldn't use it, when to stop, stroke warning signs and calling a local emergency number anywhere in the world), setting up the glasses, guides for carers and therapists, what the numbers mean, privacy (what's stored, for how long, and everyone's rights wherever they live), terms, accessibility, evidence and limits, and how to report a problem. Writing it found a real issue: the design had the warm-up flame flicker at 4 Hz, above the 3-flashes-a-second seizure limit, and seizures are common after stroke. It's now a smooth 1 Hz glow, and the brief forbids anything faster than three changes a second. Unpaired data is deleted automatically after 30 days.

## Challenges we ran into

- **Telling two kinds of neglect apart.** A plain "find all the targets" task can't separate missing the left of the room from missing the left of each object. Chipped diyas with the gap on a known side (after Ota's cancellation test) made the second visible, and the bench proved the report separates them.
- **Hints that don't do the work.** An arrow to the next diya would raise the score and teach nothing. The bell and beam only say "look left", and the beam fades as the person stops needing it.
- **Motion direction matters.** Research suggests leftward motion reduces neglect while rightward may worsen it. The warm-up only ever moves left, and a unit test fails the build if that changes.
- **An additive display.** Black is invisible on SPECS, so every colour is warm and bright, and the stand-in table stays dim so the diyas are always the brightest thing.
- **Keeping the glasses and the server in step.** Session JSON is one versioned contract (`purna.session.v1`), validated field by field, under 64 KB, and tested against everything the engine can produce.

## Accomplishments that we're proud of

- One engine in three places: the glasses, the tests and the browser. The table you play at /play is scored by exactly the code the Lens runs.
- The attention map: glasses know where you looked, not just where you tapped, and the side never looked at stays dark on your own table.

- The replay. Showing people where they looked improved neglect and self-awareness in a crossover study, and on the glasses it's one glowing thread on their own table.
- Every design choice traces to a published finding, listed with sources in `docs/10-RESEARCH.md`.
- Privacy by design: nothing identifying leaves the glasses, keys are stored as one-way hashes, doctor links expire, pairing and notes are rate-limited, and one button deletes everything.
- A family site that passes automated accessibility checks on every screen, in both colour modes, with no sideways scrolling from 320 to 1440 px, in five languages.
- Built for the bad days, not just the good ones: a comfort check on the glasses that changes the next session, and at /play a pause, a break reminder, look to light for a hand that won't pinch, and large and clear for eyes and ears that need more.

## Built with the people who study neglect

I'm an engineering student, not a clinician, so I cold-emailed the people who do this work: authors of 2022–2026 neglect papers and rehabilitation clinicians, one personal email each, opening with their own work and asking one question it raises for Purna. No endorsement and no patient data asked for, and every email offered a way to say no. By 30 Nov 2026, **74 emails had gone to 22 countries and regions**; by 2 Dec, after 200 emails to 26 countries and regions, **16 researchers and clinicians had written back**, and their feedback became 14 merged pull requests, most the same day:

- **A neuropsychologist who leads a neurovisual rehabilitation service** pointed out that neglect is supramodal: it can affect hearing too, and for someone with auditory neglect a bell from the left may go unheard or seem to come from the wrong side, pulling attention the wrong way. He also knew of no evidence for a fixed 6-second wait. So Purna now has a **20-second sound check** (six bells, three per side) that suggests bell and beam or the **beam only**; the therapist **chooses how the hint is given** in the next-session plan; and the **wait adapts to the person's own pace** from the therapist's starting value, with **every wait logged** so the timing can be studied instead of assumed.
- **Dr. Ivan De Boi and colleagues at the University of Antwerp**, who assess neglect in 3D with targets that adapt to each person, explained that adaptive targets make sessions hard to compare one by one, so they compare heatmaps over time. Purna keeps the number of targets and the rules that spread them fixed, and the therapist view now shows an **attention map over time**, one row per session. Their work: *Artificial Intelligence in Medicine* 149 (2024), doi:10.1016/j.artmed.2024.102770.
- **Dr. Peii (Peggy) Chen of the Kessler Foundation** asked how someone with a visual field cut but no neglect would score, and what that says about specificity. The published pattern is different from neglect (everything found with extra turns toward the blind side, lines halved toward it), so the patient bench now includes a simulated hemianopia player, and Purna's measures don't read it as neglect. Real people with hemianopia belong in any pilot.
- In a second email **Dr. Chen** stressed defining and measuring neglect before claiming any effect, and shared her new modified Baking Tray Test paper and the *KF-NAP Plus* manual. Any pilot will use KF-NAP Plus (scored by a trained examiner) as the outcome measure, and Purna now reports **where the search started**, which can show neglect even when nothing is missed.
- **Dr. Sylvia Latarnik** (Cognitive Neurology, University Hospital Cologne) tried the browser version and found that a line-halving mark couldn't be corrected once placed, and that patients aren't used to a mouse or buttons. She added that apraxia doesn't usually make head turns for looking around hard; handling a pointer or buttons is the trouble, and a family member as co-therapist helps. Marks can now be moved or undone, and the therapist guide suggests look to light with a family member beside the person.
- **Dr. Brigitte Kaufmann at the University of Lucerne**, who studies auditory spatial cueing in neglect, said no single delay suits everyone and the bell should be adjustable or switched off, and stressed blinded before-and-after assessment kept apart from training, since practice can be task learning rather than recovery. The therapist can now set how loud the bell rings, and the pilot proposal never uses Purna's own numbers as the outcome. Her work: *Cortex* 148 (2022), doi:10.1016/j.cortex.2021.12.009.
- **A neuropsychologist who validated the Mean Position of Hits** said it is the same measure as the Centre of Cancellation, but that 12 targets is a low number for a fine-grained picture of the bias. A new Dense level puts 20 whole and 20 chipped lamps on the table, for a finer measure the therapist can choose.
- **Dr. Shay Ofir-Geva** (Loewenstein Rehabilitation Medical Center, Israel), who studied how the hand used changes neglect performance, said recording the hand is crucial, and that the chipped lamps looked too much like the whole ones. Every pinch on the glasses now records its hand, the chip is wider, and a ten-second "which one is whole?" practice comes before a session.
- **Dr. Edwin Dalmaijer at the University of Bristol**, who builds open tools for scoring cancellation tests, was candid: many attempts to treat neglect, drugs included, haven't worked well, so the odds are low on past evidence, though worth trying. He suggested a second AR route: notice something meaningful on the neglected side, such as a face, and point to it on the attended side. The site now says plainly that whether practice helps is unknown, and an assist mode is on the roadmap.
- **A neuropsychologist who studies XR training for neglect** said feedback for unsupervised sessions is best co-designed with clinicians, and pointed us to the European research network on XR for neglect (COST Action CA24123). Co-design is now a next step, and the site says Purna is free, open source and not for sale.
- **The same neuropsychologist, after trying the prototype,** said to keep the end feedback as simple as possible, since someone with severe neglect may miss the replay's neglected side too, and that people reach the top score even on harder tasks. The therapist can now choose one plain line instead of the replay, and a Challenge level sits above Hard.
- **A senior researcher in neglect assessment** suggested the absolute Centre of Cancellation alongside the directional one, so a bias the other way (possible overcompensation) shows up too. The therapist view and the CSV now show both.
- **A professor of physiotherapy who coordinates a stroke rehabilitation centre in India** found the idea promising for monitoring neglect over time, but the browser version hard to picture without the glasses, and the instructions a lot to ask of a family carer. Try it now opens with a clip of what the glasses show, three plain steps and one Start button, with every setting in a section for the therapist (PR #181).
- **A professor who models recovery after stroke** suggested tracking how much of the neglected side is found before the cue, with the delay and difficulty kept the same, and checking transfer to an everyday task. Every session now reports "found before the first hint", and the pilot plan adds a real-tray check and the question of dose (PR #183).
- **A researcher who ran a randomised VR trial for neglect** said the wait before the bell is in effect a threshold between normal searching and neglect, so it should be set from data with healthy older adults and stroke survivors without neglect. The pilot plan now does that first; more salient lamps are on the roadmap (issue #182).
- **A physical therapy researcher at a medical university in Japan** said checking the sense of vertical first isn't essential: a steady body matters more. With a marked lean, such as pusher syndrome, the task should be run in a stable, supportive chair; otherwise people should move their head and trunk freely while they search. So the safety guide now asks for a steady chair with a back, a supportive chair and the therapist's say first if the person leans or pushes to one side, and free head and body turns otherwise.
- **Dr. Ofir-Geva**, in a second email, warned that with no time limit people can simply learn a cancellation task, and pointed to a speeded target-or-distractor task, Starry Night, that is much harder to learn. The pilot plan now adds a timed, hard-to-learn task to the before-and-after tests.
- **A researcher in biorobotics who places neglect targets in 3D** said a table gives less control over placement and depth, and that with lamps anchored by the glasses the thing to check is whether they stay put over time, as the head moves, and after the glasses are put back on. The pilot plan now measures that drift before comparing sessions.

Named only with written permission, paraphrased rather than quoted, and feedback on a design, not an endorsement: nobody has tried Purna with patients yet. The original emails can be shown to the judges on request.

## What we learned

- Neglect is not one thing. Measuring both "the person's left" and "each object's left" changed the whole design.
- Neglect isn't darkness at the edge of sight. Half of each thing goes missing, attention keeps sliding back to the good side, and sounds from the other side barely register. Building Feel neglect so a family could sense that changed how we wrote everything else.
- About half of stroke survivors live with fatigue, so a session has to allow for tired days: a pause, a break, and a way to say how it felt.
- Family-led rehabilitation didn't reduce death or dependency in India's ATTEND trial. So Purna gives families visibility and leaves the therapy decisions to the therapist.
- Ask the people who do this work. One email to a neuropsychologist showed that a bell, our main hint, could point some patients the wrong way.
- Putting the logic in plain, tested TypeScript before opening Lens Studio meant CLAD could build the scene against an engine that was already proven.

## What's next for Purna

- Sessions with real stroke survivors and their therapists, with ethics approval. Today the feel is unproven and the measures are validated only on simulated players.
- On the glasses: the setup panel with the therapist's plan, line halving, look to light, large and clear, an open-palm pause and the sound check. All are in the engine and at /play already.
- First runs on real Spectacles, to check the anchoring holds as the head moves and after the glasses are put back on.
- The glasses' panel and report in the same five languages as the family site, and more languages for families (Gujarati, Arabic, Bengali).
- A far board across the room, and furniture other than the dining table.
- Longer pairing codes or a global rate limit before any public use (today's limits are per Cloudflare location).

**Purna is a practice tool, not a medical device. It doesn't diagnose or treat.**

---

## Built with

`lens-studio` `snap-spectacles` `clad` `lens-studio-mcp` `spectacles-interaction-kit` `typescript` `vitest` `cloudflare-workers` `cloudflare-d1` `react` `vite` `tailwindcss` `shadcn-ui` `react-bits` `playwright` `axe-core` `github-actions`

## Links

- Repo: https://github.com/harshbhx/purna
- Purna Family: https://purna.byharsh.cv
- Video: https://youtu.be/oKjmy5_09wc

![Every diya, on both sides of the table. purna.byharsh.cv](https://raw.githubusercontent.com/harshbhx/purna/main/docs/img/readme/outro.gif)

## Disclosures (pre-existing work and tools)

- **AI coding assistants:** Claude (Anthropic) wrote most of the code, tests and documentation with Harsh directing, reviewing and testing; CLAD built the Lens scene in Lens Studio.
- **Third-party code in the family site:** React Bits components (BlurText, CountUp, Magnet, ShinyText, SpotlightCard; MIT + Commons Clause), components following shadcn/ui's patterns over Radix UI (MIT), and effects written for Purna after Aceternity UI's patterns. Credits and licences in `family/THIRD_PARTY.md`.
- **Fonts:** Mukta by Ek Type and Geist by Vercel, both SIL Open Font License, self-hosted.
- **Research:** the clinical findings behind each design choice are cited in `docs/10-RESEARCH.md`. No patient data was used; every session shown is from simulated players.
- **Sound and music:** the light tone, tick, bell, click and shimmer are original, synthesised in code by `tools/scripts/sounds.ts` and tested against the design spec. The video uses no music beyond these sounds.

## Testing instructions for judges

1. **Try the table (30 seconds, headphones):** https://purna.byharsh.cv/play. Stall on the right and listen; then pick **Feel neglect: Strong** and play again.
2. **The Lens:** open `purna.esproj` in Lens Studio 5.25 or newer and press Preview. A whole session first plays by itself (the `DemoDirector` object, autoRun on), which is what the film records. To play yourself, select `DemoDirector` and untick autoRun; the level, side and hint settings are on `PurnaController` (the `Purna` object), and the round starts by itself when you press Preview again. In Interactive Preview, right-drag turns your head and a click is a pinch. Light the right-side diyas and wait for the bell from the left (6 s at first, then your pace). Light everything, watch the replay, read the report.
3. **Purna Family:** open https://purna.byharsh.cv and press **See an example**: a labelled demo dashboard from simulated sessions. Open any session for its replay and measures. The therapist side is at https://purna.byharsh.cv/doctor#demo; try **Set the next session** there.

A one-page guide for judges is in the repo: `JUDGES.md`.
4. **Three ways to search:** on the home page, switch between the three searchers under "Three ways to search the same table".
5. **Tests:** `cd tools && npm ci && npm test`, then `cd family && npm ci && npm test && npm run test:web && npm run test:e2e`.
