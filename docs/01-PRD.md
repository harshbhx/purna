# 01 — PRD: Purna

**One line:** A SPECS Lens that turns the paper scanning exercise for spatial neglect into lighting diyas on your own dining table, with a replay that shows you the half you skipped, and a family web app that carries the results to the people who care.

**When it was written:** November 2026, for the first version, a Lens for Snap SPECS. The rules it sets for the lamps, the hints and the report still hold on every device. How Purna looks and where it runs today: `02-DESIGN.md` and `03-ARCHITECTURE.md`.
**Source of truth for the Lens:** `devpost/design-brief.md` (approved by Harsh). If this PRD and the brief disagree, the brief wins; fix the PRD.
**Why each choice:** `docs/10-RESEARCH.md`.

---

## 1. Problem

After a right-hemisphere stroke, many people stop attending to the left half of space (and, less often, after a left-hemisphere stroke, the right half). They eat half the plate, miss half the page, bump the left door frame, and don't notice. Therapists train scanning with paper cancellation sheets in a clinic, but in India only a small share of stroke survivors ever see an occupational therapist, and paper can't see how a person moves their head.

## 2. Users

| User | Who | Needs | Touches |
|---|---|---|---|
| Patient | Ramesh, 64, right-side stroke in March, at home | A short, dignified daily practice; no reading, no failing sounds; one hand | The Lens |
| Carer | Priya, his daughter (or son, spouse) | Start it in 10 seconds; know it went okay; keep the therapist informed | Setup panel, Purna Family |
| Therapist | His occupational therapist | Real numbers between visits; decide the next level | Doctor link |

## 3. Goals and non-goals

**Goals**
- G1. One spatial moment, done well: the stuck-then-turn-left moment on the table.
- G2. Hints that point to the side, never to the answer.
- G3. A replay that makes the skipped half visible.
- G4. A report with clinical-style measures, honestly labelled.
- G5. Results reach family and therapist, with consent and no identity on the glasses.
- G6. Everything in the done criteria checkable in the Lens Studio preview, by the Lens's own test (`06-TESTING.md` §3).

**Non-goals**
- Diagnosis or medical claims. Recognising the real table (beyond the optional surface placement add-on). Memory inside the Lens. Voice. Custom gestures. Any camera, mic or location use.

