# 12 — Lens redesign and speed-up (before Mon 7 Dec)

The live review (3 Dec) liked the idea but not the Lens's design, UX and UI. Darlyze Calixte's advice in the chat: **"start with zeroing in on who it's for and the UX of the application itself."** The Lens also makes Harsh's laptop lag in Lens Studio. This doc is the plan for both. Do it on the laptop with CLAD and the Lens Studio MCP, check every step in the Preview, and keep every LEAF test green. The review's points are in §5; read them before starting §3, and do §5 A–D as part of §3.

> **23 December: this plan is done, and gone past.** The Lens was rebuilt around a loop that never leaves the glasses. What it is now is in [`14-LENS.md`](14-LENS.md) and [`02-DESIGN.md`](02-DESIGN.md) sections 1 to 8; the hour on the laptop that has to follow is in [`laptop/LENS-CHECK.md`](laptop/LENS-CHECK.md). This page stays because its reasons still hold, above all section 5: explain everything as if the viewer knows nothing, and make a broken one plain by its shape alone. Where the plan and the new Lens differ:
>
> | The plan below | Now |
> |---|---|
> | A cream outline round the table | Four faint corners, and nothing else that isn't part of the round |
> | A start card with three steps and Start | "Where's your table?", then "What's on the table today?" with the five things standing on it |
> | A labelled practice | "Find the whole ones." and "Leave the broken ones." beside one of each, the first time only |
> | A framed report card with four tiles | The flower, the count of each side, one sentence. The numbers are on the family's and the therapist's pages |
> | Snap's UI Kit buttons | Our own (`Kit.ts`), on Snap's Interaction Kit: slabs and lines of light with four states, and a look can press them |
> | Clay at 88% strength | Full strength: the paint's texture was grey and halved everything, and it's white now |
> | A LEAF scenario for each criterion | None was ever registered. `PurnaSelfTest` does it inside the Lens, and the same scripts run in Node against a stand-in for Lens Studio (`06-TESTING.md` section 3) |

## 1. What is wrong now (from `docs/img/lens/*.jpg`)

1. **A grey veil over everything.** The 70 × 45 cm stand-in table is a large translucent slab, so the whole view looks muddy.
2. **The diyas float in the room.** They are spread over the floor and the sideboard, not on a table, and they are big and see-through. Every part of every diya is translucent.
3. **Whole and chipped look alike.** Beige on beige, so the one thing the person must tell apart is the hardest thing to see.
4. **The beam reads as a glitch.** It is a 45 cm deep translucent amber wedge, not a calm light at the table's edge.
5. **The report card has no card.** Text floats over the lit diyas with no backing, "Replay / Send to family / Done" are plain words with no button shape, and the card sits on top of the lamps.
6. **Nothing says who it's for.** The Lens starts straight into the task: no line for the carer, no "light the whole ones, leave the chipped ones", no practice.

## Status (4 Dec, from the cloud, logic only: check every item in the Preview)

Done in code, not yet seen in Lens Studio:
- **Speed:** diya parts share one material per look while fully visible and clone only while feel-neglect fades them; colour updates return early when nothing changed; the missed glow is built only when the replay needs it; fewer vertices (`SEGMENTS` 22 → 14, discs 28 → 16, flame 14 → 9).
- **Shape (§5A):** `NOTCH_HALF` 0.7 → 1.2 (close to half the rim gone) and `NOTCH_FLOOR` 0.2 → 0.16 (down to the oil, so no oil floats in the gap; 0 would leave the oil disc hanging). Same clay colour as before.
- **Gap toward the seat (§5A):** `NOTCH_TOWARD_SEAT` 0.35 rad turns the gap 20° from straight out to the side toward the person. Not the 45° first planned: with a gap ±69° wide, 20° is the most that keeps all of it inside its own half (1.2 + 0.35 < π/2), which the feel-neglect view and the allocentric measure rely on. /play's bowl now matches (gap 72° → 140°, turned the same way).
- **Beam (§3.4):** `BEAM_DEPTH_CM` 45 → 4, a thin post at the table's edge.
- **Narrator (§5C):** `DemoDirector` shows eight plain captions on the demo's own clock, on a dark band 58 cm in front of the eyes, fading in and out; input `narrate` (on), and nothing at all unless `autoRun` is on.

Still for the laptop: measure the frame rate before and after; check the silhouette at 14 segments and the gap from the seat (§5A); check the narrator sits low in view and reads; then the start card, the labelled practice and the report panel (§3.5, §3.6, §5B), which need UI Kit and the Preview. Left as it was on purpose: `VISUAL_SCALE` stays 0.68 (the judges could barely see the lamps, so not smaller), and `updateNeglect` has no yaw gate (LEAF c10 changes the view without turning the head).

## 2. Why the laptop lags (fix these first)

