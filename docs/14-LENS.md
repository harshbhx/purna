# The Lens for Snap SPECS

Purna began as a Lens for Snap's see-through glasses, and this repository is still its Lens Studio project ([`purna.esproj`](../purna.esproj)).

> **Where it stands.** The Lens was rebuilt on 23 December: the whole practice now happens inside the glasses, from finding the table to the flower at the end. That version has run in Node, through the whole loop, for every choice and both sides (`cd tools && npm test`). **It hasn't been seen in Lens Studio yet, and nobody has worn it.** [`laptop/LENS-CHECK.md`](laptop/LENS-CHECK.md) is the hour of work that finds out. The version before it was checked in the Lens Studio Preview.

<div align="center">
<img src="img/lens/loop.jpg" width="100%" alt="Six views through the glasses, on a wooden table in a living room. Purna's name over a flower opening on the table. What's on the table today, with a lamp, a daisy, a teacup, an apple and a biscuit. Leave the broken ones, find the whole ones, with one lamp of each. A round with three lamps lit. How did that feel, with Good, Tired and Dizzy. And the flower: six petals lit, two waiting, two of four on the left and four of four on the right.">
<br>
<sub>Drawn from the Lens's own code, not through the glasses: its scripts, meshes and colours, added as light to a 3D picture of a room.</sub>
</div>

## Why glasses

Paper and tablets only know where you tapped. Glasses share your view, draw in your own room and leave your hands free, so Purna can measure **where you looked**, not just what you found. And because they only draw in a window in front of you, finding the left takes a real **turn of the head**, which is exactly what neglect makes hard.

## One sitting, step by step

Nobody takes the glasses off to press a button on a web page. There's never more than one sentence, one line and three buttons, and nothing follows the head.

1. **Place.** "Where's your table?" A flower opens on it. A pinch anywhere, and it stays there. If it's in the wrong place, *Move the table* lies at its near corner.
2. **Choose.** "What's on the table today?" Clay lamps, daisies, teacups, apples or biscuits, standing on the table. Beside Start, the side they miss. If their therapist has chosen the round, it says so, and there's only Start. If they asked for a check, it says "Time for a check." and that no bell will ring; the rule is shown again, and the lamps stand on the next of the four fixed tables (`Core/Check.ts`; the glasses remember which was last).
3. **Learn,** the first time only. "Find the whole ones." "Leave the broken ones." Then two of them, twice as big, one of each. The button comes last.
4. **A round.** Only the table: no score, no clock, no arrows. A pinch from a hand resting in the lap is enough. Found, a lamp lights, a daisy turns marigold, a cup fills with tea, an apple turns gold, a biscuit is iced. A broken one ticks and dims for a moment. If somebody is stuck, a bell rings from the side they're missing and a soft light stands on that edge of the table. It points to the side, never to a thing. The words for each sound show for two and a half seconds.
5. **Where you looked.** A line of light joins what they found, in order. Then light fills the table where their head pointed.
6. **How did that feel?** Good, Tired or Dizzy. Dizzy: "Take them off and sit back. Rest first." and nothing to press.
7. **The flower.** What's left sinks into the table, and a daisy grows out of the middle of it and turns its face up: one petal for each whole thing that was there, in the direction it stood, opening in the order they were found. Marigold on the left, white on the right. The ones still waiting stay as a thin line. "2 of 4" and "4 of 4" lie beside it.
8. **Another round, or Done.** Done offers *Send to family*. Nothing leaves the glasses until it's pressed. After ten minutes, or when they said they're tired, Done comes first.

The first round is an easy one. After that it follows the last few, by the same rules as the website ([`Core/Next.ts`](../Assets/Scripts/Core/Next.ts)). If the glasses are put down in the middle, the round waits.

**No pinch? Look and hold.** After ten seconds without one, "Or look at it and hold still." Whoever places the table that way can do everything that way: a small flower fills, petal by petal, over what they look at, and what they look at lights up the way it does for a hand.

**A hand the glasses can't see.** In a round, ten seconds without a hand in sight bring "Lift your hand, so the glasses can see it.", and the round waits (`Core/Unseen.ts`; the kit's `HandInputData` says what's tracked). If none comes in eight more, a look takes its place until a hand has pinched something. Nobody is asked before the glasses have seen a hand once: in the Preview the mouse is all there is.

