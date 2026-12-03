# What the numbers mean

Each session gives a few numbers. Here they are in plain words first, then exactly how they're worked out. They describe one short practice, not the person.

## The four results on the report card

| Result | In plain words |
|---|---|
| **Left vs right** | How many whole diyas were found on each half of the table, for example "Left 4/6, right 6/6" |
| **Chipped diyas** | How many chipped diyas were lit by mistake, split by which side their gap was on |
| **Search order** | How tidy the search was: a number from 0 (scattered) to 1 (row by row), how often the path crossed itself, and how often a lit diya was pinched again |
| **Head turn** | How far the head turned toward the neglected side at most, in degrees (to the left, or to the right on a right-side session) |

Every report also says: "Practice result, not a diagnosis."

## Also on the report, when used

| Result | In plain words |
|---|---|
| **Line halving** | Only if line halving was on: where the five middles were marked on average, for example "Middles marked 18% to the right". 0% is the true middle |
| **Possible slips** | Chipped items pinched a second after, and right next to, the last one lit. Probably a slip of the hand, so they're shown with a ? on the replay. They still count in the chipped total |
| **Rests** | How many times the session was paused, and for how long. Paused time isn't counted in the session's length |
| **Felt** | What was tapped at the end: Fine, Tired or Dizzy. A tired or dizzy session is expected to be lower |

## Where the head pointed

After the replay, the table lights up where the head pointed during the task: brighter strips are where it pointed longest. On the family site and in the therapist view, the replay shows the same warm light. A side that stays dark was never looked at, even if a diya there was found by chance. The map splits the table into 14 strips of 5 cm and counts where the centre of the view landed, about ten times a second.

## Reading them sensibly

- **One session is a snapshot.** Tiredness, mood and the day all play a part. Look at the trend over weeks.
- **The shaded band** on the trend is the person's usual change from one session to the next. A change inside it may be chance.
- **Fewer targets, bigger jumps.** On Standard there are 6 whole diyas per side, so one miss changes the left score by about 17 points.
- **Ask the therapist** what the numbers mean for this person.

## For therapists: definitions

All positions are in centimetres on the table, with x negative to the left. A diya counts as left if x < −3 cm and right if x > 3 cm; nothing is placed in between.

| Measure | Definition |
|---|---|
| Left / right hits | Whole diyas lit on each side, out of the whole diyas on that side |
| Egocentric asymmetry | (right hits − left hits) / (left hits + right hits); 0 if nothing lit. Positive means a right bias |
| Chipped lit, gap left / right | Chipped diyas pinched, counted by the side their gap is on |
| Allocentric asymmetry | Chipped lit with gap left − chipped lit with gap right. Positive means missing the left of objects |
| Centre of Cancellation (CoC) | Mean over lit whole diyas of 2·(x − xmin)/(xmax − xmin) − 1, using the table's usable edges; −1 to +1, positive = found mostly on the right; empty if nothing lit. Positions are on the table surface, a flat projection, so this is the same quantity as the Mean Position of Hits. With 12 whole lamps it is coarse; Hard (16) and Dense (20) give a finer value |
| Best r | The larger of \|Pearson r\| between lighting order and x, and between order and depth; empty with fewer than 3 lit |
| Crossings | Proper intersections between non-adjacent segments of the lit path |
| Revisits | Pinches on a diya already lit |
| Search started | Normalised x of the first whole diya lit, 2·(x − xmin)/(xmax − xmin) − 1, named by third (left < −⅓ < middle < ⅓ < right). Typical searchers usually start on the left; a start on the far side from the neglected one is among the most sensitive signs of neglect in cancellation tests, sometimes with no omissions at all (Azouvi et al., 2002). Worked out from the session's own events, so older sessions have it too |
| Time by third | Mean seconds to find a diya in the left, centre and right thirds (time since the previous find or the start) |
| Hints | Hint 1 (bell + pulse) and hint 2 (sweep) counts |
| Found after a hint | Whole diyas on each side lit after a hint in that stuck spell, out of all lit there; the rest were found on the person's own. A rising share can mean the person waits for the bell instead of searching, even while the totals look fine. Empty for older sessions |
| Bell from the middle | Only with that option on: how many first hints were the bell from straight ahead (no direction, no beam) instead of from the neglected side |
| Head turn | Maximum yaw left and right; share of samples turned more than 5° left. Sampled at most 10 times a second |
| Line halving | Five lines 30–40 cm long at varied positions, centred on the table as a set. Per line: (mark − midpoint) / (half the length) × 100; positive = right of true. Reported: the mean over marked lines; unmarked lines are left out |
| Possible slip | A chipped pinch within 1 s and 12 cm of the previous lit pinch. Flagged, never removed from the chipped counts |
| Rests | Number of pauses and seconds paused; all timings (session length, time by third, hint delays) use active time only |
| Comfort | Fine, Tired or Dizzy, tapped after the session. Not a measure of performance; used to read the trend and to set the next suggestion |

The scoring follows published cancellation tests: the Ota test and the Apples Test separate egocentric from allocentric neglect with targets that have a gap on one side, and the Centre of Cancellation summarises spatial bias (Rorden & Karnath). Published cut-offs for those tests **don't** apply to Purna; see [Guide for therapists](#therapists).

## Left and right sessions

Every measure is computed the same way whichever side the session is set for, so a right-side session reads as the mirror image: Centre of Cancellation and egocentric asymmetry go negative, and the count to watch is right found rather than left found. Only the hints, the beam, the warm-up's direction and the summary's head-turn clause change with the side. The objects (lamps, cups or apples) never change a number.

## How we checked the measures

Four scripted searchers played the real Purna engine on 200 table layouts each: one who searches the whole table, one who misses the left of the table, one who misses the left of each diya, and one who misses the right of the table on a session set for the right side. The measures told them apart on every layout. **These are simulated players, not patients.** It shows the arithmetic separates search styles; it says nothing yet about real people.

Line halving follows the classic bisection test, where people with left neglect usually mark to the right; on its own it agrees only loosely with cancellation tests, so read it as a trend beside the table, not as a second verdict.

Sources: [Ota test via Rorden et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC3358702) · [Apples Test scoring](https://pmc.ncbi.nlm.nih.gov/articles/PMC3486857/figure/pone-0047821-g001) · [Rorden & Karnath 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3129646) · [Search organisation measures](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4636511/) · [Bisection in neglect](https://pmc.ncbi.nlm.nih.gov/articles/PMC7718110) · [McIntosh et al. 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5701703)

Last reviewed: 29 November 2026.
