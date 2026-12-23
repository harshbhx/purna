# 02 — Design

Purna should feel like lighting lamps at home, not taking a test. Warm, calm, quiet, and honest.

---

Sections 1 to 8 are the Lens for Snap SPECS. Section 9 is the website.

## 1. Principles (in priority order)

1. **Show as little as possible during a round.** Anything in view can pull the eyes to the easy side. So: only the table.
2. **Point to the side, never the answer.** A bell and a light, from the edge. Nothing marks one thing on the table.
3. **No failure sounds.** Found: a warm tone. Broken: a neutral tick. Found already: nothing.
4. **Made of light.** The display only adds light to the room: black is clear and a dark panel can't be seen. So there are no panels. White words, a marigold slab, lilac lines.
5. **They miss one side of the screen too.** The main button is in the middle or toward the side they notice, never only on the other one.
6. **Few words, big.** One title, one line and three buttons at most.
7. **Nothing follows the head.** Everything stands in the room and stays there.
8. **Seen, not told.** The flower is the message.

## 2. Where things stand (cm from the eyes, and degrees)

| What | Where | Size |
|---|---|---|
| The table | On the real one, found by the glasses' depth sensing, or 37 cm below the eyes; its middle 58 to 78 cm away, turned to the person once | 70 × 45, marked by four faint corners, just outside a look straight ahead |
| The shelf: words and buttons | Past the far edge, 98 cm away, facing them. 20 cm above the table, but never more than 14° below eye level: about 10° over most tables | everything within 27° side to side |
| Things in a round | On the table, each on a faint ring of light, as wide as the engine says | 6 (Hard 5, Dense 4.5), drawn at 0.95 of that |
| Things to choose from | In a shallow arc, each on a felt mat; the chosen one lifts 3 and turns once in 12 s | 6.2 (the apple) to 7.5 (the daisy), so all five look the same size; 8.1 apart |
| The lesson | Side by side, the whole one on the side they notice | 12 |
| The hint's light | On the table's edge, x = −35 or +35 | 25 tall, a bright middle of about 1.5 in a soft glow of 11 |
| The bell | On the same edge | – |
| The flower | Just under the words, so nearer on a high table and further back on a low one; its face tilted 24° up to them | 28 across at 63 cm, larger further away: always about 23° wide |
| One corner button (Finish, or Move the table) | Lying at the near corner, on the side they notice, clear of a look straight ahead; dimmer until it's pointed at | 4.5 tall |

On a near table, what's chosen, the lesson and the flower move back up to 20 cm, so nobody has to bend their neck to see them together with the words. In a round the left and right thirds of the table need a head turn. That's intentional.

**Every other screen fits in one look:** 30 by 34 degrees, with nothing on top of anything else, for a table 30 to 46 cm below the eyes. SPECS shows about 32 by 42 degrees. `tools/lens/view.ts` measures it and a test checks it.

## 3. Colour

All values are light. Whole and broken share every colour; only the shape tells them apart.

| Name | Hex | Use |
|---|---|---|
| white | `#FFFFFF` | Words. The right side's petals |
| marigold | `#FFB11A` | The main button, what's found, the hint's light, the left side's petals |
| lilac | `#C8A9F0` | Edges of the other buttons, the ring round each thing's foot, what's still waiting |
| violet | `#6B3DA8` at a third | The faint fill behind a button's words |
| night | `#2A1140` | Words on marigold: dark is clear, so the letters are cut out of the light |
| thread | `#FFD27A` | The line that plays a search back |

The hint's light is at 0.9, 0.6, 0.35 and 0 for levels 3 to 0. The light and shade of every shape are painted on it, from the left, because the glasses have no lights of ours.

**The gap in a broken one** is about 140° of its rim, turned 20° toward the person so the open side faces the eyes, and all of it stays in its own half. In a lamp it goes down to the oil. The live review (3 Dec) could not tell an 80° gap from none. It's never a different colour: finding it should take attention to each side of each thing, not an eye for colour (advice from a neuropsychologist, 3 Dec 2026).

**Found:** a lamp gets its flame and its oil glows; a daisy turns marigold; a cup fills with tea; an apple turns gold; a biscuit is iced. Everything but the lamp also sends up one small petal of light.

## 4. Type

Gabarito for titles, numbers and buttons, Atkinson Hyperlegible Next for the rest, both drawn as triangles so no font has to be imported. Sizes are angles, so they're the same from any chair. The height of a capital:

| Name or code | Title | Button | Other words |
|---|---|---|---|
| 3° | 1.8° | 1.3° | 1.15° |

Lines break as evenly as they can. Sentence case.

**The flower** is a daisy: each petal narrow and shaded where it leaves the heart, arched, with soft veins that fan out to an uneven tip, and lit from the left for the way it points. A petal that's still waiting is a clean lilac line of the same shape.

## 5. Motion

Between 0.22 and 0.42 s, quick and then settling. Things grow out of the table and sink back into it; nothing comes toward the face.

