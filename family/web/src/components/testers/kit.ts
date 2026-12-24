// Twenty minutes with someone over sixty: who to ask, what to say, what to hand over and what to write down. The page
// (/testers) and the sheet to print (scripts/papers/testers.tsx) take their words from here, so they can't disagree.
//
// The method is known practice, and small on purpose: about five people, thinking aloud, tasks that don't give the answer
// away, neutral words, and fixing things before the next five. The page says where each piece comes from (SOURCES).

/** How long it takes, how many people make a round of it, and how many of those have to trip before it's our fault. */
export const MINUTES = 20, PEOPLE = 5, TRIPPED = 2;
/** How long to wait before helping (s): one dot of the ring for each. */
export const WAIT = 30;

export const ASK = [
  "A healthy person over sixty: a grandparent, or a neighbour.",
  "Someone who calls and sends messages. Experts hide our mistakes.",
  "Someone who’ll say so when they don’t like a thing.",
];
export const NOT = "Anyone who’s had a stroke. Purna is made for them, but that’s for the first pilot, in preparation, with a doctor in charge.", NOR = "Nor anyone who’s ever had a seizure, or isn’t well that day.";
export const READY = ["Purna open, in their language", "The sound on", "Their reading glasses", "A pen, and a new sheet", "Tea"];

/** What to say first, word for word. */
export const SAY = [
  "Thank you for this. I’d like to see how Purna works for someone who’s new to it.",
  "I’m trying out Purna, not you. If something’s hard, that’s Purna’s mistake, not yours.",
  "It’s made for people who’ve had a stroke. You haven’t, and it says nothing about your health.",
  "Please think aloud: what you see, what you’re looking for, what you expect.",
  "I’ll be very quiet, and I won’t help at first, even when you ask.",
  "Stop whenever you like. I won’t film you, and I won’t write down your name. Shall we?",
];

/** The six tasks. `say`: what to hand over, in words that don't use the name of any button (the test holds them to it).
 *  `did`: the same, afterwards. `watch`: what whoever sits beside them keeps an eye on. */
export interface Task { id: string; say: string; did: string; watch: string }
export const TASKS: Task[] = [
  { id: "open", say: "Here it is. What do you think it’s for?", did: "Said what it’s for", watch: "What do they touch first?" },
  { id: "round", say: "Have a go, until you think it’s over.", did: "Did a round", watch: "How do they know what to do, and when it’s over?" },
  { id: "flower", say: "That flower at the end: what does it tell you?", did: "Said what the flower means", watch: "Their own words. There’s no right answer." },
  { id: "other", say: "Once more, please. But not with lamps.", did: "Did one without lamps", watch: "Where do they look for it?" },
  { id: "bigger", say: "Say it’s all a bit small, or that bell gets on your nerves. What can you do about it?", did: "Changed the size or the bell", watch: "Which words stop them?" },
  { id: "family", say: "Your family would like to see how it went. Can you arrange that?", did: "Saved it for the family", watch: "Any name but their own. Who do they think can see it?" },
];
/** How a task went. */
export const WENT = [{ id: "alone", word: "Alone" }, { id: "nudge", word: "With a nudge" }, { id: "not", word: "Didn’t" }] as const;
export type Went = (typeof WENT)[number]["id"];

/** For someone who does this alone: nobody else is there to take notes. */
export const ALONE = "Tick while you watch. Write the rest in the five minutes after they’ve gone.";

/** When they're stuck: first wait, then these, and only then show them. */
export const NUDGES = ["What are you looking for?", "Where would you look for that?"];
export const INSTEAD: { dont: string; say: string }[] = [
  { dont: "“Press that one.”", say: "“What would you do if I weren’t here?”" },
  { dont: "“Right”, or “not there”", say: "“Mm-hm.”" },
  { dont: "“Those are the settings.”", say: "“What do you think that is?”" },
];
export const FELT = ["Tired", "Dizzy", "Sore eyes", "Annoyed"];
/** At the end. */
export const QUESTIONS = ["How was that for you?", "What would you tell a friend about it?", "What would you change first?"];

/** Where the page says a thing was learned. Each was opened and read on 23 December 2026. */
export const SOURCES = {
  five: { name: "Nielsen, 2000", href: "https://www.nngroup.com/articles/why-You-only-need-to-test-with-5-users/" },
  older: { name: "Chan, 2023", href: "https://www.nngroup.com/articles/usability-testing-older-adults/" },
  pairs: { name: "Franz and others, 2019", href: "https://research.monash.edu/en/publications/why-and-how-think-alouds-with-older-adults-fail-recommendations-f/" },
  moderated: { name: "GOV.UK’s service manual", href: "https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing" },
} as const;
