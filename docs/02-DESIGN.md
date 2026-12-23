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

**The look** is the brand's, and [docs/brand](brand/README.md) has its rules: white pages with big soft panels, marigold and night, Gabarito for headlines, Atkinson Hyperlegible Next for reading, things from a breakfast table in light from the left. This part says what each page is for and why it works the way it does.

**Two readers.** A family reads at night, on a phone, tired and worried: the answer comes first, in one sentence. A therapist reads between two appointments: has it changed, what stands out, show me. And whoever practises misses a side of the screen as well, so nothing they need sits only there.

**What we leave out:** gradient washes, glass, rows of identical cards, an icon for every sentence, small labels above headings, words that fade in as you scroll.

**The public pages** (`components/site` holds the shell and the shared pieces; the words are in `lib/site-text`, English first)
1. **Home (`/`)** starts at a plate that's half eaten. Then a test anyone can take: count the berries on the right while things on the left quietly leave the table. Most people miss them, and that's the quickest way to understand someone who misses half a plate. After that: the signs in daily life, how a round goes, who it's for, and what we know and don't.
2. **For families, For therapists, Science, Devices, About, What's new, Brand:** one question each. Science puts a source behind every claim. Devices says what works today and how far along the rest is. About has every piece of feedback and the change it led to.
3. **Header:** the logo, five links, the family's page and one button, Start a round. Below 1024 px the links fold into a menu. **Footer:** the safety line, the emergency line, every page, light or dark, and the language.

**The guides (`/guides`)** are for people who search at night and may never use Purna. Ten questions in the words people ask them. The first two sentences answer the question; the rest is there for whoever reads on. Every one says what to ask a professional, when it's an emergency, where the facts come from, when they were checked, and that no clinician has reviewed it yet. One quiet invitation to try a round, below the answer.

**Help (`/docs`)** has a front page with a search and five doors: Families, Therapists, Your data, Research, Developers. A page has a side menu with its own shelf open, "On this page" on wide screens, and what comes before and after. It opens with the title, a lead, the day it was last reviewed and, where it's long, the page in three lines. Families' pages carry the emergency line on top.
- **The search** runs on the device: what people type goes nowhere. It understands whole questions ("why does he only eat half his plate"), word endings and the words people use for things ("password", "it's not working"). `/` opens it, and the arrows and Enter are all it needs.
- **Written once, checked by the build.** Guides and help pages are Markdown (`web/src/content`). `scripts/markdown.ts` reads them while the site is built and stops at a link or a heading that goes nowhere. `scripts/guides.ts` writes one finished HTML file per page, so they open on a slow phone before any script, work without JavaScript, and can be found.
- **On paper** the menus go, the sources show their addresses, and the list of questions for the therapist leaves room to write.
- **Old addresses** (`/docs#safety`) are in emails people still have. `public/help-links.js` sends them on.

**The family's page (`/family`)**: Today, Rounds, Therapist, Family. Today has how the week is going, one button to start, the latest round as a flower with one sentence, and "What did you notice today?". Rounds is a garden, a flower for every round, and one line that only calls it a change when it's bigger than their usual ups and downs. Therapist makes the link and shows the notes. Family has the invite, the reminder, the download and Delete everything. No percentages and no angles: they're one press away, in the round. `/family#example` shows it with simulated players.

**The therapist's page (`/doctor`)**: a list of people that only this browser keeps, then one person in the order a therapist asks: has it changed, what do the rounds show, the search then and now, over time, at home, the next round, a note to the family, what to take away, every number. A finding opens to the rule behind it and leads to the search it came from. A change is only called a change when it's bigger than the person's usual change from one round to the next. `/doctor#demo` shows it with simulated players, `/doctor#played` with the rounds played in this tab.

