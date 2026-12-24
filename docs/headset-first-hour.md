# The first hour with a real headset

For whoever has one in their hands, maybe only once. Purna's headset version has been played on simulated devices only. This is what a simulator can't show, in the order that matters: if the hour ends early, the most useful part is done. Write down what you see, even when it's right.

**Setting it up** is on the site: [Setting up a headset](../family/web/src/content/docs/headsets.md). No one with neglect should wear it during this hour.

## Before you put it on

1. Update the headset and its browser. Write down both version numbers.
2. Sit at a table with the lights on. Turn the sound to half.
3. Have a second person with a phone: they can film the report, and time things.

## Five minutes, on any headset

Open `purna.byharsh.cv/xr?test` in the headset's own browser and press **Start the test**.

| Look at | It's right when | If it isn't, it means |
|---|---|---|
| The page before Start | It says "Test this headset." with one yellow button | No button: this browser can't open a headset. Try its other browser, then write down its name and version |
| The questions it asks | It asks once or twice, and the words make sense to you | Write down each question, word for word. We don't know them for any headset |
| The time from Start to the first words | Under 5 seconds | Dark for 6 seconds and then a picture: the browser offers layers and can't use them, and Purna went back to the older way. The report says "only without layers". Dark for good: that didn't help either, so send the browser's name and version |
| Your room, then the words | The words stand still in the room, a metre away, and never come along when you turn your head | Words that follow your head, or a second set of buttons floating somewhere: the page itself is being shown in the room (`heldInHand` in `lib/xr-support.ts`) |
| The colours | White words, a warm yellow button, dark violet behind it, as on the page | Pale and grey: colours are turned to the screen's twice. Too dark: once too few. It has happened on Vision Pro [1] |
| The outline on the table | It's dim while you read, and bright on the wood when you look at the middle of the table | It floats: this headset can't find the table. Look a little further down or up until it lies there, then press |
| A press while you still read the words | Nothing is set, and it says "Look down at your table first." | The table hangs in the air: say how far you looked down (`placing.ts`) |
| The three lamps | They stand on the table when you lean left and right | They slide: the height is wrong by a few centimetres. Measure by how much with a finger |
| A press | The first press works | Count the presses that did nothing, and say what your hand was doing |
| The bell | From the side it says | Both times the same side, or from the front: see "sound" below |

Then press **Send us the report**, and photograph it as well.

## Twenty minutes more, on any headset

Press **Play a round**. In this order:

1. **Sit down after Start.** Choose the virtual room in Settings, press Start standing, then sit. The table should come down to you within two seconds. During a round it must never move.
2. **Open it for somebody else.** With the virtual room, press Start, then put the headset on a person who faces another way. After three seconds at most the table and the words should stand in front of them. Then let them lean far back: the words should come to where they look, say that the table is lower down, and stay still there.
3. **Hands in the lap.** During a round, rest both hands for ten seconds. No ray, no ring on any lamp. Then light a lamp with the hand still low.
4. **The menu.** Open the headset's own menu in the middle of a round and close it. It should say "Paused", and the bell must still ring after **Go on**. No sound after that: the headset took the sound away and didn't give it back.
5. **Off the head.** Take it off for a minute in a round and put it on again. "Paused", with the same lamps lit.
6. **Bring it back in front of you** with the headset's own button, once in a round and once in a pause. On your own table the lamps stay on it, and Finish stays beside them.
7. **The fullest table.** Settings, level Dense. Light every whole lamp, then turn your head quickly from end to end. Edges that tear or trail mean it isn't keeping up. The test can't show this: it has three lamps, this has forty.
8. **Five rounds without taking it off.** Words must stay clean and whole. Is the headset hot? Is the fifth round as smooth as the first?
9. **By a window**, if there is one: can a whole lamp still be told from a broken one?
10. **Open and close it five times** without loading the page anew. Does it still open? On a Quest some pages stopped after a few times.
11. **How do you feel?** Say it before anyone asks, and again ten minutes after.

## By device

