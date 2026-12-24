// The words of the papers people hold in their own hands: the information sheet, the consent form with what's kept about them
// on its back, the card for the fridge, the last questions, and the paper for healthy volunteers. They follow what people with aphasia told researchers makes a page easier to read (Herbert,
// Gregory and Haw, Aphasiology, 2019): one idea to a sentence, everyday words, the key words in bold, large letters, and no
// short forms like "don't". The Hindi and Gujarati ones (words-hi.ts, words-gu.ts) have the same shape and the same numbers, so
// nothing can be left out of them. **bold** is bold, ___ is a place the clinic fills in, and __ a short one, for a number.
import { N } from "./plan";

export type Lang = "en" | "hi" | "gu";
export interface Part {
  h: string; /** Which of the ten things ICMR asks for it answers (National Ethical Guidelines, 2017, Box 5.1). */ icmr: number[]; p: string[];
  list?: [string, string][]; /** Names and phone numbers, then an address. */ blanks?: string[]; where?: string; art?: "flower" | "lamps";
}
export interface Sheet { title: string; under: string; open: string; parts: Part[] }
export interface Sign { who: string; note: string; thumb?: true; /** What stands under the first line. */ ask: string; /** Who it can be. */ as?: string[] }
export interface Form { title: string; under: string; how: string; lines: string[]; yes: string; signs: Sign[]; copies: string }
export interface Consent extends Form { later: string; /** For the clinician, before anyone signs (ICMR 5.3.7). */ back: { h: string; p: string; list: string[]; done: string } }
export interface Card {
  title: string; under: string; before: [string, string][]; day: string; felt: [string, string, string]; other: string;
  /** Halfway through the ten. */ half: string; today: [string, string]; now: [string, string]; calls: [string, string, string, string];
}
/** What's kept about someone, on a page that can be read alone: India's rules for personal data ask for that (2025, rule 3). */
export interface Notice { title: string; under: string; kept: [string, string][]; parts: { h: string; p: string }[]; /** Who answers for it, with a phone number. */ who: string }
/** The last questions: the person first, then the ten lines of the System Usability Scale for whoever sat with them. */
export interface Last {
  title: string; under: string;
  first: { h: string; asks: { q: string; a: string[] }[] };
  then: { h: string; how: string; ends: [string, string]; lines: string[] };
  more: { h: string; asks: string[] };
  /** For the clinic: how the ten lines make a number out of 100. */ sum: string;
}
/** All the papers people hold, in one language. */
export interface Papers {
  lang: Lang;
  /** At the top of every translated paper: that no translator has checked it. Empty in English. */ unchecked: string;
  /** What each one is called, and the small words beside a line or at the foot. {n} and {of} are the page and how many there are. */
  names: { sheet: string; consent: string; card: string; last: string; volunteers: string };
  small: { page: string; version: string; phone: string; code: string; signature: string; date: string; thumb: string; yes: string; no: string };
  sheet: Sheet; consent: Consent; notice: Notice; card: Card; last: Last; volunteers: Sheet & { form: Form };
}

/** The ten, in our words and in their order. The page shows a committee where each sheet says them. */
export const ICMR_ASKS = [
  "That it’s research", "What it’s for, and how it’s done", "How long it takes, how often, and how many people", "What good may come of it", "What could go wrong or feel bad",
  "How what’s kept is protected, and the limits of that", "Payment, and money back for expenses", "Free treatment, and more if harm is done", "That they can say no or leave, and lose nothing", "Who is behind it, and how to reach them",
];

function words(n: number): string { return ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n); }
/** The same at the start of a sentence. */
export function Words(n: number): string { const w = words(n); return w.charAt(0).toUpperCase() + w.slice(1); }

