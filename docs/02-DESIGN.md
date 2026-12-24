# 02 — Design

Purna should feel like lighting lamps at home, not taking a test. Warm, calm, quiet, and honest.

---

Sections 1 to 8 are the Lens for Snap SPECS. Section 9 is the website.

## 1. Principles (in priority order)

1. **Show as little as possible during a round.** Anything in view can pull the eyes to the easy side. So: only the table.
2. **Point to the side, never the answer.** A bell and a light, from the edge. Nothing marks one thing on the table.
3. **No failure sounds.** Found: a warm tone. Broken: a neutral tick. Found already: nothing.
4. **Made of light.** The display only adds light to the room: black is clear and a dark panel can't be seen. So there are no panels. White words, a marigold slab, lilac lines.
5. **They miss one side of the screen too.** The main button is in the middle or toward the side they notice, never only on the other one.
6. **Few words, big.** One title, one line and three buttons at most.
7. **Nothing follows the head.** Everything stands in the room and stays there.
8. **Seen, not told.** The flower is the message.

## 2. Where things stand (cm from the eyes, and degrees)

| What | Where | Size |
|---|---|---|
| The table | On the real one, found by the glasses' depth sensing, or 37 cm below the eyes; its middle 58 to 78 cm away, turned to the person once | 70 × 45, marked by four faint corners, just outside a look straight ahead |
| The shelf: words and buttons | Past the far edge, 98 cm away, facing them. 20 cm above the table, but never more than 14° below eye level: about 10° over most tables | everything within 27° side to side |
| Things in a round | On the table, each on a faint ring of light, as wide as the engine says | 6 (Hard 5, Dense 4.5), drawn at 0.95 of that |
| Things to choose from | In a shallow arc, each on a felt mat; the chosen one lifts 3 and turns once in 12 s | 6.2 (the apple) to 7.5 (the daisy), so all five look the same size; 8.1 apart |
| The lesson | Side by side, the whole one on the side they notice | 12 |
| The hint's light | On the table's edge, x = −35 or +35 | 25 tall, a bright middle of about 1.5 in a soft glow of 11 |
| The bell | On the same edge | – |
| The flower | Just under the words, so nearer on a high table and further back on a low one; its face tilted 24° up to them | 28 across at 63 cm, larger further away: always about 23° wide |
| One corner button (Finish, or Move the table) | Lying at the near corner, on the side they notice, clear of a look straight ahead; dimmer until it's pointed at | 4.5 tall |

On a near table, what's chosen, the lesson and the flower move back up to 20 cm, so nobody has to bend their neck to see them together with the words. In a round the left and right thirds of the table need a head turn. That's intentional.

**Every other screen fits in one look:** 30 by 34 degrees, with nothing on top of anything else, for a table 30 to 46 cm below the eyes. SPECS shows about 32 by 42 degrees. `tools/lens/view.ts` measures it and a test checks it.

## 3. Colour

All values are light. Whole and broken share every colour; only the shape tells them apart.

| Name | Hex | Use |
|---|---|---|
| white | `#FFFFFF` | Words. The right side's petals |
| marigold | `#FFB11A` | The main button, what's found, the hint's light, the left side's petals |
| lilac | `#C8A9F0` | Edges of the other buttons, the ring round each thing's foot, what's still waiting |
| violet | `#6B3DA8` at a third | The faint fill behind a button's words |
| night | `#2A1140` | Words on marigold: dark is clear, so the letters are cut out of the light |
| thread | `#FFD27A` | The line that plays a search back |

The hint's light is at 0.9, 0.6, 0.35 and 0 for levels 3 to 0. The light and shade of every shape are painted on it, from the left, because the glasses have no lights of ours.

**The gap in a broken one** is about 140° of its rim, turned 20° toward the person so the open side faces the eyes, and all of it stays in its own half. In a lamp it goes down to the oil. The live review (3 Dec) could not tell an 80° gap from none. It's never a different colour: finding it should take attention to each side of each thing, not an eye for colour (advice from a neuropsychologist, 3 Dec 2026).

**Found:** a lamp gets its flame and its oil glows; a daisy turns marigold; a cup fills with tea; an apple turns gold; a biscuit is iced. Everything but the lamp also sends up one small petal of light.

## 4. Type

Gabarito for titles, numbers and buttons, Atkinson Hyperlegible Next for the rest, both drawn as triangles so no font has to be imported. Sizes are angles, so they're the same from any chair. The height of a capital:

