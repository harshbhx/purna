// The words of the two papers the person holds in their own hands: the information sheet and the consent form. They follow
// what people with aphasia told researchers makes a page easier to read (Herbert, Gregory and Haw, Aphasiology, 2019): one
// idea to a sentence, everyday words, the key words in bold, large letters, and no short forms like "don't". The numbers in
// brackets say which of the ten things ICMR asks a sheet to say (National Ethical Guidelines, 2017, Box 5.1) each part answers.
// **bold** is bold, ___ is a place the clinic fills in.
import { N } from "./plan";

export interface Part { h: string; /** Which of ICMR's ten it answers. */ icmr: number[]; p: string[]; list?: [string, string][]; /** Names and phone numbers, then an address. */ blanks?: string[]; where?: string; art?: "tablet" | "flower" }

/** The ten, in our words and in their order. The page shows a committee where the sheet says each. */
export const ICMR_ASKS = [
  "That it’s research", "What it’s for, and how it’s done", "How long it takes, how often, and how many people", "What good may come of it", "What could go wrong or feel bad",
  "How what’s kept is protected, and the limits of that", "Payment, and money back for expenses", "Free treatment, and more if harm is done", "That they can say no or leave, and lose nothing", "Who is behind it, and how to reach them",
];
export const SHEET: { title: string; under: string; open: string; parts: Part[] } = {
  title: "Before you decide",
  under: "The first pilot of Purna. A sheet for you and your family.",
  open: "Take this home. Ask someone to read it to you. You can say no.",
  parts: [
    {
      h: "What is this about?", icmr: [1, 2, 3], art: "tablet", p: [
        "This is **research**. We want to find out if people can use Purna **safely and comfortably at home**.",
        "Purna is **practice on a tablet**. You look for the whole things among the broken ones, on both sides of a table.",
        `We ask you because you had a stroke and you **miss things on one side**. Doctors call this neglect. **${N.finish} to ${N.start} people** will take part.`,
      ],
    },
    {
      h: "What do we not know?", icmr: [4], p: [
        "**Nobody knows yet if Purna helps in daily life.** Until now, only a computer has tested it. You would be one of the **first people** with neglect to try it.",
        "It may not help you. What we learn may help other people later.",
      ],
    },
    {
      h: "What would you do?", icmr: [2, 3, 7], art: "flower", p: [`It takes **${words(N.weeks)} weeks**. It costs you **nothing**. We pay back your travel. You are not paid to take part.`],
      list: [
        ["Week 1", "You come to the clinic **two times**. You do some tests on paper. A therapist shows you Purna. You take a tablet home."],
        ["Weeks 2 and 3", `You do **${words(N.sessions)} sessions at home**, ${N.minutes[0]} to ${N.minutes[1]} minutes each, with rests. Your family sits with you. The therapist phones once a week.`],
        ["Week 4", "You come to the clinic **once**. The same tests, and some questions."],
        [`${Words(N.checks)} times`, `You do a short check on the tablet **by yourself**. It takes ${words(N.checkMinutes)} minutes or less. We compare it with the tests on paper.`],
      ],
    },
    {
      h: "What could go wrong?", icmr: [5, 8], p: [
        "You may feel **tired** or **dizzy**. Your head, eyes or neck may hurt. You may feel sad when you miss things. **Then stop for the day.**",
        "**Call 112 at once** if you have a fit or you faint. Do the same if your face drops, an arm goes weak or your words come out wrong.",
        "If the pilot harms you, your **treatment is free**. ___ will pay for it, and for other losses that the harm causes.",
      ],
    },
    {
      h: "Do you have to take part?", icmr: [9], p: [
        "**No. It is your choice.** Take your time, and ask us anything first.",
        "If you say yes, you can still **stop at any time**. You do not have to say why.",
        "Your **usual care stays the same** if you say yes, if you say no, and if you stop. Keep going to your therapy. Keep taking your medicines.",
      ],
    },
    {
      h: "What do we keep about you?", icmr: [6], p: [
        "We use a **code**, not your name. The list of names **stays in the clinic**. Purna keeps what you found, when you found it, and how you felt. It never gets your name, your face or your address.",
        "What we keep under your code may be on computers **in other countries**. We take care of it, but no computer is perfectly safe.",
        "The clinic keeps the papers for ___ years. If you stop, you can ask us to **delete** your results.",
      ],
    },
    {
      h: "What happens after?", icmr: [6], p: [
        "You give the tablet back. You can still use Purna for free on a phone or a computer, if your therapist agrees.",
        "We will **tell you what we found**. We will publish it, good or bad. Nobody will be able to see that it was you.",
      ],
    },
    {
      h: "Who is behind this?", icmr: [10], p: [
        "Harsh Bhanushali, an engineering student, **made Purna** and wants it to do well. So Harsh does not do the tests, and does not see your name. An **ethics committee** must say yes before anyone joins. Its job is to protect you.",
      ],
    },
    {
      h: "Who can you ask?", icmr: [10], p: ["You can ask **anything, at any time**."],
      blanks: ["The doctor who leads", "Your therapist", "The ethics committee, if you feel badly treated"], where: "The clinic’s address",
    },
  ],
};
function words(n: number): string { return ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n); }
/** The same at the start of a sentence. */
export function Words(n: number): string { const w = words(n); return w.charAt(0).toUpperCase() + w.slice(1); }

export const CONSENT = {
  title: "Do you want to take part?",
  under: "Consent form for the first pilot of Purna",
  how: "Tick each line that is true for you. Someone can tick for you, if you ask them to.",
  lines: [
    "I read the information sheet, or someone **read it to me**.",
    "I had time to think. I asked my questions, and I **understood the answers**.",
    "I know that this is research. **Nobody knows yet if Purna helps.**",
    "I know what could go wrong, and **who to call**.",
    "I can **stop at any time**, without a reason. My usual care stays the same.",
    "I agree that my results are kept **under a code**, maybe in other countries, and published **without my name**.",
  ],
  yes: "Yes, I want to take part.",
  later: "You may ask me about other studies later.",
  /** For the clinician, before anyone signs (ICMR 5.3.7). */
  back: { h: "For the clinician: before anyone signs", p: "Ask the person to tell you, in their own words:", list: ["what they will do", "what nobody knows yet", "how they can stop"], done: "They told me all three." },
  signs: [
    { who: "The person", note: "A signature, or a thumbprint in the box.", thumb: true, ask: ["Name"] },
    { who: "Someone with them", note: "", ask: ["Name"], as: ["Family", "A witness who can read, if the person cannot. Not family, and not part of the pilot", "The person the law lets decide for them"] },
    { who: "The clinician who explained it", note: "", ask: ["Name and role"] },
  ],
  copies: "Two copies: one for the person, one for the clinic.",
} as const;

/** All the words of a paper as one text, without the marks: for counting how hard it is to read. */
export const sheetText = () => [SHEET.open, ...SHEET.parts.flatMap((s) => [s.h, ...s.p, ...(s.list ?? []).map(([, t]) => t)])].map((t) => t.replace(/\*\*/g, "").replace(/___/g, "The clinic")).join("\n");
