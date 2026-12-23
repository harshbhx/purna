# The first run on the laptop

The Lens for Snap SPECS was rebuilt on 23 December without Lens Studio. Its scripts have run in Node, through the whole loop, for every choice and both sides, and its pictures were drawn from its own numbers. **Nobody has seen it in Lens Studio yet, and nobody has worn it.** This page is how to find out. It takes one hour at most, and the first 25 minutes answer the big question: does it open, and does the loop work?

| | What | Minutes |
|---|---|---|
| 1 | Get the code | 3 |
| 2 | Open it | 7 |
| 3 | Go through the loop with the mouse | 15 |
| 4 | One round of each of the five things | 10 |
| 5 | The Lens's own test, and how fast it runs | 7 |
| 6 | Pictures from the Preview | 10 |
| 7 | Its name, and commit | 5 |

If time runs out, stop after 5 and do 7. The pictures can wait.

Paste everything in the box to the agent on the laptop.

```text
You're checking Purna's Lens for Snap SPECS in Lens Studio. You haven't seen this project before. Work in order, one step at a time.
Keep notes: what you did, what you saw, what the Logger said word for word. If you couldn't look at something, write "not seen".
Don't guess, and don't call anything done that you only read about.

1. GET THE CODE
   a. Close Lens Studio if it's open.
   b. Find the repo: its remote is github.com/harshbhx/purna. It's usually ~/Purna.
   c. git status            It has to say "nothing to commit". If it doesn't, stop and show Harsh the list.
   d. git switch main && git pull          (or the branch Harsh names)
   e. git log -1 --oneline  Write this down.
   f. Read AGENTS.md, then docs/14-LENS.md.

2. OPEN IT
   a. Lens Studio 5.25 or newer: File, Open, purna.esproj. Wait until it has stopped importing (a minute or two; Data/Models.ts is big).
      If it asks to upgrade the project, say yes.
   b. Lens Studio now writes a .meta file beside each new script. There should be 18 new ones and no others:
        Assets/Scripts/       Brand Chooser FlowerView Keep Kit Letters Meshes Models Place Shapes Site ThingView Things
        Assets/Scripts/Core/  Check Flower Look
        Assets/Scripts/Data/  Letters Models                                                    (each ends in .ts.meta)
      Check with: git status --short. Keep them; step 7 commits them. Without them Lens Studio gives the scripts new names each time.
   c. Open the Logger. No red lines. If a script doesn't compile, copy the message, fix only that line, and correct our own guess at Lens
      Studio's types to match (tools/lens/globals.d.ts or tools/lens/kits.d.ts). Then: cd tools && npm install && npm run typecheck
   d. In the Scene Hierarchy choose Purna, and look at PurnaController in the Inspector. These have to be filled in:
        Camera, Table, Light Sound, Tick Sound, Bell Sound, Ui Sound, Diya Material
      If Ui Sound is empty, drag Assets/Audio/ui.wav onto it. Auto Start and Show Intro are ticked. Fast Hints, Look To Light, Still,
      Large and Use Yaw Override aren't. Neglect is 0.
   e. In the Scene Hierarchy the objects Demo and Debug are switched off. Leave them off.
   f. In the Asset Browser choose Base (Base.png). It's one white pixel. If it shows grey, right-click it and reimport it: grey draws
      everything at half its brightness.
   Don't save the project yet.

3. THE LOOP, WITH THE MOUSE
   In the Preview panel choose the SPECS device and its interactive mode. Dragging with the right button turns the head, a click is a
   pinch. Look down until the table fills the lower half. Press the Preview's reset button, then watch:

   0 s     "Purna" and "Practice for the side they miss." A flower opens on the table: four lilac petals on the right, a breath, then
           four marigold ones on the left. It's all open after 2.3 s.
   3.8 s   "Where's your table?" "Look at it, then pinch." The flower follows where you look, a little behind.
   Click   The petals open outward and fade. Then "What's on the table today?" and five things, each on a violet mat: a clay lamp
           (lit, 3 cm up, turning), a daisy, a teacup, an apple, a biscuit. They look the same size and stand in one row.
   Click each of the five. The chosen one shows how it looks when it's found (a flame, marigold petals, tea, gold, icing), its mat
           glows, and its name is in front of it. The daisy turns like a wheel and never shows its edge.
   Move the mouse over a button without clicking. It comes nearer, its line turns white, and light spills past its edge. Click: it
           goes in and fills with pale light. (docs/img/lens/buttons.jpg shows all four states.)
   "Left side" changes to "Right side", and back.
   Look down at the near right corner of the table: "Move the table", dim until you point at it. It starts again at "Where's your
           table?" and keeps the choice.
   Start   The five sink into the table while the next things come up. Nothing should vanish in one frame. The first time only: "Find the whole ones." "Leave the broken ones." Two big lamps, the whole one lit. A second and a half
           later, "Got it". It doesn't answer before it's there.
   The round. No words. Click three whole lamps on the right half: a flame and a warm tone. Click a broken one: a quiet tick, and it
           dims for a moment. Click nothing for six seconds: a bell from the left, "A bell rings from the left." for two and a half
           seconds, and a soft light swells at the table's left edge. Turn left to see it. Find the rest.
   Look down at the near right corner: Finish. It says "Paused", with Carry on and Finish. Carry on. Then Finish, and Finish.
   "Where you looked": a line of light through what you found, in order. Then light where the head pointed.
   "How did that feel?" Good, Tired, Dizzy. Click Good.
   The flower. The lamps sink. A daisy grows, its face turned up to you: a petal for each whole lamp, opening in the order you found
           them, marigold on the left, white on the right. The ones you missed stay as thin lilac lines. Beside it "Left 2 of 4" and
           "Right 4 of 4", with your numbers. Then a sentence and two buttons. The buttons don't touch the flower.
   Another round goes back to choosing. Done says "Take them off when you're ready." with Send to family and Start again.
   Press Send to family once. A code shows, or "Sent to your family." (It's a practice round of yours: delete it afterwards on the
           family page, or tell Harsh.)

   Then three short runs:
   - The other side: choose "Right side" and Start. Everything is mirrored: Start stands on the left of its row, the bell and the light
     come from the right, Finish lies at the near left corner.
   - Dizzy: "Take them off and sit back. Rest first.", one line about a stroke sign, and nothing to press.
   - No pinch: reset the Preview, and don't click for ten seconds. The line changes to "Or look at it and hold still." Hold the view
     still on the table: the flower fills, and the table is placed. From here every button and thing answers to a look of two seconds. A
     small ring of eight petals fills above it. Get from there to the round and find one lamp without clicking.

4. EACH OF THE FIVE
   One round of each: lamps, daisies, teacups, apples, biscuits. For each, write down:
   - From the chair, can you point to every broken one within ten seconds?
   - Does anything have holes, or look inside out, or see-through where it shouldn't?
   - Do whole and broken differ in anything but shape?
   Save one picture of each round.

5. ITS OWN TEST, AND THE SPEED
   a. Switch Debug on (Demo stays off) and reset the Preview. In about three minutes the Logger ends with "[SelfTest] DONE". It should say
      0 fail. One line says how many frames a second a round of 16 runs at. A FAIL is something only Lens Studio could show: copy it word
      for word. Switch Debug off.
   b. On PurnaController untick Show Intro and set Preset to standard: a round of 24. Note the frames a second. Under 50 is a problem.
      Tick Show Intro again and set Preset back.

6. PICTURES
   In tools/record-demo: npm install (once). On Demo's DemoDirector untick Narrate, so there are no captions. Then, one after another:
     node rec.mjs patient --size 1590 --mode intro --test 5        "Where's your table?" and the flower       save as place.jpg
     node rec.mjs patient --size 1590 --mode intro --test 12       the five things, one of them lifted         save as setup.jpg
     node rec.mjs patient --size 1590 --test 14                    a round, three lamps lit                    save as round.jpg
     node rec.mjs patient --size 1590 --test 45                    the flower, both counts and the sentence    save as flower.jpg
   Put them in docs/img/lens/ as JPG. Compare them with docs/img/lens/loop.jpg, which was drawn without Lens Studio, and write down every
   difference: brightness, letters, soft edges, what's in front of what.
   A film, if there's time (about 25 minutes, by itself): tick Narrate, then
     node rec.mjs patient --mode intro --fps 24        and        node rec.mjs patient --fps 24 --end 49
   The recorder switches Demo on. Close the project without saving when it's done.
   Every caption says "Lens Studio Preview". None of these is a picture through real glasses.

7. ITS NAME, AND COMMIT
   a. Open purna.esproj again. In Project Settings change the name SpecsBaseTemplate to Purna, and set the icon to
      family/web/public/icon-512.png. Check that Demo and Debug are off. Now save.
   b. Commit as Harsh Bhanushali <bhanushaliharsh434@gmail.com>, author and committer, with nothing about AI anywhere. One commit for the
      18 .meta files, one for the name and icon, one for the pictures, and one for each fix.
   c. In docs/14-LENS.md change "Where it stands" to what you saw. In this file, take what you saw working out of "Not seen yet".
   d. If steps 2 to 5 went well, the new Lens can be the one people download. Harsh presses it: on GitHub, Actions, "Lens download",
      Run workflow. Then the paragraph "What you download is the first version" in docs/14-LENS.md can go, and the words on
      /install ("Then press Preview") have to match what the new one does.
   e. Tell Harsh: what works, what doesn't, the frames a second, and the pictures.

IF IT DOESN'T OPEN, OR IT'S WORSE THAN BEFORE
   Nothing here touches the website. To see the Lens as it was, beside this one, without changing anything:
     git worktree add ../purna-old v4.0-before-brand
     then open ../purna-old/purna.esproj in Lens Studio. (v3.0-hackathon is the one that was handed in.)
     When you're done: close it, then git worktree remove --force ../purna-old
   To go back to it on a branch, while somebody finds out why:
     git switch -c lens-back && git rm -rq Assets && git checkout v4.0-before-brand -- Assets
     git commit -m "The Lens as it was on 22 December"
     To undo that: git revert HEAD
   If it opens but no words or buttons come, look for "[Purna]" in the Logger: it says what it couldn't do, and starts a plain round so
   there's always something to practise with.
```

