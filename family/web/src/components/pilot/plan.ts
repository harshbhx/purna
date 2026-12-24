// The first pilot, in one place: what the page says and what the papers say (scripts/papers/pilot) both come from here, so a
// number can't be one thing on the screen and another on paper. It's a draft for a lead doctor to change. Nothing here names
// a hospital, a doctor, a date or a sum of money, because none of them is settled.
import { REPO } from "@/lib/facts";
import { SESSIONS } from "./line";

export const DRAFT = "Draft for the lead doctor to change";
/** At the top of every Hindi and Gujarati paper, in English and in the language itself. */
export const UNCHECKED = "Draft translation, not yet checked by a translator";
export const QUESTION = "Can people with neglect use Purna safely and comfortably at home, with their family beside them?";
/** Where it stands. The same words everywhere on the site. */
export const STANDS = "Tested so far with simulated players. The first pilot with people who have neglect is in preparation.";

/** Everything that is a number. */
export const N = {
  /** People with neglect who start, and how many must finish. */ start: 15, finish: 10,
  /** Healthy people of a similar age, and how often each does the check. */ healthy: 20, healthyChecks: 2,
  /** `searching`: the minutes of looking in one session, in several rounds. `minutes`: the same with its rests. */
  sessions: SESSIONS, searching: 10, minutes: [15, 20], weeks: 4, clinicVisits: 3, calls: 2, practised: 2,
  /** Purna's own check (Core/Check.ts): how often each person does it, how many whole lamps are on it, with as many broken
   *  ones, and the most minutes it takes. Four checks and four tables, so nobody meets a table twice. */
  checks: 4, lamps: 20, checkMinutes: 5,
  /** Enough for two people a week, who each have one for about three weeks. */ tablets: 6,
  /** Of ten home sessions, on average. */ done: 8,
  /** This many people stopping because they felt unwell pauses the pilot. */ unwell: 3,
  /** System Usability Scale, out of 100. */ ease: 68,
} as const;
const minutes = `${N.minutes[0]} to ${N.minutes[1]} minutes`;

