# The Purna film

A demo film just under three minutes, 1920 x 1080 at 30 fps, built in React with [Remotion](https://www.remotion.dev).

It has three kinds of picture, and each is labelled on screen for what it is:

- **The real Lens.** Footage and stills from the Lens Studio Preview (`docs/proof`, `docs/img/lens`), tagged "Lens Studio Preview".
- **The real site.** The family and therapist screens are the app's own screenshots with example data, and the "Try a round" on the laptop is a recording of the built site (`scripts/try.mjs`).
- **A 3D illustration.** The night table with clay lamps is modelled and path-traced in Blender for this film (`scripts/plates.py`), tagged "3D illustration". It is not what the glasses show.

This folder is not part of the family workspace: it has its own `npm install`, so the site's lockfile and CI don't carry Remotion.

## Make it

```bash
cd video
npm install
npm run assets          # fonts from family/node_modules, the Lens footage and stills from docs/ and devpost/
npm run plates          # the night table, path-traced in Blender: about an hour on two cores, no GPU needed
npm run try             # films the site's "Try a round" for the laptop screen (needs ../family built)
npm run voice           # the narration: public/vo/<scene>.wav and src/voice.json
npm run build           # every scene, then the film: out/purna-film.mp4
npm run studio          # scrub any scene in the browser
```

What each step needs:

| Step | Needs |
|---|---|
| `assets` | `ffmpeg`, and `npm ci` done in `../family` (the fonts come from there) |
| `plates` | Blender as a Python module: `pip install bpy pillow numpy` (bpy 5.3 needs Python 3.13). `npm run plates:preview` makes quarter-size plates in about five minutes, and the film uses them until the full-size ones exist |
| `try` | `(cd ../family && npm ci && npx vite build)`; it uses the family project's Playwright |
| `voice` | `pip install kokoro-onnx soundfile numpy`, and the Kokoro model files in `~/tts` (or `$KOKORO_DIR`) |
| `build` | `pip install numpy scipy soundfile` for the sound, and a Chromium with WebGL2. On a machine with no GPU it renders through ANGLE in software, which is slow but exact |

On a machine that already has Chromium, point Remotion at it: `PURNA_CHROME=/path/to/chrome npm run build`.

## Change the research numbers and names

Everything the film says about asking researchers and clinicians comes from one file, [`src/research.json`](src/research.json):

```json
{
  "emails": 200,
  "countries": ["India", "Italy", "..."],
  "people": [{ "name": "Dr. ...", "role": "...", "named": true }],
  "changes": [{ "pr": 139, "text": "A sound check before the bell" }],
  "sources": { "where": "docs/10-RESEARCH.md", "groups": [["How neglect is measured", 9]], "cited": ["Rorden & Karnath, 2010"] },
  "tests": { "total": 391, "coverage": 99, "parts": [["143", "engine and bench"]] }
}
```

Edit it, then run:

```bash
npm run research
```

That speaks the changed lines again and re-renders only the six scenes that use the file (`title`, `research`, `asked`, `changed`, `thanks`, `built`). The counts on screen, in the captions and in the voice are worked out from the lists, so they can't disagree: add a person and "10" becomes "11" everywhere, another reply lamp lights, and the credits lay themselves out again (past one screen they roll slowly upward). A new change is a new tag whose line of light joins the release line, and a new country in the list gets a pin on the map (add its place to `PLACES` in `src/scenes/Asked.tsx`; until then it still counts).

`sources` is what we read before building: the findings in `docs/10-RESEARCH.md`, counted by theme. The film's "40 findings" is their sum, so a new finding is one edit to a count. When someone agrees to be named, change their entry to their name and full title and set `"named": true`: the credits move them to the first row, in gold.

To re-render only one of these scenes, for example after adding a person: `npm run scene -- thanks`. The film is joined again from the scene files that already exist, so nothing else is rendered.

A person is shown by name only when `"named": true`, which means they agreed in writing. Everyone else is shown by role, and the credits say that the feedback is on a design, not an endorsement.

## Change one part

Every scene renders to its own file (`out/scenes/<scene>.mp4`) with the same encoder settings, and the build joins them without re-encoding. So a change costs one scene:

| You change | Run |
|---|---|
| A scene's pictures (`src/scenes/<Scene>.tsx`) | `node scripts/build.mjs --only <scene>` |
| A line of narration (`src/script.json`) | `npm run voice -- --only <scene>`, then `node scripts/build.mjs --only <scene>` |
| The research numbers or names (`src/research.json`) | `npm run research` |
| The music or the sound effects (`scripts/score.py`) | `node scripts/build.mjs` (no scene renders: only the sound is rebuilt) |
| How the table is lit in a scene (its `look`) | `node scripts/build.mjs --only <scene>`: no Blender needed |
| The table itself (`scripts/plates.py`) | `python3 scripts/plates.py --only <plate>`, then the scenes that use that plate |
| Something every scene uses (`src/ui.tsx`, `src/kit.tsx`, `src/stage/`) | `node scripts/build.mjs --all` |

The build always rebuilds the sound first (`scripts/score.py`), so if a line gets longer, its scene and every cue after it move with it. `npm run still -- hint:300 try:120` renders single frames (scene:frame) into `out/` for checking. `npm run still -- thumb` makes the YouTube thumbnail from the film's own table (`out/thumbnail.png`), and `python3 scripts/captions.py > ../devpost/video/captions.srt` writes the captions for YouTube from the same timings.

## How the table is made

The table is rendered **once per light, not once per frame**. `scripts/plates.py` builds the scene in Blender (a wooden table, clay lamps with a pinched spout, some of them chipped, oil, wicks, a sheet of paper and a pencil, a phone and a laptop) and path-traces each plate once for every light in it: one picture for the moonlight, one for the room, one for the lights far behind, and one for each lamp.

Light adds up. So the film can light any lamp, flicker it, tint it or put it out by weighting that lamp's own picture, with no new render. That happens in `src/stage/`, a small WebGL compositor that runs inside Remotion on every frame:

1. adds up the pictures of the lights that are on, each with its own weight and colour;
2. draws a flame on each lit wick (the flames are drawn here, so they can move);
3. adds the glow around bright things, a little redder the wider it gets, as on film;
4. maps the result to the screen (exposure, an ACES-style curve, a vignette).

| Plate | What it is | Used in |
|---|---|---|
| `hero` | The table as you sit at it: twelve whole lamps, six on each side, and eight chipped ones | hook, lift, close, and softly behind most scenes |
| `paper` | The clinic's cancellation sheet and a pencil | paper, lift |
| `macro` | One lamp, close | title |
| `pair` | A whole lamp beside a chipped one | task |
| `desk` | A phone and a laptop on the same table, their screens left blank | family, try |

The pictures go to `public/plates/` and are not kept in git (about 42 MB). Where everything is in them (each flame, the sheet's corners, the screens' corners) goes to `src/stage/meta/<plate>.json`, which is kept, so the film type-checks without them. The screens and the pencil marks are laid onto the plates with those corners (`OnQuad` in `src/kit.tsx`).

## How it's put together

| File | What it holds |
|---|---|
| `src/script.json` | The scenes in order: each one's narration lines, the least time its pictures need, and how it arrives (`cut` or `dip`) |
| `src/research.json` | The numbers and names about the outreach and the tests (see above) |
| `src/lib.ts` | Timing: each scene lasts as long as its narration (`LEAD`, `GAP`, `PAD`), and pictures cue to the words (`cue`, `at`, `within`) |
| `src/stage/` | The compositor (`gl.ts`), its React wrapper (`Stage.tsx`), how lamps catch and flicker (`look.ts`), and the plates' coordinates (`meta/`) |
| `src/kit.tsx` | Pieces that sit on the stage: the table as a backdrop, a window onto a plate, the honest tags, and `OnQuad`, which lays a flat picture onto a surface in a plate |
| `src/ui.tsx` | Type: word-by-word headlines, honest tags (a short line of light, then the words), counters, the footage, captions, grain |
| `src/motion.tsx`, `src/clock.ts` | The motion language, with no boxes: hairlines that draw themselves, lamp markers that catch light, footage that opens like a pool of light and melts into the table, and the exits every element makes before a cut |
| `src/transitions.tsx` | Scene changes: hard cuts on a word, and a dip to black where a chapter starts. Each scene is its own file, so both halves of a dip meet at black |
| `src/scenes/*.tsx` | One file per scene |
| `src/data/worlddots.json` | The dotted world map in the "asked" scene: one dot per 2° grid point on land, from Natural Earth (public domain) via the `world-atlas` package |
| `scripts/plates.py` | The Blender scene and the per-light renders |
| `scripts/try.mjs` | Films the site's real "Try a round" frame by frame on a virtual clock |
| `scripts/voice.py` | Speaks each line with Kokoro (open weights, runs locally, no key), trims it, and records its length |
| `scripts/score.py` | The sound, all synthesised: a tanpura-like drone on D, a soft pad, santoor-like plucks, a note as each wick catches, the pencil, and the bell, which rings from the **left** channel as it does on the glasses. The music dips under every line, and the mix lands near -15 LUFS |
| `scripts/build.mjs` | Renders the scenes, joins them, and lays the sound under them |

The motion language: one family of eases (enter `0.16, 1, 0.3, 1`, leave `0.7, 0, 0.84, 0`, moves that stay on screen `0.65, 0, 0.35, 1`), no bounce on words, one hero per frame, and every held frame drifts a little so nothing freezes. Nothing is random at render time: every frame is a function of its frame number.

## Templates we drew on

Two scenes adapt the motion of getdesign.md video templates (bought with getdesign.md's Video Templates plan), rebuilt in Remotion in the film's own light and type, with no cards or boards:

- **asked** follows *Website Kit Scale and Reach*: counters that climb, a dot field that lights from the left, pins that land one by one. The map shows the countries we wrote to, and says so on screen; it doesn't show where replies came from.
- **changed** follows *Converging Release Line*: lines grow from each tag and bend into one release line, pulses run along them, the camera starts close and tilted and pulls back, and a label lands on the end point.

## What is real and what is drawn

- **Real:** the Lens footage, the front view of the same session (the Preview's stand-in avatar) and the report card (Lens Studio 5.25 Preview, not glasses); the family and therapist screens (the site's example data, labelled as simulated); the "Try a round" recording; every number (README, `docs/img/bench.svg`, CI); and the researchers' changes (`family/web/src/lib/facts.ts`). Researchers are named only with written permission.
- **A 3D illustration, labelled as one:** the night table, the lamps, the paper test, and the desk the phone and laptop sit on.
- **Drawn for the film:** the plate and page, the flat replay, the head-turn gauge (an example of what the glasses measure, and it says so), the three reasons for glasses, and the graph of which tests a change runs (it follows `.github/workflows/ci.yml`).
- The opening figure, about four in ten, is the share of people with neglect after right-brain damage in a meta-analysis of 41 studies and 6,324 people (Esposito, Shekhtman & Chen, 2021: 38%), and the source is on screen. The falls figure is from Chen, Hreha, Kong & Barrett, 2015.
- The bench uses simulated players, not patients, and the film says so on screen. Purna is a practice tool, not a medical device, and has not been tried with patients yet.

The voice is Kokoro's `af_heart`. To use another voice, set `voice.speaker` in `src/script.json` and run `npm run voice`; to use a recorded voice, put one WAV per scene in `public/vo/` and its line lengths in `src/voice.json`.
