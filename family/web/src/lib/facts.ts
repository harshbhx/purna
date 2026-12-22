// The numbers the site quotes about itself, in one place so every page agrees. Change them here, then in README.md.
export const FACTS = {
  /** Personal emails sent to researchers and clinicians, one question each. */
  emails: 200,
  /** The countries and regions they work in. */
  countries: 26,
  /** Researchers and clinicians who wrote back (counted from the inbox on 22 Dec 2026). */
  repliers: 29,
  /** Pull requests merged from that feedback. */
  feedbackPrs: 18,
  /** Automated tests (engine, server, web components, end to end); main runs all of them. */
  tests: 424,
  /** The film (2 min 59 s), public on YouTube. The older 3-minute briefing for clinicians is https://youtu.be/wvKXAjDY38M. */
  video: "https://youtu.be/00wMHZuHJaA",
  compare: "https://github.com/harshbhx/purna/compare/v1.0-before-feedback...v2.0-after-feedback",
} as const;

/** Where people write to us. */
export const CONTACT = "harshbhx@gmail.com";
export const mailto = (subject: string) => `mailto:${CONTACT}?subject=${encodeURIComponent(subject)}`;

/** Everyone who agreed in writing to be named. Order: when they first wrote. None of them endorses Purna. */
export const NAMED: { name: string; place: string }[] = [
  { name: "Dr. Ivan De Boi", place: "University of Antwerp" },
  { name: "Dr. Peii Chen", place: "Kessler Foundation" },
  { name: "Dr. Sylvia Latarnik", place: "University Hospital Cologne" },
  { name: "Dr. Brigitte Kaufmann", place: "University of Lucerne" },
  { name: "Dr. Shay Ofir-Geva", place: "Loewenstein Rehabilitation Medical Center" },
  { name: "Dr. Edwin Dalmaijer", place: "University of Bristol" },
  { name: "Dr. Eugénie Lhommée", place: "CHU Grenoble Alpes" },
  { name: "Dr. Eleonora Grande", place: "IRCCS Neuromed" },
];
