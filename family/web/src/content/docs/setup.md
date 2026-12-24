---
menu: Setting up the glasses
group: developers
order: 2
description: For people testing the version for Snap's glasses before it's published. What you need, how to send it over, and how to link it to a page.
reviewed: 2026-12-23
summary:
  - "It isn't published yet: to practise today, play in the browser."
  - To test it, send it to the glasses from Lens Studio.
  - Sharing is off until you turn it on. The first time, the glasses show a code.
related: [safety, architecture, trouble]
keywords: glasses specs spectacles snap lens studio install setup pairing code diya wifi send drafts
---
# Setting up the glasses

Most people don't need this page: Purna on Snap SPECS isn't published yet, so to practise today, [play in the browser](/play). It's for people testing the glasses version from its source.

The first version for glasses ran from start to finish in the Preview of Lens Studio, Snap's own tool. The new one is tested in code. It's waiting for its first run in the Preview, and then on real glasses. When it's published it will open from a link, with no computer. The [devices page](/devices) will say so, and can email you when it's ready.

## What you need

- **Snap SPECS or Spectacles**, charged, with the phone app they're paired to. They're for people 18 and over.
- A computer with **Lens Studio 5** and a Snapchat account.
- The project: download or clone [github.com/harshbhx/purna](https://github.com/harshbhx/purna). The repository is the Lens Studio project. The [install page](/install) has a smaller download.
- Wi-Fi for the glasses, if rounds should reach a family's page.

## Put it on the glasses

1. **Open the project** in Lens Studio and sign in.
2. **Connect the glasses:** the same Wi-Fi as the computer, or a USB cable.
3. **Send it:** open the **Preview Lens** menu and choose **Send to Connected Spectacles**.
4. **Find it** on the glasses under **Lens Explorer**, then **Drafts**. Drafts are private to your device.

Without glasses, press **Preview** in Lens Studio: right-drag looks around, and a click is a pinch.

## Run a round

1. Set up the room as in [Safety](safety.md#a-safe-place-to-practise): seated, a clear table, someone nearby, no flames.
2. Sit them facing the middle of the table, an arm's length from its near edge, and put the glasses on.
3. Press **Start**. They pick the whole ones with a pinch, from a hand resting in the lap, and leave the broken ones.
4. If they stay on one side, a bell rings and light comes from the other. **Don't point.** The searching is the practice.
5. At the end their search plays back, and the results appear in plain words.

The level, the side and the hints are set in Lens Studio for now. The other settings you'll find in the browser come to the glasses later.

## Link the glasses to your family's page

1. In Lens Studio, where the level and the side are set, switch **share** on. **Send to family** is there at the end of a round then.
2. At the end, press **Send to family**. The first time, the glasses show a code like `7K3 P9W`. It works for 72 hours.
3. On any phone or computer, open [purna.byharsh.cv/family](/family), and type the code and what you call the person.
4. From then on those glasses are linked: each time you press **Send to family**, that round goes straight to the page. Nothing is sent until you do.

## If something goes wrong

| Problem | Try this |
|---|---|
| The glasses don't appear in Lens Studio | The same Wi-Fi on both, or a USB cable. Close any other Lens Studio, then restart it and the glasses |
| "Couldn't send. Saved to the Logger." | The glasses had no internet. In Lens Studio's Logger, copy the line that starts with `PURNA_SESSION`, then use **Add a round by hand** on the family's page |
| The code isn't accepted | Codes last 72 hours and work once. Send another round for a new one |
| "Already paired" | These glasses belong to a family's page already. Ask them for the invite |
| Discomfort of any kind | Stop. See [Safety](safety.md) |

## Sources

- Snap: [publishing a Lens](https://developers.snap.com/spectacles/get-started/start-building/publishing-lens), [testing it on Spectacles](https://developers.snap.com/spectacles/get-started/start-buiding/test-lens-on-spectacles), and [connecting Lens Studio](https://developers.snap.com/spectacles/get-started/start-building/connecting-lens-studio-to-spectacles).
