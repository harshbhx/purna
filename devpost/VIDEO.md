# Purna: demo video and YouTube page

Rules this follows (learn-specs.devpost.com/rules): **under 3:00** (judges may stop at 3:00), public on **YouTube**, includes a **screen recording of the Lens running in the Lens Studio preview**, no third-party trademarks or copyrighted music without permission, in English.

Target length **2:45**. Harsh records the voice. Footage: Lens Studio preview (recorded with `PurnaDemoDirector` for the hands-free main take), the family site, the GitHub CI page.

---

## YouTube

**Title (under 70 characters)**

Purna: lighting lamps to find the left side after a stroke (Snap SPECS)

**Description**

```
After a stroke on the right side of the brain, about half of people stop noticing the left side of their world, and most don't know it. It's called left spatial neglect. Purna is a Snap Spectacles Lens that turns the therapist's paper exercise into lighting clay lamps on your own table.

Light the whole lamps, leave the chipped ones. Stuck on the right? A soft bell rings from the left: it points to a side, never to the answer, and the glasses measure the head turn. When you finish, a thread of light replays your own search. One pinch sends the session home; the therapist gets a 7-day read-only link with every number.

Planned with the Devpost plan-lens skill, built with CLAD in Lens Studio through the Lens Studio MCP, on one tested engine shared by the glasses and the browser. Shaped by nine researchers and clinicians who study neglect: every reply became a merged change.

0:00 Half the world can go quiet
0:08 Purna
0:14 Left spatial neglect
0:21 From paper to your own table
0:35 The Lens: light the whole lamps
0:44 A bell from the left
0:56 The same moment, from the front
1:03 See your own search
1:10 Plain numbers
1:15 Why glasses
1:24 Family and therapist
1:34 Planned with plan-lens, built with CLAD and the Lens Studio MCP
1:45 We asked the people who study neglect
1:56 Every reply became a change
2:08 Shaped by the people who study neglect
2:18 The bench (simulated players)
2:25 381 tests, and only the ones a change affects
2:40 Try a round in your browser

Try it: https://purna.dualmindlab.tech
Code, research and tests: https://github.com/harshbhx/purna

Lens footage is from the Lens Studio Preview. Purna is a practice tool, not a medical device, and hasn't been tried with patients yet. The bench uses simulated players, not patients. Researchers are named only with their permission; their feedback is on a design, not an endorsement.
```

**Tags**

snap spectacles, specs, lens studio, ar, augmented reality, stroke, stroke rehabilitation, spatial neglect, hemispatial neglect, occupational therapy, accessibility, cloudflare workers, devpost, learn ar with specs

**Thumbnail**

The night-table frame from the site's hero (dark table, right half lit, left half dark) with two words on the left in large type: **"Look left."** No logos other than Purna's.

**Visibility:** Public. **Category:** Science & Technology. **Made for kids:** No. Captions: the film has them burnt in; also upload `devpost/video/captions.srt` (made by `video/scripts/captions.py`).

---

## The film (built)

The film is built in [`video/`](../video) with Remotion: 2:53, 1920 x 1080, narration, burnt-in captions, an original synthesised score and scene changes drawn from Purna's own world (a seam, a sweep of light, a flame). Each scene renders on its own, so one scene can change without re-rendering the rest ([video/README.md](../video/README.md)). The script below was the first plan, kept for reference.

## First plan for the script (2:45)

Voice is calm and slow, like explaining to a family. Music: none, or a soft original drone made in-house. The only sounds are Purna's own: the light tone, the tick, the bell.

