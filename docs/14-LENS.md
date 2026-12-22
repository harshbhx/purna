# The Lens for Snap SPECS

Purna began as a Lens for Snap's see-through glasses, and this repository is still its Lens Studio project: open [`purna.esproj`](../purna.esproj) and it runs. Everything has been checked in the **Lens Studio Preview** and nothing yet on real glasses, so the logic is proven and the feel isn't.

<div align="center">
<img src="img/readme/lens.gif" width="92%" alt="The Purna Lens in the Lens Studio Preview, recorded on 6 December 2026, as two labelled panes. Through the glasses: a hand pinches a whole lamp alight, the head turns left past a window to find the rest, and a thread of light replays the search. Across the table: a stand-in avatar wearing the glasses turns its head and pinches; nobody else sees the lamps.">
<br>
<sub>Left: what the person sees through the glasses. Right: the same moment from across the table, where nobody else sees the lamps. Recorded in the Preview's simulated room; the captions are part of the recording.</sub>
</div>

## Why glasses

Paper and tablets only know where you tapped. Glasses share your view, draw in your own room and leave your hands free, so Purna can measure **where you looked**, not just what you found. And because they only draw in a window in front of you, finding the left takes a real **turn of the head**, which is exactly what neglect makes hard.

## How to read the glasses' view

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

## One session, step by step

0. **A start card, then a short practice.** A card above the table says who Purna is for and what to do, with one big Start button. Then a whole lamp and a broken lamp sit side by side, labelled "Whole: light it" and "Broken: leave it"; pinch the whole one and the round begins. The labels exist only in the practice.
1. **Light the whole diyas, leave the broken ones.** A pinch from a hand resting in the lap; nobody has to reach across the body.
2. **A bell from the left, only after a stall.** Stuck for 6 s with diyas still dark on the left, a bell rings from the left edge and a beam pulses there. Nothing ever points at a diya.
3. **Your search, replayed.** A thread of light retraces the order you lit them, then warm light fills the table where your head pointed. The side you never looked at stays dark.
4. **How did that feel?** One tap: Fine, Tired or Dizzy. Then four plain tiles, and one pinch sends the session home.

<table>
<tr>
<td width="50%"><img src="img/lens/start-card.jpg" alt="The start card in the Lens Studio Preview, floating above the far edge of the table: Purna, for practice after a stroke with someone beside you, light every whole lamp and leave the broken ones, and a Start button."><br><sub><b>The start card</b>, above the table, never over the lamps.</sub></td>
<td width="50%"><img src="img/lens/practice.jpg" alt="The practice in the Lens Studio Preview: one whole lamp and one broken lamp side by side, labelled Whole: light it and Broken: leave it."><br><sub><b>The practice:</b> one whole lamp, one broken, labelled once.</sub></td>
</tr>
</table>

## Open it in Lens Studio

**One step:** [purna.byharsh.cv/install](https://purna.byharsh.cv/install) finds your computer, lists what will be downloaded before anything happens, and gives you one line to paste.

| | Paste this |
|---|---|
| **macOS** (Terminal) | `curl -fsSL https://purna.byharsh.cv/install.sh \| bash` |
| **Windows** (PowerShell) | `irm https://purna.byharsh.cv/install.ps1 \| iex` |

It puts the project in a `Purna` folder in your home folder, finds Lens Studio (or opens its [download page](https://ar.snap.com/download)) and opens Purna in it. No admin rights, and nothing changes outside that folder. The scripts are short enough to read first: [`setup.sh`](../setup.sh), [`setup.ps1`](../setup.ps1). The same page has a [zip](https://github.com/harshbhx/purna/releases/download/lens/Purna-Lens.zip), rebuilt from `main` whenever the Lens changes.

**By hand:**

1. Install **Lens Studio 5.25** or newer. The project was saved with 5.25.0; an older version asks to upgrade it.
2. Clone this repo and open [`purna.esproj`](../purna.esproj).
3. Press **Preview**. A whole session plays by itself (`DemoDirector`, with **autoRun** on): the right half first, a pause, the bell and the beam from the left, the head turn, the left half, the replay and the report. This is what the film records.
4. **To play it yourself,** select `DemoDirector` in the Scene Hierarchy and untick **autoRun**. On the `Purna` object, `PurnaController` holds the settings a therapist's plan would set: **preset** (easy, standard or hard), **side** (L or R), **cueMode**, **bellVolume**, **feedback** and **neglect** (feel-neglect strength). Press Preview again and the round starts by itself. In Interactive Preview, **right-drag turns your head** and **a click is a pinch**. Light the diyas on the right, wait for the bell and the beam from the left (6 s at first, then your own pace), turn, and light the rest.
5. Watch the thread replay your search, answer *How did that feel?*, and read the report.

## What the Preview stands in for

- **Your hands.** The Preview has no hands to track, so `DemoHand` draws a stylised right hand that rests near the lap and pinches with a ray from the index finger, the way SPECS does.
- **Your head.** The engine reads head direction from the camera every frame; tests and the demo set it with `yawOverrideDeg`, so the preview camera can sit anywhere.
- **The whole session, hands-free.** `DemoDirector` performs a believable round on the Lens's own clock: the right half first, a pause, the bell and the beam, the head turn, the left half, the replay and the report. It is what the film records; untick its **autoRun** to play yourself.
- **The family's view.** `DemoBitmoji` is a stock Bitmoji wearing the glasses, so the same moment can be filmed from across the table.

## Scene map

```
Assets/
├── Scene.scene              the table, the diyas, the beam, the replay and the report card
├── Scripts/
│   ├── PurnaController.ts   the one bridge: calls engine.start / tick / pinch and draws what comes back
│   ├── DiyaView.ts          one clay diya, whole or chipped; DiyaMesh.ts builds it as real geometry
│   ├── BeamView.ts          the amber beam on the neglected side's edge: it points to a side, never a diya
│   ├── ReplayView.ts        the thread of your search, then the attention map on the table
│   ├── ReportCard.ts        How did that feel?, four plain tiles, Replay / Send to family / Done
│   ├── FamilySender.ts      sends the session to Purna Family; on failure it is kept in the Logger
│   ├── Demo*.ts             the Preview's hand, the scripted session and the family's view (above)
│   ├── Debug/PurnaSelfTest.ts   the done criteria as PASS / FAIL lines in the Logger
│   └── Core/                the tested engine: layout, hints, metrics, report (no Lens globals)
└── Audio/                   bell, light, replay, tick and UI sounds
```

The same `Core` runs in Node for the tests and in the browser at [/play](https://purna.byharsh.cv/play), so what you try online is the Lens's own logic.

## What's next on the glasses

- A test on real SPECS: the sound's direction, comfort, and how steady the lamps stay on the table.
- A panel that loads the round the therapist chose.
- Line halving, look to light, large and clear, pause and the sound check, which the engine and the browser already have.
- Cups and apples, and a board across the room at 2 m.

How the Lens was redrawn after the first people saw it: [`02-DESIGN.md` §10](02-DESIGN.md#10-changes-after-the-live-review-5-dec) and [`12-LENS-REDESIGN.md`](12-LENS-REDESIGN.md).
