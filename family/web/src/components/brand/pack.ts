// Everything in the brand pack, in one list: what each piece is called, the words that go with it, and what it shows for people who
// can't see it. The page (/brand) shows it, scripts/brand draws it, and captions.md is written from it, so the three always agree.
import { KESSLER, SITE } from "../../lib/facts";

export const HOST = SITE.replace("https://", "");
/** What the kit weighs, for the button. web-test/brand.test.tsx weighs it again. */
export const KIT_MB = 7;
/** The review behind "about 4 in 10", and the study with the daisy. Both were opened and read before they went on a picture. */
export const PREVALENCE = { short: "Esposito, Shekhtman and Chen, 2021. A review of 41 studies.", link: "https://doi.org/10.1016/j.rehab.2020.10.010" };
export const DAISY = { short: "Ishiai and others, 1997", link: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2169622" };

/** Purna in a line, in fifty words and in a hundred, for anyone writing about it. The two counts are exact (web-test/brand.test.tsx). */
export const ABOUT = [
  { size: "One line", text: "Purna is free home practice for people who stop noticing one side of the world after a stroke." },
  { size: "Fifty words", text: "After a stroke, many people stop noticing one side of the world: half the plate, half the page. It’s called spatial neglect. Purna is free practice for home, on a phone or laptop. The family gets one plain sentence, the therapist every search. A practice tool, not a medical device." },
  { size: "A hundred words", text: "After a stroke on the right side of the brain, about 4 in 10 people stop noticing the left side of the world. It’s called spatial neglect, and many don’t know they have it. Purna turns a paper test therapists have used for decades into a few minutes’ practice at home: find the whole lamps among broken ones, left and right. Stuck? A bell rings from the side they miss. The family gets a flower and one sentence. The therapist gets every search. Purna is free and open source. A practice tool, not a medical device. First pilot in preparation." },
] as const;

/** Under the name on a profile. X takes 160 characters. */
export const BIO = "Free home practice for people who stop noticing one side of the world after a stroke. A practice tool, not a medical device.";

export interface Post {
  id: string; name: string;
  /** Ready to post, short enough for X (280 characters, a link counting as 23). */
  words: string;
  /** What the picture shows, for the "alt text" box every network has. */
  alt: string;
  /** Where the fact on it comes from, for a first reply or the end of a longer post. */
  source?: string;
}
export const POSTS: Post[] = [
  {
    id: "name", name: "The name",
    words: `Purna means whole. It’s free home practice for people who stop noticing one side of the world after a stroke. About ten minutes, most days, on the phone or laptop you already have. A practice tool, not a medical device. First pilot in preparation. ${SITE}`,
    alt: "Purna means whole. A flower with eight petals on dark purple. The four on the left are marigold, the four on the right are white.",
  },
  {
    id: "plate", name: "The plate",
    words: `He left half his plate. He wasn’t full. After a stroke, many people stop noticing one side of the world, and many don’t know it. It’s called spatial neglect. If you recognise it, tell their doctor or therapist. ${SITE}/guides`,
    alt: "He left half his plate. A dinner plate from above: the right half is eaten, and the carrots, rice and peas on the left half haven’t been touched.",
    source: "Li and Malhotra, Practical Neurology, 2015: https://pmc.ncbi.nlm.nih.gov/articles/PMC4602245",
  },
  {
    id: "home", name: "Half a home",
    words: `The door, his pills, you: all on the side he misses. His eyes work. His attention doesn’t reach that side. You can turn a plate round for him. You can’t turn the whole world round. That’s what practice is for. ${SITE}`,
    alt: "Half his home is missing. He hasn’t noticed. A home from above with the roof off. The right half is in daylight and the left half is dark. A man sits at the table in the middle.",
  },
  {
    id: "daisy", name: "The daisy",
    words: `Asked to copy a daisy, people with spatial neglect often leave out the petals on one side. To them, it’s finished. That’s why Purna’s flower has petals all the way round, with the four on the left lit. ${SITE}/science`,
    alt: "He copied the whole daisy. A sheet of paper with a pencil drawing of a daisy that has petals only on its right side.",
    source: `${DAISY.short}: ${DAISY.link}`,
  },
  {
    id: "number", name: "4 in 10",
    words: `About 4 in 10 people stop noticing one side of the world after a stroke on the right side of the brain. After one on the left, about 2 in 10. It’s called spatial neglect, and it can be tested for. ${SITE}/guides`,
    alt: "About 4 in 10 people stop noticing one side after a stroke on the right side of the brain. Ten dinner plates from above: six are empty, four have half their food left.",
    source: `${PREVALENCE.short} ${PREVALENCE.link}`,
  },
  {
    id: "round", name: "A round",
    words: `How a round goes: find the whole lamps, leave the broken ones. Stuck? A bell rings from the side they miss. It shows which way to look, never which lamp. No score, no countdown, no way to lose. Try one, free: ${SITE}/play`,
    alt: "Find the whole ones. Three clay lamps on a dark table: a whole one, burning, between one broken on its left and one broken on its right.",
  },
  {
    id: "flower", name: "The flower",
    words: `Every round ends in a flower. One petal for each one they found, on the side where it stood. The outlines are the ones still waiting. This one is from a simulated player: 4 of 6 on the left, 6 of 6 on the right. ${SITE}/for-families`,
    alt: "One petal for each one they found. A flower with twelve petals on dark purple. All six on the right are filled. On the left four are filled and two are outlines. Simulated player.",
  },
  {
    id: "here", name: "I’m over here",
    words: `After a stroke, what “left” means can change. So don’t say “look left”. Sit on the side they miss, talk to them from there, and say “I’m over here”. More that helps at home, from Kessler Foundation’s guide in our words: ${SITE}/for-families`,
    alt: "Don’t say “look left”. Say “I’m over here”. A marigold tablecloth from above. A hand in a white sleeve reaches from the left for the hand of a man in a lilac jumper.",
    source: `Kessler Foundation, a guide for families: ${KESSLER}`,
  },
  {
    id: "search", name: "The search",
    words: `For therapists: see where they looked at home, and where they didn’t. Every search step by step, what the bell changed, and the next round set by you. No account, nothing to install. The example is made with simulated players: ${SITE}/doctor#demo`,
    alt: "Where they looked. Where they didn’t. A table from above. A numbered line joins eight lamps, most of them on the right. Four rings on the left were never found. Simulated player.",
  },
  {
    id: "berries", name: "The blueberries",
    words: `Count the blueberries. Done? Now, without looking back: what was on the left? Not sure? Your eyes were there. Your attention was somewhere else. After a stroke it can stay there all day. The fifteen-second version: ${SITE}/#notice-it`,
    alt: "Count the blueberries. A breakfast table from above. On the right, a bowl with eleven blueberries. On the left, a mug of tea, reading glasses, a pack of pills and a phone.",
  },
  {
    id: "line", name: "The starting line",
    words: `When the first words of every line go missing, a newspaper stops making sense. Some therapists put a bright line down that side of the page: go back until you see it, then begin. Ours is free to print. Ask theirs if it suits them. ${SITE}/print/starting-line.pdf`,
    alt: "Give the page an edge. An open book with a bright marigold strip down the left side of the page.",
  },
  {
    id: "pilot", name: "A place at the table",
    words: `We’re looking for a clinic to lead the first pilot of Purna. The question is small on purpose: can people with neglect use it safely and comfortably at home? Tested so far with simulated players. The plan is a draft, waiting for you to change it: ${SITE}/pilot`,
    alt: "There’s a place free at this table. A round marigold table from above. A man and a woman sit at it, and two chairs are empty. First pilot in preparation.",
  },
];
/** Covers, at the size each network asks for (checked on 23 December 2026). */
export const COVERS: { id: string; name: string; w: number; h: number }[] = [
  { id: "x", name: "X", w: 1500, h: 500 },
  { id: "linkedin-page", name: "LinkedIn, company page", w: 1512, h: 256 },
  { id: "linkedin-personal", name: "LinkedIn, your own profile", w: 1584, h: 396 },
  { id: "facebook", name: "Facebook page", w: 1702, h: 630 },
  { id: "youtube", name: "YouTube", w: 2560, h: 1440 },
];
/** Three pictures for a story, one after another: the plate, the turn, the home. */
export const STORIES: { id: string; name: string; alt: string }[] = [
  { id: "1-plate", name: "The plate", alt: "He left half his plate. A dinner plate from above, with the food on its left half untouched." },
  { id: "2-turn", name: "The turn", alt: "Turn it round, and he eats the rest. The same plate turned half way round, so the food is on the right." },
  { id: "3-home", name: "The home", alt: "You can’t turn the whole world round. A home from above, its left half in the dark. Practice for the side they miss." },
];

/** What's on paper, and the files it comes in. `for`: who it's meant for. */
export interface Sheet { id: string; name: string; line: string; files: [label: string, file: string][] }
export const PAPER: Sheet[] = [
  { id: "poster", name: "A poster for the waiting room", line: "Half a plate, three more signs, and who to tell. Its square code opens our guides.", files: [["A4", "purna-poster-a4.pdf"], ["Letter", "purna-poster-letter.pdf"]] },
  { id: "leaflet", name: "A leaflet for families", line: "What it is, what helps today, what to ask, and when it’s an emergency. Print it on both sides of one A4 sheet, flip on the short edge, and fold.", files: [["To print and fold", "purna-leaflet-to-fold.pdf"], ["To read on a screen", "purna-leaflet-to-read.pdf"]] },
  { id: "card", name: "Harsh’s card", line: "89\u00a0×\u00a051\u00a0mm, both sides, in printing inks, with 3\u00a0mm of bleed and marks that show where to cut.", files: [["For the printer", "purna-business-card.pdf"]] },
  { id: "letterhead", name: "A letterhead", line: "With a bright line down the left edge, so everyone knows where to start reading.", files: [["PDF", "purna-letterhead.pdf"], ["Word", "purna-letterhead.docx"]] },
  { id: "signature", name: "An email signature", line: "Open it, select it all, and paste it into your mail settings.", files: [["Web page", "purna-email-signature.html"]] },
];
