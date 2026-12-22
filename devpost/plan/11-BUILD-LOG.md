# 11. Build log: the Lens, as it runs in Lens Studio

How the Lens was built and checked, with pictures taken from the Lens Studio 5.25 Preview (Spectacles device, interactive room). Everything below was run in the Preview. Nothing here was run on glasses.

## What is in the Lens

| Part | What it does | Where |
|---|---|---|
| Table and diyas | A 70 x 45 cm stand-in table, 24 clay lamps (12 whole, 12 chipped), pinchable by touch and by SIK's ray | `Assets/Scripts/PurnaController.ts`, `DiyaView.ts`, `DiyaMesh.ts` |
| Beam, bell, hints | An amber light curtain on the neglected side's edge, a bell from that side, two slow pulses on hint 1, a sweep on hint 2 | `BeamView.ts` |
| Replay | A thread through the lit diyas in the order they were lit, the missed ones pulse, then 14 strips show where the head pointed | `ReplayView.ts` |
| Report | "How did that feel?" (Fine, Tired, Dizzy), then four tiles in plain words, the one-line Logger record, Send to family | `ReportCard.ts`, `FamilySender.ts` |
| Feel neglect | Shows what a person with neglect sees: what is on the neglected side of the gaze fades; a family view keeps it as a faint ghost | `PurnaController.ts` (`neglect`, `familyView`) |
| Demo layer | A rigged stock avatar (from the Leaf package) with real fingers that rests a hand near the lap and points with a ray, and a director that performs a whole session | `DemoBitmoji.ts`, `DemoHand.ts`, `DemoDirector.ts` |

The rules (layout, hints, metrics, report) are not in the Lens: they are the tested TypeScript in `Assets/Scripts/Core`, and the Lens only draws what `PurnaEngine` returns.

## The diya

<p align="center"><img src="../../docs/img/lens/diya-closeups.png" width="720" alt="A whole diya, one chipped on the left and one chipped on the right: lathe-turned clay bowls with a pinched spout and an oil surface; the chipped ones have a clean notch with the fresh break paler."></p>

Built from geometry (a lathe-turned bowl in two halves, a pinched spout, an oil surface, a teardrop flame with a hot core, a halo), with the lighting baked into the vertex colours so it reads in the Preview and on an additive display without relying on scene lights. Drawn at 68% of its layout size; the pinch target keeps the full size.

<p align="center"><img src="../../docs/img/lens/lit-table.jpg" width="420" alt="The table in a real room: lit diyas with flames and glowing oil."> <img src="../../docs/img/lens/beam.jpg" width="420" alt="The anchor beam on the left edge of the table, a soft curtain of light."></p>

## Seeing it the way the patient and the family do

<p align="center"><img src="../../docs/img/lens/compare-family-vs-patient.png" width="900" alt="Three views of the same table: what is really there, what the family sees (the part the patient misses drawn faint), and what the patient sees (everything left of the gaze gone)."></p>

Feel neglect fades whatever is on the neglected side of where the head points, and the beam too, until the head turns. Level 3 also drops the broken-side half of every diya. The family view keeps the missed part as a faint ghost, so a family member sees the table and what the patient sees at once. It mirrors for neglect on the right.

<p align="center"><img src="../../docs/img/lens/neglect-strong.jpg" width="420" alt="Strong neglect, looking ahead: the left of the view is empty."> <img src="../../docs/img/lens/real-hand.jpg" width="420" alt="A real person's hand in the Preview with the SIK hand model, and the table and beam in the same view."></p>

The right-hand picture is the Preview running a recorded hand video from Lens Studio's own library (not a patient): the tracked hand model, our table, our diyas and our beam in the same view.

## The report card

<p align="center"><img src="../../docs/img/lens/report-card.jpg" width="520" alt="The report card on the table: Left vs right with bars, Chipped diyas, Search order, Head turn, the disclaimer and the UI Kit buttons Replay, Send to family, Done."></p>

Crisp 2D text (the same component the UI Kit labels use), a dark panel with an explicit render order (transparent objects sort by distance, which had dimmed the upper tiles), and the UI Kit buttons. If someone reports feeling dizzy, the second row is replaced by the advice to stop, in large short lines.

## How it was checked

`Assets/Scripts/Debug/PurnaSelfTest.ts` runs the done criteria inside the Lens and prints `PASS` or `FAIL` lines to the Logger. It is off by default and never referenced by the controller. In the Preview on Lens Studio 5.25.0, from a restart on the saved files: **54 of 54 pass.**

| Check | What it shows |
|---|---|
| c1 | 24 items, 6 whole and 6 chipped per side, chip gaps split evenly, nothing inside the 3 cm band, table centre (0, -30, -65), beam at x = -35 |
| c2 | whole pinch lights with a flame, chipped ticks and stays dark, a repeat is a revisit; the log has all three with side and time |
| yaw | turning left reads positive, right negative, straight ahead zero |
| c3 | hint 1 after the delay: bell from the left, beam pulses; hint 2: the beam sweeps; no hint once every left whole diya is lit, with the right unfinished |
| c6 | Side = Right: the beam and bell are on the right |
| c4 | finishing starts the replay; the thread follows the exact lit order, about 0.4 s per segment; every missed whole diya pulses; the attention map fades in smoothly |
| c5 | the comfort question waits for the replay; Dizzy shows the advice and records `comfort: dizzy`; the tiles equal the session numbers; no network shows "Couldn't send. Saved to the Logger."; one opt-in run sent a real session to the live site and showed a real pairing code |
| c10 | feel neglect: strong, level 3, mild, off, the head-turn reveal, the right-side mirror, the family-view ghost |

### What is not proven

- The real SIK touch and ray press on glasses, and in the headless Preview: the preview-agent hand simulator times out even on its own demo button. The self-test presses the same handlers directly.
- LEAF scenarios: the package compiles, but no scenario is registered yet.
- How any of it feels on real Spectacles: comfort over time, hand tracking, the bell through the real speakers, text size.
- The person in the demo is a generic avatar posed by code, standing, not a tracked human; its glasses are not drawn yet.

## Recording the demo

`tools/record-demo/` renders the Preview to video one exact frame at a time. The Lens takes its clock from the Preview camera's position (`clockFromCamera`), so the recorder sets the time, the head turn and the camera, captures the Preview, and encodes an MP4 and a GIF. `DemoDirector` performs a whole session (the right half, a pause, the bell and the beam, a head turn to the left, the left half, the replay, Fine, the report card). See that folder's README.

## Things worth knowing about Lens Studio 5.25 (found the hard way)

- The Preview simulates the additive display: dark colours turn transparent, so anything that must be seen needs light colours.
- Transparent objects sort by distance, not by the order they were added: set explicit render orders.
- A number input cannot hold NaN (it is stored as 0): use an on/off flag.
- The Leaf and preview-agent packages must match the project's kits (here the 2.0 kits, so Leaf 3.0.0); the 4.0 packages need a newer engine module than 5.23.2 has.
- The preview-agent package adds a guide panel, an example carousel and demo targets to the scene; delete them, they put a guide panel and demo targets in the picture.
- Lens Studio can hold a stale copy of a scene after git switches files under it: save the project, then restart it from disk before trusting a test.
