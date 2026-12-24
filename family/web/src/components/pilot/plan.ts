// The first pilot, in one place: what the page says and what the papers say (scripts/papers/pilot) both come from here, so a
// number can't be one thing on the screen and another on paper. It's a draft for a lead doctor to change. Nothing here names
// a hospital, a doctor, a date or a sum of money, because none of them is settled.
import { REPO } from "@/lib/facts";
import { SESSIONS } from "./line";

export const DRAFT = "Draft for your ethics committee to change";
/** At the top of every Hindi and Gujarati paper, in English and in the language itself. */
export const UNCHECKED = "Draft translation, not yet checked by a translator";
export const QUESTION = "Can people with neglect use Purna safely and comfortably at home, with their family beside them?";
/** Where it stands. The same words everywhere on the site. */
export const STANDS = "Tested so far with simulated players. The first pilot with people who have neglect is in preparation.";

/** Everything that is a number. */
export const N = {
  /** People with neglect who start, and how many must finish. */ start: 15, finish: 10,
  /** Healthy people of a similar age, and how often each does the check. */ healthy: 20, healthyChecks: 2,
  sessions: SESSIONS, minutes: [15, 20], weeks: 4, clinicVisits: 3, calls: 2, practised: 2,
  /** Purna's own check (Core/Check.ts): how often each person does it, how many whole lamps are on it, with as many broken
   *  ones, and the most minutes it takes. Four checks and four tables, so nobody meets a table twice. */
  checks: 4, lamps: 20, checkMinutes: 5,
  /** Of ten home sessions, on average. */ done: 8,
  /** This many people stopping because they felt unwell pauses the pilot. */ unwell: 3,
  /** System Usability Scale, out of 100. */ ease: 68,
} as const;
const minutes = `${N.minutes[0]} to ${N.minutes[1]} minutes`;

export const WEEKS = [
  { id: "before", when: "Before", where: "At the clinic", what: "At a usual visit, the clinic checks who can join. The information sheet goes home, to read with the family." },
  { id: "one", when: "Week 1", where: "At the clinic", what: "Two visits. They sign, and an assessor does the tests. Each time they do a short check, then practise with a therapist, who sets the level. A tablet goes home." },
  { id: "home", when: "Weeks 2 and 3", where: "At home", what: `Ten sessions of ${minutes}, rests included, with someone from the family beside them. Halfway, the check again. The therapist phones once a week.` },
  { id: "four", when: "Week 4", where: "At the clinic", what: "The same tests by the same assessor, the last check, a short questionnaire, and a talk about how it went." },
] as const;

export const JOIN = {
  can: ["have neglect after a stroke, on either side", "are stable, and can sit in a steady chair", "can do the task with one hand, once someone has shown them", "have someone at home to sit with them, who says yes too"],
  cannot: ["have ever had a seizure", "had the stroke fewer weeks ago than the lead doctor sets", "can’t see or hear well enough for it", "don’t have the lead doctor’s yes"],
};
/** People with a missing field of vision but no neglect. The two can look alike, so a study of what Purna measures needs them.
 *  This pilot isn't that study. */
export const LATER = {
  who: "People who lost part of their sight, but don’t have neglect",
  why: "The question is about people with neglect, and only they can answer it.",
  then: "The others come first in the study after it: can Purna’s check tell the two apart?",
};

/** Whoever sits with them ticks the card and answers questions about it, so they're in the study too. */
export const BESIDE = "Whoever sits with them at home takes part too: they’re asked as well, and can say no.";

