// What to do when you sit beside someone with a sheet. The page (/paper) and the last page that prints say it in the same words.
// Where it comes from: Kessler Foundation's guide for families (which side to sit on, a quiet room, "look left"), the way therapists
// use a bright line at the edge of a page, and Core/Next.ts, which moves a round on the screen up and down by the same rule.
export const ADVICE: { t: string; b: string }[] = [
  { t: "Get set.", b: "A quiet room, a steady chair, reading glasses on. Sit on the side they miss. Put the sheet straight in front of them, tape it down, and leave it there." },
  { t: "Say what to do, once.", b: "Read the top line aloud. If there’s a bright line down the edge, find it together first: the page goes all the way there. A ring, a cross, a dot: any mark will do." },
  { t: "Then let them look.", b: "The looking is the practice, so don’t point. And don’t say “look left”: the word may not mean to them what it did. Say “there’s one more, near me”." },
  { t: "Count together.", b: "Wait until they say they’re done. If some are left, say how many, and let them look once more." },
  { t: "Stop while it’s going well.", b: "One sheet or two is plenty. Sighing, slowing down and more slips mean it’s time. Dizzy or sick? Stop for the day." },
  { t: "Next time.", b: "Everything found without help, two sheets in a row: go a step harder. Fewer than half on the side they miss: a step easier." },
  { t: "It isn’t a test.", b: "A good day proves nothing, and neither does a bad one. Tell their therapist you do these. They look like the sheets therapists test with, and practice can change what those show." },
];
/** Under the key. */
export const RINGED = "The whole ones have a ring. If they ring broken ones too, see which side the piece is missing from. Always the same side? Tell their therapist.";
