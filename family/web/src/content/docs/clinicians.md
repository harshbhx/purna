# For clinicians

A short briefing for stroke physicians, occupational therapists, physiotherapists and neuropsychologists. It takes about five minutes to read and five more to try.

> **Purna is a practice tool, not a medical device.** It isn't a diagnosis or a treatment, and it hasn't been tried with patients yet. We're asking for your judgement before anyone else's.

## Purna in one minute

People with left spatial neglect stop attending to the left side of space, usually without knowing it. Scanning practice helps scanning, but it mostly happens on paper, in a clinic, a few times a month.

Purna puts a cancellation task on the patient's own table. Through Snap Spectacles, a lightweight pair of see-through AR glasses, they see clay diyas (small oil lamps): they light the whole ones with a pinch and leave the chipped ones. The glasses can only draw in a narrow window, so finding the left diyas takes a real head turn, which the glasses measure. After each session the patient sees a replay of their own search, and the family can send you a read-only link to the results. Left is the default; for right neglect, one setting (or your next-session plan) mirrors the hints. The task uses no words, so aphasia doesn't get in the way, and families can show tea cups or apples instead of lamps.

Purna is a student project: free, open source under the MIT licence, with no company behind it and nothing for sale.

## What we're asking of you

Any one of these helps:

1. **Ten minutes:** try the table and the example therapist view below, then tell us what's useful, what's misleading and what's missing.
2. **A conversation:** a 20-minute call about how you assess and follow neglect, and whether these numbers would help between visits.
3. **A pilot:** if you see patients with neglect and would consider a small, ethics-approved study, the outline is on the [Research](#research) page.

We don't ask you to endorse Purna, recommend it to patients or share any patient data.

## Try it in five minutes

| Step | Where | What to look at |
|---|---|---|
| 1 | [Try the table](https://purna.byharsh.cv/play) | Play one round through the glasses view. Drag to turn your head; tap whole diyas. Turn on "feel neglect" to see what a patient misses. |
| 2 | Your result on the same page | The replay of your search, the left and right counts, and the attention map: where your head pointed during the task. |
| 3 | [Example therapist view](https://purna.byharsh.cv/doctor#demo) | Eight weeks of example sessions: trends, the latest replay, and every measure explained. |
| 4 | "Set the next session" on that page | Choose the level, the hint delay, how the hint is given (bell and beam, bell only or beam only) and whether the wait adapts; the glasses pick it up once. Nothing is saved in the example. |
| 5 | [What the numbers mean](#measures) | How each measure is worked out, with the published test it follows. |

## What you'd see for a patient

| Measure | What it tells you |
|---|---|
| Left and right found | Whole diyas lit on each side, out of the same number |
| Egocentric asymmetry | Right found minus left found, as a share of all found: a bias against the patient's own left |
| Allocentric asymmetry | Chipped diyas lit with the gap on the left minus on the right: neglect of each object's left side |
| Centre of Cancellation | Where the lit diyas sit on average, from −1 (far left) to +1 (far right); paper-test values shown only as context |
| Search organisation | Path crossings, revisits and time to find a diya in each third of the table |
| Search started | The third of the table where the first diya was lit; a start on the far side from the neglected one can show neglect even with nothing missed (Azouvi et al., 2002) |
| Hints | How often a hint was needed, how it was given, and the wait each one used |
| Sound check *(optional)* | Where the patient placed six bells, three from each side, and the hint it suggested |
| Attention map | How much of the task the head pointed at each part of the table |
| Line halving *(optional)* | Mean shift of five marked middles from the true middle, % of half the line, + to the right |
| Possible slips | Chipped items pinched within 1 s and 12 cm of the last lit one: likely a slip of the hand, still counted, yours to judge |
| Felt, and rests | The patient's one-tap Fine / Tired / Dizzy after each session, and pauses taken |

One button prints all of it on a single A4 page, and you can leave tired or dizzy sessions out of the trend.

Every number comes with a plain-language line, and nothing is shown as a pass or a fail. Purna's 12 whole and 12 chipped diyas aren't a validated test, so published cut-offs don't carry over. The point is change over time in someone you've already assessed.

## What clinicians have already changed

Two replies in the first week changed the hint itself. A neuropsychologist who leads a neurovisual rehabilitation service pointed out that neglect is supramodal: with auditory neglect, a bell from the left may go unheard or seem to come from the right, and pull attention the wrong way. He also knew of no evidence for a fixed 6-second wait. So Purna now has:

- **A 20-second sound check.** Six bells, three per side, in random order; the patient says where each came from. If at least two of three are placed correctly on each side and none from the neglected side is heard on the other, it suggests bell and beam; otherwise the beam alone. A quick screen to choose the hint, not a hearing test.
- **Your choice of hint**: bell and beam, bell only or beam only, in the next-session plan, with the latest sound check beside it, and how loud the bell rings (soft, normal or loud).
- **A wait that adapts.** It starts at the delay you set, then moves halfway toward twice the patient's median time per unaided find, between half and double your setting. Every wait is logged and shown in the session, so the timing can be studied rather than assumed.

Dr. Ivan De Boi and colleagues at the University of Antwerp, who place targets adaptively in 3D, noted that adaptive targets make sessions hard to compare one by one, so they compare heatmaps over time. Purna keeps the number of targets and the rules that spread them fixed, and the therapist view shows the **attention map over time**, one row per session, so maps are compared rather than single sessions. Their work: De Boi et al., *Artificial Intelligence in Medicine* 149 (2024), [doi:10.1016/j.artmed.2024.102770](https://doi.org/10.1016/j.artmed.2024.102770).

Dr. Peii (Peggy) Chen of the Kessler Foundation asked how someone with hemianopia but no neglect would score, and stressed defining and measuring neglect before claiming any effect. Any pilot will use **KF-NAP Plus** (the extended Catherine Bergego Scale, scored by a trained examiner) as the outcome measure, with a cancellation test alongside, and include people with hemianopia but no neglect. Purna now also shows **where the search started**, which can reveal neglect even with nothing missed (Azouvi et al., 2002).

Dr. Brigitte Kaufmann (University of Lucerne), who studies auditory spatial cueing in neglect, added that no single delay suits every patient and the bell should be adjustable or switched off, which led to the **bell loudness** setting. She also stressed showing transfer to daily life with blinded raters, and keeping training apart from assessment, because practice on one task can be task learning rather than recovery. So the pilot proposal assesses neglect before and after the training weeks with independent tests, and never uses Purna's own numbers as the outcome.

A rehabilitation physician who has published on how the hand used changes neglect performance said that recording the hand is crucial, and that the chipped lamps looked too much like the whole ones. Purna now records **the hand behind every pinch**, the chip is wider, and a short "which one is whole?" practice comes before a session. The gap stays on one side of the lamp on purpose: missing it on the neglected side is how object-centred neglect shows.

A neuropsychologist who validated the Mean Position of Hits pointed out that it is the same measure as the Centre of Cancellation, and that 12 targets give only a coarse picture of the bias. Purna now has a **Dense** level with 20 whole and 20 chipped lamps, which you can choose when a finer measure matters more than ease.

Dr. Edwin Dalmaijer (University of Bristol), who builds open tools for scoring cancellation tests ([CancellationTools](https://doi.org/10.3758/s13428-014-0522-7)), was candid that many attempts to treat neglect, drugs included, haven't worked well, so the odds for any practice task are low on past evidence. This guide and the home page now say so plainly. He also suggested a second route for AR: notice something meaningful on the neglected side, such as a person, and point to it on the attended side, so the glasses help even if practice doesn't. That **assist mode** is on the roadmap, not built.

A neuropsychologist who studies XR training for neglect advised that feedback for unsupervised sessions be **co-designed with clinicians**, and pointed us to the European research network on XR for neglect (COST Action CA24123). The replay the patient sees and the therapist view are now to be designed with clinicians rather than only checked by them. If you'd like to take part, write to us.

After trying the prototype, she advised keeping the feedback at the end **as simple as possible**: someone with severe neglect may miss the replay's neglected side too, and clinicians value immediate feedback most. In the next-session plan you can now choose **one plain line** instead of the replay; it counts what was found and names no side, and you still see every number. She also noted that people reach the top score even on harder tasks, so a **Challenge** level now sits above Hard: Dense's table, the drifting lamps first and a hint wait of at least 10 s. The practice ladder offers it after clean sessions on Hard with the longest wait.

A senior researcher in neglect assessment suggested reporting the **absolute Centre of Cancellation** beside the directional one. The session details and the CSV now show both: a large absolute value with a CoC toward the neglected side is the expected bias; one the other way may, with your other tests, point to overcompensation (Hamers, Strauch, Naber & Ten Brink, 2026, *Journal of Neuropsychology*, [doi:10.1111/jnp.70087](https://doi.org/10.1111/jnp.70087): direction-independent scores separated neglect better).

## What's proven, and what isn't

| Proven so far | Not yet known |
|---|---|
| The scoring follows published cancellation-test methods, and 401 automated tests check it on every change | How comfortable a four-minute session is for a stroke survivor |
| On a bench of simulated players (not patients), the measures separate a typical search, a left-neglect search and a disorganised search on 200 layouts each, and do not read a field cut without neglect as neglect (no omissions, more head time on the left, line halving toward the blind side) | Whether people with a weaker hand can pinch reliably, and how real people with hemianopia but no neglect score (any pilot should include them, to measure specificity) |
| Nothing flashes more than three times a second; the warm-up only moves left | Whether Purna's numbers agree with the Bells Test, the Apples Test or the Catherine Bergego Scale |
| The family site passes automated accessibility checks on every screen | Whether head direction is a fair stand-in for gaze |

The full numbers are on [Results so far](#results), and every source is on [Research](#research).

## Safety and who it isn't for

Purna is for adults whose neglect has already been assessed by a clinician. Anyone who has had a seizure asks their doctor first, and it isn't for anyone who gets dizzy or nauseous with head-worn displays, or anyone not under a clinician's care. A carer sits nearby; the session stops at any discomfort. The [safety guide](#safety) is what families read first.

## Privacy, in short

- No camera, microphone or location: the Lens never uses them.
- No real names needed: sessions are linked by a random device ID, and the family picks a display name such as "Papa".
- The family chooses to share. Your link is read-only, works for 7 days, and the family can stop it at any time.
- "Delete everything" removes all of it at once. Details are on the [privacy page](#privacy).

## Questions we'd most like your view on

1. Which of these measures would you actually look at between visits, and which would you ignore?
2. Is the attention map meaningful to you, given that it tracks the head and not the eyes?
3. What would make you stop a patient's home practice, and how should Purna tell the family?
4. What's the right first session: Easy with a 4-second hint, or something else? And is the adaptive wait's rule (halfway toward twice the median unaided find time) a sensible start?
5. Which standard assessment would you want Purna compared with first?
6. For right neglect after a left-hemisphere stroke, often with aphasia, is a wordless task like this useful to you?

## Get in touch

Write to [harshbhx@gmail.com](mailto:harshbhx@gmail.com). Harsh Bhanushali builds Purna and answers every message. The code is open at [github.com/harshbhx/purna](https://github.com/harshbhx/purna).

Last reviewed: 1 December 2026.