| Name or code | Title | Button | Other words |
|---|---|---|---|
| 3° | 1.8° | 1.3° | 1.15° |

Lines break as evenly as they can. Sentence case.

**The flower** is a daisy: each petal narrow and shaded where it leaves the heart, arched, with soft veins that fan out to an uneven tip, and lit from the left for the way it points. A petal that's still waiting is a clean lilac line of the same shape.

## 5. Motion

Between 0.22 and 0.42 s, quick and then settling. Things grow out of the table and sink back into it; nothing comes toward the face.

| Moment | Motion |
|---|---|
| The first screen | The flower opens in 2.3 s: the four petals on the right, a breath, the four on the left in marigold, and one swell of light. The question comes at 3.8 s |
| Placed | Its petals open outward from the right round to the left, 0.9 s |
| One screen to the next | What was on the table sinks into it in 0.42 s, and what's next comes up as it goes |
| A round begins | Everything comes up in no order within a second, so nothing says where to look first |
| The lesson | The rule in words, then the two things, and 1.6 s after the words the button |
| A broken one, pinched | It dims by half and comes back, 0.6 s |
| Found | 0.42 s; a flame grows in 0.3 s and then sways, under once a second |
| First hint | Two slow swells of the light, one a second |
| Second hint | The light goes to the middle and back, 3 s |
| The search | 0.4 s from one to the next, with a small light at the end of the line; then the light where they looked, 1.2 s |
| The flower | Its heart, the thin lines of every petal, then the found ones one after another in the order they were found, all within about 4 s, while its face turns up to them; the counts; the sentence; and 0.9 s later the buttons |

With **still** on, nothing moves, turns or grows: things only fade.