| Moment | Motion |
|---|---|
| The first screen | The flower opens in 2.3 s: the four petals on the right, a breath, the four on the left in marigold, and one swell of light. The question comes at 3.8 s |
| Placed | Its petals open outward from the right round to the left, 0.9 s |
| One screen to the next | What was on the table sinks into it in 0.42 s, and what's next comes up as it goes |
| A round begins | Everything comes up in no order within a second, so nothing says where to look first |
| The lesson | The rule in words, then the two things, and 1.6 s after the words the button |
| A broken one, pinched | It dims by half and comes back, 0.6 s |
| Found | 0.42 s; a flame grows in 0.3 s and then sways, under once a second |
| First hint | Two slow swells of the light, one a second |
| Second hint | The light goes to the middle and back, 3 s |
| The search | 0.4 s from one to the next, with a small light at the end of the line; then the light where they looked, 1.2 s |
| The flower | Its heart, the thin lines of every petal, then the found ones one after another in the order they were found, all within about 4 s, while its face turns up to them; the counts; the sentence; and 0.9 s later the buttons |

With **still** on, nothing moves, turns or grows: things only fade.

**Nothing may change brightness more than three times a second** (WCAG 2.3.1's photosensitive-seizure limit), and nothing switches fully on and off. This matters more than usual here, because seizures are a common complication after stroke (`10-RESEARCH.md` S6–S7). The fastest change anywhere is the hint's swell, once a second.

## 6. Sound

The files are in `Assets/Audio/` (mono, 48 kHz, 16-bit WAV). They are original: synthesised from sine partials and seeded noise by `tools/scripts/sounds.ts` (`cd tools && npm run sounds`), so there is nothing to license, and a test checks each one against this table. Each plays from where it happens. **Every sound also shows as words** or as something plain to see.

| Sound | File | Character | Where |
|---|---|---|---|
| light | `light.wav` | Warm, soft tone (like a small brass bowl, 660 Hz), 0.4 s, 15 ms attack, −6 dBFS | At what was found; quieter for each petal of the flower |
| tick | `tick.wav` | Quiet wooden tick, 0.08 s, −14 dBFS | At a broken one, which dims for a moment |
| bell | `bell.wav` | Soft bell over 784 Hz, one strike, about 40 dB down by 1.5 s, −3 dBFS | The table's edge, on the side they're missing |
| ui | `ui.wav` | Soft click, 0.05 s, −16 dBFS | A pressed button |
| replay | `replay.wav` | Very soft high shimmer, 0.35 s, −20 dBFS | Not used now |

No music. No error buzz ever.

## 7. Pressing things

- **Three ways, always:** a pinch from afar (a hand in the lap is enough), a pinch or a fingertip on the thing itself, or look and hold.
- **Buttons** are 7 cm tall and at least 16 wide at a metre, 2 cm apart. They answer once they've come in, so nobody presses what they haven't seen.
- **Four states,** and each differs in what's drawn, because light on glass can't get darker than the room behind it ([picture](img/lens/buttons.jpg)). At rest: a marigold slab, or a lilac line with a faint fill. Pointed at, by a hand or a look: 4 mm nearer, a white line, light past its edge. Pressed: 6 mm in and a little smaller, full of pale light behind dark words, for 0.14 s. Disabled: no slab and no fill, only a thin dim line and dim words.
- **Look and hold:** 2 s for a button or a choice, 1.5 s for a thing on the table, 2.5 s to place the table. A look may slip a third past an edge before it lets go. Found things don't answer to it. Eight small petals fill above what's looked at; while placing, the flower on the table fills instead.
- **A stray press never ends a round:** Finish opens Paused, and finishing is in there.

## 8. The words

Everything the glasses say is in `Assets/Scripts/Things.ts`. Words come first and the button last, in that order down the shelf and in time. "Round" and "practice", "the side they miss". Never "game", "rehab" or "score", and never an order like "Look left."

The sentence at the end is the report's own (`simpleLine` in `Core/Report.ts`). Every other number is in the round that's sent, on the family's and the therapist's pages. It isn't on the glasses: somebody who has just finished needs to know it went well, not their search path.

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

## 11. Changes on 23 Dec: the whole practice inside the glasses

- **The loop** (place, choose, learn, round, how it felt, the flower) replaces the start card, the practice and the report card. The four tiles of the report card are gone from the glasses; their numbers are on the family's and the therapist's pages.
- **No panels.** The cream frames and tinted glass of section 10 are gone: on a display that only adds light they were a veil over the room.
- **The lamps are twice as bright.** Everything had been multiplied by a grey texture (`Assets/Base.png`), so it showed at half strength.
- **The lamp has no spout.** A spout points one way, which gave every whole lamp a left and a right. It's round now, with the wick in the middle, like the website's.
- **Five things** to put on the table, each modelled in Blender or, until its model is ready, made in code.
- **Look and hold** offers itself to anyone who doesn't pinch.

All of this has run in Node and been drawn from its own numbers. It hasn't been seen in Lens Studio or on glasses yet: `laptop/LENS-CHECK.md`.
