# Security

If you find a way to read, change or guess somebody else's rounds, notes or links, please write to **harshbhx@gmail.com** with "Security" in the subject, and don't open a public issue until it's fixed. You'll have an answer within three days.

If you look in good faith, use only pages you made yourself, and leave other people's data alone, we'll thank you, and we won't take any action against you. There's no money to offer. We'll gladly put your name next to the fix.

The same page in plain words, for families and therapists: [purna.byharsh.cv/docs/security](https://purna.byharsh.cv/docs/security). What's kept and for how long: [purna.byharsh.cv/docs/privacy](https://purna.byharsh.cv/docs/privacy).

## What's in place

| | |
|---|---|
| **Keys** | Family keys and therapists' links are 32 random bytes. Only their SHA-256 hashes are stored, and in a link they come after a `#`, which browsers don't send |
| **Therapists' links** | Stop after 7 days, or when the family stops them. Read the rounds, write notes, choose the next round, and nothing else |
| **Scripts** | A content security policy with `script-src 'self'`: no inline scripts, nothing from other sites. React draws everything people type as text |
| **What comes in** | Every round is checked field by field and can't be larger than 64 KB (`family/src/lib/validate.ts`) |
| **How often** | Pairing, saving, the glasses' question about the next round, notes and plans are limited per minute (`family/src/lib/limits.ts`) |
| **The glasses** | Their question about the next round needs the 128-bit device ID, and gets back a level, a side and a hint delay, never a name or a result |
| **A round in the browser** | Stays in the tab until somebody presses Save, or lets someone watch along |
| **Watching along** | Six letters from 23 open one sitting for two hours at most, with ten tries a minute from one address. Only the page that plays can send, with a key of 32 random bytes. The room (`family/src/room.ts`) checks every message, passes it on from memory and writes none of it down |
| **Clean-up** | Rounds from glasses that were never linked go after 30 days, ended therapists' links 30 days after they end (`family/src/cleanup.ts`). Delete everything removes the rest at once |

## What isn't solved yet

- **The code on the glasses is short:** four characters from 31, for 72 hours. Pairing allows 10 tries a minute from one address, but Cloudflare counts per location, so many addresses together could still guess one. Longer codes, or one limit for everybody, have to come before a clinic uses the glasses.
- **Anyone with a family's invite can open the page.** There's no second check. The way out is Delete everything and a new page. An invite also stays in the history of the browser that opened it, and we say so where somebody signs out. A link that works once would end that.
- **Anyone with the six letters of a round can watch it,** and pause or finish it. The page that plays shows how many are watching, not who they are.
- **Nobody from outside has audited Purna.**

Purna is a practice tool, not a medical device.
