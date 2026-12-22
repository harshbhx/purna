// The words on Purna's public pages (home, families, therapists, devices, about), one file per language. The shape is
// the contract: a language that misses a line doesn't compile. Researchers' feedback stays in English (their meaning was
// checked with them in English) and is marked lang="en" on the page.

/** Headsets and glasses Purna is coming to, in the order they're shown. The id is what "Tell me when" stores. */
export const DEVICE_IDS = ["quest", "specs", "galaxy", "metaglasses"] as const;
export type DeviceId = (typeof DEVICE_IDS)[number];

export interface SiteText {
  nav: { how: string; families: string; therapists: string; devices: string; about: string; help: string; code: string; yours: string; start: string; menu: string; main: string; home: string; skip: string };
  hero: {
    look: string; left: string; body: string; start: string; startXr: string; film: string; ready: string; honest: string;
    /** Under the table: before anything is touched, when the hint comes, and once every whole lamp is lit. */
    tap: string; bell: string; whole: string;
    picture: string;
  };
  neglect: {
    h: string; p1: string; p2: string; source: string;
    ask: string; hint: string; exact: string; off: (pct: number, side: "left" | "right") => string; them: string; again: string; lineLabel: string;
  };
  how: { h: string; lede: string; steps: { t: string; b: string; alt: string }[]; cta: string };
  devices: {
    h: string; lede: string; now: string; nowT: string; nowB: string; soon: string; more: string;
    list: Record<DeviceId, { name: string; line: string; state: string; body: string }>;
  };
  notify: {
    h: string; b: string; device: string; email: string; send: string; sending: string; done: (device: string) => string; again: string;
    badEmail: string; failed: string; undo: string; undone: string; privacy: string; privacyLink: string;
  };
  who: { familiesT: string; familiesB: string; familiesL: string; therapistsT: string; therapistsB: string; therapistsL: string; familyAlt: string; therapistAlt: string; example: string };
  people: { h: string; body: (n: { emails: number; countries: number; repliers: number; changes: number }) => string; thanks: string; caveat: string; more: string; said: string; changed: string };
  truth: { h: string; known: string; unknown: string; knownItems: string[]; unknownItems: string[]; next: string; nextLink: string };
  close: { h: string };
  footer: {
    line: string; emergency: string; product: string; help: string; purna: string; language: string; theme: string; light: string; dark: string; rights: string;
    links: { start: string; devices: string; families: string; therapists: string; code: string; safety: string; carers: string; guide: string; numbers: string; report: string; about: string; research: string; privacy: string; terms: string; access: string; source: string; film: string };
  };
  missing: { h: string; lede: string; home: string; link: string };
  code: { h: string; lede: string; code: string; name: string; namePh: string; open: string; opening: string; errCode: string; errName: string; example: string; or: string; noCode: string };
  families: {
    h: string; lede: string; example: string; seeH: string; points: { t: string; b: string }[];
    firstH: string; first: { t: string; b: string }[]; emergency: string; safety: string;
    faqH: string; faq: { q: string; a: string }[];
  };
  therapists: {
    h: string; lede: string; example: string; seeH: string; see: { t: string; b: string }[];
    setH: string; setB: string; set: string[];
    pilotH: string; pilotB: string; pilotAsk: string; pilotList: string[]; pilotCta: string; brief: string; guide: string;
  };
  devicesPage: { h: string; lede: string; picture: string; pictureAlt: string; nowH: string; now: { t: string; b: string }[]; soonH: string; soonB: string; soonPicture: string; soonPictureAlt: string; tryH: string; tryB: string; tryCta: string; marks: string };
  about: {
    h: string; lede: string; whoH: string; who: string[]; beliefsH: string; beliefs: { t: string; b: string }[];
    storyH: string; story: { d: string; t: string }[]; feedbackH: string; feedbackB: string; showAll: (n: number) => string; showFew: string; contactH: string; contactB: string;
  };
}
