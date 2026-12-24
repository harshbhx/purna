// The words on the pages families read (home, families, devices, and the frame around every page), one file per language.
// The shape is the contract: a language that misses a line doesn't compile. Pages for professionals (therapists, science,
// about, brand, updates, guides, help) are in English only and keep their words in their own files.
import type { Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";

/** Headsets and glasses Purna is coming to, in the order they're shown. The id is what "Tell me when" stores. */
export const DEVICE_IDS = ["quest", "specs", "galaxy", "metaglasses"] as const;
export type DeviceId = (typeof DEVICE_IDS)[number];
/** The signs of neglect the home page shows, in order; each has its own picture. */
export const SIGN_IDS = ["plate", "tea", "pills", "book", "clock", "daisy"] as const;
export type SignId = (typeof SIGN_IDS)[number];
/** What leaves the breakfast table while the visitor counts. */
export const GONE_IDS = ["tea", "glasses", "pills", "phone"] as const;
export type GoneId = (typeof GONE_IDS)[number];

export interface SiteText {
  /** The line under the name. */
  tagline: string;
  nav: { how: string; families: string; therapists: string; science: string; devices: string; about: string; guides: string; help: string; code: string; yours: string; start: string; menu: string; main: string; home: string; skip: string; close: string };
  lang: { button: string; h: string; note: string; ask: string };
  /** The film at the top: four lines, a few words under three of them, and what its pictures show. */
  hero: { lines: [string, string, string, string]; sub: string; is: string; homeSub: string; ready: string; honest: string; turn: string; start: string; startXr: string; therapist: string; picture: string; eaten: string; home: string };
  show: { h: string; round: Shown; family: Shown; therapist: Shown; example: string };
  notice: {
    h: string; lede: string; task: string; start: string; during: string; ask: string; right: string; wrong: string; gone: string;
    names: Record<GoneId, string>; explain: string; again: string; picture: string;
  };
  signs: { h: string; lede: string; list: Record<SignId, string>; common: string; source: string; foot: string };
  how: { h: string; lede: string; steps: { t: string; b: string; alt: string }[]; cta: string };
  /** What can lie on the table, by its id in the engine (Core/PurnaTypes THEMES). */
  table: { h: string; b: string; names: Record<Theme, string>; alt: (name: string) => string };
  garden: { h: string; b: string; first: string; last: string; caption: string; alt: string };
  who: { familiesT: string; familiesB: string; familiesL: string; therapistsT: string; therapistsB: string; therapistsL: string };
  people: { h: string; body: (n: { emails: number; countries: number; repliers: number; changes: number }) => string; thanks: string; caveat: string; more: string };
  truth: { h: string; known: string; unknown: string; knownItems: string[]; unknownItems: string[]; next: string; nextLink: string };
  devices: {
    h: string; lede: string; now: string; nowT: string; nowB: string; soon: string; more: string;
    list: Record<DeviceId, { name: string; /** Where it stands, in four or five words. */ short: string; line: string; state: string; body: string }>;
  };
  notify: {
    h: string; b: string; device: string; email: string; send: string; sending: string; done: (device: string) => string; again: string;
    badEmail: string; failed: string; undo: string; undone: string; privacy: string; privacyLink: string;
  };
  faq: { h: string; list: { q: string; a: string }[] };
  close: { h: string; b: string };
  footer: {
    line: string; emergency: string; product: string; learn: string; company: string; legal: string; theme: string; light: string; dark: string; rights: string; made: string;
    links: {
      start: string; devices: string; families: string; therapists: string; code: string; guides: string; science: string; help: string; carers: string; safety: string;
      about: string; brand: string; updates: string; contact: string; source: string; privacy: string; terms: string; security: string; access: string;
      results: string; pilot: string; partners: string; trust: string; paper: string; testers: string;
    };
  };
  missing: { h: string; lede: string; home: string; link: string };
  /** In place of a page that can't be reached without the internet. */
  offline: { h: string; lede: string; again: string };
  /** In place of a page that went wrong. */
  broken: { h: string; b: string };
  /** Opening the family's page on another device. `inviteB` names the tab and the button that show the invite, in the words that
   *  page has for them. `noCode`: for a family that hasn't got a page. */
  code: { h: string; lede: string; inviteH: string; inviteB: (family: string, show: string) => string; codeH: string; codeB: string; code: string; name: string; nameEx: string; open: string; opening: string; errCode: string; errName: string; example: string; noCode: string; /** This device's own page, and a copy of one from a file. */ own: (name: string) => string; ownOpen: string; copyH: string; copyB: string; copyOpen: string; copyBad: string; /** A page has come to this device meanwhile. */ copyHas: string; /** In an app on an Apple device's home screen that has no page: it can't see Safari's (lib/home-app.ts). */ appH: string; appB: string; play: string };
  families: {
    h: string; lede: string; start: string; example: string;
    helpH: string; helpB: string; helpSource: string; help: { t: string; b: string }[];
    seeH: string; seeB: string; see: { t: string; b: string }[];
    firstH: string; first: { t: string; b: string }[]; emergency: string; safety: string;
    printH: string; printB: string; /** /paper: a new sheet every time. */ sheets: { t: string; b: string; cta: string }; card: { t: string; b: string; cta: string }; line: { t: string; b: string; cta: string };
  };
  devicesPage: { h: string; lede: string; nowH: string; now: { t: string; b: string }[]; soonH: string; soonB: string; tryH: string; tryB: string; tryCta: string; marks: string; views: { quest: string; specs: string }; any: AnyHeadset };
}
/** The part of the devices page for a headset of any kind: the three kinds there are, a test of one's own, and which have
 *  been played on in a simulator (data/headsets.json). */
export interface AnyHeadset {
  h: string; lede: string; kinds: { t: string; b: string; which: string }[]; foot: string;
  /** Leads to /look, where anybody can. */ look: string; setup: string; report: { h: string; lines: string[]; foot: string };
  listH: string; listB: string; asOf: (day: string) => string;
  opens: { own: string; clear: string; room: string; phone: string }; presses: { hands: string; controllers: string; eyes: string; head: string; tap: string }; rounds: (n: number) => string; /** On a phone the list begins with a few. */ all: (n: number) => string;
}
interface Shown { t: string; b: string; alt: string }
