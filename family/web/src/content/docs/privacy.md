# Privacy

Purna handles results from a health-related practice, so we collect as little as we can, keep it only as long as it's useful, and give you control. This page applies wherever you live.

**Who runs Purna:** Harsh Bhanushali. Contact: [harshbhx@gmail.com](mailto:harshbhx@gmail.com).

## The short version

- A round stays in your browser. Nothing is sent to us until you press **Save**.
- Purna never uses the microphone or your location. It uses the camera only if you switch on **Turn with your head**, and then the picture never leaves your device. The glasses send none of these either, and nothing at all unless **Share with family** is on.
- We **don't sell** data, show ads, use analytics trackers, or use your data to train AI models.
- You can **delete everything** yourself, at any time, from your family's page.

## What we store

| Data | Where it comes from | Why |
|---|---|---|
| The results of a round: where the lamps were, which were lit and when, hints, how far and where the person turned to look, how it felt, a one-line summary and the settings used | A round in the browser, when you press **Save**; or the glasses, when sharing is on | To show the family and the therapist how practice is going |
| A random device ID (32 characters) | The glasses | To link sessions from the same glasses |
| A display name, such as "Papa" | Typed by the family when pairing, or by you when you press Save after a round in the browser | To label the family's page. It doesn't need to be a real name |
| What the family noticed on a day, such as food left on one side of the plate: which of six things, or none | Tapped by the family on their page | So the therapist sees daily life next to the rounds |
| Notes from the therapist | Written on the doctor link | To pass advice to the family |
| The next round, if the therapist chooses one: its level, side and hints | Chosen on the doctor link | So Purna can offer it. It is deleted once a round has been played with it and saved |
| Family keys and doctor-link tokens | Created by the server | To let you in. Stored only as one-way SHA-256 hashes, so even a copy of the database can't open a dashboard |
| An email address, a device and a language, if you ask us to tell you when Purna is ready for a headset | Typed by you on the Devices page | To send you that one email. We don't ask who it's for or why, and it isn't linked to any session |

We **don't** collect phone numbers, dates of birth, medical records, photos, or anything from the camera or microphone of any device.

## On your device

The site uses no cookies. Your browser keeps the family link, your language, your light or dark choice, the settings for a round, and a few things from the family's page (therapist links made on this device, what you noticed until it has been sent, and the steps and questions you ticked) in local storage, and a therapist's link token in session storage (cleared when the tab closes). **A round in the browser** (/play) runs on your device: what you play is kept for that tab only and nothing is sent to us, unless you press **Save**. Then that one round goes to your family's page, with the name you typed if the page is new. If this device already has a family page, /play also asks us for it, to see the name, the level reached and any round the therapist chose. **Sign out on this device** removes the family link, and everything kept with it, from that device.

## The camera

**Turn with your head**, on /play, is off until you switch it on, and your browser asks you first. Then your device works out from each picture which way a face is turned and how far it has moved, and forgets the picture at once. Nobody sees it. Nothing is recorded, saved or sent, and it can't tell who you are. The camera goes off when the round ends, when you switch it off, and when you leave the page. A round you save says that the head turned the view, and nothing more about it.

## Where it's kept

Purna Family runs on Cloudflare (Workers and the D1 database), which acts as our hosting provider. Requests are handled on Cloudflare's global network, so data may be processed in countries other than yours. Cloudflare keeps short-lived request logs for troubleshooting, and the caller's IP address is used briefly to limit how often someone can try a code or join the email list; we don't store IP addresses with your data.

## How long we keep it

| Data | Kept for |
|---|---|
| Sessions from glasses that are never paired | 30 days, then deleted automatically |
| A paired family's sessions, notes and what they noticed | Until the family presses **Delete everything** |
| Doctor links | They stop working after 7 days or when stopped; their records are deleted 30 days after that |
| Pairing codes | 72 hours |
| An email address left on the Devices page | Until we've sent the one email you asked for, or two years, whichever comes first. **Undo** takes it off at once |

## Your choices and rights

- **See** your data: it's all on your family's page, and the Family tab there downloads everything as one file. The therapist view can download the rounds as CSV.
- **Correct** it: ask us, or delete and start again.
- **Delete** it: **Delete everything** removes every round, note, doctor link and everything you noticed, and unlinks any glasses, at once. It can't be undone.
- **Withdraw** consent: turn **Share with family** off on the glasses, stop any doctor link, or delete everything. To leave the email list, press **Undo** after joining, or write to us.
- **Ask us** anything, or ask for a copy of your data: write to [harshbhx@gmail.com](mailto:harshbhx@gmail.com). We'll reply within 30 days. We may need to confirm you hold the family link.
- **Complain** to the data-protection authority where you live (for example, a supervisory authority under the EU or UK GDPR, or India's Data Protection Board).

## Children

Purna is for adults. Spectacles are for people 18 and over, and Purna Family isn't meant for anyone under 18.

## Security

Sessions are checked field by field and limited in size; pairing, uploads and notes are rate-limited; the site allows scripts only from itself. If something does go wrong and your data is affected, we'll tell you as soon as we can, in plain words: what happened, what it might mean, and what we're doing. To report a security problem, see [Report a problem](#report).

## Changes

If this page changes in a way that matters, we'll say so on the site. Last reviewed: 22 December 2026.