<div align="center">
<img src="img/lens/buttons.jpg" width="80%" alt="The four states of a button. At rest: a marigold slab, or a lilac line. Pointed at: a white line with light spilling past its edge. Pressed: smaller, and full of pale light. Disabled: a thin dim line and dim words.">
<br>
<sub>A button at rest, pointed at, pressed and disabled. Drawn from the Lens's own code, not through the glasses.</sub>
</div>

## Open it in Lens Studio

**One step:** [purna.byharsh.cv/install](https://purna.byharsh.cv/install) finds your computer, lists what will be downloaded before anything happens, and gives you one line to paste.

| | Paste this |
|---|---|
| **macOS** (Terminal) | `curl -fsSL https://purna.byharsh.cv/install.sh \| bash` |
| **Windows** (PowerShell) | `irm https://purna.byharsh.cv/install.ps1 \| iex` |

It puts the project in a `Purna` folder in your home folder, finds Lens Studio (or opens its [download page](https://ar.snap.com/download)) and opens Purna in it. No admin rights, and nothing changes outside that folder. The scripts are short enough to read first: [`setup.sh`](../setup.sh), [`setup.ps1`](../setup.ps1). The same page has a [zip](https://github.com/harshbhx/purna/releases/download/lens/Purna-Lens.zip).

**What you download is the first version,** the last one that has been opened in Lens Studio. The new one, described on this page, takes its place when somebody has gone through [the check](laptop/LENS-CHECK.md). Until then, see it by hand:

1. Install **Lens Studio 5.25** or newer. The project was saved with 5.25.0; an older version asks to upgrade it.
2. Clone this repo and open [`purna.esproj`](../purna.esproj). The first time, Lens Studio imports the new scripts; give it a minute.
3. Press **Preview** and use the SPECS device. **A click is a pinch, right-drag turns your head.** Look down at the table, click to place it, choose, Start.
4. `PurnaController`, on the `Purna` object, holds the rest: **showIntro** off goes straight into a round with **preset**, **side** and **theme**; **lookToLight** answers to a look instead of a pinch; **large**; **still** (nothing moves, only fades); **cueMode**, **bellVolume** and **feedback**; and **neglect**, which shows a family what somebody who misses one side sees.
5. **To watch it play by itself,** switch the object `Demo` on. `DemoDirector` plays a round (*session*) or the first screens (*intro*) with captions, for a film. Switch it off again before you save.
6. **To check it,** switch the object `Debug` on and read the Logger: `PurnaSelfTest` goes through everything and prints PASS or FAIL.

## What the Preview stands in for

- **Your hands.** The Preview has no hands to track, so the mouse is the hand. In the demo, `DemoHand` rests near the lap and pinches with a ray, the way SPECS does.
- **Your head.** The engine reads the head's direction from the camera every frame; tests and the demo set it with `yawOverrideDeg`, so the preview camera can sit anywhere.
- **Your table.** The glasses find it with their own depth sensing. Where they can't, the table stands 37 cm below the eyes.
- **The family's view.** `DemoBitmoji` is a stock Bitmoji wearing the glasses, so the same moment can be filmed from across the table.

## Scene map

```
Assets/
├── Scene.scene              the camera, Snap's Interaction Kit, one object for Purna (and Demo and Debug, switched off)
├── Base.png                 one white pixel: every colour is painted on the shapes themselves
├── Audio/                   bell, light, tick and button sounds, made in code
└── Scripts/
    ├── PurnaController.ts   the loop, and the one bridge to the engine: it tells it the time, the head and each pinch
    ├── Kit.ts               words, buttons with their four states, the shelf they stand on, look and hold
    ├── Brand.ts  Things.ts  colours, sizes in degrees and pace; everything the glasses say
    ├── Place.ts             finding the table, and the flower that marks it
    ├── Chooser.ts           what's on the table today
    ├── ThingView.ts         one thing on the table: whole, broken, found
    ├── BeamView.ts  ReplayView.ts  FlowerView.ts   the hint's light, the search drawn back, the flower
    ├── Shapes.ts  Letters.ts       every shape and word as triangles, in plain numbers (tested without Lens Studio)
    ├── Meshes.ts            the one table of what stands for each thing: the Blender model, or the shape made in code; and everything that moves or fades
    ├── Data/                the Blender models and the brand's two typefaces, packed (made by tools/scripts)
    ├── Keep.ts  FamilySender.ts  Site.ts   what the glasses remember, sending a round, the site's address (one place)
    ├── Demo*.ts             the film's hand, person and captions
    ├── Debug/PurnaSelfTest.ts      the checks, inside the Lens
    └── Core/                the tested engine: layout, hints, metrics, report, the flower, look and hold (no Lens globals)
```

The same `Core` runs in Node for the tests and in the browser at [/play](https://purna.byharsh.cv/play), so what you try online is the Lens's own logic.

**Nothing has to be imported by hand.** The things on the table are modelled in Blender and packed into `Data/Models.ts` as numbers, about 1,500 triangles each; a thing without a model uses the shape made in code. The words are drawn as triangles from Gabarito and Atkinson Hyperlegible Next (both SIL Open Font License 1.1), so they look right on the first run.

**What the glasses keep,** on the glasses only: the last choice, the side, whether the rule has been shown, the last twelve rounds' numbers and when they were, and a random id. No name, and nothing about the person. No camera, no microphone, no location.

## What's next on the glasses

- The hour in Lens Studio ([`laptop/LENS-CHECK.md`](laptop/LENS-CHECK.md)), then a test on real SPECS: reading the words, the sound's direction, comfort, and how steady the table stays.
- Line halving, the sound check and the drifting warm-up, which the engine and the browser already have.
- A board across the room at 2 m.

How it's designed: [`02-DESIGN.md`](02-DESIGN.md), sections 1 to 8. How it got here: [`12-LENS-REDESIGN.md`](12-LENS-REDESIGN.md).

## The version before this one

The Lens that was handed in to Learn AR with SPECS in December 2026, as it looked in the Lens Studio Preview. It's still there: `git worktree add ../purna-hackathon v3.0-hackathon`, then open its `purna.esproj`.

<details>
<summary><b>The recording, and how to read it</b></summary>

<div align="center">
<img src="img/readme/lens.gif" width="92%" alt="The Purna Lens in the Lens Studio Preview, recorded on 6 December 2026, as two labelled panes. Through the glasses: a hand pinches a whole lamp alight, the head turns left past a window to find the rest, and a thread of light replays the search. Across the table: a stand-in avatar wearing the glasses turns its head and pinches; nobody else sees the lamps.">
<br>
<sub>Left: what the person sees through the glasses. Right: the same moment from across the table, where nobody else sees the lamps. Recorded in the Preview's simulated room; the captions are part of the recording.</sub>
</div>

<table>
<tr>
<td width="50%"><img src="img/explain/1-what-is-what.jpg" alt="A still from the real Lens with circles: a lit lamp labelled Whole, so it's lit; a lamp labelled Broken: leave it, with a magnifier showing the missing piece of its rim; and the person's own hand, which pinches to light a lamp."><br><sub><b>What is what.</b> A whole lamp is lit with a pinch; a broken one (a piece of its rim missing) is left dark; the hand is the person's own.</sub></td>
<td width="50%"><img src="img/explain/2-hard-and-easy.jpg" alt="Hard on purpose: whole and broken lamps in the same clay colour, and a diagram of the glasses' narrow window over a wide table, sliding left as the head turns. Easy on purpose: no words to read, and a bell and a light that point to a side, never to the answer."><br><sub><b>Hard on purpose:</b> one colour for whole and broken, and the glasses' narrow window, so the left takes a real head turn. <b>Easy on purpose:</b> no words to read, and a bell that points to a side, never to a lamp.</sub></td>
</tr>
<tr>
<td><img src="img/explain/3-the-light.jpg" alt="The glasses' view after a pause: a tall soft light circled at the left edge of the table, labelled The light: look this way, and a bell ringing from the left."><br><sub><b>Stuck?</b> After a pause, a bell from the left and a soft light at the table's left edge. It says "look this way", never which lamp.</sub></td>
<td><img src="img/explain/4-across-the-table.jpg" alt="Split view. Left: what the person sees through the glasses. Right: from across the table, a stand-in avatar wearing the glasses, its head circled, and the lamps on the table in front of it circled."><br><sub><b>From across the table.</b> The avatar stands in for the person; the lamps in front of its body are the ones on the table, between us and them. Watch the head turn to their left.</sub></td>
</tr>
</table>

The full guide, with why some of it is hard on purpose: [`devpost/EXPLAIN.md`](../devpost/EXPLAIN.md).

</details>