| Time | Picture | Voice |
|---|---|---|
| 0:00 | Black. A single diya lights in the dark. | After a stroke on the right side of the brain, many people stop noticing the left half of the world. |
| 0:07 | Site hero: the night table, right half lighting, left half dark. | They eat half the plate. Read half the page. And usually, they don't know it. It's called left spatial neglect. |
| 0:15 | Text on screen: "12 million new strokes a year" (World Stroke Organization). Paper cancellation sheet, a hand crossing out targets. | Therapists train it with paper sheets in the clinic. Between visits, there's almost nothing to practise with at home. |
| 0:22 | **Lens Studio preview.** Setup panel: Standard, Start. | Purna brings that exercise home, onto your own dining table, through Snap SPECS. |
| 0:30 | Diyas appear across the table, whole and chipped. | Small clay diyas appear. Light the whole ones with a pinch. Leave the chipped ones alone. |
| 0:40 | Pinches on the right: flame, warm tone. A chipped one: tick, nothing lights. | No score. No timer. No failure sounds. Just lamps. |
| 0:50 | Right half all lit. Pause. The head stays right. | Ramesh lights the right half, and stops. He's sure he's done. |
| 0:58 | Bell from the left (let it ring, no voice for 2 s). Beam pulses on the left edge. | |
| 1:03 | The view turns left. The beam sweeps. | The bell comes from the left. It points to the side, never to the answer. The searching stays his. |
| 1:12 | Left diyas light one by one. The beam dims. | And as he starts finding the left on his own, the beam fades. |
| 1:20 | **The replay:** the thread draws through the lit diyas in order; missed ones pulse. | When the table is done, a thread replays his search. For the first time, he can see the half he skipped. |
| 1:30 | Close on the thread and the numbers. | Showing people where they looked improved neglect in a crossover study. Here it's on his own table. |
| 1:38 | Fine / Tired / Dizzy card, tap Fine. Report card: four measures in plain words. Pinch "Send to family". Pairing code appears. | One tap says how it felt: fine, tired or dizzy. Four measures in plain words. Practice result, not a diagnosis. One pinch sends it home. |
| 1:52 | Phone: purna.dualmindlab.tech, type the code, the dashboard: card, bars, trend. | His family types the code once. Every session arrives as one sentence and a trend line, the left side coming back. |
| 2:04 | Desktop: share with doctor, the therapist view, table and replay. Note back. | The therapist gets a seven-day link with every number a cancellation test gives, and writes a note back. |
| 2:12 | /play with Feel neglect on Strong: the left half of every lamp gone, the view sliding back right (`docs/img/readme/neglect.gif`). | And anyone can feel what neglect is like. |
| 2:16 | Code: `Assets/Scripts/Core`, then the bench chart, then GitHub Actions green. | Every rule is plain TypeScript, tested before Lens Studio opened. CLAD built the scene from our plan-lens brief, and LEAF checks each done criterion. |
| 2:26 | Bench chart close-up. | Simulated searchers on two hundred tables show the report tells left neglect from object neglect. Over three hundred automated tests run on every change. |
| 2:36 | Back to the lit table, whole. Text: "Practice tool, not a medical device. Simulated players, not patients." | Purna is a practice tool, not a medical device, and it hasn't met a patient yet. That's next. |
| 2:43 | Logo: Purna पूर्ण. "purna.dualmindlab.tech". | Purna. Whole. |

**Before upload, check:** length under 3:00; the Lens Studio preview is on screen for at least 60 s; the bell is audible; no third-party logos except where required to name the tools; captions uploaded; description links work.

---

## Shot list for recording

1. **Lens Studio preview, main take** (`PurnaDemoDirector` on, seed 4127, Standard, 6 s hints): setup → table → right half → stuck → bell and pulse → sweep → left half → replay → report → Send to family → code. Record at 1080p. Turn the preview audio on.
2. **Preview close-ups:** a chipped-diya pinch (tick only); the beam dimming; the replay thread.
3. **Phone (390 px, Chrome device mode):** pair with the code, dashboard, open a session.
4. **Desktop (1440 px):** share with doctor, the therapist view, a note, "Three ways to search the same table".
5. **Code and CI:** `Assets/Scripts/Core` in the editor, `docs/img/bench.svg`, the GitHub Actions run list.

## Ready now (made without the Lens)

| File | Where it goes | Notes |
|---|---|---|
| `devpost/video/thumbnail.png` | YouTube thumbnail | 1280 × 720, the night table with the left half dark and "Look left." |
| `devpost/video/captions.srt` | YouTube captions | 19 cues, timed to the script above, ends at 2:45 |
| `01-hero-night-table.mp4` | 0:07–0:15 | 1080p, the site's night table animation |
| `02-explainer-three-searchers.mp4` | spare | 1080p, switching the three searchers |
| `docs/img/readme/neglect.gif` source | 2:12–2:16 | Re-record at 1080p from /play with Feel neglect on Strong |
| `03-family-phone-pair-and-dashboard.mp4` | 1:52–2:04 | Phone (780 × 1688): typing the code, the dashboard, a session's replay |
| `04-therapist-link-and-note.mp4` | 2:04–2:12 | 1080p: share with doctor, the therapist view, a note back |
| `05-dashboard-dark-broll.mp4` | spare | 1080p dark mode |
| `06-bench-chart.png` | 2:26–2:36 | 1080p still of `docs/img/bench.svg` |

The clips were recorded from the production build with demo sessions from simulated players, so they need no labelling beyond the closing "simulated players, not patients" card. They are shared with Harsh rather than committed. **Still to record:** every Lens Studio preview shot (shot list 1–2), the paper cancellation sheet (0:15), and the code and GitHub Actions shots (shot list 5).