**A round (`/play`):** one thing on the screen at a time, on a table you'd believe.
1. **Before:** the table, two sentences, one big **Start** and what to put on the table: clay lamps, daisies, cups, apples or biscuits. On a device with a camera, one switch: **Turn with your head**. Everything a therapist may want is behind **Settings**.
2. **Three to learn from (the first time only):** one whole, one broken on the left, one broken on the right, so the rule is "whole" and not "the one that isn't broken on this side". The whole one stands in the middle or toward the side they notice: this is for learning, not for searching. A broken one rocks, ticks and says why not. A new kind of thing on the table teaches it again.
3. **The round:** the table fills the screen and nothing counts: no score, no clock, no number. About half of it is in view. Drag, use the arrow keys or press the two big buttons in the corners to look along it. The buttons are the same on both sides, so they never give away where to look. All words appear in one place, top centre. **Pause** sits on the side that's easier to notice; the way to finish early is inside it.
4. **How did that feel?** Three big buttons with a face each, before any result. *Dizzy* shows what to do first and offers no new round.
5. **The flower:** one petal for each whole one, on the side where it stood, opening in the order they were found. An outline is still waiting. Two counts and one sentence say it in words. Then Save, the search on the same table from above, and every number folded away.
- **The live table** is drawn on the graphics card (`components/purna/table`), with light and soft shadows worked out for each thing on it. The lamps stand in the evening, everything else in the morning. Whole and broken differ only in shape. A hint is a slow swell of light from the end of the table, never a mark on one of the things. The picture turns with you and never by itself.
- **Turn with your head** is off until someone switches it on, because it uses the camera. Then the table follows their face, on the start screen too, so it explains itself. The way they face at first is straight ahead, wherever the camera stands; the end of the table comes at a 15 degree turn, while the screen is still easy to see. The eyes move with the head, so near things slide past far ones as they do on a real table (not with reduced motion). By hand still works at any moment. If the face is lost the view waits where it was, and the words say so. One line says what the camera is for and that the picture never leaves the device; the camera goes off with the round. The switch is in Pause too.
- **Simple drawing** shows the same table flat, from above, where every item is a real button: for screen readers and switches, and for devices without WebGL2.
- **Automatic level:** starts at Easy and follows the engine's own rules (`Core/Next`): two clean rounds go up a step, a hard one goes down, dizziness goes back to Easy. With a family page on the device it goes on from the rounds saved there, so nobody starts over each day.
- **A round the therapist chose** comes first on a device with the family page, with a way back to the usual one. It's for one round, and this device's own settings don't change.
- **Feel neglect**, for families, is in Settings: *Mild* fades one side of the view and lets it slide back to the other; *Strong* takes half of each thing too, and dulls the bell. It's the one setting that isn't kept.
- **Save:** nothing leaves the browser until it's pressed. With a family page on the device the round goes there in one press; without one, a name is enough to make it.

**In a headset (`/xr`):** the whole sitting happens inside it, on the same five things as `/play`. Nobody has to take it off to press a button.
- **The way through:** find the table; choose what's on it and the side they miss; the rule once, as one whole and one broken thing side by side; the round; *How did that feel?*; the flower; then *Another round* or *Done*. After "Dizzy" it says "Take them off and sit back", and closes by itself. After ten minutes, or "Tired", *Done* takes the middle place. A round a therapist chose has nothing to choose, only *Start*.
- **The shelf:** the words and at most three buttons stand on a dark, rounded panel at the far edge of the table, leaning back to face the eyes. It stands still in the room, never fixed to the head, and hangs a little higher when something tall is in front of it. The main button is always in the middle, and the others go toward the side they notice. During a round it goes away: there's nothing in view but the table, and *Finish* lying beside it.
- **Sizes are in degrees**, so they hold at any distance (`lib/xr-size.ts`, `components/purna/xr/layout.ts`; `web-test/xr-size.test.ts` keeps them): capitals 1.9° tall in a title, 1.5° on a button and 1.2° in the line under a title. At 1.2 m that's 4, 3.1 and 2.5 cm. No button is smaller than 16 × 7 cm a metre away, the panel is never wider than 46°, and nothing to look at is nearer than 50 cm.
- **Choosing:** five things on felt mats, twice the size they are in a round. The one that's chosen stands in the middle under *Start*, lifted off its mat and turning slowly. Picking another brings it there.
- **The things** are models made in Blender (`web/public/models`): whole, broken on the left and broken on the right come from one shape and one set of pictures, so only the shape tells them apart. Until one arrives, or if it can't, the shape `/play` draws stands in. Each one shades the table and the felt it stands on, whatever table that is.
- **The flower** grows out of the middle of their own table, 34 cm across, petal by petal in the order they were found, with a soft note for each and one low chord at the end. The counts lie on the table on either side of it, and the one sentence is on the shelf. When it has finished, a petal that's still missing breathes once, slowly. No words about it.
- **Your own room** where the headset can show it: look at your table, pinch, and the lamps stand on it. A little dusk is laid over the practice area, so the flames glow on a bright table too.
- **The evening room** for headsets that can't show your own, or by choice: a table by a window at dusk. The table is already set. The room is the same on both sides, so nothing in it pulls anyone to one of them, and it never turns or slides with the head, which is what makes people feel sick.
- **On an Android phone** the camera shows the table, the words are on a card at the top and the buttons at the foot. People tap. Everything they choose from is smaller and closer together, to fit a narrow view.
- **Every way of pressing works everywhere:** a pinch from afar, a fingertip on a button of the shelf, a controller, eyes with a pinch, a phone's tap, or the head alone (look and hold: 2 seconds for a button, 1.5 for a thing). A hand resting on the table never counts as an answer. With *reduced motion* things fade and nothing travels.
- **Before the round** there's nothing on the table, not even a shadow, so nobody can search it early.
- **A browser that can't open a headset** says where to open the page, and offers the round on this screen.

