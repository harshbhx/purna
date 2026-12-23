// The numbers the site quotes about itself, in one place so every page agrees. Change them here, then in README.md.
export const FACTS = {
  /** Personal emails sent to researchers and clinicians, one question each. */
  emails: 200,
  /** The countries and regions they work in. */
  countries: 26,
  /** Researchers and clinicians who wrote back (counted from the inbox on 22 Dec 2026). */
  repliers: 29,
  /** Pull requests merged from that feedback. */
  feedbackPrs: 19,
  /** The film (2 min 59 s), public on YouTube. The older 3-minute briefing for clinicians is https://youtu.be/wvKXAjDY38M. */
  video: "https://youtu.be/00wMHZuHJaA",
} as const;

/** Where Purna lives. One place to change when it moves (docs/15-MOVING-HOUSE.md lists the rest). */
export const SITE = "https://purna.byharsh.cv";
/** The code, open for anyone to read. */
export const REPO = "https://github.com/harshbhx/purna";
/** Where people write to us. */
export const CONTACT = "harshbhx@gmail.com";
export const mailto = (subject: string) => `mailto:${CONTACT}?subject=${encodeURIComponent(subject)}`;

/** Kessler Foundation's guide for families, the source of the advice on /for-families and on the family's page. */
export const KESSLER = "https://kesslerfoundation.org/guide-spatial-neglect-stroke-survivors-and-family-caregivers";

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
