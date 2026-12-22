# The first run on the laptop

The glasses' side was rebuilt on 23 December without Lens Studio. Its scripts have run in Node, through the whole loop, for every choice and both sides, and its pictures were drawn from its own numbers. **Nobody has seen it in Lens Studio yet, and nobody has worn it.** This page is how to find out.

Paste everything in the box to the agent on the laptop (Lens Studio 5.25 open, its MCP server approved). It takes about an hour.

```text
You're checking Purna's Lens for Snap SPECS in Lens Studio. The repo is ~/Purna or wherever Harsh keeps it; work on the branch he
names, or main. Read AGENTS.md, docs/14-LENS.md and docs/02-DESIGN.md sections 1 to 8 first. Keep notes as you go: what you ran, what
you saw, what the Logger said word for word. Say "not seen" about anything you couldn't look at. Don't guess.

0. BEFORE ANYTHING
   git status is clean; git pull. Write down the commit. Do not save the project in Lens Studio until step 1 has passed.

1. IT OPENS
   Open purna.esproj in Lens Studio 5.25 or newer. Wait until every asset has imported.
   - New scripts get their .meta files now (Assets/Scripts/*.ts.meta, Assets/Scripts/Core/Flower.ts.meta and Look.ts.meta,
     Assets/Scripts/Data/*.ts.meta). That's expected: commit them.
   - The Logger shows no compile error and no missing asset. If a script doesn't compile, copy the message and fix only that line:
     tools/lens/globals.d.ts and kits.d.ts are our own guess at Lens Studio's types, so correct the guess there too.
   - Select the object Purna. PurnaController's inputs: Camera, Table, Light Sound, Tick Sound, Bell Sound, Ui Sound (Assets/Audio/ui.wav)
     and Diya Material are filled in; Show Intro and Auto Start are on. If Ui Sound is empty, drag Assets/Audio/ui.wav onto it. Old
     inputs that are gone (sphereMesh, clayMaterial, flameMaterial, buttonPrefab, textMaterial, boxMesh, beamMaterial) don't matter.
   - Assets/Base.png is one white pixel. It was grey, which drew everything at half its brightness. If the lamps look faint, check it
     re-imported.
   - The objects Demo and Debug are switched off. Leave them off for now.

2. THE LOOP, WITH THE MOUSE
   Open the Interactive Preview with the SPECS device. Right-drag turns the head, a click is a pinch. Look down about 18 degrees.
   a. "Purna / Practice for the side they miss." while a flower opens on the table, the right petals first and the left four, marigold,
      last. After about three seconds: "Where's your table?" The flower and four corners follow the look.
   b. Click anywhere. The petals open outward, and five things stand on the table: lamp, daisy, cup, apple, biscuit. The lamp is
      lit, lifts and turns.
   c. Click each of the five. The chosen one shows its found look (flame, marigold petals, tea, gold, icing) and its name. Click
      "Left side": it says "Right side"; click again.
   d. At the table's near right corner: "Move the table". It goes back to a. and keeps the choice.
   e. Start. The first time: two of them twice as big, "Leave the broken ones." and "Find the whole ones." Got it.
   f. The round. Nothing is on the shelf. Click whole ones on the right only, then wait: a bell from the left, "A bell rings from
      the left.", and a soft light at the left edge. Turn left and find the rest. Click a broken one: a tick, nothing else.
   g. Finish, at the near corner: Paused. Carry on. Finish again, and Finish inside it.
   h. "Where you looked": a line of light in the order you found them, then light where the head pointed.
   i. "How did that feel?" Good. Everything sinks, and the flower grows: a petal for each whole one, lit if you found it, in the order
      you found them, with "2 of 4" and "4 of 4" beside it. Then a sentence, then Another round and Done.
   j. Done: "Take them off when you're ready.", Send to family and Start again. Send once: a code shows, or "Sent to your family."
   Do it all again with "Right side", and once with Dizzy (rest, and nothing to press).
   Then look and hold: restart, don't click for ten seconds, hold still on the table. It places itself; from there on every button
   and thing answers to a look. A ring of eight petals fills above what you look at.

3. EACH THEME
   One round of each of the five. For each: can you point to every broken one from the chair in ten seconds? Is anything see-through
   that shouldn't be? Does whole differ from broken in anything but its shape?

4. THE LENS'S OWN TEST
   Switch the object Debug on (Demo off), press Preview, read the Logger until "[SelfTest] DONE". It should say 0 fail. It also prints
   the frame rate in a round. In Node, against the stand-in, it's all PASS; a FAIL here is something only Lens Studio could show,
   so write it down word for word. Switch Debug off again. (LEAF: no scenario was ever registered. This test does that job.)

5. HOW FAST
   Note the frame rate in Lens Studio's Preview with a round of 24 on the table (PurnaController: Show Intro off, Preset standard),
   and while the flower grows. Under 50 is a problem: say which screen.

6. PICTURES AND A FILM FOR THE WEBSITE
   Use the room in the Preview that looks most like a real table, and tools/record-demo (its README has the steps). For the pictures,
   switch Narrate off on Demo's DemoDirector, so there are no captions in them. Save these as JPG in docs/img/lens/:
     setup.jpg      the five things on the table, one lifted      node rec.mjs patient --size 1590 --mode intro --test 11
     round.jpg      mid-round, three lamps lit                    node rec.mjs patient --size 1590 --test 14
     flower.jpg     the flower open, both counts, the sentence    node rec.mjs patient --size 1590 --test 45
     place.jpg      "Where's your table?" with the flower mark    node rec.mjs patient --size 1590 --mode intro --test 4.5
   For the Devices page, crop the best one (the flower, unless another is better) to exactly 1400 x 933 and save it twice, as
   family/web/public/media/devices/specs.webp and specs.avif:
     cd family && node -e "const s=require('sharp');for(const f of ['webp','avif'])s('../docs/img/lens/flower.jpg').resize(1400,933,{fit:'cover'})[f]({quality:f==='webp'?82:58}).toFile('web/public/media/devices/specs.'+f)"
   The film, with Narrate on again: node rec.mjs patient --mode intro --fps 24, then node rec.mjs patient --fps 24 --end 49. Keep both MP4s.
   Every caption says "Lens Studio Preview". It isn't a picture through real glasses.

7. ITS NAME
   In Project Settings, the Lens's name is still SpecsBaseTemplate: make it Purna, and give it an icon from family/web/public/icon-512.png.

8. FINISH
   Fix what's small. For anything bigger, open an issue with a picture. Commit as Harsh (author and committer, no AI attribution), one
   commit for the .meta files, one for the pictures, one for each fix. In docs/14-LENS.md, move what you saw working out of "Not seen yet".

IF IT DOESN'T OPEN, OR IT'S WORSE THAN BEFORE
   Nothing here touches the website. To see the old Lens beside the new one, without changing anything:
     git worktree add ../purna-old v4.0-before-brand       (the Lens before 23 December; v3.0-hackathon is the one that was handed in)
     and open ../purna-old/purna.esproj
   To put it back on a branch while you find out why:
     git rm -rq Assets && git checkout v4.0-before-brand -- Assets && git commit -m "The Lens as it was on 22 December"
   and to undo that: git revert HEAD
```

