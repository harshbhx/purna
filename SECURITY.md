# Security

If you find a way to read, change or guess somebody else's rounds, notes or links, please write to **harshbhx@gmail.com** with "Security" in the subject, and don't open a public issue until it's fixed. You'll have an answer within three days.

If you look in good faith, use only pages you made yourself, and leave other people's data alone, we'll thank you, and we won't take any action against you. There's no money to offer. We'll gladly put your name next to the fix.

The same page in plain words, for families and therapists: [purna.byharsh.cv/docs/security](https://purna.byharsh.cv/docs/security). What's kept and for how long: [purna.byharsh.cv/docs/privacy](https://purna.byharsh.cv/docs/privacy).

## What's in place

| | |
|---|---|
| **Keys** | Family keys and therapists' links are 32 random bytes. Only their SHA-256 hashes are stored, and in a link they come after a `#`, which browsers don't send |
| **Therapists' links** | Work for a week, a month or three months, as the family chose, or until they stop them. They read the rounds, write notes and take back their own, choose the next round or every round, say how much to practise, and nothing else. What a link has set to last ends when the family stops it. The family can let one that ran out work again, but never one they stopped |
| **Scripts** | A content security policy with `script-src 'self'`: no inline scripts, nothing from other sites. React draws everything people type as text |
| **The saved version** (`/hackathon`) | Old code that nobody mends any more, at the address where families' keys are kept. It runs in a box of its own (a CSP `sandbox` without `allow-same-origin`, `family/src/worker.ts`), so it can't read or change what today's site keeps in a browser, or ask the server for anything |
| **What comes in** | Every round is checked field by field and can't be larger than 64 KB (`family/src/lib/validate.ts`) |
| **The code on the glasses** | Six characters from 31, for 72 hours, and it works once. One address gets 20 tries a minute. After 300 wrong ones in ten minutes, wherever they came from, every typed code waits for an hour, except one that's less than ten minutes old |
| **How often** | Pairing, saving, the glasses' question about the next round, notes, plans, links, downloads of the whole page, the email list and reports about headsets are limited per minute (`family/src/lib/limits.ts`). An IPv6 network counts as one caller. Where nobody can be counted, because Cloudflare isn't in front, there's no answer |
| **What's written down** | Purna's own lines about errors, for 7 days at most. The server's log of requests, which would hold every caller's IP address, is off (`family/wrangler.toml`). What we can't switch off: Cloudflare's [statistics of the whole domain](https://developers.cloudflare.com/waf/analytics/security-analytics/) keep samples of the requests to it for 31 days, by IP address and path. No key, name or result is ever in a path |
| **The glasses** | Their question about the next round needs the 128-bit device ID, and gets back a level, a side and a hint delay, never a name or a result. No website may read the answer |
| **A round in the browser** | Stays in the tab until somebody presses Save, or lets someone watch along |
| **Watching along** | Six letters from 23 open one sitting for two hours at most, with ten tries a minute from one address. Only the page that plays can send, with a key of 32 random bytes. Whoever watches can ask for a pause, and end a round only from there, never a check. The room (`family/src/room.ts`) checks every message, passes it on from memory and writes none of it down |
| **A bad day** | One variable, `SHUT`, closes the API while the site stays up, and what people save meanwhile waits on their device. What's deleted leaves the name it had in the database for 30 days, and nothing else (`family/src/lib/gone.ts`), so it can be deleted again if the database is ever put back. A round's name says when it was played, and not by whom. [The plan](docs/18-IF-SOMETHING-GOES-WRONG.md) says who's told, and how |
| **Clean-up** | Rounds from glasses that were never linked go after 30 days, a therapist's link 30 days after the day it was due to end, an address on the email list and a report about a headset after two years (`family/src/cleanup.ts`). Delete everything removes the rest at once |

## What isn't solved yet

- **Glasses are known by a number alone:** 128 random bits that they keep and send with every round. Whoever has that number can add rounds to the page those glasses are linked to, and read or use up the round a therapist chose, but never sees a name or a result. How each pair would get a key of its own is in `docs/03-ARCHITECTURE.md` §6.2. It has to come before a clinic uses the glasses.
- **Anyone with a family's invite can open the page.** There's no second check. The way out is Delete everything and a new page. An invite also stays in the history of the browser that opened it, and we say so where somebody signs out. A link that works once would end that.
- **Anyone with the six letters of a round can watch it,** and pause or finish it. The page that plays shows how many are watching, not who they are.
- **Nobody from outside has audited Purna.**

Purna is a practice tool, not a medical device.