| Device | Look at this first | Why |
|---|---|---|
| **Quest 3, 3S** | Does the outline find the table without the room being set up? | Its browser finds surfaces by depth since version 40.4 [2] |
| | Pinch with the left palm toward your face, once | It leaves the session [3]. Someone who rests a hand palm up could do it by accident: how easily? |
| | Where does the ray from a low hand go? | Meta's ray is made for a panel in front of you [3], and our lamps are below it |
| **Quest 2, Pro** | Set the room up with the table in it, then without | Without it there's nothing to find [4], and the outline goes where you look |
| | The fullest table | It has the weakest chip of all of these |
| **Vision Pro** | It asks once, and you see your own hands | We don't ask to follow them: Safari would hide them, and every press comes from the eyes and a pinch [5] |
| | Look at a lamp, pinch, and move the hand a little before you let go | After the pinch the ray follows the hand [6]. The lamp you looked at is the one that must light |
| | Two lamps close together, ten times | How often does the wrong one light? |
| **Galaxy XR**, other Android XR | What it asks, one question at a time, and what happens after one "no" | Everything there needs the room and tracking permission [7] |
| | Photograph the report | Nobody has told us how its browser names itself, or whether it takes layers |
| **Pico 4 Ultra** | Lay the outline on the table by looking up and down | Its browser has no way to say where a table is |
| | A round to the end | The older way of drawing once broke its browser [8], so it gets layers |
| **SPECS, Spectacles** | The first three seconds | A notice covers them [9]. Is anything said or shown that's missed? |
| | A lamp at the edge of the view | It should fade as a whole, and never look cut off |
| | The button on your palm | It pauses the page [9]. Does the round wait? |
| **Magic Leap 2** | The lamps on a pale table, with the lenses clear and then dimmed | Its lenses can only add light |
| **A PC headset** | Is there a picture at all? | In autumn 2026 Chrome on Windows showed nothing to pages that draw in layers [10]. We draw the older way there |
| **Steam Frame** | The same, and then whether it offers your own room | No one has written down either |
| **An Android phone** | Do the lamps appear over the camera's picture? | Chrome drew them and never showed them [11]. We draw the older way there too |
| | Tap a lamp near the edge of the screen, then a button | A tap on a button must not light the lamp behind it |
| **A phone in a viewer** | Hold still on Start | Its button may not work with the phone in it |

## What to do with what you find

| What you saw | Where it's decided |
|---|---|
| Nothing to see, or only the room | `components/purna/xr/opening.ts`, `takesLayers` in `lib/xr-support.ts` |
| Words or buttons in the wrong place | `shelfFrame` in `lib/xr-math.ts`, `components/purna/xr/layout.ts` |
| Table at the wrong height or too near | `placeOnSurface` and `placeByLook` in `lib/xr-math.ts` |
| The wrong lamp lights | `Assets/Scripts/Core/Aim.ts`, `components/purna/xr/pointing.ts` |
| Stutter | `lib/xr-pace.ts`, then the shaders |
| Sound from the wrong side | `components/purna/xr/sound.ts`. On Vision Pro the system may place the browser's sound in the room by itself: nobody has written down what it does during a session, so listen for it |

Write what you found into [the testing page](06-TESTING.md), with the date, the headset, both version numbers, and "seen on a real one". Until then every page keeps saying *simulated*.

## Where this comes from

Opened and read on 23 December 2026. Where it says a developer, it's one person's report on their own device, and not the maker's word.

1. [Washed out colours in WebXR on Vision Pro](https://developer.apple.com/forums/thread/747588), a developer on Apple's forum, visionOS 1.0.3. Nobody says there whether it's fixed.
2. [WebXR browser support in 2026](https://turbl.dev/blog/webxr-browser-support), turbl.dev.
3. [WebXR hands](https://developers.meta.com/vr/documentation/web/webxr-hands/), Meta.
4. [Mixed reality in the browser](https://developers.meta.com/horizon/documentation/web/webxr-mixed-reality/), Meta.
5. [Build immersive web experiences with WebXR](https://developer.apple.com/videos/play/wwdc2024/10066/), Apple, 2024.
6. [Natural input for WebXR in Apple Vision Pro](https://webkit.org/blog/15162/introducing-natural-input-for-webxr-in-apple-vision-pro/), WebKit.
7. [Develop for the web on Android XR](https://developer.android.com/develop/xr/web), Google.
8. [r172 breaks VR on Pico 4](https://github.com/mrdoob/three.js/issues/30263), three.js.
9. [WebXR on Spectacles](https://developers.snap.com/spectacles/about-spectacles-features/webxr), Snap.
10. [three.js examples fail on some hardware](https://github.com/mrdoob/three.js/issues/35314), and a developer's measurement on SteamVR with Chrome 157: [no pictures through a layer, 90 a second without](https://github.com/Strehk/becoming-many/pull/134).
11. A developer's log from Chrome 156 on an Android phone: [drawn, and never shown](https://github.com/Pias-Phacharakorn/BIMBOY-Platform/pull/62).