**Explained words:** in the help pages and the therapist's page, the first use of each glossary term has a dotted underline; pointing at it, focusing it or tapping it shows a card with its meaning, and following it opens the term in the glossary (`/docs/glossary#<slug>`). One list feeds both: `web/src/data/glossary.ts`.

**Light and dark:** two buttons in the footer; until one is pressed, the site follows the system. The choice is kept on that device.

**Languages:** English for everyone, whatever the browser says; Español, Français, Português or हिन्दी for whoever picks one, and the device remembers. The public pages, a round and the family's page speak all five. Sentences built from numbers are composed in each language's own word order (`lib/i18n.ts`), not translated word by word. The guides, the help pages, the therapist's page and a round's settings are in English, and a page that exists only in English says so.

**Found and shared:** every page has its own title, description, structured data and picture, all made from `scripts/pages.ts` and, for the guides, from the Markdown itself. A shared guide shows its question on a card (`web/public/og/guides`). The words of the public pages, the guides and the help pages are in the HTML before any script runs. The therapist's page, the join page and the 404 are `noindex`. A web manifest lets families put their page on the home screen; it opens at `/family`.

**Accessibility:** WCAG 2.1 AA, checked with axe in both colour modes on every change: [what's checked, and what isn't good enough yet](../ACCESSIBILITY.md).

## 10. Changes after the live review (5 Dec)

The live review (3 Dec) liked the idea but could not read the Lens in the Preview. What changed, and why:

- **The Preview and the glasses add light to the room, so dark parts vanish.** A dark panel, dark text or a dark frame is see-through. Cards use a faint warm fill with a bright cream border; buttons get a cream frame; clay is drawn at 88% strength because full strength clips to white over a bright floor and hides the shape.
- **Table:** a thin cream outline of the 70 × 45 cm area instead of a grey slab. In the Preview the stand-in sits over the plain floor, not over the white posters.
- **Lamps:** each stands on a faint warm ring; whole and broken differ only in shape (a wide bite, about 140°, turned toward the seat). Flame: a small teardrop (about 1.6 cm) that grows in over 0.25 s; halo 3 cm. Beam: a thin post, 1.4 cm wide.
- **Start card** (above the table): "Purna", "For practice after a stroke, with someone beside you.", "Light every whole lamp. Leave the broken ones.", one big Start button. Then a **practice**: a whole lamp and a broken lamp side by side, labelled "Whole: light it" and "Broken: leave it" with arrows; pinching the whole one shows "That's it. Now find all of them." The labels exist only in the practice.
- **Report card:** a framed panel floating 12 cm above the far edge, tilted toward the eyes, left bar amber and right bar blue, real buttons Replay / Send to family / Done (4.2 cm tall).
- **Demo person:** a visible pinch (the hand rises, thumb and index close for 0.3 s, open, lower), human speed (head about 35°/s, 0.6–1.2 s looking before each pinch, a real hesitation before the first turn left), a proper SPECS frame, and a front view that shows no Lens content (a person across the table wears no glasses).

Everything here was checked only in the Lens Studio Preview: logic proven, feel unproven. Purna is a practice tool, not a medical device.