| Cause | Where | Fix |
|---|---|---|
| Every part of every diya clones its own material (24 diyas × several parts, plus the missed glow), all transparent, so nothing batches and everything overdraws | `DiyaView.ts` `makePart`, line ~138; `missedMat` line ~105 | Share materials: one opaque "clay" material, one "lit clay", one additive "flame", one additive "halo". Clone only while feel-neglect is fading a diya, and drop the clone when it is fully visible again. Solid parts are opaque with depth write on |
| `applyColors` makes new `vec4`s and writes every material on every frame while feel-neglect is on | `DiyaView.ts` `setVisibility` / `applyColors`; `PurnaController.updateNeglect` | Return early when visibility, hidden half and floor are unchanged; in `updateNeglect`, recompute only when the yaw moved more than 0.5° |
| Heavy procedural meshes | `DiyaMesh.ts`: `SEGMENTS = 22` per half, flame `N = 28`, rims `seg = 14` | `SEGMENTS = 12`, flame `N = 12`, rims `seg = 8`. They are 4 cm objects at 65 cm; check the silhouette still reads in the Preview |
| The stand-in table, beam and attention strips are large translucent sheets stacked on top of each other | `styleTable`, `BeamView`, `ReplayView` | See §3: an outline table and a thin beam, so far less transparent area is drawn |
| Demo pieces running all the time | `DemoBitmoji`, `DemoDirector` (`autoRun: true`), `DemoHand` in `Scene.scene` | Keep `autoRun` for visitors, but disable `DemoBitmoji` unless filming the family view |
| A 1.5 MB HDR environment | `Assets/Render/Echopark.hdr` | If nothing references it, remove it |

**Check:** note the Preview's frame rate (or Lens Studio's performance stats for Spectacles) before and after, at Standard with feel-neglect off and on. Write both numbers in the PR.

Laptop tips for Harsh while working: close the browser tabs you don't need, keep one Preview open (not Preview plus Interactive Preview plus a second window), and plug the laptop in.

## 3. The redesign

The person is Ramesh, 64, seated at his own table after a stroke, with his daughter beside him. Everything should read in one glance from 65 cm, on an additive display where black is invisible.

1. **The table.** Replace the grey slab with a thin warm outline of the 70 × 45 cm area (0.4 cm line, cream `#F6EFE6`, 60% opacity) and a fill no stronger than 6%. On the glasses the real table is the backdrop; in the Preview it only marks where the lamps are.
2. **The diyas.** Opaque, smaller (`VISUAL_SCALE` 0.68 → 0.55), sitting on the table plane, not floating. Body terracotta `#E9A36B` for every diya. **Chipped diyas differ only in shape:** a clean, wide wedge missing on one side, in the same clay as the rest, with no paler break and no bright edge. A neuropsychologist's advice: if colour tells whole from chipped, finding them tests colour discrimination rather than attention to each side of each lamp (`DiyaMesh.ts` already keeps the break the body's colour). If the gap is hard to see, widen it or deepen it, never colour it. Test: in a Preview screenshot at the seated position, someone who hasn't seen Purna can point to every chipped diya.
3. **The flame.** A small teardrop (about 1.6 cm) with an additive core and a soft halo under 3 cm. It grows in over 0.25 s and sways under 1 Hz. Never a flash.
4. **The beam.** A thin vertical light (2 cm wide, 25 cm tall, **4 cm deep**, not 45) at the table's edge on the cue side, with a soft fade to the top. Pulses and the sweep stay as specified (`02-DESIGN.md` §5).
5. **Who it's for, before the task.** A start card above the table for the carer:
   - Title: **Purna**. Line: *For practice after a stroke, with someone beside you.*
   - Three short steps with icons: *Light the whole lamps.* · *Leave the chipped ones.* · *Stuck? Listen for the bell.*
   - One big **Start** button (UI Kit, at least 5 cm tall), then a 10-second practice: one whole and one chipped diya side by side, "Light the whole one", using the same pinch. This matches the "which one is whole?" practice on /play.
6. **The report card.** A real panel (UI Kit frame) floating 12 cm above the far edge of the table, tilted toward the eyes, never covering the lamps. Four tiles with a big number and a small label each; left vs right as two bars (amber left, blue right, as on the site). Three real UI Kit buttons, at least 4 cm tall: **Replay**, **Send to family**, **Done**. "Practice result, not a diagnosis." stays under the tiles.
7. **Calm feedback.** Lit = warm tone and the flame. Chipped = soft tick and a 3 mm dip. No red, no buzz, no score or timer during the task (unchanged).

8. **Bell from the middle (already wired, check it).** With the setting `alertTone`, every second Hint 1 has `f.cueCentre`: `PurnaController.ringBell(true)` plays the bell at the table's centre line with no beam. Check in the Preview that it sounds from straight ahead.

Keep everything else: the engine (`Assets/Scripts/Core`) is untouched, hints point to the side and never to a diya, nothing changes brightness more than three times a second.