/** What everyone is told in the same words, on both sheets. */
const HARM = "If the study harms you, your **treatment is free**. ___ will pay for it, and for other losses that the harm causes.";
const STAYS = "The tablet does **not use the internet**. What it keeps **stays on it**. At your last visit, the clinic copies it and wipes the tablet.";
const PAPERS_KEPT = "The clinic keeps the papers for __ years. If you stop, you can ask us to **delete** your results.";
const SCREEN = "The tablet is a screen like a large phone, not a pill.";
const KEPT = "I read **what you keep about me**, or someone read it to me. I agree to it, and to a report **without my name**.";

export const SHEET: Sheet = {
  title: "Before you decide",
  under: "The first small study of Purna. A sheet for you and your family.",
  open: "Take this home. Ask someone to read it to you. You can say no.",
  parts: [
    {
      h: "What is this about?", icmr: [1, 2, 3], p: [
        "This is **research**: can people use Purna **safely and comfortably at home**?",
        `Purna is **practice on a tablet**. ${SCREEN} It shows whole things and broken ones on a table. You look for the whole ones, on both sides.`,
        `We ask you because you had a stroke and you **miss things on one side**. Doctors call this neglect. **${N.finish} to ${N.start} people** will take part.`,
      ],
    },
    {
      h: "What do we not know?", icmr: [4], p: [
        "**Nobody knows yet if Purna helps in daily life.** Until now, only a computer has tested it. People may have tried it on the website. Nobody has studied how it went. You would be one of the **first people** in a study.",
        "It may not help you. What we learn may help other people later.",
      ],
    },
    {
      h: "What would you do?", icmr: [2, 3, 7], art: "flower", p: [`It takes **${words(N.weeks)} weeks**. It costs you **nothing**, even if the tablet breaks. We pay back your travel. You are not paid to take part.`],
      list: [
        ["Week 1", "You come to the clinic **two times**. You do a test on paper. We watch how you do everyday things, like eating. A therapist shows you Purna. You take the tablet home."],
        ["Weeks 2 and 3", `You do **${words(N.sessions)} sessions at home**, on most days. Each is about ${words(N.searching)} minutes of looking, with rests. Your family sits with you. The therapist phones once a week.`],
        ["Week 4", "You come to the clinic **once**. The same tests, and some questions."],
        [`${Words(N.checks)} times`, `You do a short check on the tablet **by yourself**. It takes ${words(N.checkMinutes)} minutes or less. We compare it with the test on paper.`],
      ],
    },
    {
      h: "What could go wrong?", icmr: [5, 8], p: [
        "You may feel **tired** or **dizzy**, and you could fall. Your head, eyes or neck may hurt. You may feel sad when you miss things. **Then stop for the day.**",
        "If you have a fit, faint, or hit your head in a fall, your family must **call 112 at once**. The same if your face drops, an arm goes weak or your words come out wrong. And if you suddenly cannot see well or lose your balance.",
        HARM,
      ],
    },
    {
      h: "Do you have to take part?", icmr: [9], p: [
        "**No. It is your choice.** Take your time, and ask us anything first.",
        "If you say yes, you can still **stop at any time**. You do not have to say why. Whoever sits with you at home takes part too. They can also say no, or stop.",
        "Your **usual care stays the same** if you say yes, if you say no, and if you stop. Keep going to your therapy. Keep taking your medicines.",
      ],
    },
    {
      h: "What do we keep about you?", icmr: [6], p: [
        "We use a **code**, not your name. The list of names **stays in the clinic**. The tablet keeps what you found and when, which side you looked at, and how you felt. It never gets your name, your face or your address. The camera is off unless you switch it on, and its pictures never leave the tablet.",
        STAYS, PAPERS_KEPT, "The page “What we keep about you” says all of it.",
      ],
    },
    {
      h: "What happens after?", icmr: [6], p: [
        "You give the tablet back. You can still use Purna for free on a phone or a computer, if your therapist agrees.",
        "We will **tell you what we found**. We will publish it, good or bad. Nobody who reads it will know that it was you.",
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

export const CONSENT: Consent = {
  title: "Do you want to take part?",
  under: "Consent form for the first small study of Purna",
  how: "Tick each line that is true for you. Someone can tick for you, if you ask them to.",
  lines: [
    "I read the information sheet, or someone **read it to me**.",
    "I had time to think. I asked my questions, and I **understood the answers**.",
    "I know that this is research. **Nobody knows yet if Purna helps.**",
    "I know what could go wrong, and **who to call**.",
    "I can **stop at any time**, without a reason. My usual care stays the same.",
    KEPT,
  ],
  yes: "Yes, I want to take part.",
  later: "You may ask me about other studies later.",
  back: { h: "For the clinician: before anyone signs", p: "Ask the person to tell you, in their own words:", list: ["what they will do", "what nobody knows yet", "how they can stop"], done: "They told me all three." },
  signs: [
    { who: "The person", note: "A signature, or a thumbprint in the box.", thumb: true, ask: "Name" },
    { who: "Someone with them", note: "", ask: "Name", as: ["Family. I agree to take part too, and I can stop at any time", "A witness who can read, if the person cannot. Not family, and not part of the study", "The person the law lets decide for them. The clinic has seen the paper that says so"] },
    { who: "The clinician who explained it", note: "", ask: "Name and role" },
  ],
  copies: "Two copies: one for the person, one for the clinic.",
};

/** On the back of the consent form, and complete by itself. */
export const NOTICE: Notice = {
  title: "What we keep about you",
  under: "For the first small study of Purna. This page says all of it, and you keep a copy.",
  kept: [
    ["Your name, age and phone number", "So that the clinic can call you. They **stay in the clinic**, locked away."],
    ["Your stroke and your tests", "Which side you miss, and how each test went. To set the end beside the start."],
    ["What you do on the tablet", "What you found and when, which side you looked at, and how you felt. To see if people can use Purna safely and comfortably."],
    ["What you tell us", "On the phone and at the end. For the same reason."],
  ],
  parts: [
    { h: "Where is it kept?", p: "In the clinic, under a **code** and not your name. The tablet has only the code. It does **not use the internet**, and the clinic wipes it after your last visit. After __ years the clinic destroys everything." },
    { h: "Who sees it?", p: "Your therapist, and the doctor who leads. Whoever does the tests sees only the tests. The ethics committee may check. Harsh, who made Purna, gets results **with a code only**, after the last person has finished. What we publish has **no names**." },
    { h: "What can you do?", p: "You can **see it**, and have it put right. You can **take your yes back** at any time: say so, or phone. It is as easy as saying yes. Then we stop. If you want, we delete your results, as long as they are not published. Your usual care stays the same." },
    { h: "What if something goes wrong?", p: "If someone sees what they should not, we **tell you at once**. If you are not happy with what we do, tell us. You get an answer **within 90 days**. If that does not help, you can complain to the Data Protection Board of India." },
  ],
  who: "Who answers for this",
};

/** For whoever sits beside them, so it speaks to the family. */
export const CARD: Card = {
  title: `${Words(N.sessions)} sessions at home`,
  under: "Put this on the fridge. After each session, colour in a petal and tick how it felt.",
  before: [
    ["Sit down first", "A steady chair with a back. Sound on, nothing hot or sharp on the table."],
    ["Sit beside them", "For the whole session. Don’t point. Finding it is the practice."],
    ["Take rests", `About ${words(N.searching)} minutes of looking in all, and rests in between. Then that’s it for the day.`],
    ["The tablet", "Charge it at night. It needs no internet. If it breaks, phone the clinic: you don’t pay."],
  ],
  day: "Day", felt: ["Fine", "Tired", "Dizzy"], other: "Anything else",
  half: `**Halfway, a check.** ${Words(N.checkMinutes)} minutes at most, no bell. Sit with them, but don’t help with this one.`,
  today: ["Stop for today", "If they’re dizzy or very tired, or their head, eyes or neck hurt. **After a fall, or if it happens twice, phone the clinic** before the next one. Either of you can stop for good at any time, and needn’t say why."],
  now: ["Call 112 at once", "For a fit, fainting, a blow to the head, the worst headache ever, or any sign of a new stroke: **the face drops on one side, an arm goes weak, words come out wrong,** balance or sight suddenly goes, or they suddenly miss much more. After that, no more Purna."],
  calls: ["The therapist phones on ___ and ___", "Your therapist ___", "The clinic ___", "Back to the clinic on ___"],
};

/** The ten lines are John Brooke's (1986), with "Purna" for "this system" and "awkward" for "cumbersome": he reports that neither
 *  changes the result, and that the second is easier for people whose first language isn't English. */
export const LAST: Last = {
  title: "How was it?",
  under: "There are no right answers. If it was bad, please say so.",
  first: {
    h: "First, the person who practised",
    asks: [
      { q: "How was practising at home?", a: ["Good", "All right", "Bad"] },
      { q: "Was it comfortable?", a: ["Yes", "Mostly", "No"] },
      { q: "Would you go on with it?", a: ["Yes", "Not sure", "No"] },
    ],
  },
  then: {
    h: "Then, whoever sat with them",
    how: "One box in each line. **1** means you do not agree at all. **5** means you fully agree.",
    ends: ["No, not at all", "Yes, fully"],
    lines: [
      "I think that I would like to use Purna frequently.", "I found Purna unnecessarily complex.", "I thought Purna was easy to use.",
      "I think that I would need the support of a technical person to be able to use Purna.", "I found the various functions in Purna were well integrated.",
      "I thought there was too much inconsistency in Purna.", "I would imagine that most people would learn to use Purna very quickly.", "I found Purna very awkward to use.",
      "I felt very confident using Purna.", "I needed to learn a lot of things before I could get going with Purna.",
    ],
  },
  more: { h: "In your own words, both of you", asks: ["What was the hardest thing?", "What should change first?"] },
  sum: "For the clinic: lines 1, 3, 5, 7 and 9 count their number less 1. Lines 2, 4, 6, 8 and 10 count 5 less their number. Add them up, times 2.5.",
};

/** Both parts of one paper, as ICMR describes a consent document: the sheet, then the form (5.2.2). For healthy people of a
 *  similar age, who do Purna's check twice. */
export const VOLUNTEERS: Sheet & { form: Form } = {
  title: "Would you help us?",
  under: "The first small study of Purna. A sheet for healthy people.",
  open: "Take your time, and ask us anything. You can say no.",
  parts: [
    {
      h: "What is this about?", icmr: [1, 2, 3], art: "lamps", p: [
        "This is **research**. Purna is practice for people who **miss things on one side** after a stroke. It runs on a tablet: a screen like a large phone, not a pill.",
        `It has a **short check**. You look for ${N.lamps} whole lamps among ${N.lamps} broken ones. How many you find is your number. On another day, the number can change by chance. We want to know **how much**.`,
        `So we ask **${N.healthy} healthy people** to do it ${words(N.healthyChecks)} times. They are about as old as the people who had a stroke.`,
      ],
    },
    {
      h: "What would you do?", icmr: [2, 3, 7], p: [
        `You come to the clinic **${words(N.healthyChecks)} times**, a few days apart. Someone shows you how it works. Then you do the check **by yourself**. It takes **${words(N.checkMinutes)} minutes or less**. The whole visit takes about __ minutes.`,
        "It costs you **nothing**. We pay back your travel. You are not paid to take part.",
        "Please say no if you have **ever had a stroke or a fit**.",
      ],
    },
    {
      h: "What does your number say about you?", icmr: [4], p: [
        "**Nothing about your health.** This is not a test of your health, your eyes or your memory. A low number does **not** mean that something is wrong with you. If we see something a doctor should look at, we will tell you, and help you to see one.",
        "It will not help you yourself. It helps us to understand the numbers of people who had a stroke.",
      ],
    },
    {
      h: "What could go wrong?", icmr: [5, 8], p: [
        "It is like looking at a phone for a few minutes. Your eyes may get tired. If you do not feel well, **stop, and tell the person with you**.",
        HARM,
      ],
    },
    {
      h: "Do you have to take part?", icmr: [9], p: [
        "**No. It is your choice.** You can **stop at any time**. You do not have to say why.",
        "If you say no, **nothing changes** for you or your family: not your care here, and not your work.",
      ],
    },
    {
      h: "What do we keep about you?", icmr: [6], p: [
        "We use a **code**, not your name. The list of names **stays in the clinic**, with your age. The tablet keeps what you found and when, which side you looked at, and how you felt. It does **not use the internet**, and it never gets your name, your face or your address.",
        PAPERS_KEPT, "You can see what we keep, have it put right, or **take your yes back**. Tell us, or phone.",
        `We will **tell you what we found** from all ${N.healthy} people together. We will publish it without names, good or bad.`,
      ],
    },
    {
      h: "Who is behind this?", icmr: [10], p: [
        "Harsh Bhanushali, an engineering student, **made Purna** and wants it to do well. So Harsh does not do the checks with you, and does not see your name. An **ethics committee** must say yes before anyone joins. Its job is to protect you.",
      ],
    },
    {
      h: "Who can you ask?", icmr: [10], p: [],
      blanks: ["The doctor who leads", "The ethics committee, if you feel badly treated"], where: "The clinic’s address",
    },
  ],
  form: {
    title: "Do you want to take part?",
    under: "Consent form for healthy volunteers",
    how: "Tick each line that is true for you.",
    lines: [
      "I read this paper, or someone **read it to me**. I asked my questions, and I **understood the answers**.",
      "I know that this is research. It is **not a test of my health**.",
      "I have never had a stroke or a fit.",
      "I can **stop at any time**, without a reason. **Nothing changes** for me.",
      "I agree that my results are kept **under a code**, and published **without my name**.",
    ],
    yes: "Yes, I want to take part.",
    signs: [
      { who: "You", note: "A signature, or a thumbprint in the box.", thumb: true, ask: "Name" },
      { who: "A witness who can read, if you cannot", note: "Not family, and not part of the study.", ask: "Name" },
      { who: "The person who explained it", note: "", ask: "Name and role" },
    ],
    copies: "Two copies: one for you, one for the clinic.",
  },
};

export const EN: Papers = {
  lang: "en", unchecked: "",
  names: { sheet: "Information sheet", consent: "Consent form", card: "Home card", last: "Last questions", volunteers: "Healthy volunteers" },
  small: { page: "page {n} of {of}", version: "Clinic’s version", phone: "phone", code: "Code", signature: "Signature", date: "Date", thumb: "Thumbprint", yes: "Yes", no: "No" },
  sheet: SHEET, consent: CONSENT, notice: NOTICE, card: CARD, last: LAST, volunteers: VOLUNTEERS,
};

/** Every piece of text in a paper, with the way to it, like "sheet.parts.2.p.0". A translation has to have the same ones. */
export function lines(of: unknown, at = ""): [string, string][] {
  if (typeof of === "string") return of ? [[at, of]] : [];
  if (typeof of !== "object" || !of) return [];
  return Object.entries(of).filter(([k]) => k !== "art" && k !== "lang").flatMap(([k, v]) => lines(v, at ? `${at}.${k}` : k));
}
/** The words of a sheet as one text, without the marks: for counting how hard it is to read. */
export const sheetText = (sheet: Sheet = SHEET) => [sheet.open, ...sheet.parts.flatMap((s) => [s.h, ...s.p, ...(s.list ?? []).map(([, t]) => t)])].map((t) => t.replace(/\*\*/g, "").replace(/___/g, "The clinic").replace(/__/g, "ten")).join("\n");