## Not seen yet

Everything below is written and has run in Node. Only Lens Studio, or the glasses, can show whether it's right.

**In Lens Studio**
- That it compiles there, and that every input is found.
- That real meshes from `MeshBuilder` look like our pictures: the models, the letters, soft edges made with see-through corners.
- That Snap's Interaction Kit points at and pinches our buttons (they're ours: a collider and an `Interactable`), and that the big clear targets used while placing the table don't show a cursor in an odd place.
- The order things are drawn in: words over buttons, glow under petals.
- The frame rate.

**On the glasses**
- Finding the table with their depth sensing (`WorldQueryModule`), and whether the table stays put.
- Whether the words are easy to read, in a bright room too, and whether the flower and the words fit in the view together.
- Pinching from the lap, touching a button with a finger, and looking and holding.
- The bell's direction, how loud everything is, and whether anything makes someone feel unwell.
- Whether the lamps' broken sides are as plain through the glasses as in the pictures.

## If a model should change

The things on the table are modelled in Blender and packed into `Assets/Scripts/Data/Models.ts`, so there's nothing to import by hand. To pack new ones:

```bash
pip install numpy scipy pillow fast-simplification manifold3d
python3 tools/scripts/models.py <folder with lamp.glb, daisy.glb, cup.glb, apple.glb, biscuit.glb>
cd tools && npx vitest run test/shapes.test.ts
```

A thing whose file is missing, or whose data can't be read, uses the shape made in code (`Shapes.ts`), so the Lens always opens. To see it with the coded shapes only, empty `MODELS` in `Data/Models.ts`.
