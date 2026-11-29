# Handoff for the video agent: what we have, what is real, what is staged

Folder: `docs/proof/videos/` (v4 = latest; earlier versions were removed from the repo).
All footage is the Lens Studio 5.25 Preview (SPECS 27, "Sunlit Room"). **Nothing was filmed on glasses and no patient was involved.**

## The clips

| File | What it shows | Use it for |
|---|---|---|
| `purna-patient-pov-v4.mp4` | The patient's own eyes: table of diyas, a hand pointing a ray, pinch, bell + beam hint from the left, head turn left, thread replay, report card | The "what the Lens does" segment |
| `purna-family-pov-v4.mp4` | A person seen from the front doing the same session; what they miss is a faint ghost | An illustration of what the family learns afterwards (see below) |
| `purna-patient-and-family-pov-v4.mp4` | Both on one clock, side by side, captioned | The "same session, two views" moment |
| v1 files | Earlier, cruder version | Do not use |

Frames are exact (rendered one by one on the Lens's own clock), so you can speed up, slow down or cut anywhere without judder. 10 fps; interpolate or hold frames in the edit.

## Honest answers to the questions that will come up

**Are we tracking eyes or hands?**
- **Not eyes.** SPECS has no eye tracking. The Lens uses the **head direction** (where the glasses point) to build the "where did the head point" map and the head-turn number. Say "head", never "gaze" or "eye tracking".
- **Hands: the glasses track them, the Lens does not.** The Lens relies on Spectacles Interaction Kit (SIK) for pinch and the pointing ray. Our own code never reads finger positions; it only receives "this diya was pinched".

**Why do the hands barely move in the video?**
1. In the Preview there are no real hands. The hand you see is a rigged stock avatar hand **driven by a script**, standing in for the real tracked hand.
2. SPECS's normal way to select is **indirect**: the hand rests near the lap and a ray from the fingers reaches the target, so a real hand also moves little. That is a design choice (a weak arm after a stroke does not have to reach across the table), but on screen it reads as "frozen".
3. If you want more life in the edit: small hand drift, a slightly different resting position between pinches. Do it in the edit, not by claiming it is tracked.

**Does the family really see the family-view clip?**
No. A family member wearing nothing sees only the person moving. The AR content exists only on the glasses. The family view is an **illustration** of what the family learns from the Purna Family site after a session (the replay, what was missed, the report). Caption it as an illustration, not as something a relative sees live.

**Is the pinch proven?**
Only in the Lens's own tests (the handlers are called directly; 54 of 54 checks pass in the Preview). The real SIK touch/ray pinch has not been proven in the headless Preview or on glasses. Do not say "tested on glasses".

## Known flaws in v4 (so you do not trust them)
- The hand is large and low in the patient clip, its motion is scripted and limited, and the pinch is subtle.
- Diya flames are faint in the Preview additive display.
- The person is a generic stock avatar, standing rather than seated; the SPECS on their face are simple boxes. The table reads as a faint ghost.
- Fixed since v3: the SPECS are drawn on the face, the whole head is in frame, and the report card head turn reads 32 degrees left.
- Every frame is also kept as a JPEG (10 per second, 456 per clip) outside git; ask Harsh for the frames-v4 folder.

## Suggested use
- Lead with the patient clip (it is the Lens). Keep the side-by-side to 5-8 seconds.
- On-screen labels: "Preview, not glasses", "Head direction, not eye tracking", "Practice tool, not a medical device".
- If a judge's Lens Studio cannot open the project (saved with 5.25.0), these clips are the fallback proof.

## Where the rest is
- Repo docs: `docs/11-BUILD-LOG.md` (pictures, checks, what is not proven), `tools/record-demo/` (how the clips are rendered).
- Screenshots of the build: `purna-process\01-26*.jpeg/png`.