export const WEEKS = [
  { id: "before", when: "Before", where: "At the clinic", what: "At a usual visit, the clinic checks who can join. The information sheet goes home, to read with the family." },
  { id: "one", when: "Week 1", where: "At the clinic", what: "Two visits. They sign, and an assessor does the tests. Each time they do a short check, then practise with a therapist, who sets the level. A tablet goes home." },
  { id: "home", when: "Weeks 2 and 3", where: "At home", what: `Ten sessions, on most days, with someone from the family beside them. Each is about ten minutes of searching in several rounds, ${minutes} with its rests. Halfway, the check again. The therapist phones once a week.` },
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
/** What a bigger study would need, tried out here. */
export const TRIED: Measure[] = [
  { what: "How many are asked, can join, say yes and finish", when: "From the first day", who: "The therapist, on one list" },
  { what: "Neglect in daily life", more: "KF-NAP or KF-NAP Plus, or the Catherine Bergego Scale if nobody is trained in those", when: "Before and after", who: "An assessor, who never sees the Purna results" },
  { what: "A cancellation test on paper", more: "Bells or Apples", when: "Before and after", who: "The same assessor" },
  { what: "Purna’s own check", more: `${N.lamps} whole lamps among ${N.lamps} broken ones, with no hints, ${N.checkMinutes} minutes at most`, when: "Twice in week 1, halfway and in week 4", who: "The person, with nobody helping" },
];

/** The start drawn by lot: how many weeks of usual care each third of the people wait before the first practice. */
export const WAITS = [1, 2, 3] as const;
/** Calls more than the plan has: one in every week of waiting. */
export const LOT_CALLS = WAITS.reduce((n, w) => n + (w * N.start) / WAITS.length, 0);
/** In how many of a hundred such pilots a change would show, when something goes wrong on six days in ten and practice brings that
 *  down to three: at once, or slowly over the two weeks. Simulated: scripts/papers/pilot/lot.py prints them. */
export const LOT_SHOWS = { atOnce: 86, slowly: 12 } as const;
/** What the lead doctor could add, what each would give, and its price. The lot comes first: it's the one worth talking about. */
export interface Choice { id: string; t: string; gives: string; /** The lot needs a longer word. */ how?: string; costs: string }
export const CHOICES: Choice[] = [
  {
    id: "lot", t: "Let a lot decide when each person starts at home",
    gives: "A first hint about daily life, which nothing else in this pilot can give.",
    how: "After the first visit everyone waits one, two or three weeks, drawn by lot, before they practise at all. From that visit on, the family counts one everyday thing a day, such as food left on one side of the plate, and someone phones once a week. If the count changes when practice starts, and not before, in one person after another, it’s unlikely to be healing. Only a large, quick change would show.",
    costs: `No more visits. ${LOT_CALLS} more calls for ${N.start} people, one to three more weeks for each of them, and a tick a day for the family.`,
  },
  { id: "live", t: "See each round as it happens", gives: "The therapist can open every round the same day, and needn’t wait for the last visit.", costs: "The tablets go online, and Purna’s server may handle coded results outside India. The papers would have to say so." },
  { id: "later", t: "One more call, after three months", gives: "Whether they still use it, and whether anything went wrong since.", costs: `${N.start} calls, and results three months later.` },
  { id: "timed", t: "A timed search that’s hard to learn by heart", gives: "Experts suggested it: it shows whether they only learned the task.", costs: "A few more minutes at both test visits." },
  { id: "tray", t: "Finding things on a real tray, with no bell", gives: "Experts suggested this too: whether anything carries over from the screen to a table.", costs: "A few more minutes at both test visits, and a tray." },
];

export const STOPS = [
  { what: "A session", when: "Dizziness, a headache, sore eyes, neck pain, unusual tiredness or a fall.", then: "Stop for the day. After a fall, or if it happens twice, the lead doctor decides whether they go on." },
  { what: "A person", when: "They want to stop, or their family wants them to.", then: "No reason needed, and their usual care stays as it is." },
  { what: "The whole pilot", when: "Anything serious that may be linked to Purna, or three people stopping because they felt unwell.", then: "It’s paused. The lead doctor and the ethics committee decide what’s next." },
] as const;
export const EMERGENCY = { h: "Call 112 at once", b: "For a seizure, fainting, a blow to the head, the worst headache ever, or any sign of a new stroke, such as suddenly missing much more. After that, no more Purna." };

/** What that comes to for a clinic, for everyone who starts. */
export const LOAD = { sessions: N.start * N.practised, calls: N.start * N.calls, tests: N.start * 2, checks: N.healthy * N.healthyChecks };

/** What it takes, in minutes each time and how often: our own estimate, because nobody has run it. The lead doctor corrects it. */
export interface Job { t: string; each: number; times: number }
export const JOBS: { who: string; does: Job[] }[] = [
  { who: "The lead doctor", does: [
    { t: "Go through the plan with us, and change it", each: 240, times: 1 },
    { t: "The application and the meeting", each: 180, times: 1 },
    { t: "Say yes or no to each person who’d join", each: 10, times: N.start },
    { t: "Go over the list, once a week", each: 15, times: 13 },
    { t: "The results, written up with us", each: 240, times: 1 },
  ] },
  { who: "A therapist", does: [
    { t: "Learn Purna, and check the tablets", each: 120, times: 1 },
    { t: "Practise with each person, twice", each: 45, times: LOAD.sessions },
    { t: "Phone each family, twice", each: 10, times: LOAD.calls },
    { t: "The last talk, and the tablet back", each: 20, times: N.start },
  ] },
  { who: "An assessor", does: [{ t: "The tests, before and after", each: 60, times: LOAD.tests }] },
  { who: "Any helper", does: [{ t: "The healthy people’s checks", each: 15, times: LOAD.checks }] },
];
export const hours = (j: Job) => (j.each * j.times) / 60;
/** Hours the way people say them: 2½, not 2.5. */
export const said = (n: number) => `${Math.floor(n) || ""}${({ 0: "", 25: "¼", 5: "½", 75: "¾" } as Record<number, string>)[Number(String(n % 1).slice(2)) || 0] ?? ""}`;
/** Everything one of them does, to the nearest hour. */
export const total = (does: Job[]) => Math.round(does.reduce((n, j) => n + hours(j), 0));
/** How long until the last person has finished, in weeks, when so many join a week. */
export const lasts = (aWeek: number) => Math.ceil(N.start / aWeek) + N.weeks;

/** What a lead doctor wants to know before saying yes: what it costs, what could go wrong, and what comes of it. The page and
 *  the printed page say it in the same words. No sums of money: none is settled. */
export const COSTS: [string, string][] = [
  ["Your clinic", "Those hours, a quiet room, and your committee’s fee. You or your clinic would be the sponsor, who answers for the treatment of any harm. Ask your committee about cover first."],
  ["A small grant, which we look for", "Tablets, the assessor’s fee, travel, translators and printing. It isn’t there yet, and nobody joins before it is."],
  ["Purna", "Nothing, for the pilot. Later, families never pay. The plan is that clinics would, by the month, and that isn’t settled yet."],
];
export const WRONG: [string, string][] = [
  [`We don’t find ${N.start} people.`, `At two a week the last one finishes after ${lasts(2)} weeks, at one a week after ${lasts(1)}.`],
  ["Someone feels ill, or falls.", "They sit, never alone, and stop at the first sign. Anything serious reaches your committee within 24 hours."],
  ["The regulator wants to agree first.", "It may see Purna as a medical device. We ask in writing before your committee meets."],
  ["It’s one student’s work.", "The tablets need neither the internet nor Harsh, and the code is open."],
];
export const GETS: [string, string][] = [
  ["Your own study.", "You’d be its lead investigator. The results belong to your clinic, and you can publish them without asking us, whatever they say."],
  ["The papers, already written:", "the protocol, the consent papers in three languages, every form, and a draft answer to each question on the committee’s application."],
  ["What a real trial needs to know:", "how many can join, how many finish, and what gets in their way."],
];

/** How long each step takes, in words and in months (at least, at most). No dates: they depend on the clinic and its committee. */
export const STEPS = [
  { t: "A clinic agrees to lead", long: "", months: [0, 0] },
  { t: "The plan and the papers are changed until they’re right, and the regulator is asked whether it has to agree too", long: "About a month", months: [1, 1] },
  { t: "The clinic’s ethics committee reviews all of it, healthy volunteers included", long: "Usually one to three months", months: [1, 3] },
  { t: "After its written yes, the pilot goes on the public registry, before anyone joins", long: "At least two weeks", months: [0.5, 0.5] },
  { t: "The healthy volunteers play, which also shows how long the bell should wait", long: "A few weeks", months: [0.5, 1] },
  { t: "The pilot. Any change or harm goes back to the committee", long: "About three months, if two people join a week", months: [3, 3] },
  { t: "The results, written together and published whatever they say", long: "About a month", months: [1, 1] },
] as const;
/** From a clinic's yes to the results, in whole months. */
export const MONTHS = [0, 1].map((i) => Math.round(STEPS.reduce((n, s) => n + s.months[i], 0)));

/** What would make a bigger study worth doing: all four, agreed before the start. The lead doctor decides the numbers. */
export const BIGGER = [
  { id: "finish", t: `At least ${N.finish} people finish`, b: `With at least ${N.done} in 10 of their home sessions done.` },
  { id: "harm", t: "No serious harm from Purna", b: `And fewer than ${N.unwell} people stop because they felt unwell.` },
  { id: "ease", t: `Families give it ${N.ease} or more out of 100`, b: "For ease of use. That’s about average on that scale." },
  { id: "again", t: "The therapists would use it again", b: "Every therapist who took part is asked." },
] as const;
/** The chance that a problem `p` of all people would have turns up at least once among `n`. It's what a pilot this small is good for. */
export const wouldShow = (p: number, n: number = N.start) => 1 - (1 - p) ** n;
/** If nobody out of `n` is seriously harmed, the true chance of it could still be this high (95% confidence, one-sided). */
export const couldStillBe = (n: number) => 1 - 0.05 ** (1 / n);

/** The languages the papers come in: how each writes itself, and what a clinic calls it. */
export const LANGS = [{ id: "en", name: "English", english: "English" }, { id: "hi", name: "हिन्दी", english: "Hindi" }, { id: "gu", name: "ગુજરાતી", english: "Gujarati" }] as const;
export interface PaperOnPage { file: string; t: string; pages: number; b: string; /** It also comes in Hindi and Gujarati. */ own?: true }
/** The papers in web/public/print, made by scripts/papers/pilot, by who needs them. A translation has the same name with -hi or
 *  -gu after it. The first one is the page a lead doctor decides on. */
export const SHELVES: { id: string; h: string; list: PaperOnPage[] }[] = [
  { id: "lead", h: "For whoever leads it", list: [
    { file: "pilot-for-the-doctor", t: "One page for the lead doctor", pages: 1, b: "The hours, the cost, the risks, and what you’d get." },
    { file: "pilot-dissertation", t: "As a dissertation", pages: 1, b: "For a student and a guide: three sizes to choose from." },
    { file: "pilot-plan", t: "The protocol", pages: 6, b: "The whole plan, with all that ICMR asks a protocol to say." },
    { file: "pilot-committee-form", t: "The committee’s form, answered", pages: 3, b: "A draft answer to every question on ICMR’s application." },
  ] },
  { id: "people", h: "For the people who take part", list: [
    { file: "pilot-information-sheet", t: "The information sheet", pages: 2, b: "Large print, made to be read aloud to the person.", own: true },
    { file: "pilot-consent-form", t: "The consent form", pages: 2, b: "The form in front. On the back, what we keep about them.", own: true },
    { file: "pilot-home-card", t: "The home card", pages: 1, b: "Ten sessions to tick, when to stop, and who to call.", own: true },
    { file: "pilot-last-questions", t: "The last questions", pages: 1, b: "How it was: the person first, then whoever sat with them.", own: true },
    { file: "pilot-volunteers", t: "The volunteers’ paper", pages: 2, b: `For the ${N.healthy} healthy people: what it is, and their form.`, own: true },
  ] },
  { id: "folder", h: "For the clinic’s folder", list: [
    { file: "pilot-one-person", t: "One person’s record", pages: 2, b: "For the therapist: who can join, each visit and every call." },
    { file: "pilot-visit-form", t: "The visit form", pages: 1, b: "For the assessor, once before and once after." },
    { file: "pilot-harm-form", t: "If someone is harmed", pages: 1, b: "What happened, who’s been told, and by when." },
    { file: "pilot-list", t: "The list", pages: 1, b: "Everyone who was asked, one line each." },
  ] },
];
export const PAPERS = SHELVES.flatMap((s) => s.list);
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
  bergego: { label: "Shirley Ryan AbilityLab", href: "https://www.sralab.org/rehabilitation-measures/catherine-bergego-scale" },
  lot: { label: "Bouwmeester and Jongerling, 2020", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7004358" },
  home: { label: "Health Research Authority, UK", href: "https://www.hra.nhs.uk/planning-and-improving-research/application-summaries/research-summaries/can-we-use-c-sight-for-spatial-neglect-in-stroke-survivors-homes/" },
  software: { label: "CDSCO, guidance on medical device software, 2026", href: "https://www.cdsco.gov.in/opencms/export/sites/CDSCO_WEB/Pdf-documents/Guidance-document-on-Medical-Device-Software-under-MDR-2017.pdf" },
  devices: { label: "CDSCO, questions and answers on medical devices", href: "https://cdsco.gov.in/opencms/export/sites/CDSCO_WEB/Pdf-documents/mdfaq24.pdf" },
  data: { label: "Digital Personal Data Protection Rules, 2025", href: "https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf" },
  icmrForm: { label: "ICMR’s common forms", href: "https://www.icmr.gov.in/icmrobject/custom_data/1702885305_common_forms.pdf" },
  zero: { label: "Eypasch and others, BMJ, 1995", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2550668" },
  kfnap: { label: "KF-NAP at Kessler Foundation", href: "https://kesslerfoundation.org/guide-spatial-neglect-healthcare-professionals-assessment-tools" },
  kfnapTime: { label: "Shirley Ryan AbilityLab", href: "https://www.sralab.org/rehabilitation-measures/catherine-bergego-scale-kessler-foundation-neglect-assessment-process" },
  kfnapPlus: { label: "Chen, Boukrina and Rusco, 2026", href: "https://doi.org/10.1080/23279095.2026.2729519" },
  aphasia: { label: "Herbert, Gregory and Haw, 2019", href: "https://eprints.whiterose.ac.uk/id/eprint/140934" },
  falls: { label: "Chen and others, 2015", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4519421" },
  seizures: { label: "A review of 128 studies, 2023", href: "https://doaj.org/article/61eb6837ea194f9a896517436d04e9a0" },
} as const;