## Not seen yet

Everything below is written, and has run in Node. Only Lens Studio or the glasses can show whether it's right.

**In Lens Studio**
- That it compiles there, and that every input is found.
- That real meshes from `MeshBuilder` look like our pictures: the models, the petals, the letters, soft edges made with see-through corners.
- That Snap's Interaction Kit points at and pinches our buttons (they're ours: a collider and an `Interactable`), and that the big clear targets used while placing the table don't show a cursor in an odd place.
- The order things are drawn in: words over buttons, light under petals.
- The frames a second.

**On the glasses,** in the order to try them
1. Finding the table with their depth sensing (`WorldQueryModule`), and whether it stays put when the head moves.
2. The words: easy to read from the chair, first in a soft room, then by a window. The display can't darken what's behind them.
3. Whether the flower, its counts and its sentence fit in the view together, on a high table and a low one.
4. A pinch from the lap, a fingertip on a button, and look and hold.
5. The bell: is it plain which side it comes from? Is anything too loud?
6. The broken lamps: as plain as in the pictures?
7. Ten minutes of it. Does anything make somebody feel unwell? Stop at once if it does.

## If a model should change

The things on the table are modelled in Blender and packed into `Assets/Scripts/Data/Models.ts`, so there's nothing to import by hand. To pack new ones:

```bash
pip install numpy scipy pillow trimesh meshoptimizer manifold3d
python3 tools/scripts/models.py <folder with lamp.glb, daisy.glb, cup.glb, apple.glb>
cd tools && npx vitest run test/shapes.test.ts
```

It says how many triangles each one has, and which broken ones it had to cut itself because the model's own gap was too small. A thing whose file is missing, or whose data can't be read, uses the shape made in code (`Shapes.ts`), so the Lens always opens. To see it with the coded shapes only, empty `MODELS` in `Data/Models.ts`.
