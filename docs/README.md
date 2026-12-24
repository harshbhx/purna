# Purna's docs

If you use Purna, the [help centre](https://purna.byharsh.cv/docs) and the [guides](https://purna.byharsh.cv/guides) are on the site. The files here are for people who build it, study it, or want to put its name next to theirs.

## Start here

| If you want to | Read |
|---|---|
| Understand it in five minutes | [The README](../README.md) |
| Run it, change it, send a pull request | [CONTRIBUTING](../CONTRIBUTING.md), then [AGENTS](../AGENTS.md), the rules for anyone or anything that changes this repo |
| Know what's proven and what isn't | [Research](10-RESEARCH.md), and [Results so far](https://purna.byharsh.cv/docs/results) |
| Use the name, the flower or the colours | [The brand](brand/README.md) |

## The product

| | |
|---|---|
| [Requirements](01-PRD.md) | The rules for what stands on the table, the hints and the report, written for the first version |
| [Design](02-DESIGN.md) | How it looks and behaves, on glasses and on the web, and why |
| [Architecture](03-ARCHITECTURE.md) | What runs where, the record of a round (`purna.session.v1`), the API, the database, every page |
| [Testing](06-TESTING.md) | What is checked on every change, and what only people can tell |
| [The first hour with a real headset](headset-first-hour.md) | What to look at, in what order, the day someone holds one, and what each thing would mean |
| [The Lens](14-LENS.md) | The version for Snap SPECS: open it, play it, find your way round the scene |
| [How the Lens was redrawn](12-LENS-REDESIGN.md) | What the first viewers couldn't read, and what changed |

## The evidence

| | |
|---|---|
| [Research](10-RESEARCH.md) | The published findings behind each choice, with their sources |
| [Feedback](13-FEEDBACK.md) | What researchers and clinicians told us, and what changed because of it |
| [The pilot's papers in Hindi and Gujarati](pilot-translations.md) | Every sentence beside its way back into English, for whoever checks the drafts |

## The running of it

| | |
|---|---|
| [Saved versions](../family/versions/README.md) | The site as it was, and how to switch to it and back |
| [Moving to a new address](15-MOVING-HOUSE.md) | One script that changes the address everywhere |
| [Security](../SECURITY.md), [Accessibility](../ACCESSIBILITY.md) | What's in place, and what isn't good enough yet |
| [If something goes wrong](18-IF-SOMETHING-GOES-WRONG.md) | The first hour, who has to be told and by when, and how to put the database back |
| [Risks](16-RISKS.md) | What could go wrong when someone practises, what's done about it, and what's left |
| [In a headset](17-IN-A-HEADSET.md) | What others learned from people with neglect in headsets, and what Purna changed because of it |
| [`devpost/`](../devpost) | How the first version was planned and shown. Kept as it was |

## Writing a guide or a help page

They're Markdown files in [`family/web/src/content`](../family/web/src/content). The facts go on top, between two lines of `---`: a description for search engines, the day it was last checked, what to read next. Then `# Title`, one paragraph that answers the question, and the rest. A guide ends with `## Sources`.

The build reads every page. It stops, with the name of the file, at a link or a heading that goes nowhere, a word in raw HTML, or a picture it doesn't know. `npm run brand -- guides` in `family/` draws the picture a shared guide shows.

## Two words to know

**Logic proven** means that tests or a simulator show it works. **Feel unproven** means that only real people can tell. The [first pilot](https://purna.byharsh.cv/pilot) with them is in preparation.