**Nothing may change brightness more than three times a second** (WCAG 2.3.1's photosensitive-seizure limit), and nothing switches fully on and off. This matters more than usual here, because seizures are a common complication after stroke (`10-RESEARCH.md` S6–S7). The fastest change anywhere is the hint's swell, once a second.

## 6. Sound

The files are in `Assets/Audio/` (mono, 48 kHz, 16-bit WAV). They are original: synthesised from sine partials and seeded noise by `tools/scripts/sounds.ts` (`cd tools && npm run sounds`), so there is nothing to license, and a test checks each one against this table. Each plays from where it happens. **Every sound also shows as words** or as something plain to see.

| Sound | File | Character | Where |
|---|---|---|---|
| light | `light.wav` | Warm, soft tone (like a small brass bowl, 660 Hz), 0.4 s, 15 ms attack, −6 dBFS | At what was found; quieter for each petal of the flower |
| tick | `tick.wav` | Quiet wooden tick, 0.08 s, −14 dBFS | At a broken one, which dims for a moment |
| bell | `bell.wav` | Soft bell over 784 Hz, one strike, about 40 dB down by 1.5 s, −3 dBFS | The table's edge, on the side they're missing |
| ui | `ui.wav` | Soft click, 0.05 s, −16 dBFS | A pressed button |
| replay | `replay.wav` | Very soft high shimmer, 0.35 s, −20 dBFS | Not used now |

No music. No error buzz ever.

## 7. Pressing things

- **Three ways, always:** a pinch from afar (a hand in the lap is enough), a pinch or a fingertip on the thing itself, or look and hold.
- **Buttons** are 7 cm tall and at least 16 wide at a metre, 2 cm apart. They answer once they've come in, so nobody presses what they haven't seen.
- **Four states,** and each differs in what's drawn, because light on glass can't get darker than the room behind it ([picture](img/lens/buttons.jpg)). At rest: a marigold slab, or a lilac line with a faint fill. Pointed at, by a hand or a look: 4 mm nearer, a white line, light past its edge. Pressed: 6 mm in and a little smaller, full of pale light behind dark words, for 0.14 s. Disabled: no slab and no fill, only a thin dim line and dim words.
- **Look and hold:** 2 s for a button or a choice, 1.5 s for a thing on the table, 2.5 s to place the table. A look may slip a third past an edge before it lets go. Found things don't answer to it. Eight small petals fill above what's looked at; while placing, the flower on the table fills instead.
- **A stray press never ends a round:** Finish opens Paused, and finishing is in there.

## 8. The words

Everything the glasses say is in `Assets/Scripts/Things.ts`. Words come first and the button last, in that order down the shelf and in time. "Round" and "practice", "the side they miss". Never "game", "rehab" or "score", and never an order like "Look left."

The sentence at the end is the report's own (`simpleLine` in `Core/Report.ts`). Every other number is in the round that's sent, on the family's and the therapist's pages. It isn't on the glasses: somebody who has just finished needs to know it went well, not their search path.

## 9. Purna Family (web)

**The look** is the brand's, and [docs/brand](brand/README.md) has its rules: white pages with big soft panels, marigold and night, Gabarito for headlines, Atkinson Hyperlegible Next for reading, things from a breakfast table in light from the left. This part says what each page is for and why it works the way it does.

**Two readers.** A family reads at night, on a phone, tired and worried: the answer comes first, in one sentence. A therapist reads between two appointments: has it changed, what stands out, show me. And whoever practises misses a side of the screen as well, so nothing they need sits only there.

**What we leave out:** gradient washes, glass, rows of identical cards, an icon for every sentence, small labels above headings, words that fade in as you scroll.

**The public pages** (`components/site` holds the shell and the shared pieces; the words are in `lib/site-text`, English first)
1. **Home (`/`)** starts at a plate that's half eaten, seen from straight above, with five words beside it. Scroll, and the plate turns, he eats the rest, and the view pulls back: his hands, his table, then the whole house and the garden, by daylight. Then the dark comes over his left side, room after room, and that is spatial neglect without a definition. The tablecloth grows until it fills the screen, and the flower opens on it. A laptop sees the house beside the words and a phone sees it under them, each in a picture made in that shape. Then a test anyone can take: count the berries on the right while things on the left quietly leave the table. Most people miss them, and that's the quickest way to understand someone who misses half a plate. After that: the signs in daily life, how a round goes, who it's for, what we know and don't, and the same round on someone's own table: one big picture of the headset version in front of a photo of a room, with the glasses version under it, and what each picture is said beneath it.
2. **For families, For therapists, Science, Devices, About, What's new, Brand:** one question each. Families opens on her hand next to his, on the side he misses; Science opens on the home, half in the dark. Science puts a source behind every claim. Devices says what works today and how far along the rest is. About has every piece of feedback and the change it led to.
3. **Header:** the logo, five links, the family's page and one button, Start a round. Below 1024 px the links fold into a menu. **Footer:** the safety line, the emergency line, every page, light or dark, and the language.

**The guides (`/guides`)** are for people who search at night and may never use Purna. Seventeen questions in the words people ask them, in four groups: what's happening, at home, with their therapist, and you. The first two sentences answer the question; the rest is there for whoever reads on. Every one says what to ask a professional, when it's an emergency, where the facts come from, when they were checked, and that no clinician has reviewed it yet. One quiet invitation to try a round, below the answer, but not where a round has no place: a forgotten arm, driving, and the page for whoever is worn out (`invite: no`). The drawings use the same numbers as the words next to them, and a test holds them to it.

**Help (`/docs`)** has a front page with a search and five doors: Families, Therapists, Your data, Research, Developers. A page has a side menu with its own shelf open, "On this page" on wide screens, and what comes before and after. It opens with the title, a lead, the day it was last reviewed and, where it's long, the page in three lines. Families' pages carry the emergency line on top.
- **The search** runs on the device: what people type goes nowhere. It understands whole questions ("why does he only eat half his plate"), word endings and the words people use for things ("password", "it's not working"). `/` opens it, and the arrows and Enter are all it needs.
- **Written once, checked by the build.** Guides and help pages are Markdown (`web/src/content`). `scripts/markdown.ts` reads them while the site is built and stops at a link or a heading that goes nowhere. `scripts/guides.ts` writes one finished HTML file per page, so they open on a slow phone before any script, work without JavaScript, and can be found.
- **On paper** the menus go, the sources show their addresses, and the list of questions for the therapist leaves room to write.
- **Old addresses** (`/docs#safety`) are in emails people still have. `public/help-links.js` sends them on.

**The family's page (`/family`)**: Today, Rounds, Therapist, Family. Today has how the week is going, one button to start, the latest round as a flower with one sentence, and "What did you notice today?". Rounds is a garden, a flower for every round, and one line that only says more or less when chance alone would rarely do that. Therapist makes the link and shows the notes. Family has the invite, the reminder, the download and Delete everything. No percentages and no angles: they're one press away, in the round. `/family#example` shows it with simulated players.

**The therapist's page (`/doctor`)**: a list of people that only this browser keeps, then one person in the order a therapist asks: has it changed, what do the rounds show, the search then and now, over time, at home, the next round, a note to the family, what to take away, every number. A finding opens to the rule behind it and leads to the search it came from. "More" and "less" come from one rule on both pages (`lib/change.ts`), tried on simulated families in `scripts/results.ts`. `/doctor#demo` shows it with simulated players, `/doctor#played` with the rounds played in this tab.

**A round (`/play`):** one thing on the screen at a time, on a table you'd believe.
1. **Before:** what to find, one big **Start**, the side that gets missed, and what to ask a therapist or a doctor first. On a phone that's the first screen, with the lamps behind it. Below it, and beside it on a wide one: what to put on the table (clay lamps, daisies, cups, apples or biscuits), a word about the bell, **Turn with your head** on a device with a camera, and **Let someone watch along**. Everything a therapist may want is behind **Settings**. The language stands at the top, because a link may open right here. A browser that speaks one of Purna's other languages gets it by its own name, one press away.
2. **Three to learn from (the first time only):** one whole, one broken on the left, one broken on the right, so the rule is "whole" and not "the one that isn't broken on this side". The whole one stands in the middle or toward the side they notice: this is for learning, not for searching. A broken one rocks, ticks and says why not. A new kind of thing on the table teaches it again.
3. **The round:** the table fills the screen and nothing counts: no score, no clock, no number. About half of it is in view. Drag, use the arrow keys or press the two big buttons in the corners to look along it. The buttons are the same on both sides, so they never give away where to look. Only while a hint's words stand, and until the table has been turned once, the one on the hint's side is lit: the bell and the light say from where, and this says how to get there. (Never both. A bright one on the side they notice would draw them away from the hint.) All words appear in one place, top centre. **Pause** sits on the side that's easier to notice; the way to finish early is inside it, because whoever stops before the bell misses the practice. But once the bell and the light have come and gone (or no hint will come, because the side they miss is done) and eight more seconds bring nothing, the round speaks up itself. If an end of the table hasn't been in view yet, the opening line comes once more: "Drag to look around", which is how, not where. After that, the words say how a round ends, and **Done** stands in the middle of the foot. Without it, somebody who misses a whole side would sit through more than a minute of silence (`tools/test/bench.ts`, simulated).
4. **How did that feel?** Three big buttons with a face each, and none of them brighter than the others, not even under a resting mouse: the answer decides whether there's a next round. After the first round it's asked before any result. *Dizzy* shows what to do first and offers no new round. It can be taken back, for whoever pressed it by mistake.
5. **The flower:** one petal for each whole one, on the side where it stood, opening in the order they were found. An outline is still waiting. Two counts and one sentence say it in words. When one side had nothing, the sentence and the voice begin with the other: "You found 4 on the right. The left is still waiting." Then **one yellow thing at a time**, and never a second (`Result`, `now`): first *Keep this flower*; once it's kept, *Another round* while today has room for one, with the five things to choose from; and where a sitting ends, *When's the next one?* in the same place, with how today was above it, a small flower for each of today's rounds and the minutes in words. There *Another round* is quiet, and it's quiet after the very first round there is. Under all that, for whoever sits with them, the search on the same table from above, and every number folded away.
- **The live table** is drawn on the graphics card (`components/purna/table`), with light and soft shadows worked out for each thing on it. The lamps stand in the evening, everything else in the morning. Whole and broken differ only in shape. A hint is a slow swell of light from the end of the table, never a mark on one of the things. The picture turns with you and never by itself.
- **Start can't be missed:** on a phone it's as wide as the screen, with its word in the middle; on a wide screen a second one stands beside Settings when it's the left they miss; and pressing one of the lamps in the picture starts too.
- **Turn with your head** is off until someone switches it on, because it uses the camera. Then the table follows their face, on the start screen too, so it explains itself. The way they face at first is straight ahead, wherever the camera stands; the end of the table comes at a 15 degree turn, while the screen is still easy to see. The eyes move with the head, so near things slide past far ones as they do on a real table (not with reduced motion). By hand still works at any moment. If the face is lost the view waits where it was, and the words say so. One line says what the camera is for and that the picture never leaves the device; the camera goes off with the round. The switch is in Pause too.
- **Simple drawing** shows the same table flat, from above, where every item is a real button: for screen readers and switches, and for devices without WebGL2.
- **Automatic level:** starts at Easy and follows the engine's own rules (`Core/Next`): two clean rounds go up a step, a hard one goes down, dizziness goes back to Easy. With a family page on the device it goes on from the rounds saved there, so nobody starts over each day.
- **A round the therapist chose** comes first on a device with the family page, with a way back to the usual one. It's for one round, or for every round until they change it, and this device's own settings don't change. When it's been made easier for a day after *Tired* or *Dizzy*, the screen says so, and never that the therapist chose the easier one.
- **Feel neglect**, for families, is in Settings: *Mild* fades one side of the view and lets it slide back to the other; *Strong* takes half of each thing too, and dulls the bell. It's the one setting that isn't kept.
- **Save:** nothing leaves the browser until it's pressed. With a family page on the device the round goes there in one press; without one, a name is enough to make it. It comes before *Another round*, and takes along the rounds before it that aren't saved yet. After a reload, or Back from the flower, the first screen says that there are some. It asks whose round it was, because anybody in the house may have tried it. After *No, I was trying it* the page turns to the round before it, with the time it was played, and a check that somebody else tried is still to be done. A round that got onto the page by mistake can be deleted from its own page. The first time it's a single button, *Keep this flower*, so that it's on the first screen of a small phone. Pressing it sends nothing: it brings the card that says what Save does, asks who played, and has its button right under the name, where a phone's keyboard doesn't cover it. Once it's kept, the card is one quiet line with the way to the page.
- **A sitting is a few rounds:** Purna suggests about ten minutes, on most days, and says so in words (`lib/ten-minutes.ts`), never as a bar to fill. Where a sitting ends the question is when the next one is, and one press puts tomorrow at ten, four or seven into their own calendar (`play/next-one.tsx`). After *Tired*, and once today's amount is done, it's there even before the round is kept, and to somebody who's tired nothing is said about an amount. When a therapist has set another one, its words stand in place of Purna's here, on the first screen and on the family's page (`amountFor` in the same file). A rest is still suggested after ten minutes. A first day may be one round. Nothing counts days in a row, and nobody is told about a day they missed.
- **From *Another round* on they follow each other** (`lib/in-a-row.ts`). Until 24 December 2026 there were three things to press between two tables, one of them further down the page, and the same question about whose round it was each time: 24 presses for eight rounds, beside the lamps. Now the round's flower and its sentence stand over *How did that feel?*, and *Fine* sets the next table: 11. Nothing starts by itself and nothing counts down. Whoever needs a rest just doesn't press yet, so nobody finds a round running that they didn't start. *Tired*, *Dizzy*, *That's enough for today* and ten minutes lead to the page after a round. Saving the first one says whose rounds these are, and the card says that the next ones go there too, by themselves; the next sitting asks again, because a phone goes from hand to hand.
- **The next day** the first screen knows them: whose page this device has, and how the week is going, in the page's own words, right under *Start*. The side is asked every time, because a wrong one does harm; "Not sure? Leave it on Left." is only for a device where nobody has practised yet.

**In a headset (`/xr`):** the whole sitting happens inside it, on the same five things as `/play`. Nobody has to take it off to press a button.
- **The way through:** find the table; choose what's on it and the side they miss; the rule once, as one whole and one broken thing side by side; the round; *How did that feel?*; the flower; then *Another round* or *Done*. Whoever changes their mind before the first round needn't play it to get out: *Done* lies on the table from the moment it's set, about where *Finish* will be. (Not while looking does the pressing: a look rests on a thing before they know what it is. And not before a check, whose words say to press *Done* once they've found them all.) After "Dizzy" it says "Take them off and sit back", then when to call for help, a sentence at a time, and closes by itself once all of that can have been read. After ten minutes, or "Tired", *Done* takes the middle place. A round a therapist chose has nothing to choose, only *Start*.
- **Setting the table down** is the first thing somebody does in there, so it can't go wrong quietly. It's set only on a surface the headset has found, or where they look down (18 degrees or more; reading the words takes about 10). So it never hangs in the air: not while they read with their hands in the lap, and not at a press that comes too early or while they look at somebody beside them. Then the words say "Look down at your table first." The outline is dim until it lies where a table can be. A table that was found stays found while they read again. *Move the table* sets it down once more, before a round and from its pause; the lamps leave meanwhile, and the round waits.
- **The shelf:** the words and at most three buttons (a fourth in a pause, while somebody watches along) stand on a dark, rounded panel at the far edge of the table, leaning back to face the eyes. It stands still in the room, never fixed to the head, and hangs a little higher when something tall is in front of it. The main button is always in the middle, and the others go toward the side they notice. During a round it goes away: there's nothing in view but the table, and *Finish* lying beside it.
- **Sizes are in degrees**, so they hold at any distance (`lib/xr-size.ts`, `components/purna/xr/layout.ts`; `web-test/xr-size.test.ts` keeps them): capitals 1.9° tall in a title, 1.5° on a button and 1.2° in the line under a title. At 1.2 m that's 4, 3.1 and 2.5 cm. No button is smaller than 16 × 7 cm a metre away, the panel is never wider than 46°, and nothing to look at is nearer than 50 cm.
- **Every headset gets what fits it, and none goes by its name.** The page measures what the browser gives it on the first frame: how wide and tall both eyes see together, how many pixels a degree has, whether the lenses are clear, what there is to press with (`lib/xr-view.ts`, `followsEyes`). In a narrow view the shelf takes 88% of it at most and its buttons stand on top of each other, the two things of the rule come closer together, the five to choose from stand like the dots on a die, and the counts lie in front of the flower instead of beside it, as big as both eyes can see the whole of. Where a degree has fewer than 13 pixels, everything on the shelf is up to a quarter bigger. A headset nobody has tried is treated by what it can do, the same as one on the list.
- **Clear lenses** (Spectacles, SPECS, Magic Leap) add light to what someone sees and can never take any away, so nothing dark can be shown. There the table gets no dusk and no shadows, more lamplight, and things lit as if by day; the shelf has no panel, only its words and buttons. Their picture ends in the middle of the view, and a whole lamp cut off by that line looks like a broken one, so everything fades out just before it.
- **Choosing:** five things on felt mats, twice the size they are in a round. The one that's chosen stands in the middle under *Start*, lifted off its mat and turning slowly. Picking another brings it there.
- **The things** are models made in Blender (`web/public/models`): whole, broken on the left and broken on the right come from one shape and one set of pictures, so only the shape tells them apart. Until one arrives, or if it can't, the shape `/play` draws stands in. Each one shades the table and the felt it stands on, whatever table that is.
- **The flower** grows out of the middle of their own table, 34 cm across, petal by petal in the order they were found, with a soft note for each and one low chord at the end. The counts lie on the table on either side of it, and the one sentence is on the shelf. When it has finished, a petal that's still missing breathes once, slowly. No words about it.
- **Your own room** where the headset can show it: look at your table, pinch, and the lamps stand on it. A little dusk is laid over the practice area, so the flames glow on a bright table too.
- **The evening room** for headsets that can't show your own, or by choice: the table stands in the house from the film on the home page, after dark. A window seat and the last light over the hills ahead, a lamp on each side, books and pots, a garland over the open door behind, the flower for a rug. It's rendered all the way round (`design/blender/room`) and hangs on a cast of itself, so a floor a metre down looks a metre down to both eyes. **Both sides weigh the same:** as much light, as much to look at, nothing bright or pretty on one side only (left and right differ by 5% in light at most, and by 0.1% in what's in view behind the table). The brightest thing in front of them is on the table. No faces, no words, no clock, nothing that moves. It never turns or slides with the head, which is what makes people feel sick. Until it has arrived, the headset's own sketch of the same room is there, and stays if it never does.
- **Opened by one person, worn by another.** Whoever helps often presses Start and then puts the headset on somebody who faces another way. Before a round the evening room, the table and the words turn to where that person looks: after three seconds of facing more than 60 degrees away, or one when the headset has only just gone on or is somewhere else. A look out of the window or at the end of the table changes nothing, and in a round or its pause nothing turns. On their own table the words come to them while it's being set down, and the table is where it is.
- **Leaning back,** in bed or in a deep chair, somebody can't see the far edge of the table, where the words stand. Once they've looked that far up for two and a half seconds, the words go there and come up in front of them instead, a metre away, and say that the table is lower down. They stay where they are when the head moves, and return to the table when it's in view again. In a round they stay with the table.
- **On an Android phone** the camera shows the table, the words are on a card at the top and the buttons at the foot. People tap. Everything they choose from is smaller and closer together, to fit a narrow view. A phone is held over the table and pointed down at it, so the table goes right where it points, and by eye it's laid 40 cm under the phone.
- **Whatever goes wrong with a phone's camera ends in a round.** It wasn't allowed, Google's AR service isn't there, it takes too long, it closed by itself, the phone is too old, or the page was opened inside WhatsApp: the page says so in one plain sentence, and **Play on this screen** is the marigold button. A phone that can't tell where it is (a dark room, a bare white table) is told to move from side to side after three seconds, and after twelve that button lies over the camera's picture. In a round, three seconds of that are a pause, and no bell rings in them.
- **Every way of pressing works everywhere:** a pinch from afar, a fingertip on a button of the shelf, a controller, eyes with a pinch, a phone's tap, or the head alone (look and hold: 2 seconds for a button, 1.5 for a thing). Look and hold offers itself, on the shelf and in the voice: at once where only the head can point, after 4 seconds with nothing to press with, or after 10 without a press. In a round it comes to a hand that has pressed on nothing four times in 20 seconds, and takes the place of one that can't be seen.
- **A hand the headset can't see:** a hand at rest is out of sight too, so for ten seconds nothing happens. Then, twice a round at most, "Lift your hand, so the headset can see it." The round waits: no hint, no time running out. Eight seconds later looking takes its place, until a hand has pressed something. A hand resting on the table never counts as an answer. With *reduced motion* things fade and nothing travels.
- **A hand that only lies there:** after a stroke one hand often lies on the table half closed, and its thumb and finger touch by themselves. That presses nothing, isn't counted, and doesn't call for look and hold. The hand that pressed last is the one at work. Another one has to be lifted first (3 cm, or a turn of 7 degrees), and in a round its pinch has to come within a second and a half of that. A hand shows a line of light only while a pinch of it would count. *Hand they'll use* in Settings goes further: then the other hand isn't there at all, whatever it does.
- **When there's suddenly nothing to see:** a browser can take the graphics away when memory is short. The round pauses at the last picture, so no bell rings and nothing counts. Given back within six seconds, everything is drawn again and the pause says "The picture went away for a moment. The round waited." If not, the headset closes, and the page says that this round isn't counted: kept, it would read as if they had missed everything after it.
- **Before the round** there's nothing on the table, not even a shadow, so nobody can search it early.
- **A headset that can't keep up** makes people feel sick long before anyone sees a stutter. The picture gets easier to draw in three steps (`lib/xr-pace.ts`): coarser at the edges, then a little softer, then fewer frames, evenly. It never goes back up in the middle of a sitting, and never touches what's on the table.
- **Testing a headset (`/xr?test`)** is for whoever has a new one in their hands, before anyone practises with it: read a line, light three lamps from far left to far right, look whether they stand on the table, say from which side a bell rings, say how it felt. About two minutes, all inside. Then the page says **ready for a round** or not, with a line for each thing: what works, what doesn't and what to do about it. The report can be sent to us, copied or emailed. It's about the headset, and holds nothing about the person.
- **Whoever sits beside them can't see in,** so `/along` shows it on a phone: see *Watching along* below.
- **Without a headset, `/look` shows what one shows.** Sixteen of them, on a photo of a room: through cameras, through clear lenses, or in the room at dusk. Every view is drawn to the same scale, so a narrow one looks narrow. It's played, not watched, because it's the same sitting. It says it's simulated in the first line, and under each headset stands what only a real one can tell.
- **A browser that can't open a headset** says where to open the page, and offers the round on this screen. A headset that shows your own room and then refuses to gets a second button, *Start in a virtual room instead*.

**Watching along (`/along`):** a round as it happens, for whoever sits beside them, for family in another town, and for a therapist on a call.
- **Letters, not a link, are what's passed on:** six of them, without I, L and O, shown large, because they're read out over a table or a phone. A square code and a link stand beside them.
- **The picture is the table from above, with the person at its near edge.** Light falls where they look, from where they sit. What they've looked at is dimmer, and what they haven't is dark, so the missed side shows as what it is: a place nobody has looked at. The light uses the brand's lamplight and stays clear of red and green.
- **One big count, one sentence, one button.** The sentence says which end hasn't been looked at. The button is Pause. Finish is only there in a pause, because a phone in a hand is pressed by accident and a pause costs nobody anything.
- **It fits without scrolling** on a phone sold as 360 x 800, on the same phone held sideways, and on a laptop. The screen stays on while a round is watched.
- **Being watched always shows.** A sign with the number stands on the side they notice for as long as anybody is there. In a headset it's said before the round, and it stands on the button that ends it. When a watcher presses something, the person is told.
- **No help from outside.** A watcher can't light anything, ring the bell or point. In a check the page asks them not to say anything either.
- **At the end** the dark lifts, their search is drawn on the table, and the flower opens for both of them.

**Explained words:** in the help pages and the therapist's page, the first use of each glossary term has a dotted underline; pointing at it, focusing it or tapping it shows a card with its meaning, and following it opens the term in the glossary (`/docs/glossary#<slug>`). One list feeds both: `web/src/data/glossary.ts`.

**Light and dark:** two buttons in the footer; until one is pressed, the site follows the system. The choice is kept on that device.

**Languages:** English for everyone, whatever the browser says; Español, Français, Português, हिन्दी or ગુજરાતી for whoever picks one, and the device remembers. The public pages, a round and the family's page speak all six. A language is two files, one for the public pages and one for everything else, fetched only when somebody reads Purna in it (`lib/site-text`, `lib/words/learn.ts`). Sentences built from numbers are composed in each language's own word order (`lib/i18n.ts`), not translated word by word. The guides, the help pages, the therapist's page and a round's settings are in English, and a page that exists only in English says so. `/words` shows all of it: every line in English next to one other language, with its sound, a pencil for whoever would say it better, and a print for an ethics committee. The page picks its language by the same line of a round said in each.

**Found and shared:** every page has its own title, description, structured data and picture, all made from `scripts/pages.ts` and, for the guides, from the Markdown itself. A shared guide shows its question on a card (`web/public/og/guides`). The words of the public pages, the guides and the help pages are in the HTML before any script runs. The therapist's page, the join page and the 404 are `noindex`. A web manifest lets families put their page on the home screen; it opens at `/family`.

**Accessibility:** WCAG 2.1 AA, checked with axe in both colour modes on every change: [what's checked, and what isn't good enough yet](../ACCESSIBILITY.md).

## 10. Changes after the live review (5 Dec)

The live review (3 Dec) liked the idea but could not read the Lens in the Preview. What changed, and why:

- **The Preview and the glasses add light to the room, so dark parts vanish.** A dark panel, dark text or a dark frame is see-through. Cards use a faint warm fill with a bright cream border; buttons get a cream frame; clay is drawn at 88% strength because full strength clips to white over a bright floor and hides the shape.
- **Table:** a thin cream outline of the 70 × 45 cm area instead of a grey slab. In the Preview the stand-in sits over the plain floor, not over the white posters.
- **Lamps:** each stands on a faint warm ring; whole and broken differ only in shape (a wide bite, about 140°, turned toward the seat). Flame: a small teardrop (about 1.6 cm) that grows in over 0.25 s; halo 3 cm. Beam: a thin post, 1.4 cm wide.
- **Start card** (above the table): "Purna", "For practice after a stroke, with someone beside you.", "Light every whole lamp. Leave the broken ones.", one big Start button. Then a **practice**: a whole lamp and a broken lamp side by side, labelled "Whole: light it" and "Broken: leave it" with arrows; pinching the whole one shows "That's it. Now find all of them." The labels exist only in the practice.
- **Report card:** a framed panel floating 12 cm above the far edge, tilted toward the eyes, left bar amber and right bar blue, real buttons Replay / Send to family / Done (4.2 cm tall).
- **Demo person:** a visible pinch (the hand rises, thumb and index close for 0.3 s, open, lower), human speed (head about 35°/s, 0.6–1.2 s looking before each pinch, a real hesitation before the first turn left), a proper SPECS frame, and a front view that shows no Lens content (a person across the table wears no glasses).

Everything here was checked only in the Lens Studio Preview: logic proven, feel unproven. Purna is a practice tool, not a medical device.

## 11. Changes on 23 Dec: the whole practice inside the glasses

- **The loop** (place, choose, learn, round, how it felt, the flower) replaces the start card, the practice and the report card. The four tiles of the report card are gone from the glasses; their numbers are on the family's and the therapist's pages.
- **No panels.** The cream frames and tinted glass of section 10 are gone: on a display that only adds light they were a veil over the room.
- **The lamps are twice as bright.** Everything had been multiplied by a grey texture (`Assets/Base.png`), so it showed at half strength.
- **The lamp has no spout.** A spout points one way, which gave every whole lamp a left and a right. It's round now, with the wick in the middle, like the website's.
- **Five things** to put on the table, each modelled in Blender or, until its model is ready, made in code.
- **Look and hold** offers itself to anyone who doesn't pinch.

All of this has run in Node and been drawn from its own numbers. It hasn't been seen in Lens Studio or on glasses yet: `laptop/LENS-CHECK.md`.
