# 02 — Design

Purna should feel like lighting lamps at home, not taking a test. Warm, calm, quiet, and honest.

---

## 1. Principles (in priority order)

1. **Show as little as possible during a task.** Anything on screen can pull the eyes right.
2. **Point to the side, never the answer.** Bell and beam only. Nothing highlights a particular diya.
3. **No failure sounds.** Lit = warm tone. Chipped = neutral tick. Revisit = nothing.
4. **Warm and bright.** The display is additive: black is invisible. Clay, gold, amber, warm white.
5. **Big and forgiving.** Diyas ≥ 5 cm; buttons ≥ 4 cm tall; SIK hover highlight on.
6. **Seen, not told.** The replay is the message. Text is short and kind.

## 2. Spatial layout (seated, head at origin looking −z)

| Element | Position (cm) | Size (cm) | Faces |
|---|---|---|---|
| Table (stand-in, Preview only) | centre (0, −37, −70), flat; drawn as a thin cream outline (0.4 cm line, 60% opacity) with a fill under 6% | 70 × 45 | up |
| Diyas | on the table top, each on a faint warm ring | 6 Ø × 3 high (Hard 5 Ø), drawn at 0.95 of that, in clay at 88% strength so the shape survives an additive display | up |
| Beam | x = −35, centred on the table's depth, bottom on the table | 1.4 wide × 25 tall × 4 deep (a thin post of light at the edge) | user |
| Hint speaker | (−35, −27, −65) | – | – |
| Setup panel | (0, −12, −50) | 30 × 20 | user, tilted 20° back |
| Start card and report card | floating 12 cm above the table's far edge, centred | 28 × 15 and 28 × 18, drawn 1.3× | user, tilted 15° toward the eyes; never over the lamps |
| Far board (stand-in) | centre (0, 0, −200), upright | 200 × 90 | user |
| Far diyas | on the board face | 18 Ø | user |
| Drift row | u = 0 line across the table | 6 Ø | up |

At 65 cm the usable view is about 45 cm wide, so the setup panel, report card and the centre third of the table are in view with the head straight; the left and right thirds need a head turn. This is intentional.

## 3. Colour (Lens)

All values are display colours on an additive screen. Never below ~20% brightness for anything that must be seen.

| Token | Hex | Use |
|---|---|---|
| clay | `#E9A36B` | Diya body (unlit and lit) |
| clayRim | `#FFD9B0` | Not used on diyas: whole and chipped share `clay` (shape is the only difference) |
| flameCore | `#FFF4C9` | Flame centre |
| flame | `#FFB938` | Flame body, lit glow |
| beam | `#FFB347` | Beam at level 3 (opacity 0.9 / 0.6 / 0.35 / 0 for levels 3–0) |
| thread | `#FFD27A` | Replay thread, emissive |
| missed | `#FF9E5E` | Missed whole diya pulse (opacity 0.35 ↔ 0.9) |
| panel | `#F6EFE6` at 22% | UI Kit frame tint (light glass) |
| text | `#FFF8EE` | All text |
| textSoft | `#F3D9BD` | Secondary text |
| table | `#CFC6BA` at 35% | Stand-in table (matte, low contrast so diyas stay brightest) |

Chipped diyas: a wide gap (about 140° of the rim, broken down to the oil) on the left or right side, turned 20° toward the seat so the open bite faces the eyes (all of it stays on its own side of the lamp), in the same clay as the body; at 80° the live review (3 Dec) could not tell them from whole ones. Whole and chipped differ only in shape, never in colour, fill or outline, so telling them apart takes attention to each side of each lamp rather than colour discrimination (advice from a neuropsychologist, 3 Dec 2026). The same rule holds on /play and for cups and apples: a bitten apple's bite is lined with the same skin. Readable at 65 cm; never shown as a dark patch.

## 4. Type (Lens)

UI Kit default font. Rule of thumb: body text at least 0.6° tall.
- At 50–65 cm: body 0.8 cm, labels 0.7 cm, tile numbers 1.6 cm, titles 1.2 cm.
- Max 8 words per line on the report card. Sentence case.

## 5. Motion

