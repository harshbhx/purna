# How it's built

The parts of Purna, how they talk to each other, and how we make sure they keep working. Written for technical readers; nothing here is needed to use Purna.

## One engine, three homes

All of Purna's rules live in one place: plain TypeScript in `Assets/Scripts/Core`, with no Lens Studio, browser or server code in it. The same files run in three places:

| Where | What it does with the engine |
|---|---|
| **The Lens on Spectacles** | Calls it every frame with the time and the head's direction, draws what it returns, and passes on every pinch |
| **The tests** | Run it thousands of times: 500 random layouts at every level, frame-exact hint timing, and the patient bench |
| **The browser table** | Runs it in your browser at [/play](https://purna.byharsh.cv/play), on a live table or a flat drawing |

The engine places the lamps, times the hints, fades the light, records every touch and every turn, and works out every measure on the report. Because it was written and tested before Lens Studio opened, CLAD built the scene against logic that already worked.

## The Lens

Built in Lens Studio with CLAD from the plan-lens design brief. A single controller feeds the engine and draws its output: the table, the lamps (whole and broken), the light on the left edge, the bell placed at the table's left edge as spatial sound, the replay thread, the attention map and the report card. Every lamp can be pinched with the Spectacles Interaction Kit's ray from a resting hand. LEAF tests check each done criterion in the preview, using a head-direction override because tests can't turn the preview camera.

## One data contract

A session travels as one versioned JSON document, `purna.session.v1`: the settings, every lamp's position, every touch with its time and direction, every measure, the hints, how far they turned, where they faced, and whether it was played on glasses, in a headset or on a screen. It's capped at 64 KB. The server checks every field and size before storing anything, and a test runs the engine through every level and add-on to prove that everything it can produce passes those checks.

## The server

A Cloudflare Worker with a D1 database, at purna.byharsh.cv:

| Route | Who calls it | What it does |
|---|---|---|
| Send a session | The glasses | Stores it; the first time, returns a pairing code |
| Pair | The family | Turns the code and a display name into a family key |
| The dashboard | The family | Sessions, notes, the next-session plan; invite, import, share, delete |
| The doctor link | The therapist | Every session, notes back to the family, the next session |
| The next round | The glasses, or a browser with the family's page | The one the therapist chose, if any. It's used once |

**Security and privacy:** family keys and doctor links are 32 random bytes, stored only as SHA-256 hashes; doctor links expire and can be stopped; pairing, uploads, notes and plans are rate-limited; data from glasses that are never paired is deleted after 30 days by a daily job; "Delete everything" removes a family's data in one step. See [Privacy](#privacy).

## The website

React 18, Vite and Tailwind, with components after shadcn/ui, built into static files the same Worker serves. The lamp-lit table on the home page is a real 3D scene, drawn once per light in Blender; the page adds those lights together on the graphics card, so any lamp can be lit, and a still picture stands in where that isn't possible. Strict content security policy: scripts only from the site itself, no third-party scripts, no cookies. The table you play on is drawn the same way, live, from wherever you're looking. Only the headset version uses three.js, downloaded once a headset can open it. The face tracker for *Turn with your head* is Jeeliz FaceFilter: about half a megabyte, downloaded from this site when it's switched on, and run on the graphics card of the device. Light and dark follow your system or the choice at the foot of every page; the public pages and the family's screens work in English, Español, Français, Português and हिन्दी, following the browser's language.

## Tests and releases

Four sets of tests run on every change: the engine and the patient bench; the server and database; the website's parts; and the whole site in real Chrome, on a phone and a desktop, with a keyboard-only walk and accessibility scans in light and dark. [Results so far](#results) says what each one covers.

Every change goes through an issue and a pull request. GitHub runs the tests that change affects, and all of them when it touches the shared engine. Cloudflare then builds and deploys the site from the main branch, and a check confirms the live site after each release and once a day.

## Tools we used

Snap Spectacles and Lens Studio; CLAD and the Lens Studio MCP; Cloudflare Workers and D1; TypeScript, React, Vite, Tailwind and three.js; Vitest and Playwright with axe for testing; GitHub Actions. Claude (Anthropic) helped write the code, tests and docs, with Harsh directing, reviewing and testing every change.

Source: [github.com/harshbhx/purna](https://github.com/harshbhx/purna) (MIT licence).

Last reviewed: 22 December 2026.
