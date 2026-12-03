# Guide for therapists

Purna is a home practice tool built around a cancellation task, for patients with left spatial neglect whom you're already treating. It gives you visibility between visits. It does not replace your assessment or your therapy plan.

> **Not a diagnostic test.** The measures follow published cancellation-test scoring, but Purna's task has not been validated against standard assessments or tried with patients. Use it to watch change over time in someone you've already assessed.

## What the patient does

Seated at a table wearing Snap Spectacles, the patient sees 8, 12 or 16 whole clay diyas and the same number of chipped ones, split exactly half left and half right (Easy, Standard, Hard), or 20 smaller ones on the Dense level, which you choose when a finer Centre of Cancellation matters more than ease (the automatic suggestions never move someone onto or off it). They light the whole ones with a pinch and leave the chipped ones; chipped diyas have their gap on the left or the right. Families can show tea cups or apples instead of diyas; the layout, rules and numbers don't change. If no diya is lit for the hint delay (4, 6 or 10 s) while a whole diya on the neglected side (left by default; right if you set it) is still dark, a bell sounds from that side and a beam pulses on that edge; after the same delay again, the beam sweeps. The beam dims as the patient finds left diyas without help. A table task lasts up to 90 s, then a replay shows their search path and missed targets.

Optional parts the carer can turn on, and you can ask for:

- **Line halving first:** five horizontal lines on the table, 30–40 cm long, at varied positions and centred on the table as a set; the patient pinches each one's middle (40 s at most). Purna reports the mean deviation from the true middle as a percentage of half the line, positive to the right. A mark can be corrected: marking a line again moves its mark, and Undo takes back the last one; the summary says how many marks were corrected.
- **Large and clear:** items 30% bigger with slightly wider spacing, a brighter table and a louder bell. The layout is still exactly half left and half right.
- **Look to light:** a 1.5-second dwell replaces the pinch, for patients whose hand won't pinch reliably.
- **Hand used:** each hand can perform differently, so the summary says which did the pinching. The glasses record the hand behind every pinch; the browser version records the hand chosen at setup. Compare sessions made with the same hand.
- **Bell loudness:** soft, normal or loud, in the next-session plan; or switch the bell off entirely with "Beam only" when auditory neglect or poor hearing could make it mislead. The wait before a hint is yours to set too, and can follow the person's pace.
- **Apraxia:** head turns for looking around are not usually what apraxia makes hard; handling a pointer, a cursor or buttons is. For a patient with apraxia, choose look to light and have a family member sit with them as a co-therapist to start, pause and finish.

Every session also records **pauses** (an open palm stops the task and the clock; durations are active time only) and ends with a one-tap **comfort check**: Fine, Tired or Dizzy.

## Suggested use

- **You choose the level and hint delay.** The glasses suggest a next step after each session (two clean sessions in a row → a step harder; under half of the left found with 3+ hints → a step easier; a tired session keeps the level; a dizzy one drops to Easy with a reminder to rest first), but the carer can change it, and your note can tell them to. A plan you set always wins, with a rest reminder added after a dizzy session.
- Run the **first session with the patient yourself** if you can, so you can judge comfort, pinch accuracy and head movement.
- Agree how often the family should practise, and what should make them stop and call you.

## Opening the patient's results

