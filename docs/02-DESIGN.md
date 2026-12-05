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

**Feel ("Diya at dusk", 2 Dec):** the evening a family sits down at the table. Two families of colour and every shade between them: *ink*, an indigo night sky (OKLCH hue 278 to 288), and *flame*, amber lamplight with the ember of fired clay (hue 42 to 75). Surfaces are `color-mix(in oklch)` blends of the two, so even a plain card carries a little lamplight. Dark mode is the night itself (`--ink-950`); light mode is dawn, a porcelain ground with a lavender cast and ember for actions. Depth comes from light rather than grey shadows: a lamplit pool under featured things (`--glow`), a hairline edge that catches it (`--edge`), and a soft indigo shade below (`--shade`). Sides keep their meaning everywhere: left is lamplight amber, right is dusk blue. The tokens live at the top of `web/src/styles.css`; components are shadcn/ui patterns plus Purna's own (`03-ARCHITECTURE.md` §6.5). The token table below is the original notebook palette, kept for the Lens-side colours' reference.

Original feel: a warm notebook, not a hospital dashboard. Mobile first (360 px), works to 1440 px.

| Token | Value |
|---|---|
| `--bg` | `#FBF6EF` (light), `#1C1814` (dark) |
| `--ink` | `#2A211A` / `#F4ECE2` |
| `--muted` | `#6E5E50` / `#BCA996` |
| `--accent` | `#C8651B` (saffron clay); text on accent `#FFFFFF` |
| `--good` | `#2F7D4F` |
| `--line` | `#E7DCCD` / `#3A322B` |
| radius | 14 px cards, 10 px buttons |
| font | system UI stack; numbers tabular |

Contrast: all text ≥ 4.5:1 on its background in both themes (check with a contrast tool before merging).

**Type:** Geist (Vercel, SIL OFL) for all Latin text, semibold and set tight for headings; Geist Mono for figures and code; Mukta (Ek Type, SIL OFL) for Devanagari, so पूर्ण and the Hindi site render in the brand. All three are bundled and served from the site, for the CSP.

