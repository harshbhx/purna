---
menu: Security
group: data
order: 2
description: How keys and links work, what deleting does, what we haven't solved yet, and how to tell us about a weakness.
reviewed: 2026-12-24
summary:
  - "There are no passwords: a long random key opens your page, and we keep only its fingerprint."
  - Links for therapists end by themselves, and you can stop them.
  - Found a weakness? Write to us before you tell anyone else.
related: [privacy, report, architecture]
keywords: password account login key link hash encryption https vulnerability hack breach disclosure safe rate limit audit
---
# Security

There are no accounts and no passwords here, so there are none to steal. A page opens with a long random key, a therapist's link ends by itself, and one button deletes everything. This page says how that works, and what we haven't solved yet.

## Your family's page has a key

When you save the first round, our server makes a key of 32 random bytes. Nobody could guess it: there are more possible keys than grains of sand on Earth, many times over.

- **You have the key.** It's kept in your browser, and it's part of the invite you send to the family.
- **We don't.** We keep a one-way fingerprint of it (a SHA-256 hash). It lets us recognise the key when it's shown to us. It can't be turned back into the key, so even a copy of our database wouldn't open a single page.
- **It stays out of our logs.** In a link, the key comes after a `#`, and browsers don't send that part to any server. If you send it by WhatsApp or email, that service gets it too.

That has a price: if everybody in the family loses the invite, we can't make a new one. Send it to yourself, or to one more person you trust.

An invite can stay in the history of the browser that opened it, also after you sign out. On a device that isn't yours, open it in a private window, or [clear the history](carers.md#your-familys-page) before you leave it.

## A page can stay on one device

With **Only on this device** switched on, there's no key and no link, because there's nothing at our end to open. The page is kept in that browser, as ordinary website data. It isn't encrypted there, so whoever can use the device can open it. A lock on the screen is what protects it.

## A therapist's link is a smaller key

It opens one page, to read, to write notes, and to set the rounds to come and how much to practise. It works for a week, a month or three months, whichever you choose, and stops at once if you stop it. What it had set for every round goes with it. It can't open your invite, delete your rounds, or see any other family.

Only you can give a link more time, or let one that ran out work again. One that you stopped never works again.

When it's opened, the key moves out of the address bar and onto the therapist's own list, which only that browser keeps. The browser's history can still keep the link itself. So on a computer that other people use, open it in a private window, and press **Forget everyone on this device** before leaving it. Either way, the link stops on the day you chose.

## Watching along has six letters

They open the rounds you're playing now, and no page. There are 148 million of them, and one address gets ten tries a minute, so guessing from one computer would take years. They stop when you close the page, two minutes after it crashed or lost the internet, and after two hours at the latest.

Only your own page can say what happens on the table: it has a key of 32 random bytes for that, and we keep only its fingerprint. Whoever watches can press **Pause**, and from the pause **Carry on** or **Finish**. A check can only be finished by the person who plays it. Nothing else they send is passed on.

## What we do on our side

- Everything travels encrypted (HTTPS), and browsers are told never to use anything else.
- The site runs only its own code. Nothing is loaded from other companies: no ads, no analytics, no fonts, no buttons. A strict content security policy makes the browser enforce it.
- Every round is checked field by field before it's stored, and it can't be larger than 64 KB.
- Whatever people type is shown as text and never as code.
- The code on the glasses has six letters and numbers. It lasts 72 hours and works once. After 300 wrong ones in ten minutes, wherever they come from, every typed code has to wait for an hour, except one that's less than ten minutes old. After that, somebody who keeps guessing for all 72 hours has 1 chance in 41,000.
- Trying codes or letters, sending rounds and writing notes are limited per minute, so nobody can flood their way in.
- The camera, the microphone and the location are switched off for the whole site. The one exception is the camera on /play, after you switch it on.
- Every change is tested automatically before it goes live, and the live site is checked once a day.

## What deleting does

**Delete everything** removes the rounds, the notes, what you noticed, the links and the name from our database in one step. From then on the key opens nothing. Rounds from glasses that were never linked to a family are deleted after 30 days.

## What we haven't solved yet

We'd rather you heard this from us.

- **Anyone with the invite can open the page.** There's no second check. If an invite reaches the wrong person, download what you want to keep, press **Delete everything**, and start a new page.
- **Glasses are known by a number alone.** They have no key, only a random number of 32 characters. Whoever got hold of it could add rounds to the page they're linked to, and see or use up the round the therapist chose, but never a name or a result. We'll give each pair a key of its own before the glasses are used in a clinic.
- **Anyone with the six letters can watch.** There's no second check, and the page that plays shows how many are watching, not who. Give them only to people you'd let into the room, and press **Stop sharing** when a number is there that you didn't expect.
- **Nobody from outside has audited Purna,** and it has no security certificate. The code is open, so anyone can look: [github.com/harshbhx/purna](https://github.com/harshbhx/purna).

## If you find a weakness

Write to [harshbhx@gmail.com](mailto:harshbhx@gmail.com?subject=Security) with "Security" in the subject, and please don't post it publicly until it's fixed. Tell us how to repeat it. You'll have an answer within three days.

If you look in good faith, use only pages you made yourself, and leave other people's data alone, we'll thank you, and we won't take any action against you. There's no money to offer. We'll gladly put your name next to the fix.

## If something happens

If somebody gets at data they shouldn't have, we'll tell the people affected as soon as we can, and the authorities where the law asks for it: what happened, what it might mean, what we're doing about it and what you can do. We don't know your address, so it would stand at the top of every family's page, every therapist's page and this site.

Until we know more, we can shut the door: nothing is read, saved or watched along any more, and the rounds you save wait on your device until it's open again. [The whole plan for such a day](https://github.com/harshbhx/purna/blob/main/docs/18-IF-SOMETHING-GOES-WRONG.md) is public.
