---
menu: How it's built
group: developers
order: 1
description: One engine in three places, one record of a round, the server, the website, tests and releases.
reviewed: 2026-12-23
summary:
  - One engine runs in the browser, on the glasses and in the tests.
  - Every round is one checked, versioned document.
  - Automated tests gate every change, and Cloudflare deploys from main.
related: [setup, security, results]
keywords: code developer github typescript react cloudflare worker d1 api json schema engine contribute open source mit
---
# How it's built

The parts of Purna, how they talk to each other, and how we make sure they keep working. Written for technical readers. Nothing here is needed to use Purna.

## One engine, three homes

All of Purna's rules live in one place: plain TypeScript in `Assets/Scripts/Core`, with no Lens Studio, browser or server code in it. The same files run in three places:

| Where | What it does with the engine |
|---|---|
| **The browser** | Runs it on the page: on a live table at [/play](/play), as a flat drawing, or in a headset at [/xr](/xr) |
| **The Lens on Snap's glasses** | Calls it every frame with the time and the head's direction, draws what it returns, and passes on every pinch |
| **The tests** | Run it thousands of times: 500 random layouts at every level, frame-exact hint timing, and the [test bench](results.md#the-test-bench) |

The engine places what's on the table, times the hints, fades the light, records every touch and every turn, and works out every measure on the report. What stands on the table (lamps, daisies, cups, apples or biscuits) is only a picture to it.

## One record of a round

A round travels as one versioned JSON document, `purna.session.v1`: the settings, every item's position, every touch with its time and direction, every measure, the hints, how far they turned, where they faced, and whether it was played on glasses, in a headset or on a screen. It's capped at 64 KB. The server checks every field and size before storing anything, and a test runs the engine through every level and add-on to prove that everything it can produce passes those checks. The [data contract](https://github.com/harshbhx/purna/blob/main/docs/03-ARCHITECTURE.md#5-data-contract-purnasessionv1) lists every field.

## The server

A Cloudflare Worker with a D1 database, at purna.byharsh.cv:

| Route | Who calls it | What it does |
|---|---|---|
| Send a round | The glasses, or a browser saving its first round | Stores it; the first time, returns a pairing code |
| Pair | The family, or that same browser | Turns the code and a name into a family key |
| The family's page | The family | Rounds, what they noticed, notes, the next round; invite, add a round, share, download, delete |
| The therapist's link | The therapist | Every round, notes back to the family, the next round or every round, how much to practise |
| The next round | The glasses, or a browser with the family's page | What the therapist chose, if anything: for that round alone, or for every round until they change it |
| Tell me when it's ready | Anyone on the Devices page | Keeps an email address until that one email is sent |

Family keys and therapist links are 32 random bytes, stored only as SHA-256 hashes; links expire and can be stopped; pairing, uploads, notes and plans are rate-limited; data from glasses that are never paired is deleted after 30 days by a daily job; **Delete everything** removes a family's data in one step. More in [Security](security.md) and [Privacy](privacy.md).

## The website

React 18, Vite and Tailwind, built into static files the same Worker serves. The content security policy allows scripts only from the site itself: no third-party scripts, no cookies.

- **The table** is drawn with WebGL, live, from wherever you're looking. Its light was worked out ahead of time in Blender. Where WebGL isn't there, a flat drawing takes its place.
- **The headset version** uses three.js and WebXR, downloaded only when a headset can open it.
- **Turn with your head** uses Jeeliz FaceFilter: about half a megabyte, downloaded from this site when it's switched on, and run on the graphics card of the device. It's the only trained model in Purna. Everything else is rules you can read.
- **The guides and these pages** are Markdown files. The build checks every link in them, and writes each one as finished HTML, so it opens without JavaScript.
- **Light and dark** follow your system or the choice at the foot of every page. English comes first; the public pages, a round and the family's page load Español, Français, Português, हिन्दी or ગુજરાતી when someone asks, and only the one they asked for.

## The Lens

Built in Lens Studio with CLAD from a design brief. A single controller feeds the engine and draws its output: the table, the things on it (whole and broken), the light at the edge, the bell placed there as spatial sound, the replay thread, the attention map and the report card. Everything can be pinched with the Spectacles Interaction Kit's ray from a resting hand. LEAF tests check each done criterion in the preview, using a head-direction override because tests can't turn the preview camera.

## Tests and releases

Four sets of tests run on every change: the engine and the test bench; the server and database; the website's parts; and the whole site in Chrome, in Safari's engine and in Firefox, on a phone and a desktop, with a keyboard-only walk and accessibility scans in light and dark. [Results so far](results.md) says what each one covers.

Every change goes through an issue and a pull request. GitHub runs the tests that change affects, and all of them when it touches the shared engine. Cloudflare then builds and deploys the site from the main branch, and a check confirms the live site after each release and once a day.

## Run it yourself

```
git clone https://github.com/harshbhx/purna
cd purna/tools && npm ci && npm test        # the engine and the test bench
cd ../family && npm ci
npx wrangler d1 migrations apply purna --local
npm run dev                                 # http://localhost:8787, then try /play
```

[CONTRIBUTING.md](https://github.com/harshbhx/purna/blob/main/CONTRIBUTING.md) has the rules, and they're short. Issues and pull requests are welcome.

## Tools we used

Snap Spectacles and Lens Studio; CLAD and the Lens Studio MCP; Cloudflare Workers and D1; TypeScript, React, Vite, Tailwind and three.js; Blender; Vitest and Playwright with axe for testing; GitHub Actions. Claude (Anthropic) helped write the code, tests and docs, with Harsh directing, reviewing and testing every change.

The source is at [github.com/harshbhx/purna](https://github.com/harshbhx/purna), under the MIT licence.
