// Every word on the family's page (/family), and the few a round shares with it, in the reader's language. The words live in
// lib/words, one file for each language; anything not translated yet shows in English (`say`). The therapist's page stays in
// English. Sentences made from numbers have their own functions, so each language keeps its own word order.
import { createContext, useContext } from "react";
import type { Lang } from "./lang";
import { measures } from "./session";
import type { SessionJson } from "./types";
import { EN, linesEn } from "./words/en";
import { everywhere } from "./words/everywhere";

export * from "./lang";

export const LangContext = createContext<Lang>("en");
export const useLang = () => useContext(LangContext);
export const locale = (l: Lang) => (l === "hi" || l === "gu" ? `${l}-IN` : l === "en" ? undefined : l);

export const STRINGS = everywhere(EN);
export const useT = () => STRINGS[useLang()];

/** How each language makes its lines from a round's numbers, so word order and plurals are right in each of them. */
export interface Grammar {
  preset: Record<string, string>;
  /** Four plain lines for the family (`right`: it's the right side they miss)... */
  lines: (s: SessionJson, right: boolean) => { label: string; value: string }[];
  /** ...and the same four with their numbers, under "All the numbers" after a round. */
  rows: (s: SessionJson, right: boolean) => { label: string; value: string }[];
  extras: { bisect: string; slips: string; rests: string; hand: string; felt: string; dev: (pct: number | null) => string; slipN: (n: number) => string; restN: (n: number, sec: number) => string; handN: (n: number, sec: number) => string };
}

const sideOf = (s: SessionJson) => s.settings?.side === "R";

/** English has none: its lines are in words/en. The others bring theirs (words/learn.ts). */
export const GRAMMAR: Partial<Record<Lang, Grammar>> = {};

/** What was found, in one plain sentence. */
export function foundWords(c: { leftHits: number; leftTotal: number; rightHits: number; rightTotal: number }, l: Lang): string {
  const t = STRINGS[l];
  return c.leftHits + c.rightHits === c.leftTotal + c.rightTotal ? t.allFound : t.found(c.leftHits, c.leftTotal, c.rightHits, c.rightTotal);
}

export const presetName = (p: string, l: Lang) => GRAMMAR[l]?.preset[p] ?? p.charAt(0).toUpperCase() + p.slice(1);

/** A round in a few plain lines for the family: what happened, and nothing graded. */
export const roundLines = (s: SessionJson, l: Lang): { label: string; value: string }[] =>
  GRAMMAR[l] ? [...GRAMMAR[l].lines(s, sideOf(s)), ...measuresIn(s, l).slice(4)] : [...linesEn(s, sideOf(s)), ...measures(s).slice(4)];

/** The plain-language measures in the session dialog, plus line halving, slips, pauses and how it felt when present. */
export function measuresIn(s: SessionJson, l: Lang): { label: string; value: string }[] {
  const g = GRAMMAR[l];
  if (!g) return [];
  const out = g.rows(s, sideOf(s));
  const x = g.extras;
  if (s.bisection) out.push({ label: x.bisect, value: x.dev(s.bisection.meanDevPct) });
  const slips = s.near.possibleSlips ?? 0;
  if (slips > 0) out.push({ label: x.slips, value: x.slipN(slips) });
  if (s.rest && s.rest.pauses > 0) out.push({ label: x.rests, value: x.restN(s.rest.pauses, Math.round(s.rest.pausedS)) });
  if (s.hand) out.push({ label: x.hand, value: x.handN(s.hand.asked, Math.round(s.hand.waitedS)) });
  if (s.comfort) out.push({ label: x.felt, value: STRINGS[l].felt(s.comfort) });
  return out;
}