## 4. Done means

- [ ] Frame rate before and after written in the PR; the laptop no longer lags at Standard.
- [ ] LEAF c1–c9 pass; `PurnaSelfTest` prints PASS for c1–c5.
- [ ] New Preview stills replace `docs/img/lens/lit-table.jpg`, `beam.jpg` and `report-card.jpg`, plus a still of the start card. Labelled "Lens Studio Preview", as before.
- [ ] `02-DESIGN.md` §2–§5 and §8, and `devpost/design-brief.md`, say what changed (sizes, colours, the start card).
- [ ] Commits as Harsh (author and committer), grouped: speed-up, table and beam, diyas and flame, start card, report card, docs and stills. No AI attribution anywhere.

## 5. From the live review (3 Dec)

What the live review liked: the opening hook, the detail, everything around the Lens. What lost them was the Lens itself in the Preview:

1. **Everything looked the same.** In the Preview footage they couldn't tell the whole lamps from the chipped ones, so they couldn't see what the task was. (`docs/img/lens/lit-table.jpg` shows why: from the seat, an 80° notch on the side of a 3 cm lamp is invisible.)
2. **They didn't know what we were doing.** Nothing on screen said what the person is asked to do, what just happened, or why.
3. **The front-on view meant nothing to them.** The shot from in front of the table (and the three-panel "what the family sees / what the patient sees" picture) had no explanation, so it read as random circles on a grey sheet.

The rule from now on: **explain everything as if the viewer knows nothing**, neither neglect nor the task nor the glasses. Every view says what it is, every moment says what's happening.

### What changes because of it

**A. Make the difference impossible to miss (shape, not colour).** Colour stays the same for both, as a neuropsychologist advised (§3.2), so the shape has to do all the work:
- `DiyaMesh.ts`: `NOTCH_HALF` 0.7 → 1.2 (a gap of about 140°, close to half the rim gone) and `NOTCH_FLOOR` 0.2 → 0.16 (the wall is broken down to the oil). **Done in code, 4 Dec.**
- Turn the gap toward the seat, so the open bite faces the eyes. It still sits on the left or right half of the lamp, so the allocentric measure keeps working. **Done in code, 4 Dec:** 20°, the most that keeps the whole gap on its half (45° would spill it into the other half).
- Keep the oil the same in both (a missing oil surface would be a brightness cue). Trim the oil disc along the gap so no oil floats where the wall is gone.
- Test: show a Preview still from the seat to someone who has never seen Purna, with no explanation. They point to every chipped lamp in under 10 seconds.

**B. Teach the task inside the Lens before it starts (§3.5, made stronger).**
- Start card: *For practice after a stroke, with someone beside you.* Then one line: *Light every whole lamp. Leave the broken ones.*
- Practice step: two lamps side by side, each with a label floating above it, **"Whole: light it"** and **"Broken: leave it"**, and an arrow. Labels appear only in the practice, never during the task. The person pinches the whole one; a line confirms *That's it. Now find all of them.*
- Use the word **broken** on screen (plain English) and keep "chipped" for the therapist's report.

**C. A narrator for visitors and videos (demo only).** `DemoDirector` (autoRun) shows one caption at a time in a band at the bottom of the view, plain words, 2–4 seconds each, then hides. Off in the real task. The script:
1. *This is a person's own table, seen through Snap Spectacles.*
2. *Clay lamps appear on it. Some are whole, some are broken.*
3. *The task: light every whole lamp with a pinch. Leave the broken ones.*
4. *After a stroke, many people miss things on their left. Watch the left side.* (lamps on the left stay unlit)
5. *Stuck for a few seconds? A bell rings from the left, and a soft light glows at the table's left edge.*
6. *They turn their head left, and find the rest.*
7. *At the end, a short summary for the person, and a private link for their therapist.*

**D. Label every view.** Every still, every Preview recording and every panel says what it shows in one line:
- From the seat: *What the person sees through the glasses.*
- From the front or above: *Seen from in front of the table, so you can see the whole layout (the person sits on the far side).* If a shot can't be explained in one line, cut it.
- The three-panel picture: retitle as *1. The lamps on the table* · *2. What a family member sees when "Feel neglect" is on: the left half fades* · *3. What the person with neglect notices: only the right half*, with an arrow to the faded area.
- New stills for README, the docs and Devpost carry those captions burned in.

**E. The film and the Devpost page.** After A–D, re-film the glasses scene with the narrator on, so the captions in the video and the Lens agree. Until then, the Devpost text above the Preview images says in one line what each image shows.

**Done means (adds to §4):**
- [ ] A–D in the Preview; one new still per caption in `docs/img/lens/`, captioned.
- [ ] The 10-second "point to the broken lamps" test passed by someone who hasn't seen Purna.
- [ ] Narrator off in the real task (check that `autoRun` false hides it).
