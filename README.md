<div align="center">

<a href="https://purna.byharsh.cv"><img src="docs/img/readme/table.jpg" width="100%" alt="A long wooden table at night with clay lamps on it. On the right the lamps are lit and shine on the wood; on the left, under a moonlit window, they are still dark."></a>

# Purna

**Practice for finding the left side again after a stroke.**<br>
A few minutes at a time, at your own table. Free, in any browser, in five languages.

[**Play a round**](https://purna.byharsh.cv/play) &nbsp;·&nbsp; [For families](https://purna.byharsh.cv/for-families) &nbsp;·&nbsp; [For therapists](https://purna.byharsh.cv/for-therapists) &nbsp;·&nbsp; [Devices](https://purna.byharsh.cv/devices) &nbsp;·&nbsp; [Help](https://purna.byharsh.cv/docs)

[![CI](https://img.shields.io/github/actions/workflow/status/harshbhx/purna/ci.yml?branch=main&style=flat-square&label=tests&labelColor=17140f)](https://github.com/harshbhx/purna/actions/workflows/ci.yml)
[![Live site](https://img.shields.io/github/actions/workflow/status/harshbhx/purna/live.yml?branch=main&style=flat-square&label=live%20site&labelColor=17140f)](https://github.com/harshbhx/purna/actions/workflows/live.yml)
[![WCAG 2.1 AA](https://img.shields.io/badge/accessibility-WCAG%202.1%20AA-1f6feb?style=flat-square&labelColor=17140f)](ACCESSIBILITY.md)
[![MIT licence](https://img.shields.io/badge/licence-MIT-c2410c?style=flat-square&labelColor=17140f)](LICENSE)

🌐 **English** · [Español](README.es.md) · [Français](README.fr.md) · [Português](README.pt.md) · [हिन्दी](README.hi.md)

</div>

<br>

After a stroke on the right side of the brain, about 4 in 10 people stop noticing the left half of their world. They leave half the plate, miss the first words of every line, bump into the left side of the door, and usually don't know it. Doctors call it **spatial neglect**.

Therapists often practise it on paper: find every target on the sheet. **Purna** (पूर्ण, *whole*) puts that search on a table. Light the whole lamps, leave the broken ones. If you get stuck, a bell rings from the side you're missing. At the end, the table shows you where you looked.

> [!IMPORTANT]
> Purna is a practice tool, not a medical device. It doesn't diagnose or treat anything, and nobody with neglect has tried it yet. Read the **[safety guide](https://purna.byharsh.cv/docs#safety)** first. If you think someone is having a stroke, call your local emergency number now.

## How a round goes

| <img src="family/web/public/media/how/lamps.webp" alt="Round clay lamps on a dark wooden table. Some are whole and lit. One has a piece missing on its left, another on its right; both stay dark."> | <img src="family/web/public/media/how/bell.webp" alt="The left end of the table, where a warm light comes in from the side while the lamps there are still dark."> | <img src="family/web/public/media/how/search.webp" alt="The table seen from above: lit lamps joined by a line in the order they were found, and a few missed ones on the left."> |
|---|---|---|
| **Light the whole lamps.** They wait on both sides of the table. Leave the broken ones. | **Stuck? A bell from the left.** After a few quiet seconds, a bell and a light show which way to look, never which lamp. | **See where you looked.** The table plays the search back. The side that stayed dark is the side to practise. |

It takes a couple of minutes. There's no score, no countdown and no way to lose. One hand is enough, and a round needs no reading.

With a camera, you can look around the way you would at a real table: switch on **Turn with your head**, and the table follows your face. The picture never leaves your device.

## Where it runs

| Device | Status | |
|---|---|---|
| **Phone, tablet, laptop** | Ready today | [purna.byharsh.cv/play](https://purna.byharsh.cv/play). Nothing to install, no account. |
| **Meta Quest 3 and 3S** | Coming soon | Built, and works in Meta's simulator. It opens in the headset's own browser, at [purna.byharsh.cv/xr](https://purna.byharsh.cv/xr). |
| **Samsung Galaxy XR** | Coming soon | The same version as Quest. Not tested on one yet. |
| **Snap SPECS** | Coming soon | Built in Lens Studio, and works in its Preview. [About the Lens](docs/14-LENS.md) |
| **Meta VR Glasses** | Next | Meta plans to sell them from spring 2027. |

We'll call each one ready once we've tested it on the real thing. [Tell me when it's ready](https://purna.byharsh.cv/devices#tell-me): leave an email, and we write once.

<div align="center">
<img src="family/web/public/media/devices/headset-now.webp" width="100%" alt="The view inside the headset: clay lamps on a wooden table in a quiet evening room. The lamps on the right are lit and shine on the wood. The ones on the left are still dark.">
<sub>The headset version today, in a simulated Meta Quest 3.</sub>
</div>

## For the family and the therapist

<table>
<tr>
<td width="50%" valign="top">
<a href="https://purna.byharsh.cv/family#example"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/readme/family-dark.webp">
  <img src="docs/img/readme/family-light.webp" alt="The family page: Papa's practice, a Start a round button, the latest round in one sentence with a bar for each side, earlier rounds, a line over time and a note from the therapist.">
</picture></a>
<br><b>Families</b> get one plain sentence after every round, and a line that shows how the weeks are going. <a href="https://purna.byharsh.cv/family#example">Open an example</a>
</td>
<td width="50%" valign="top">
<a href="https://purna.byharsh.cv/doctor#demo"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/readme/therapist-dark.webp">
  <img src="docs/img/readme/therapist-light.webp" alt="The therapist page: Finding more on the left, 44% in the first 3 sessions and 94% in the last 3; a chart with the usual change shaded, the next session, and notes for the family.">
</picture></a>
<br><b>Therapists</b> get a link: where the person looked, what they missed, when they needed a hint, and the next round to set. <a href="https://purna.byharsh.cv/doctor#demo">Open an example</a>
</td>
</tr>
</table>

<sub>Both examples were made with simulated players.</sub>

## What we know, and what we don't

- **Known.** It works today in any modern browser. It scores a search the way published tests do, and it tells simulated ways of searching apart ([below](#does-it-measure-what-it-should)). Hundreds of automatic tests check every change before it goes live.
- **Not known yet.** Whether practising with Purna helps in daily life: nobody with neglect has used it, and past treatments have mostly not worked well. And how it feels on a real headset: so far it has only run in the makers' own simulators.

The next step is a first small pilot, led by a clinic. If you treat neglect, start with the [five-minute briefing](https://purna.byharsh.cv/docs#clinicians) or write to [harshbhx@gmail.com](mailto:harshbhx@gmail.com).

## Shaped by the people who study it

We wrote to **200** researchers and clinicians in **26** countries and regions and asked what was wrong with Purna. **29** wrote back, and it changed **19** times because of them. [What they said, and what changed](docs/13-FEEDBACK.md)

They gave feedback on a design. That isn't an endorsement, and we name people only with their written permission. Every design choice also traces to published work: [40 findings, with their sources](docs/10-RESEARCH.md).

## Does it measure what it should?

Three simulated players search the same 200 tables, and the measures tell them apart.

<div align="center">
<img src="docs/img/bench.svg" width="92%" alt="Bar charts over 200 simulated sessions per player. Left lamps found: healthy 100%, left neglect 65%, object neglect 100%. Hints needed: 0, 2.9, 0. Lamps lit that are broken on their left: 0, 0, 5.6. Head turned left: 27°, 16°, 29°.">
</div>

Simulated players aren't patients. This shows that the measures separate ways of searching, not that Purna helps anyone. More: [Results so far](https://purna.byharsh.cv/docs#results) and [What the numbers mean](https://purna.byharsh.cv/docs#measures).

## How it's built

```mermaid
flowchart LR
  E["The engine<br/>plain TypeScript"]
  E --> P["Phone, tablet, laptop<br/>/play"]
  E --> X["Headset browser<br/>/xr"]
  E --> L["Snap SPECS<br/>Lens Studio"]
  E --> N["Tests and<br/>simulated players"]
  P & X & L -- "a round, when it's saved" --> W["Cloudflare Worker<br/>and D1"]
  W --> F["The family's page"]
  W --> T["The therapist's page"]
  T -- "the next round" --> W
```

- **One engine everywhere.** `Assets/Scripts/Core` decides where the lamps go, when the bell rings and what counts. The phone, the headset, the glasses and the tests all run the same files.
- **One record of a round.** [`purna.session.v1`](docs/03-ARCHITECTURE.md#5-data-contract-purnasessionv1), checked field by field when it's saved. Nothing leaves the device until someone chooses to save it.
- **Private.** No ads, no tracking, no faces, photos or locations. Keys are kept only as hashes, therapist links stop after seven days, and one button deletes everything.
- **Made to be usable.** WCAG 2.1 AA, checked on every change in light and dark. It works with one hand, a keyboard, a screen reader, or by resting on a lamp for a moment. [Accessibility](ACCESSIBILITY.md)

## Run it yourself

```bash
cd tools && npm ci && npm test                     # the engine and the simulated players
cd ../family && npm ci
npx wrangler d1 migrations apply purna --local
npm run dev                                        # http://localhost:8787, then try /play
```

| Folder | What's in it |
|---|---|
| [`Assets/Scripts/Core/`](Assets/Scripts/Core) | The engine: layout, hints, measures, the record of a round |
| [`family/`](family) | The website, the Worker, the database migrations and their tests |
| [`tools/`](tools) | The engine's tests, the simulated players, the sounds |
| [`Assets/`](Assets), [`purna.esproj`](purna.esproj) | [The Lens for Snap SPECS](docs/14-LENS.md) |
| [`docs/`](docs) | [Design](docs/02-DESIGN.md), [architecture](docs/03-ARCHITECTURE.md), [testing](docs/06-TESTING.md), [research](docs/10-RESEARCH.md), [feedback](docs/13-FEEDBACK.md) |
| [`devpost/`](devpost) | How the first version was planned and shown, for Learn AR with SPECS (top 10 of 212) |

[Contributing](CONTRIBUTING.md) &nbsp;·&nbsp; [Support](SUPPORT.md) &nbsp;·&nbsp; [Security](SECURITY.md) &nbsp;·&nbsp; [Code of conduct](CODE_OF_CONDUCT.md) &nbsp;·&nbsp; [Cite](CITATION.cff) &nbsp;·&nbsp; [The film](https://youtu.be/00wMHZuHJaA)

<br>

<div align="center">
<sub>Made by <a href="https://github.com/harshbhx">Harsh Bhanushali</a> in Vadodara, India. Open source under the <a href="LICENSE">MIT licence</a>.<br>Meta Quest and Meta VR Glasses are products of Meta, SPECS are made by Snap and Galaxy XR by Samsung. Purna isn't affiliated with or endorsed by any of them.</sub>
</div>
