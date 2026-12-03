# 12 — Lens redesign and speed-up (before Mon 7 Dec)

The live review (3 Dec) liked the idea but not the Lens's design, UX and UI. Darlyze Calixte's advice in the chat: **"start with zeroing in on who it's for and the UX of the application itself."** The Lens also makes Harsh's laptop lag in Lens Studio. This doc is the plan for both. Do it on the laptop with CLAD and the Lens Studio MCP, check every step in the Preview, and keep every LEAF test green. When the review's transcript arrives, add its points to §5 before starting §3.

## 1. What is wrong now (from `docs/img/lens/*.jpg`)

1. **A grey veil over everything.** The 70 × 45 cm stand-in table is a large translucent slab, so the whole view looks muddy.
2. **The diyas float in the room.** They are spread over the floor and the sideboard, not on a table, and they are big and see-through. Every part of every diya is translucent.
3. **Whole and chipped look alike.** Beige on beige, so the one thing the person must tell apart is the hardest thing to see.
4. **The beam reads as a glitch.** It is a 45 cm deep translucent amber wedge, not a calm light at the table's edge.
5. **The report card has no card.** Text floats over the lit diyas with no backing, "Replay / Send to family / Done" are plain words with no button shape, and the card sits on top of the lamps.
6. **Nothing says who it's for.** The Lens starts straight into the task: no line for the carer, no "light the whole ones, leave the chipped ones", no practice.

## 2. Why the laptop lags (fix these first)

| Cause | Where | Fix |
|---|---|---|
| Every part of every diya clones its own material (24 diyas × several parts, plus the missed glow), all transparent, so nothing batches and everything overdraws | `DiyaView.ts` `makePart`, line ~138; `missedMat` line ~105 | Share materials: one opaque "clay" material, one "lit clay", one additive "flame", one additive "halo". Clone only while feel-neglect is fading a diya, and drop the clone when it is fully visible again. Solid parts are opaque with depth write on |
| `applyColors` makes new `vec4`s and writes every material on every frame while feel-neglect is on | `DiyaView.ts` `setVisibility` / `applyColors`; `PurnaController.updateNeglect` | Return early when visibility, hidden half and floor are unchanged; in `updateNeglect`, recompute only when the yaw moved more than 0.5° |
| Heavy procedural meshes | `DiyaMesh.ts`: `SEGMENTS = 22` per half, flame `N = 28`, rims `seg = 14` | `SEGMENTS = 12`, flame `N = 12`, rims `seg = 8`. They are 4 cm objects at 65 cm; check the silhouette still reads in the Preview |
| The stand-in table, beam and attention strips are large translucent sheets stacked on top of each other | `styleTable`, `BeamView`, `ReplayView` | See §3: an outline table and a thin beam, so far less transparent area is drawn |
| Demo pieces running all the time | `DemoBitmoji`, `DemoDirector` (`autoRun: true`), `DemoHand` in `Scene.scene` | Keep `autoRun` for judges, but disable `DemoBitmoji` unless filming the family view |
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

## 5. From the live review transcript

(To fill in when the transcript arrives: each point the judges made, and what changes because of it.)
