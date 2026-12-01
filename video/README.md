# The Purna film

A 2 min 53 s demo film, 1920 x 1080 at 30 fps, built in React with [Remotion](https://www.remotion.dev). The pictures are drawn for this film in Purna's own look (Lamplight on Clay: the site's colours, Fraunces, Atkinson Hyperlegible Next and Tiro Devanagari Hindi). The Lens is the real thing: footage and stills from the Lens Studio Preview in `docs/proof` and `docs/img/lens`, never a mock-up.

This folder is not part of the family workspace: it has its own `npm install`, so the site's lockfile and CI don't carry Remotion.

## Make it

```bash
cd video
npm install
npm run assets          # fonts from family/node_modules, the Lens footage and stills from docs/ and devpost/
npm run voice           # the narration: public/vo/<scene>.wav and src/voice.json
npm run build           # every scene, then the film: out/purna-film.mp4
npm run draft           # the same at 960 x 540, in out/draft/, for a quick look
npm run studio          # scrub any scene in the browser
```

On a machine that already has Chromium, point Remotion at it: `PURNA_CHROME=/path/to/chrome npm run build`.

## Change one part

Every scene renders to its own file (`out/scenes/<scene>.mp4`) with the same encoder settings, and the build joins them without re-encoding. So a change costs one scene:

| You change | Run |
|---|---|
| A scene's pictures (`src/scenes/<Scene>.tsx`) | `node scripts/build.mjs --only <scene>` |
| A line of narration (`src/script.json`) | `npm run voice -- --only <scene>`, then `node scripts/build.mjs --only <scene>` |
| The music or the sound effects (`scripts/score.py`) | `node scripts/build.mjs` (no scene renders: only the sound is rebuilt) |
| Something every scene uses (`src/ui.tsx`, `src/theme.ts`) | `node scripts/build.mjs --all` |

The build always rebuilds the sound first (`scripts/score.py`), so if a line gets longer, its scene and every cue after it move with it. `npm run still` or `node scripts/stills.mjs hint:300 try:120` renders single frames for checking.

## How it's put together

| File | What it holds |
|---|---|
| `src/script.json` | The scenes in order: each one's narration lines and the least time its pictures need |
| `src/lib.ts` | Timing: each scene lasts as long as its narration (`LEAD`, `GAP`, `PAD`), and pictures cue to the words (`cue`, `at`) |
| `src/ui.tsx` | What every scene shares: word-by-word headlines, the diya (the site's own paths), the Purna mark, `Quiet` (the half that goes unseen), rising embers behind every scene, the footage frame, captions |
| `src/transitions.tsx` | The scene changes, all from Purna's world: **seam** (two halves part from a lamp-light seam), **sweep** (light arrives right side first), **iris** (the frame closes on a flame and opens from it), **lift** (the page tilts away like the paper test lying down). Each scene's `into` in `script.json` picks how it arrives; the scene before leaves the same way, and both meet on the same quiet frame, so separately rendered scenes join seamlessly |
| `src/scenes/*.tsx` | One file per scene |
| `scripts/voice.py` | Speaks each line with Kokoro (open weights, runs locally, no key), trims it, and records its length |
| `scripts/score.py` | The sound, all synthesised: a tanpura-like drone on D, a soft pad, santoor-like plucks, the flame, ticks as lamps light, and the bell, which rings from the **left** channel as it does on the glasses. The music dips under every line |
| `scripts/build.mjs` | Renders the scenes, joins them, and lays the sound under them at -16 LUFS |

The motion language: one family of eases (enter `0.16, 1, 0.3, 1`, leave `0.7, 0, 0.84, 0`), moves in multiples of 0.4 s, one hero per frame, and every held frame drifts a little so nothing freezes. The film opens on a single flame; a seam is drawn from it and the dark parts on the Lens.

## What is real and what is drawn

- **Real:** the Lens footage, the front view of the same session (the Preview's stand-in avatar) and the report card (Lens Studio 5.25 Preview, not glasses), the family and therapist screens (the site's example data, labelled as simulated), every number (README, `docs/img/bench.svg`, CI), and the researchers' changes (`family/web/src/lib/facts.ts`). Researchers are named only with written permission.
- **Drawn for the film:** the plate and page, the paper test, the table the paper becomes, the flat replay, the try-a-round browser window (drawn from the landing page's layout), and the three reasons for glasses, and the graph of which tests a change runs (it follows `.github/workflows/ci.yml`).
- The bench uses simulated players, not patients, and the film says so on screen. Purna is a practice tool, not a medical device.

The voice is Kokoro's `af_heart`. To use another voice, set `voice.speaker` in `src/script.json` and run `npm run voice`; to use a recorded voice, put one WAV per scene in `public/vo/` and its line lengths in `src/voice.json`.