**Added 29 Nov:** a Side setting (left default, right mirrors hints, beam and warm-up; carried in `settings.side` and the therapist's plan) and an Objects setting (lamps, cups or apples; `settings.theme`). Core, the web table, the family site and the therapist view support both; the Lens adds them on the setup panel (T31). The family site also offers Spanish.

## 4. Scope

| Tier | What | Done criteria |
|---|---|---|
| **First version** | Setup panel; table task (whole + chipped diyas); hints + beam + fading; head-yaw tracking with test override; replay; report card + Logger JSON; Send to family + pairing code; Purna Family (pair, sessions, trends, 2D replay, doctor link, delete-all) | C1–C5 |
| Add-on 1 | Drift warm-up (leftward only) | A1 |
| Add-on 2 | Far board at 2 m (far pinch) | A2 |
| Later | Therapist accounts, reminders, more languages on the glasses and the family site | – |

## 5. The session (patient flow)

1. Carer puts SPECS on the patient, opens Purna. The **setup panel** floats 50 cm ahead, just above the table.
2. Carer picks Difficulty (default Standard), Hint delay (default 6 s), Beam on/off (default on), Drift (default off), Far board (default off), Share with family (default **off**), and presses **Start**. The panel disappears.
3. *(Drift, if on, 45 s)* A row of diyas floats leftward across the table; one flickers every few seconds; pinch it.
4. **Table task (90 s max).** Whole and chipped diyas appear. Patient pinches whole ones. Hints fire per the rules in §6. Task ends when every whole diya is lit or time runs out.
5. *(Far board, if on, 60 s)* Same rules on the board 2 m away, far pinch.
6. **Replay.** The thread draws through the lit table diyas in order (0.4 s per step); missed whole diyas pulse.
7. **Report card** with four tiles and buttons Replay, Send to family (if sharing on), Done. Session JSON is printed to the Logger.
8. *Send to family* → posts the session. If this glasses device isn't paired yet, the card shows a pairing code (e.g. `7K3 P9W`) for the carer to type into Purna Family.

## 6. Lens functional requirements

| ID | Requirement |
|---|---|
| L1 | Table stand-in `PreviewTable (stand-in)`: 70 × 45 cm, centre (0, −30, −65) cm, hidden on device |
| L2 | Layout per difficulty: Easy 8 whole + 8 chipped (6 cm, 8 cm gap); Standard 12 + 12 (6 cm, 8 cm); Hard 16 + 16 (5 cm, 7 cm). Whole diyas split exactly half left / half right; chipped diyas split half left / half right and, within each side, half chipped-on-left / half chipped-on-right. No item centre within 3 cm of x = 0 or 4 cm of the table edge. Deterministic from a seed |
| L3 | Pinch whole → lit (flame + tone); chipped → tick only; lit → nothing visible. Every pinch is logged with time, item, side, kind, chip side and head yaw |
| L4 | Hint 1: when no diya has been lit for `hintDelay` s (counted from task start or the last lit diya) and ≥ 1 whole diya with x < −3 cm is dark → bell from the table's left edge + beam pulses twice. Hint 2: `hintDelay` s after Hint 1 with nothing lit → beam sweeps left edge → centre → left edge over 3 s. At most one Hint 1 and one Hint 2 per stuck spell; lighting any diya ends the spell |
| L4a | **Cue mode** (Dec 2026, after clinician feedback): `both` (bell + beam, as above), `sound` (bell only: no beam at all; Hint 2 rings the bell again) or `light` (beam only: no bell). Neglect can be supramodal; with auditory neglect a bell may mislead, so the therapist picks the preserved sense, usually from the sound check (`SoundCheck.ts`: six bells, three per side; bell and beam only if at least 2 of 3 are placed correctly on each side and none from the neglected side is heard on the wrong side) |
| L4b | **Adaptive wait** (`adaptiveDelay`): `hintDelay` is the starting wait. After every diya found with no hint in its spell, the wait moves halfway toward 2 × the median of the last 5 such find times, clamped to [max(2 s, start / 2), min(30 s, 2 × start)]. Each Hint 1 logs the wait it used (`cues.waits`). Off: the wait stays fixed |
| L4c | **Centre tone** (`alertTone`, off by default, needs sound): every second Hint 1 is the bell from straight ahead (no pan) with no beam: alerting, not orienting. Hint 2 and the other Hint 1s are unchanged. Counted in `cues.centreTones`. Every lit find after a hint in its spell is marked `cued`, and each field reports `cuedFinds` by side, so cued and uncued finds can be compared. Background: non-spatial warning tones can shift attention toward the neglected side for a while (Cazzoli et al., 2021, *Brain Communications* 3(1):fcaa220) |
| L5 | No hint while every left whole diya is lit |
| L6 | Beam level 0–3 (3 = full, 0 = off). Starts at 3 if "Beam on", else 0. −1 after every 4 consecutive left-side lit diyas made with no hint in the current spell; +1 whenever Hint 1 fires; clamped. Hint 1 makes the beam visible for its pulse even at level 0 |
| L7 | Nothing ever highlights or points at a particular diya (except SIK's own hover highlight when aimed at) |
| L8 | Head yaw sampled every frame from the camera (`yawFromForward`), positive = left. A `yawOverrideDeg` input replaces it when set (tests) |
| L9 | Replay draws a thread through lit table diyas in lit order, 0.4 s per segment; missed whole diyas pulse (1.2 s loop) until Done. Replay button replays it |
| L10 | Report card: 4 tiles (§8) + "Practice result, not a diagnosis. Share it with your therapist." |
| L11 | On report, print the session JSON (schema `purna.session.v1`, `03-ARCHITECTURE.md` §5) to the Logger in one line prefixed `PURNA_SESSION ` |
| L12 | Send to family (only if sharing on): POST the JSON to `/api/v1/sessions`. Show "Sent ✓" or the pairing code. On any failure show "Couldn't send. Saved to the Logger." |
| L13 | Drift (add-on): 8 diyas spawn at the right edge, move at 10 cm/s toward −x only; one glows softly (1 Hz, never flashing) for 2 s every 3–4 s; pinch during the glow = hit |
| L14 | Far board (add-on): `PreviewBoard (stand-in)` 200 × 90 cm at (0, 0, −200); Easy 6+6, Standard 8+8, Hard 10+10, 18 cm diyas, 22 cm gap; far pinch; its own report numbers; not in the replay |
| L15 | No score, timer, text or progress during a task |
| L17 | Attention map: after the replay, warm light on the table where the head pointed during the task (`engine.attention()`, 14 strips); a slow fade, never a flash |
| L18 | Line halving (setup toggle `bisect`, off by default): before the table, five lines (18–30 cm, varied position, the set centred on the table: middles average 0) one at a time; a pinch marks the middle (`engine.mark`); 40 s at most; no right/wrong feedback. Report: `bisection.meanDevPct`, % of half the line, + = right |
| L19 | Pause: open palm (0.5 s) or a Pause button → `engine.pause`; task, hint and break clocks stop; diyas dim; Resume → `engine.resume`. Break line once after 600 s active (`frame.breakDue`) |
| L20 | How did it feel: Fine / Tired / Dizzy before the report card → `engine.setComfort`; Dizzy shows the stop-and-rest text. `Next.ts` keeps the level after tired and suggests Easy after dizzy |
| L21 | Look to light (`input: "dwell"`): 1.5 s of the camera's ray on a diya = a pinch, with a filling ring. Large and clear (`large`): diyas ×1.3 (engine layout), brighter table, thicker outlines, louder bell |
| L22 | Possible slip: the engine marks a chipped pinch within 1 s and 12 cm of the previous lit pinch (`events[].slip`, `possibleSlips`); it still counts. The Lens needs to do nothing |
| L16 | Debug-only `PurnaSelfTest` (prints PASS/FAIL per done criterion) and `PurnaDemoDirector` (plays a scripted session for recording); both off by default and never referenced by the controller |

## 7. Purna Family functional requirements

| ID | Requirement |
|---|---|
| F1 | `POST /api/v1/sessions` accepts a session from a Lens (`deviceId` + session JSON), validates it, stores it, and returns `{ sessionId, linked, pairCode? }`. Unlinked devices get a pairing code valid 72 h |
| F2 | Pairing: on purna.byharsh.cv, a carer types the code and a display name ("Papa", "Ramesh"); the server creates a patient, links the device and its past sessions, and returns a **family key** stored in the browser |
| F3 | Invite: a family member can copy an invite link (`/join#k=<family key>`) to add a sibling. The key lives only in the URL fragment and localStorage |
| F4 | Family page: the latest round first, in one plain sentence ("Found 4 of 6 on the left and 6 of 6 on the right.") with **See the search**; then left and right over all rounds, the therapist's notes, and the earlier rounds a few at a time. A round opens to its search on the table, its measures and, folded away, every number. The main button is **Start a round** |
| F5 | Doctor link: "Share with doctor" creates a link (`/doctor#t=<token>`) that works for a week, a month or three, as the family chooses; it can be given more time, and stopped. The page opens with one sentence: whether more is being found on the neglected side, and what that rests on (`lib/change.ts`: every day against every later one played the same way). Then the chart and the latest search, beside the next session and the notes; every session opens from its date; below, the rest of the measures, CSV download and a printable report |
| F6 | Doctor notes appear on the family dashboard, labelled with the date |
| F7 | Delete everything: one button, confirm by typing the display name; removes patient, sessions, devices, shares and notes |
| F8 | Import: paste the `PURNA_SESSION` JSON from the Logger (fallback when the Lens couldn't send) |
| F9 | A gentle line on the family page after 3 days without a round ("No practice since Monday"). No push notifications |
| F10 | Privacy: no names or identity from the glasses; display name is typed by the family; keys and tokens stored hashed; no analytics or third-party scripts |
| F11 | The home page explains Purna in plain words to the person who practises, their family and their therapist |
| F12 | Therapist plan: from the doctor link the therapist chooses the next session (level, side, hints, what is shown at the end). It waits for one round: `/play` offers it first on a device with the family page, the glasses preselect it (Core `chooseNext`), and the family page says so. The first round played after it was chosen uses it up. Or it's for every round until they change it, and comes after the one for the next round. After a dizzy round that one steps aside until it's set again, and for a day after a tired or dizzy one it's never harder than Purna's own (Core `standingNow`). They can also set how much to practise: about so many minutes, on so many days a week |
| F13 | A round in the browser (`/play`): three lamps to learn the rule, the live table on the real engine with as much of it in view as the glasses show, a hint from the neglected side, how it felt, the search drawn on the table, every number; nothing is sent unless Save is pressed |
| F14 | A light/dark switch in every header, remembered per device |
| F15 | A page only on one device: a switch on the card that saves a first round. Every round, what they noticed, the therapist's notes and the next round are kept in that browser and never sent; the therapist reads it on the same device (`/doctor#here`); it leaves only as a file, and opens again from one. No invite, no link, and it can't be moved online |
| F16 | Things to follow, as a warm-up on `/play` (`lib/follow.ts`, `components/purna/follow`): whole things float across an empty table toward the missed side, 10 s from edge to edge; one at a time glows (14 in about two and a half minutes), from the side they notice until it has left on the other; a touch near it, or Enter, lights it. Off by default. Choosing the side they miss is what switches it on, and it comes only when the round is for that side, once before the first round of a sitting, never before a check, with Feel neglect or with reduced motion. Pause and Stop are always there; then how it felt. Dizzy switches it off. No score: the therapist sees how many were touched and how many were missed |

## 8. Report measures (Lens tile → field)

| Tile | Shows | Fields |
|---|---|---|
| Left vs right | "Left 9 / 12 · Right 12 / 12" as two bars | `near.leftHits/leftTotal`, `rightHits/rightTotal` |
| Chipped-diya test | "Gap on left: 2 lit · Gap on right: 0 lit" | `near.fpChipLeft`, `near.fpChipRight` |
| Search order | "Orderly: 0.82 · Crossings: 1 · Revisits: 0" | `near.bestR`, `near.crossings`, `near.revisits` |
| Head turn | "Turned up to 24° left" | `head.maxLeftDeg` |

Full measures (CoC, asymmetries, time by column, cue counts, far numbers) live in the JSON and the doctor view (`03-ARCHITECTURE.md` §5).

## 9. Copy (exact strings)

| Key | Text |
|---|---|
| setup.title | Purna |
| setup.subtitle | Set up today's practice |
| setup.difficulty | Difficulty |
| setup.level.easy / standard / hard | Easy · Standard · Hard |
| setup.hintDelay | Hint after |
| setup.beam | Start with the beam |
| setup.drift | Warm-up |
| setup.far | Far board |
| setup.share | Share with family |
| setup.start | Start |
| report.left | Left vs right |
| report.chipped | Broken lamps touched (plain word for the person; the therapist's report says "chipped") |
| report.order | Search order |
| report.head | Head turn |
| report.disclaimer | Practice result, not a diagnosis. Share it with your therapist. |
| report.replay | Replay |
| report.send | Send to family |
| report.done | Done |
| report.sent | Sent to family ✓ |
| report.pair | Ask your family to enter this code at purna.byharsh.cv |
| report.failed | Couldn't send. Saved to the Logger. |
| summary | Found {L} of {LT} on the left and {R} of {RT} on the right. {H} hint(s). Turned up to {Y}° left. |
| web.hero | Practice that makes the world whole again. |
| web.sub | Purna is a 4-minute daily exercise on SPECS glasses for people who miss the left side after a stroke. Their family sees how it went. Their therapist gets the numbers. |
| web.disclaimer | Purna is a practice tool, not a medical device. It doesn't diagnose or treat. Talk to your therapist. |

## 10. Edge cases

| Case | Behaviour |
|---|---|
| Patient lights nothing for the whole task | Hints fire once each per spell; task times out at 90 s; report shows 0s honestly |
| All left diyas lit first, right untouched | No hints; task times out or finishes; report shows the right-side misses |
| Pinch lands between two diyas | SIK picks one target; colliders are the diya size, not larger |
| Same diya pinched twice | Within 0.8 s it’s the same pinch: a hand that shakes, or a double click. After that it’s a revisit (no double count) |
| Sharing off | Send button hidden; JSON still printed to the Logger |
| Network down / 5xx / timeout (8 s) | "Couldn't send. Saved to the Logger." No retry loop |
| Pairing code expired | Server returns a fresh code on the next send |
| Same code typed twice | Second attempt gets "Already paired. Ask your family for the invite link." |
| Doctor link ran out or was stopped | "This link has stopped working. The family can let it work again on their page, under Therapist, or send you a new one." The first is true for 30 days after it ran out; one that was stopped never works again |
| Malformed or huge JSON (import or POST) | 400 with a reason; nothing stored |

## 11. Success, for the first version

- Built in Lens Studio from the brief in `devpost/`, and runs in the Preview.
- `PurnaSelfTest` in Lens Studio: 0 fail. Vitest: all core tests pass, core coverage ≥ 85%.
- The patient bench separates the three simulated players on every seed tested.
- Video ≤ 2:50 shows: the stuck moment, the hint, the head turn, the replay, the report, the family card arriving.
- Someone who has never seen Purna can say who it is for, what happens, and what isn't known yet.