export interface Measure { what: string; more?: string; when: string; who: string }
/** The three that answer the pilot's question. */
export const ANSWERS: Measure[] = [
  { what: "Sessions done, out of ten", when: "Every session", who: "Purna, and a card the family ticks" },
  { what: "Side effects: tired, dizzy or anything else", when: "Every session", who: "The person, the family and the therapist" },
  { what: "Ease of use", more: "System Usability Scale", when: "Week 4", who: "The family, with the person" },
];
/** The three a bigger study would need, tried out here. */
export const TRIED: Measure[] = [
  { what: "Neglect in daily life", more: "KF-NAP, or the newer KF-NAP Plus", when: "Before and after", who: "A trained assessor, who never sees the Purna results" },
  { what: "A cancellation test on paper", more: "Bells or Apples", when: "Before and after", who: "The same assessor" },
  { what: "Purna’s own check", more: `${N.lamps} whole lamps among ${N.lamps} broken ones, with no hints, ${N.checkMinutes} minutes at most`, when: "Twice in week 1, halfway and in week 4", who: "The person, with nobody helping" },
];
export const EXTRAS = ["a timed search that’s hard to learn by heart", "finding things on a real tray, with no bell"];

export const STOPS = [
  { what: "A session", when: "Dizziness, a headache, sore eyes, neck pain, unusual tiredness or a fall.", then: "Stop for the day. After a fall, or if it happens twice, the lead doctor decides whether they go on." },
  { what: "A person", when: "They want to stop, or their family wants them to.", then: "No reason needed, and their usual care stays as it is." },
  { what: "The whole pilot", when: "Anything serious that may be linked to Purna, or three people stopping because they felt unwell.", then: "It’s paused. The lead doctor and the ethics committee decide what’s next." },
] as const;
export const EMERGENCY = { h: "Call 112 at once", b: "For a seizure, fainting, a blow to the head, the worst headache ever, or any sign of a new stroke, such as suddenly missing much more. After that, no more Purna." };

export const CLINIC_BRINGS = ["A doctor who leads, and decides", "A therapist, for two sessions a person and one call a week", "An assessor, for the tests before and after", "A quiet room", "The people who might join", "The ethics committee"];
export const PURNA_BRINGS = ["The software, free, and set up for the plan", "Every number as a file, with the checks marked", "Help from Harsh, who built it"];
export const GRANT_BRINGS = ["Tablets", "The assessor’s fee", "Travel", "Forms and printing"];
/** What that comes to for a clinic, for everyone who starts. */
export const LOAD = { sessions: N.start * N.practised, calls: N.start * N.calls, tests: N.start * 2, checks: N.healthy * N.healthyChecks };

/** How long each step takes. No dates: they depend on the clinic and its committee. */
export const STEPS = [
  { t: "A clinic agrees to lead", long: "" },
  { t: "The plan, the information sheet and the consent forms are written together", long: "About a month" },
  { t: "The clinic’s ethics committee reviews all of it, healthy volunteers included", long: "Usually one to three months" },
  { t: "After its written yes, the pilot goes on the public registry, before anyone joins", long: "At least two weeks" },
  { t: "The healthy volunteers play, which also shows how long the bell should wait", long: "A few weeks" },
  { t: "The pilot. Any change or harm goes back to the committee", long: "About three months" },
  { t: "The results, written together and published whatever they say", long: "About a month" },
] as const;

/** What would make a bigger study worth doing: all four, agreed before the start. The lead doctor decides the numbers. */
export const BIGGER = [
  { id: "finish", t: `At least ${N.finish} people finish`, b: `With at least ${N.done} in 10 of their home sessions done.` },
  { id: "harm", t: "No serious harm from Purna", b: `And fewer than ${N.unwell} people stop because they felt unwell.` },
  { id: "ease", t: `Families give it ${N.ease} or more out of 100`, b: "For ease of use. That’s about average on that scale." },
  { id: "again", t: "The therapists would use it again", b: "Every therapist who took part is asked." },
] as const;
/** If nobody out of `n` is seriously harmed, the true chance of it could still be this high (95% confidence, one-sided). */
export const couldStillBe = (n: number) => 1 - 0.05 ** (1 / n);