The family sends you a **read-only link** from **Share with doctor**. It works for 7 days, or until they stop it. Nothing else is needed: no account, no login. You can try the view with example data at [purna.byharsh.cv/doctor#demo](https://purna.byharsh.cv/doctor#demo).

The view shows:
- **Progress tiles:** left side found, Centre of Cancellation and hints per session, first sessions vs latest.
- **Every session** in a table, with CSV download, including possible slips, line halving and how the session felt.
- **Print one-page summary:** one A4 page for the notes or an appointment: totals, change first sessions vs latest, the trend, the latest replay, the last ten sessions, the next-session plan, your latest note, and the definitions.
- **The trend** with a band for this patient's usual day-to-day change (the median change between consecutive sessions), so a single good day isn't read as recovery. Tick **Leave out sessions that felt tired or dizzy** to see the trend without them.
- **Where the time went:** seconds to find a diya in the left, centre and right thirds, earliest vs latest, and the share of time the head was turned left.
- **Context from published tests** (see below).
- **Each session's replay.**
- **Where the head pointed:** each replay is painted with warm light where the head pointed during the table task, so a half that was never looked at stays dark.
- **Set the next session:** choose the level, the hint delay and the neglected side (left or right) for the next session. The glasses load it on their setup panel once, with the line "Set by your therapist", and the family sees it on their dashboard. The carer can still change it on the day. Clear it to let the glasses suggest the next step themselves.
- **A note box:** your note appears on the family's dashboard. Up to 50 notes per link.

## The measures

See [What the numbers mean](#measures) for definitions and formulas. In short: left/right hits (egocentric), chipped diyas lit by gap side (allocentric), Centre of Cancellation, search organisation (best r, crossings, revisits), time per third, head yaw, and when used, line-halving deviation, possible slips, pauses and the comfort check.

## Published references: context, not cut-offs

On paper tests, an acute Centre of Cancellation above 0.081 on the Bells Test (0.083 on Letter Cancellation) indicated neglect after right-hemisphere stroke (Rorden & Karnath, 2010); those values were not validated for chronic patients. The Apples Test has its own standardised asymmetry cut-offs. **None of these carry over to Purna**: its table has far fewer targets, and with fixed cut-offs false positives rise when fewer targets are found. Watch the patient's own change over time instead.

## Limits to keep in mind

- **Visual field loss** (hemianopia) can look like neglect at first glance. Purna can't diagnose either, so the field status should come from you. The textbook pattern differs, though: a person with a field cut but no neglect usually finds everything with extra head turns toward the blind side and halves lines *toward* it, while neglect leaves omissions and halves lines *away*. On the simulated bench Purna's measures separate the two (all left diyas found, more head time on the left, line halving toward the blind side), but that is untested with patients.
- **Head yaw is not eye gaze.** Purna measures where the head points; patients can look left with their eyes alone.
- **Pinch errors:** a weak or imprecise pinch can light the wrong diya, which can look like an allocentric error. Purna flags a chipped pinch within 1 s and 12 cm of the previous lit item as a **possible slip** (a ? on the replay); it still counts in the chipped totals, so judge it yourself. Look to light avoids the pinch altogether.
- **Fatigue, attention and mood** affect a 90-second task; look at trends over weeks, and use the comfort check to set tired days aside.
- **Line halving** is a short, single-format version of a bedside test, and classic bisection error agrees only loosely with cancellation tests. Read it as a trend beside the table, not as a second test.
- **Few targets:** with 6 whole diyas a side on Standard, one miss moves the left score by about 17 points.

## Privacy, briefly

The glasses send no name, face, camera image or location; the family types the name they use. Your link is a random token stored only as a hash. Notes you write are kept with the family's data until they delete it. See [Privacy](#privacy).

## Pilot Purna with us

Purna hasn't been used with patients yet, and it shouldn't be judged until it has. If you treat people with neglect, we'd value your help, at whatever level suits you:

- **Look and tell us (15 minutes):** open the [example therapist view](https://purna.byharsh.cv/doctor#demo) and [try the table yourself](https://purna.byharsh.cv/play), then tell us what's useful, what's missing and what's misleading.
- **Review the measures:** do left/right hits, Centre of Cancellation, chipped-diya errors, search order, head turn and the attention map answer the questions you'd ask? Which would you drop?
- **A small pilot,** only with ethics approval where you work: a supervised first session in clinic, a couple of weeks of home practice, and standard tests before and after, so Purna's numbers can be compared with tools you trust.

**What we bring:** the Lens and the site, set up for your patients; help in person or on a call; the data exported as CSV at any time; and no cost. **What we won't do:** claim results that a study hasn't shown, or use anyone's data for anything else.

Write to [harshbhx@gmail.com](mailto:harshbhx@gmail.com). The numbers so far are on [Results so far](#results), the reasoning behind every design choice is on [Evidence and limits](#evidence), and the pilot outline is on [Research](#research). New to Purna? The [briefing for clinicians](#clinicians) takes five minutes.

Sources: [Rorden & Karnath 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3129646) · [Fixed cut-offs and false positives, J Int Neuropsychol Soc 2020](https://www.psy.ox.ac.uk/publications/1098321) · [Apples Test standardisation, Mancuso et al. 2015](https://iris.uniroma1.it/bitstream/11573/780999/1/Mancuso_Italian_2015.pdf) · [Full research notes](https://github.com/harshbhx/purna/blob/main/docs/10-RESEARCH.md)

Last reviewed: 29 November 2026.
