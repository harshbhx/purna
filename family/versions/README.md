# Saved versions of the site

| Version | See it | The code | What it is |
|---|---|---|---|
| Today | [purna.byharsh.cv](https://purna.byharsh.cv) | `main` | What everyone gets |
| Hackathon | [purna.byharsh.cv/hackathon](https://purna.byharsh.cv/hackathon) | [`v3.0-hackathon`](https://github.com/harshbhx/purna/releases/tag/v3.0-hackathon) | Purna as it was entered in Learn AR with SPECS, Round 2, on 7 December 2026 |

**Just look:** open the link. A bar on top takes you back to today's site. It's only there to look at and to play: it's old code that nobody mends any more, so it runs in a box of its own ([`src/worker.ts`](../src/worker.ts)). It can't open or save a family's page, and it can't read or change anything that today's site keeps in this browser.

**Show a saved version to everyone, and go back:** open [Switch the live version](https://github.com/harshbhx/purna/actions/workflows/switch-version.yml), press *Run workflow*, pick `hackathon` or `today`, and press the green button. It changes one word in `versions/live` on `main`, and stays on until the site has followed: about two minutes for a saved version, and about five for today's, whose tests run first. Nothing is deleted either way. While a saved version is live, today's pages send people to it, and **no family or therapist can open a page**, because a saved version can't.

**Go back in the code:** `git switch --detach v3.0-hackathon`, and `git switch main` to return.

**Save another one:** tag the commit, then `npm run save-version -- <tag> <name> "<one sentence for the bar>"` in `family/`, give `/<name>/*` its two rules in `web/public/_headers`, and put the name in `SAVED` in `src/worker.ts` and in `run_worker_first` in `wrangler.toml` (`test/versions.test.ts` fails until it's there).

The folders here are built files. Don't edit them by hand; save the version again.
