// The What's new page. Write what a person will notice, not how it was built.
export interface Update { day: string; when: string; title: string; /** Its picture, small: public/media/news/<pic>, 480 x 320. */ pic: string; items: { t: string; b: string }[]; link?: { href: string; words: string } }

export const UPDATES: Update[] = [
  {
    day: "2026-12-25", when: "25 December 2026", title: "A hundred faults, found and mended", pic: "found",
    items: [
      { t: "“Turn with your head” finds you at home.", b: "Under one bulb, or with a window behind you, where it often found nobody. A small face beside the switch turns when you do. Tried so far on films of made-up people, light to dark." },
      { t: "A phone’s camera that fails isn’t the end.", b: "Whatever goes wrong with it, the page says so in plain words, and a round on the phone’s own screen is one press away." },
      { t: "Nothing gets lost when a phone is busy.", b: "Another app, a call, a weak line, a clock that’s wrong: the round is still there, and it goes on the right person’s page." },
      { t: "Buttons wait for a slow finger.", b: "One that presses long, slides a little or shakes, and a second press that nobody meant. A palm that rests on the glass isn’t in the way any more." },
      { t: "Older browsers see the whole table.", b: "In some, whole lamps weren’t drawn, and missed ones looked like found ones. Any browser from August 2022 or later will do now." },
      { t: "A side that may be wrong is asked about again.", b: "When a few rounds miss more on the other side than on the one you chose, Purna asks you before the next one." },
    ],
    link: { href: "/docs/trouble", words: "When something isn’t working" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "Ten minutes that run on by themselves", pic: "sitting",
    items: [
      { t: "The next table sets itself.", b: "After a round Purna asks how it felt, and Fine brings the next one. Eight rounds take 11 presses beside the lamps. They took 24." },
      { t: "The flowers keep themselves.", b: "Once the first round is on somebody’s page, the ones after it go there too." },
      { t: "It stops where it should.", b: "Tired and Dizzy end it, and so does “That’s enough for today”. When the ten minutes are up it stops by itself, and asks when the next one is." },
      { t: "Therapists: what you set, lasts.", b: "Choose for every round, until you change it, and say how many minutes on how many days. After a dizzy round your choice steps aside until you set it again." },
    ],
    link: { href: "/docs/carers#after-a-round", words: "What to do after a round" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "Easier to begin, and to come back tomorrow", pic: "day",
    items: [
      { t: "A round says when it’s over.", b: "Once the bell and the light have come and gone, Done stands in the middle. Nobody has to sit in front of a quiet table and wonder." },
      { t: "After it, one question at a time.", b: "Keep the flower. Then see today’s rounds side by side, and pick a time for the next one. It goes into your own calendar." },
      { t: "Something to follow first.", b: "Lamps that float to the side they miss, before the search. It’s off until somebody switches it on, in Settings or on the therapist’s page. Ask the therapist first." },
      { t: "Therapists: start with someone new, in the room.", b: "Play the first round together on your phone. Their page is made on your own list, and the family gets it with one code." },
      { t: "Your list begins with whoever needs a look.", b: "With the reason beside the name, such as “Felt dizzy last time”. And there’s one page to print for their doctor, with your own words on top." },
    ],
    link: { href: "/docs/carers#after-a-round", words: "What to do after a round" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "What we found when we tried to break it", pic: "broken",
    items: [
      { t: "When to call for help comes first.", b: "The signs of a stroke, choking, a fit, and a sudden change on either side. Every page about them begins with what to do." },
      { t: "“More” and “less” have to be earned.", b: "Only rounds played the same way are compared, and the newest ones have to bear it out. We also corrected a number of our own on the results page." },
      { t: "Nothing gets lost by accident.", b: "Not a page, to a link or a wrong answer from the internet. Not a round, to a phone call or a reload. And one that was only a try can come off the page." },
      { t: "Kinder to a hand that shakes.", b: "A finger that slides a little still lights the lamp, Start is as wide as the phone, and Finish is inside the pause." },
      { t: "A headset waits when something goes wrong.", b: "It sets the table only where a table can be, and you can move it. A hand that just lies there presses nothing, and lost pictures or a headset taken off never count as missed." },
      { t: "Harder to guess, and quieter about you.", b: "Longer codes on the glasses, rounds that nobody else can end, and no addresses in our log." },
    ],
    link: { href: "/docs/safety", words: "How to practise safely" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "A page that never leaves the device", pic: "device",
    items: [
      { t: "One switch when you save the first round.", b: "“Only on this device”. Then no round, no name and no note is sent, unless you let somebody watch a round. Nobody can open the page anywhere else." },
      { t: "The therapist reads it there.", b: "On the same tablet or phone, with the same page as ever. Their notes and the next round stay on it too." },
      { t: "It leaves only as a file.", b: "Take a copy now and then, because there’s no other. A copy opens again as the same page. All of it works without the internet." },
    ],
    link: { href: "/docs/carers#a-page-only-on-this-device", words: "How to look after such a page" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "The therapist keeps the link they have", pic: "link",
    items: [
      { t: "You choose how long it works.", b: "A week, a month or three months. You can still stop it at any time." },
      { t: "Another month, with one press.", b: "On your page, under Therapist. Nobody has to send or open a new link." },
      { t: "It has run out? Let it work again.", b: "For 30 days after the day it stopped by itself. A link that you stopped never works again." },
    ],
    link: { href: "/docs/carers#your-familys-page", words: "Your page, tab by tab" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "When a headset loses sight of a hand", pic: "hand",
    items: [
      { t: "It asks, and the round waits.", b: "“Lift your hand, so the headset can see it.” No hint comes meanwhile and no time runs out, so nothing counts as missed because of a sleeve or a dark room." },
      { t: "Still not there? Looking will do.", b: "They look at a lamp and hold still. The same comes to help when a hand keeps pressing on nothing." },
      { t: "The therapist sees it.", b: "How often a hand was out of sight, and how long the round waited, stand beside the numbers." },
    ],
    link: { href: "/docs/headsets#when-something-isnt-right", words: "When something isn’t right with a headset" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "Purna in Gujarati", pic: "gujarati",
    items: [
      { t: "A round, its voice, and the family’s page.", b: "Pick ગુજરાતી from the globe. The papers of our first pilot come in it too." },
      { t: "Only your language is fetched.", b: "Every other language used to come along. Without them, a page opens sooner on a slow line and takes less room on a phone." },
      { t: "Every word, side by side.", b: "All Purna says, in English and in your language, on one page. If a line sounds wrong at home, hear it there and write it better." },
    ],
    link: { href: "/words", words: "Every word, side by side" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "See a round while it happens", pic: "along",
    items: [
      { t: "Six letters are all it takes.", b: "Press “Let someone watch along” before a round. A daughter abroad, or a therapist on a call, types them on a phone and sees the table." },
      { t: "A light shows where they look.", b: "What they haven’t looked at yet stays dark. In a headset it’s the way to see what only the person inside can see." },
      { t: "Nobody is watched in secret.", b: "A sign says so for as long as anybody is there. Nothing is kept, and the letters stop when the page closes." },
    ],
    link: { href: "/along", words: "Watch along" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "Look through a headset you don’t have", pic: "look",
    items: [
      { t: "Sixteen to choose from.", b: "Meta Quest, Vision Pro, Snap’s glasses and more. Pick one, and see a round the way it shows it." },
      { t: "It’s played, not watched.", b: "The sitting a headset runs is running there. Move the mouse to look round the table, and click what you mean." },
      { t: "It says what it can’t tell.", b: "How a headset feels, and how bright its lamps are by day, only a real one knows. That’s written under each." },
    ],
    link: { href: "/look", words: "Look through one" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "Whatever headset you have", pic: "headsets",
    items: [
      { t: "Purna fits itself to the headset.", b: "Your own room, through cameras or through clear lenses, or a quiet room at dusk. Hands, controllers, eyes or a look: whichever it has." },
      { t: "Test one in two minutes.", b: "Read a line, light three lamps, listen for a bell. Then it says what works on yours, and what to do about the rest." },
      { t: "The lamp you point at.", b: "A hand held low could light a nearer lamp on the way. Now it lights the one you mean." },
      { t: "Nothing is cut in half.", b: "Through small lenses, a lamp shows once all of it fits. Half a lamp looks like a broken one." },
      { t: "A resting hand stays out of it.", b: "Only the hand you’re using points, so nothing marks a lamp while you’re still looking." },
    ],
    link: { href: "/devices#any", words: "Which headsets, and how to test one" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "Practice on paper, for the days without a screen", pic: "paper",
    items: [
      { t: "A new sheet every time.", b: "Daisies, cups, apples, biscuits or clay lamps, few and big or many and small. A pencil is all it takes." },
      { t: "The answers on a page of their own.", b: "Beside the key it says what helps, and what not to say. Nobody has to remember it." },
      { t: "Ten ready ones.", b: "No printer? Take the PDF to a print shop." },
    ],
    link: { href: "/paper", words: "Print a sheet" },
  },
  {
    day: "2026-12-24", when: "24 December 2026", title: "What a slow walk through Purna found", pic: "walk",
    items: [
      { t: "A round says when it’s over.", b: "It used to stop while people were still looking. And Finish is inside the pause, for whoever is done sooner." },
      { t: "Back doesn’t lose a round.", b: "The first press only pauses it. In the settings it closes them." },
      { t: "Another round is right there.", b: "It comes straight after the flower, with the five things to choose from." },
      { t: "Two ways into the family’s page.", b: "An invite from somebody who has it, or the code from a headset or glasses. The page says both now." },
    ],
    link: { href: "/testers", words: "Try Purna with someone over sixty" },
  },
  {
    day: "2026-12-23", when: "23 December 2026", title: "What a hospital or a funder asks first", pic: "funder",
    items: [
      { t: "What simulated players show.", b: "Every chart with the data behind it, and a plain list of what none of it can tell. No one with neglect is in it." },
      { t: "The first pilot, written down.", b: "Who it’s for, what it looks at and what would make it stop. It’s in preparation, and the papers are there to read." },
      { t: "How Purna is kept safe.", b: "Where things are kept, who can see them, what can go wrong, and answers for an IT department." },
      { t: "“More” and “less” now mean it.", b: "In simulations, Purna used to say one of them to 1 family in 5 where nothing had changed. The new rule does so to 1 in 30, and it needs more rounds before it notices a real change." },
    ],
    link: { href: "/partners", words: "For partners and funders" },
  },
  {
    day: "2026-12-23", when: "23 December 2026", title: "A check, to compare like with like", pic: "check",
    items: [
      { t: "The same kind of table every time.", b: "Practice follows the person, so two rounds are hard to compare. A check never changes: twenty lamps to find, no bell, no hurry." },
      { t: "Laid side by side.", b: "Every check is a row of dots, from the far left of the table to the far right. As more is found on a side, the bright part grows toward it." },
      { t: "Every two weeks, or when the therapist asks.", b: "Your page says when it’s a good time for one. Nobody knows yet how much a check moves by chance, and the page says that too." },
    ],
    link: { href: "/docs/measures#the-check", words: "What a check is" },
  },
  {
    day: "2026-12-23", when: "23 December 2026", title: "Made for every day at home", pic: "daily",
    items: [
      { t: "Purna reads aloud.", b: "Neglect can hide half of a line of words. So a voice says each step of a round, in five languages, and never where to look." },
      { t: "A round works without the internet.", b: "Open one once, and the table, the bell and the voice stay on that device. Save waits, and goes out when you’re back online." },
      { t: "On the home screen.", b: "Add Purna to a phone, tablet or laptop like any other app. The button is on your page, under Family." },
    ],
  },
  {
    day: "2026-12-23", when: "23 December 2026", title: "A flower for every round", pic: "flower",
    items: [
      { t: "Every round grows a flower.", b: "One petal for each one they found, in the direction it stood. The empty petals show which side to practise." },
      { t: "Pick what’s on the table.", b: "Clay lamps, daisies, teacups, apples or biscuits. The round and the results stay the same." },
      { t: "See his home the way he does.", b: "The home page opens on his plate. Turn it, and the view pulls back over the whole house, with his left side in the dark." },
      { t: "A new page for the family.", b: "This week at a glance, a garden of every round, and a place to tap what you noticed at home today." },
      { t: "A new page for therapists.", b: "What changed, in plain words with the numbers behind them, every search played back, and a progress note ready to copy." },
      { t: "The side they miss, on the first screen.", b: "Left or right, before you press Start." },
      { t: "The whole round inside a headset.", b: "Choose, learn, look and see your flower without taking it off. Played in Meta’s simulator, and waiting for a real headset." },
      { t: "English first.", b: "Spanish, French, Portuguese and Hindi are one tap away, behind the globe." },
      { t: "A black patch is gone.", b: "On rare tables a dark patch could cover a lamp. It can’t any more." },
    ],
  },
  {
    day: "2026-12-22", when: "22 December 2026", title: "Turn with your head", pic: "head",
    items: [
      { t: "The table follows your face.", b: "Switch on the camera on a laptop, turn your head, and the view turns with you. The picture never leaves your device." },
      { t: "One thing on the screen at a time.", b: "A real table and a Start button. The first time, three lamps teach the rule." },
      { t: "Tell me when it’s ready.", b: "Leave an email for your headset or glasses, and get one message when Purna works on them." },
      { t: "Faster on slow phones.", b: "The words come first, and the table settles to what the phone can draw." },
    ],
  },
  { day: "2026-12-18", when: "18 December 2026", title: "Purna opens in a headset", pic: "opens", items: [{ t: "On your own table, in the headset’s browser.", b: "Built for Meta Quest 3 and Android XR, and played in Meta’s simulator. It’s waiting for its first test on a real headset." }], link: { href: "/devices", words: "Where Purna runs" } },
  {
    day: "2026-12-07", when: "7 December 2026", title: "The hackathon version", pic: "hackathon",
    items: [{ t: "Top 10 of 212 entries.", b: "Purna was entered in Learn AR with SPECS, a contest by Devpost and Snap. That version is kept, whole and working." }, { t: "A one-page report.", b: "Print it, or save it as a PDF, for the next appointment." }],
    link: { href: "/hackathon", words: "See Purna as it was that day" },
  },
  {
    day: "2026-12-04", when: "4 December 2026", title: "What the experts said, built in", pic: "experts",
    items: [
      { t: "Whole and broken differ only in shape.", b: "Never in colour, so a round tests attention and not colour vision." },
      { t: "Found before the bell, and after it.", b: "Counted apart, so waiting for the bell can’t look like progress." },
      { t: "A safer start.", b: "A steady chair with a back first, and what to do if someone leans to one side." },
    ],
    link: { href: "/about#feedback", words: "Everything they said, and what changed" },
  },
  {
    day: "2026-11-30", when: "30 November 2026", title: "Hints that fit the person", pic: "hints",
    items: [
      { t: "A twenty-second sound check.", b: "It finds out whether a bell from the missed side can be heard in the right place." },
      { t: "A wait that follows their pace.", b: "And the therapist can choose the bell, the light, or both, and how loud." },
      { t: "Checked against a missing visual field.", b: "A simulated player with a field cut, and no neglect, isn’t read as neglect." },
    ],
  },
  { day: "2026-11-28", when: "28 November 2026", title: "The first Purna", pic: "first", items: [{ t: "A table of clay lamps.", b: "In the simulator for Snap’s glasses and in the browser, with a page for the family and a link for the therapist." }] },
];