/** The languages the papers come in: how each writes itself, and what a clinic calls it. */
export const LANGS = [{ id: "en", name: "English", english: "English" }, { id: "hi", name: "हिन्दी", english: "Hindi" }, { id: "gu", name: "ગુજરાતી", english: "Gujarati" }] as const;
export interface PaperOnPage { file: string; t: string; pages: 1 | 2; b: string; /** Its name in Hindi and Gujarati, when it comes in them. */ own?: { hi: string; gu: string } }
/** The papers in web/public/print, made by scripts/papers/pilot. A translation has the same name with -hi or -gu after it. */
export const PAPERS: PaperOnPage[] = [
  { file: "pilot-plan", t: "The plan", pages: 2, b: "Everything on this page, on two pages, for a file or a meeting." },
  { file: "pilot-information-sheet", t: "The information sheet", pages: 2, b: "For the person and the family. Large print, made to be read aloud.", own: { hi: "जानकारी वाला पर्चा", gu: "માહિતીવાળો કાગળ" } },
  { file: "pilot-consent-form", t: "The consent form", pages: 1, b: "For the person, someone from the family or a witness, and the clinician.", own: { hi: "सहमति का फ़ॉर्म", gu: "સંમતિનું ફોર્મ" } },
  { file: "pilot-home-card", t: "The home card", pages: 1, b: "For the fridge: ten sessions to tick, when to stop, and who to call.", own: { hi: "फ़्रिज वाला कार्ड", gu: "ફ્રિજ પરનું કાર્ડ" } },
  { file: "pilot-volunteers", t: "The volunteers’ paper", pages: 2, b: `For the ${N.healthy} healthy people: what it is on the front, the form on the back.`, own: { hi: "स्वस्थ लोगों का पर्चा", gu: "તંદુરસ્ત લોકોનો કાગળ" } },
  { file: "pilot-visit-form", t: "The visit form", pages: 1, b: "What the assessor writes down, once before and once after." },
];
/** Every sentence of the translations beside its way back into English, for whoever checks them. */
export const SIDE_BY_SIDE = `${REPO}/blob/main/docs/pilot-translations.md`;

/** Where the rules come from. Each one was opened and read. */
export const SOURCES = {
  icmr: { label: "ICMR, National Ethical Guidelines, 2017", href: "https://ethics.ncdirindia.org/asset/pdf/ICMR_National_Ethical_Guidelines.pdf" },
  forms: { label: "ICMR’s common forms for ethics committees", href: "https://ethics.ncdirindia.org/Common_forms_for_Ethics_Committee.aspx" },
  committees: { label: "Registration of ethics committees, ICMR Bioethics Unit", href: "https://ethics.ncdirindia.org/Registration_of_EC_reviewing.aspx" },
  ctri: { label: "Clinical Trials Registry of India, questions and answers", href: "https://ctri.nic.in/Clinicaltrials/faq.php" },
  consort: { label: "CONSORT extension for pilot and feasibility trials, 2016", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5076380/" },
  rossit: { label: "Rossit and others, UEA", href: "https://research-portal.uea.ac.uk/en/publications/efficacy-of-home-based-visuomotor-feedback-training-in-stroke-pat/" },
  aware: { label: "Kortte and Hillis", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3039433" },
  sus: { label: "MeasuringU, from about 500 studies", href: "https://measuringu.com/sus/" },
  zero: { label: "Eypasch and others, BMJ, 1995", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2550668" },
  kfnap: { label: "KF-NAP at Kessler Foundation", href: "https://kesslerfoundation.org/guide-spatial-neglect-healthcare-professionals-assessment-tools" },
  kfnapTime: { label: "Shirley Ryan AbilityLab", href: "https://www.sralab.org/rehabilitation-measures/catherine-bergego-scale-kessler-foundation-neglect-assessment-process" },
  kfnapPlus: { label: "Chen, Boukrina and Rusco, 2026", href: "https://doi.org/10.1080/23279095.2026.2729519" },
  aphasia: { label: "Herbert, Gregory and Haw, 2019", href: "https://eprints.whiterose.ac.uk/id/eprint/140934" },
  falls: { label: "Chen and others, 2015", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4519421" },
  seizures: { label: "A review of 128 studies, 2023", href: "https://doaj.org/article/61eb6837ea194f9a896517436d04e9a0" },
} as const;