| Moment | Motion |
|---|---|
| Diya appears (task start) | Fade + rise 1 cm, 0.4 s, staggered 20 ms |
| Lit | Flame scales 0 → 1 over 0.25 s, then flickers (scale 0.95–1.05, 0.6 s loop, random phase) |
| Chipped pinch | Diya nudges down 3 mm and back, 0.15 s |
| Hint 1 | Beam opacity pulses twice (0.25 → 1 → 0.25, 0.6 s each), even if its level is 0 |
| Hint 2 | A bright band travels from the left edge to the centre and back over 3 s, ease in-out |
| Beam level change | 0.8 s fade |
| Drift | Constant 10 cm/s toward −x; "flicker" = the flame glows brighter and softer once a second (1 Hz, smooth) for 2 s, never fully off |
| Replay | Thread grows segment by segment, 0.4 s each, a small spark at the head; missed diyas pulse (1.2 s loop) |
| Attention map | After the thread finishes: 14 warm strips across the table (`flame`, opacity 0.05–0.45 ∝ `engine.attention()`), fading in over 1.2 s and staying, dimmer, under the report card. A slow fade only: never pulses or flashes |
| Report card | Fades in 0.5 s after the replay ends |

No camera shake and no flashing. **Nothing in the Lens may change brightness more than three times a second** (WCAG 2.3.1's photosensitive-seizure limit), and nothing switches fully on and off: use smooth fades. This matters more than usual here, because seizures are a common complication after stroke (`10-RESEARCH.md` S6–S7). The fastest change allowed anywhere is the hint pulse (about 1.7 per second).

## 6. Sound

The files are ready in `Assets/Audio/` (mono, 48 kHz, 16-bit WAV). They are original: synthesised from sine partials and seeded noise by `tools/scripts/sounds.ts` (`cd tools && npm run sounds`), so there is nothing to license, and a test checks each one against this table. Spatialise all except UI clicks.

| Sound | File | Character | Where |
|---|---|---|---|
| light | `light.wav` | Warm, soft tone (like a small brass bowl, 660 Hz), 0.4 s, 15 ms attack, −6 dBFS | At the diya |
| tick | `tick.wav` | Quiet wooden tick, 0.08 s, −14 dBFS | At the diya |
| bell | `bell.wav` | Soft bell over 784 Hz, one strike, about 40 dB down by 1.5 s, −3 dBFS | HintSpeaker at the table's left edge |
| ui | `ui.wav` | Soft click, 0.05 s, −16 dBFS | UI |
| replay | `replay.wav` | Very soft high shimmer per segment (optional), 0.35 s, −20 dBFS | Thread head |

No music. No error buzz ever.

## 7. Setup panel

Title "Purna", subtitle "Set up today's practice". Above the Start button, one line in `textSoft`: "Sit down, with someone nearby. Stop if you feel dizzy, sick or unwell." Difficulty and Hint after arrive preselected from `chooseNext(briefs, plan)`: the therapist's plan from `GET /api/v1/devices/:id/next` when there is one ("Set by your therapist on 3 Dec: Easy, hint after 4 s."), otherwise `suggestNext()` (Core `Next.ts`: two clean sessions in a row → a step harder, a hard session → a step easier), with its one-line reason in `textSoft` under them. Rows (UI Kit):
1. Difficulty: segmented Easy / **Standard** / Hard
2. Hint after: segmented 4 s / **6 s** / 10 s
3. Start with the beam: switch (on)
4. Warm-up: switch (off) *(hidden if Drift isn't built)*
5. Far board: switch (off) *(hidden if not built)*
6. Share with family: switch (off)
7. **Start** button, full width, 5 cm tall

## 8. Report card

```
┌──────────────────────────────────────────────┐
│  Left vs right        │  Chipped diyas        │
│  ███████░░ 9 / 12 L   │  Gap on left   2      │
│  █████████ 12 / 12 R  │  Gap on right  0      │
├───────────────────────┼───────────────────────┤
│  Search order         │  Head turn            │
│  Orderly 0.82         │  24° left             │
│  1 crossing · 0 revisits                      │
├──────────────────────────────────────────────┤
│ Practice result, not a diagnosis. Share it    │
│ with your therapist.                          │
│  [ Replay ]   [ Send to family ]   [ Done ]   │
└──────────────────────────────────────────────┘
```

If the far board ran, the Left vs right tile shows "Table" and "Board" rows. After Send: replace the Send button's label with "Sent to family ✓", or show the pairing code in large letters with "Ask your family to enter this code at purna.byharsh.cv".

## 9. Purna Family (web)

**One place, at night (22 Dec):** every page belongs to the same table after dark, moonlight on one side and lamplight on the other. Three families of colour, all at the top of `web/src/styles.css`: *ink*, the moonlit side, for text and the cool grey of quiet surfaces; *flame and ember*, the lamplit side (flame is light and is never text on white; ember is fired clay, for buttons and links); and *wood*, the dark table itself, for the home page's picture and the foot of every page. Pages are white with cool grey bands. In every chart, left is lamplight amber and right is moonlight blue.

**Type:** Atkinson Hyperlegible Next (Braille Institute, SIL OFL) for everything, because it was drawn for people with low vision and many readers here have it; its Mono for codes; Mukta (Ek Type, SIL OFL) for Devanagari. All bundled and served from the site, for the CSP. Body text is 17 to 19 px, never under 15 px, and contrast is at least 4.5:1 in both themes, also over the moving picture.

**What we leave out:** gradient washes, glass, rows of identical cards, an icon for every sentence, small labels above headings, words that fade in as you scroll. One thing moves on a page: the table.

**The midline:** a thin line with a tick between sections. The first tick sits well right of the middle, the way someone with neglect marks a line, and each one is nearer the middle, until the last is right. It's decoration, so it's hidden from screen readers.

**The pages** (`components/site` holds the shell and the shared pieces; the words, in five languages, are in `lib/site-text`)
1. **Home (`/`):** "Look left." over the table. The right half is lit and the left is dark; tap a lamp and it lights the real wood and wall around it. Leave it alone and it does what the game does: after a few quiet seconds light comes from the left, then the lamps there catch, nearest the middle first. Blender rendered the room once per light (`family/scripts/hero`) and the browser adds the lights up, so it costs 140 KB on a computer and 78 KB on a phone. A still picture shows first, and stays for anyone without WebGL, saving data, or on a device that can't keep up. Then: what neglect is, beside a line to mark; how a round goes, in three pictures; the devices, the working one first; families and therapists, each with the real component they'd see; the people who shaped it; and what we know and don't.
2. **For families, For therapists, Devices, About:** one question each. Devices says what works today and what's coming, and how far along each one is. About has every piece of feedback and the change it led to.
3. **Family page (`/family`):** the code form, or the dashboard once a code or key is saved on the device. `/family#example` shows the dashboard with simulated data.
- **Header:** the logo, five links, "I have a code" and one button, Start. Below 1024 px the links fold into a menu. **Footer:** the safety line, the emergency line, links, light or dark, and the language.
- **Languages:** English, Español, Français, Português and हिन्दी on every public page and the family page, from the browser's setting until the visitor picks one. A link to a page that exists only in English says so.
4. **The family's page:** "Papa's practice", then one main button, **Start a round**, with Share with doctor and Invite family beside it. The latest round is large: one sentence ("Found 4 of 6 on the left and 6 of 6 on the right."), two bars and **See the search**. Below it, left and right over all rounds; beside it, the therapist's notes and the earlier rounds, one line each, five at a time. Adding a round by hand and Delete everything sit apart, under Manage. No angles, percentages or scores on this page: they're one press away, in the round.
5. **A round, opened:** its sentence as the heading, the search on the live table (or the flat drawing), the measures in plain words, and every number under "Details for the therapist".
6. **The therapist's page:** the answer first, in one sentence: "Finding more on the left: 44% in the first 3 sessions, 94% in the last 3." It says more or less only when the change is bigger than the person's usual change from one session to the next; otherwise "No clear change on the left yet", and the line below says why. Then two columns: the chart (with the band of usual change) and the latest search with every number; and **Next session** and notes. Next session starts as Purna's own suggestion with one button, **Choose it yourself**; the form opens only then. Every session is in a table, and its date opens that search. Below: where the time went, where they looked over time, context from published tests (`10-RESEARCH.md` M7–M9, never a cut-off) and what each column means. Download CSV and Print are in the header. `/doctor#demo` shows it with simulated players, `/doctor#played` with the rounds played in this tab.

**A round (`/play`):** one thing on the screen at a time, on a table you'd believe.
1. **Before:** the table, "Find the whole lamps.", two sentences and one big **Start**. Under it, on a device with a camera, one switch: **Turn with your head**. Sound and "have someone sit with you" in one line each. Everything a therapist may want is behind **Settings**.
2. **Three lamps (the first time only):** one whole, one broken on the left, one broken on the right, so the rule is "whole" and not "the one that isn't broken on this side". The whole one stands in the middle or toward the side they notice: this is for learning, not for searching. "One of these is whole. Tap it." A broken one rocks, ticks and says why not; the whole one catches, and the round begins. A new object on the table (cups, apples) teaches it again.
3. **The round:** the table fills the screen and nothing counts: no score, no clock, no number. As much of the table is in view as the glasses show at once; drag, use the arrow keys or press the two big buttons in the corners to look along it. The buttons are the same on both sides, so they never give away where to look. All words appear in one place, top centre. **Pause** sits on the side that's easier to notice; the way to finish early is inside it.
4. **How did that feel?** Three big buttons with a face each, before any result. *Dizzy* shows what to do first and offers no new round.
5. **Your search:** the same table from above. The lamps light again in the order they were found, a numbered line joins them, and a dashed moonlight ring marks each one still waiting. One big sentence says it in words. Then Play again, Show a therapist, Save, and every number folded away.
- **The live table** is drawn on the graphics card (`components/purna/table`): real wood, clay and flame, each lamp's light and soft shadow on the table and a glow on the wall. Whole and broken differ only in shape. A hint is a slow swell of light from the end of the table, never a mark on a lamp. The picture turns with you and never by itself.
- **Turn with your head** is off until someone switches it on, because it uses the camera. Then the table follows their face, on the start screen too, so it explains itself. The way they face at first is straight ahead, wherever the camera stands; the end of the table comes at a 15 degree turn, while the screen is still easy to see. The eyes move with the head, so near lamps slide past far ones as they do on a real table (not with reduced motion). By hand still works at any moment. If the face is lost the view waits where it was, and the words say so. One line says what the camera is for and that the picture never leaves the device; the camera goes off with the round. The switch is in Pause too.
- **Simple drawing** shows the same table flat, from above, where every item is a real button: for screen readers and switches, and for devices without WebGL2.
- **Automatic level:** starts at Easy and follows the engine's own rules (`Core/Next`): two clean rounds go up a step, a hard one goes down, dizziness goes back to Easy. With a family page on the device it goes on from the rounds saved there, so nobody starts over each day.
- **A round the therapist chose** comes first on a device with the family page: "Your therapist chose this round: Easy, with a hint after 4 seconds.", with a way back to the usual one. It's for one round, and this device's own settings don't change.
- **Feel neglect**, for families, is in Settings: *Mild* fades one side of the view and lets it slide back to the other; *Strong* takes half of each lamp too, and dulls the bell. It's the one setting that isn't kept.
- **Save:** nothing leaves the browser until it's pressed. With a family page on the device the round goes there in one press; without one, a name is enough to make it.
- The whole round is in the five languages. Settings, line halving and the sound check are in English, like the therapist's page.

**In a headset (`/xr`):** the same round, with the same start, question and result around it, and the same lamps, flames and wood as `/play`.
- **Your own room** where the headset can show it: look at your table, pinch, and the lamps stand on it. A little dusk is laid over the practice area, so the flames glow on a bright table too, with each lamp's shadow and light on the wood that's really there.
- **A virtual room** for headsets without passthrough, or by choice: the evening room of the home page. The table is already set and one pinch starts the round. The room never turns or slides with the head, which is what makes people feel sick.
- **Before the round** there's nothing on the table, not even a shadow, so nobody can search it early.
- **Sizes** follow Meta's guidance: words a metre away with letters about 1.4° tall, **Finish** 14 × 6.6 cm (hands need 6.4), nothing to look at nearer than 50 cm, and everything within reach of a pinch from a chair.
- **A browser that can't open a headset** says where to open the page, and offers the round on this screen.

**Explained words:** in the docs and the therapist view, the first use of each glossary term on a page has a dotted underline; pointing at it, focusing it or tapping it shows a card with its meaning, and following it opens the term in the glossary (`/docs#glossary/<slug>`). One list feeds both: `web/src/data/glossary.ts`.

**The logo** is a flame over a clay bowl, still. The lamps on the table do the moving.

**Light and dark:** two buttons in the footer; until one is pressed, the site follows the system. The choice is kept on that device.

**Languages:** the family's own screens (the dashboard, its dialogs, a session, and the sign-out, delete and join messages) use the same choice of language as the public pages. Sentences built from numbers (the session summary, the measures, the nudge) are composed in each language's word order in `lib/i18n.ts` (a GRAMMAR record per language), not translated word by word. The therapist view and the help pages are in English. Server error messages are still English.

**Help (`/docs`):** markdown pages in `web/src/content/docs`, rendered as React elements (react-markdown, no raw HTML), one page per hash (`/docs#safety`). It has the site's header and footer, the emergency line as a slim strip under the header, a text sidebar with search (press `/`) grouped by purpose, and "On this page" on wide screens. Each page opens with breadcrumbs, the title and its lead, then one row with the read time, the review date and Copy link / Edit on GitHub / Ask a question; then "In short", sections divided by thin rules, calm callouts, striped tables, Read next, and Previous and next. On a phone, the menu button shows where you are and opens the sidebar. Pages: overview, for clinicians, safety, setting up the glasses, guides for carers and therapists, what the numbers mean, results so far, evidence and limits, research, how it's built, glossary, privacy, terms, accessibility and report a problem. Written for everyone, worldwide: emergencies say "call your local emergency number" with examples (911, 999, 000, 112). Pages print without menus. The landing's "not a medical device" line links the safety guide.

**Sharing and install:** every public page has its own title, description and preview tags, with one 1200 × 630 card: "Look left." over the half-lit table (`web/public/og.jpg`, drawn by `scripts/hero/og.mjs`). A web manifest with maskable icons lets families add their page to the home screen; it opens at `/family`. The therapist, join and 404 pages are `noindex`.

**Accessibility:** WCAG 2.1 AA, checked with axe on every screen in both colour modes in CI. Skip link on every page; keyboard reachable with visible focus; dialogs give focus back to what opened them; tabs move with the arrow keys; tables that scroll sideways are focusable regions; labels on every input; charts have text equivalents; links in text are underlined; `prefers-reduced-motion` respected; no colour-only meaning. Below 1024 px the header folds into a menu.

## 10. Changes after the live review (5 Dec)

The live review (3 Dec) liked the idea but could not read the Lens in the Preview. What changed, and why:

- **The Preview and the glasses add light to the room, so dark parts vanish.** A dark panel, dark text or a dark frame is see-through. Cards use a faint warm fill with a bright cream border; buttons get a cream frame; clay is drawn at 88% strength because full strength clips to white over a bright floor and hides the shape.
- **Table:** a thin cream outline of the 70 × 45 cm area instead of a grey slab. In the Preview the stand-in sits over the plain floor, not over the white posters.
- **Lamps:** each stands on a faint warm ring; whole and broken differ only in shape (a wide bite, about 140°, turned toward the seat). Flame: a small teardrop (about 1.6 cm) that grows in over 0.25 s; halo 3 cm. Beam: a thin post, 1.4 cm wide.
- **Start card** (above the table): "Purna", "For practice after a stroke, with someone beside you.", "Light every whole lamp. Leave the broken ones.", one big Start button. Then a **practice**: a whole lamp and a broken lamp side by side, labelled "Whole: light it" and "Broken: leave it" with arrows; pinching the whole one shows "That's it. Now find all of them." The labels exist only in the practice.
- **Report card:** a framed panel floating 12 cm above the far edge, tilted toward the eyes, left bar amber and right bar blue, real buttons Replay / Send to family / Done (4.2 cm tall).
- **Demo person:** a visible pinch (the hand rises, thumb and index close for 0.3 s, open, lower), human speed (head about 35°/s, 0.6–1.2 s looking before each pinch, a real hesitation before the first turn left), a proper SPECS frame, and a front view that shows no Lens content (a person across the table wears no glasses).

Everything here was checked only in the Lens Studio Preview: logic proven, feel unproven. Purna is a practice tool, not a medical device.
