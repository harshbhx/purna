// The guides (/guides) and the help pages (/docs) are written in Markdown (web/src/content). While the site is built,
// scripts/guides.ts turns each one into the small tree below, so a page arrives with its words already in it and the
// browser never needs a Markdown reader. components/reading/prose.tsx draws the tree.
export type Inline =
  | string
  | ["b", ...Inline[]] | ["i", ...Inline[]] | ["code", string] | ["br"]
  | ["a", string, ...Inline[]]
  /** A word the glossary explains: its entry, then the words as they stand in the sentence. */
  | ["term", string, string];

/** What a coloured box is for. In Markdown these are GitHub's alerts: [!TIP], [!IMPORTANT], [!NOTE], [!WARNING], [!CAUTION]. */
export type BoxKind = "tip" | "important" | "note" | "warning" | "caution";

export type Block =
  | ["h2" | "h3", string, Inline[]]
  | ["p", Inline[]]
  /** Words in a list item that aren't a paragraph of their own. */
  | ["t", Inline[]]
  | ["ul", Block[][]]
  | ["ol", Block[][]]
  | ["table", Inline[][], Inline[][][]]
  | ["box", BoxKind, Inline[] | null, Block[]]
  /** A drawing by its name (components/reading/figures.tsx), what it shows, and an optional line under it. */
  | ["fig", string, string, Inline[] | null]
  | ["pre", string];

export type Shelf = "guides" | "docs";
/** Everything about a page but its words. */
export interface PageMeta {
  shelf: Shelf; id: string; path: string; title: string;
  /** Its name in menus and lists, when the title is too long for them. */
  menu: string;
  /** The name on the browser's tab and in a search result, where the title would be cut off or says too little alone. */
  tab?: string;
  description: string; group: string;
  /** The picture from the kit, and the colour it stands on (guides). */
  art: string | null; ground: "petal" | "dusk" | "marigold" | "night";
  /** The day its facts were last checked, as 2026-12-23, and the day it first appeared. */
  reviewed: string; published: string;
  minutes: number;
}
export interface Page extends PageMeta {
  lede: Inline[];
  /** The page in a few lines, for a reader in a hurry (help pages). */
  summary: Inline[][];
  toc: { id: string; words: string }[];
  blocks: Block[];
  /** Where the facts come from: drawn apart, at the end. */
  sources: Block[];
  terms: Record<string, [string, string]>;
  related: PageMeta[];
  /** No invitation to try a round (`invite: no`), where it has no place: a forgotten arm, driving, someone who's worn out. */
  quiet: boolean;
  prev: PageMeta | null; next: PageMeta | null;
}
/** One piece of a page the search can find: a heading and the words under it. */
export type Findable = [path: string, page: string, heading: string | null, words: string, keywords: string];

/** The words of a sentence, without what they do. */
export const words = (list: Inline[]): string =>
  list.map((x) => (typeof x === "string" ? x : x[0] === "br" ? " " : x[0] === "code" ? x[1] : x[0] === "term" ? x[2] : words(x.slice(x[0] === "a" ? 2 : 1) as Inline[]))).join("");

/** 2026-12-23 as "23 December 2026". */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${y}`;
}

/** The shelves, in the order they're shown. */
export const GUIDE_GROUPS = [
  { id: "understand", title: "What’s happening", line: "The word for it, and what it’s like from the inside." },
  { id: "home", title: "At home", line: "Small changes you can make today." },
  { id: "clinic", title: "With their therapist", line: "How it’s tested, what else there is, and what to ask." },
  { id: "you", title: "And you", line: "For whoever looks after them." },
] as const;
export const HELP_GROUPS = [
  { id: "families", title: "Families", line: "Your first round, your page, and what to do when something isn’t right." },
  { id: "therapists", title: "Therapists", line: "What you see, how it’s scored, and where it stops." },
  { id: "data", title: "Your data", line: "What’s kept, who can see it, and how to delete it." },
  { id: "research", title: "Research", line: "The studies behind Purna, and what nobody knows yet." },
  { id: "developers", title: "Developers", line: "How it’s built, and how to run it yourself." },
] as const;