**Screens**
1. **Home (logged out) = the landing page.** One hook, then the evidence, section by section:
   - **Header:** a floating island with the logo, which is always alive (the flame lights, sways and flickers; a sheen of lamplight crosses the clay). A small lamp lights the nav link of the section you're reading, and a thread along the island's lower edge fills as you scroll. "I have a code" and "See an example" on the right; below 1024 px the links fold into a full-screen menu.
   - **Hero:** "Look left." over the evening sky, with lamplight sweeping across "left." once; "Practice noticing the left side, at home."; one sentence on what Purna is; Try a round, Watch the 3-minute video, See an example, I have a code. The sky is plain CSS: three soft pools of indigo, violet and plum that drift on the graphics card (transform only), under a warm pool of lamplight at the lower left, where the bell and the beam come from. It replaced a WebGL shader on 3 Dec, which blocked the main thread for seconds on machines without a fast GPU.
   - **The night table**, below the hero in a frame that tilts flat as it scrolls in: a dark wooden table with the real layout of a session. The right half's diyas light one by one, the left stays dark; a bell ripples from the left edge and the beam sweeps; then the left lights from the centre outward. Captions narrate each beat; "Play again" when done; reduced motion shows the whole table at once. Under it, a clip of the real Lens in the Lens Studio Preview, labelled as such.
   - Then, section by section: a proof line (200 emails, 21 replies, 18 changes); a round to try in the page and read like a therapist; the problem (three sourced numbers, and who else it's made for); why glasses and not a tablet (the 45 cm window on a 70 cm table); a session at the table (five steps, numbered because they are a sequence, beside real Lens stills that change as you scroll); **three ways to search the same table** (one layout played by the three bench searchers, tabs to switch, the measures that give each one away highlighted, a verdict sentence written from the numbers); what the family sees; what the therapist gets; what the researchers said and what it changed; why it's built this way (four findings with sources); getting Purna onto the glasses (Lens Unlock, Lens Explorer, Lens Studio, or /play); what we know and what we don't; private by design; and the code form on a night band with the same sky.
   - **Footer:** the end of the evening, dark in both themes: "Every lamp, on both sides of the table.", the safety line, Try the table / Watch the film / Source on GitHub, three columns of links, then a row of 15 diyas that light one by one from the left the first time it comes into view, under the wordmark Purna पूर्ण. Docs pages use a compact footer instead.
   - Motion: one moment per view (the hero's sweep, the night table, the lamp row), nothing that flashes, and all of it still with reduced motion. No all-caps labels and no arrow links.
2. **Dashboard:** greeting ("Papa's practice"), nudge if > 3 days, newest session card on top (summary sentence + two mini bars), trend chart, list of earlier sessions, doctor notes, buttons: Share with doctor · Invite family · Import from Logger · Delete everything.
3. **Session detail:** the 2D replay (SVG, animates once, replay button), the four measures in plain words, technical numbers under "Details for the therapist".
4. **Doctor view:** header with expiry date, the glasses' next-session suggestion, progress tiles, table of sessions (date, preset, L/R found, CoC, ego/allo asymmetry, best r, crossings, revisits, hints, max left turn), trend with a day-to-day band (median session-to-session change around a 3-session rolling mean: "a change inside it may be chance"), "Where the time went" (seconds to find a diya per third, earliest vs latest, and time turned left), "Context from published tests" (the Bells Test CoC reference as a dashed line, Apples Test note, and why these are context, never a cut-off; `10-RESEARCH.md` M7–M9), notes box, Download CSV, Print. `/doctor#demo` shows the same view with the labelled demo sessions and notes switched off.

**Try the table (`/play`):** the night table as a game anyone can play with a mouse, on the real engine: only a window the width of the glasses' view shows its diyas, the head turns with the mouse or arrow keys, the bell rings in the left ear, then the replay with the attention map and the report card. Feel neglect has three settings: Off; Mild (the left of the view fades and drifts gently back right); Strong (the left half of every item is cut away, the view drifts back right at 3 cm/s whenever you stop turning, and the bell is quieter). Options: Line halving first, Look to light, Large and clear. Pause (button or P) freezes the table and the clock; a break banner appears after 10 minutes in one sitting; the done page asks Fine / Tired / Dizzy, with stop-and-rest advice for dizzy. Linked from the hero ("Try the table yourself") and the header ("Try it").

**Glasses view (3D):** `/play` opens in a three.js dining room seen from the chair: the room and table are always drawn, the diyas only inside the Spectacles display's frame (about 32° × 37°), which is outlined. Left/right turns the head; a click, or Up/Down then Enter, pinches. The top-down view stays one click away and is the accessible fallback (and the default without WebGL).

**Explained words:** in the docs and the therapist view, the first use of each glossary term on a page has a dotted underline; pointing at it, focusing it or tapping it shows a card with its meaning, and following it opens the term in the glossary (`/docs#glossary/<slug>`). One list feeds both: `web/src/data/glossary.ts`.

**The logo** lights once when a page opens; then its flame sways and flickers, its glow and a wider halo breathe, and a sheen of lamplight crosses the clay every few seconds. Slow, smooth changes only, never a brightness flash; still with reduced motion.

**Therapist plan:** a "Set the next session" card in the therapist view (level and hint delay as segmented radio groups; Set, Update, Clear); the family dashboard shows "The therapist set the next session on …".

**Light and dark:** a sun/moon button in every header switches theme and remembers it on that device; until pressed, the site follows the system.

**Languages:** English, Español, Français, Português and हिन्दी. The family's own screens (the dashboard, its dialogs, a session, and the sign-out, delete and join messages) switch with the Language menu in the header, remembered on that device, with `lang` set on the page. Sentences built from numbers (the session summary, the measures, the nudge) are composed in each language's word order in `lib/i18n.ts` (a GRAMMAR record per language), not translated word by word. The landing stays in English, and so does the therapist view, because therapists work in English. Server error messages are still English.

**Docs (`/docs`):** markdown pages in `web/src/content/docs`, rendered as React elements (react-markdown, no raw HTML), one page per hash (`/docs#safety`). The layout follows Fumadocs: a frosted top bar (logo, Docs, Home, Try the table, GitHub, For judges, the theme switch), the emergency line as a slim strip under it, a text sidebar with search (press `/`) grouped by purpose, and "On this page" on wide screens. Each page opens with breadcrumbs, the title and its lead, then one row with the read time, the review date and Copy link / Edit on GitHub / Ask a question; then "In short", sections divided by thin rules, calm callouts, striped tables, Read next, Previous and next, and a compact footer. On a phone, the menu button shows where you are and opens the sidebar. Pages: overview, for judges, for clinicians, safety, setting up the glasses, guides for carers and therapists, what the numbers mean, results so far, evidence and limits, research, how it's built, glossary, privacy, terms, accessibility and report a problem. Written for everyone, worldwide: emergencies say "call your local emergency number" with examples (911, 999, 000, 112). Pages print without menus. The landing's "not a medical device" line links the safety guide.

**Sharing and install:** the home page has Open Graph and Twitter preview tags with a 1200 × 630 card: "Look left." and "Practice noticing the left side, at home." beside the night table seen through the glasses. The same card at 1280 × 640 is the repository's GitHub social preview (`docs/img/social-preview.png`). A web manifest with maskable icons lets families add the site to their home screen. The therapist and join pages are `noindex` and carry no preview.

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
