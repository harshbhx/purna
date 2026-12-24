// Every page that says something about a family's rounds, drawn from the real components, and what's written on it, one piece of text at
// a time: what's seen, and what a screen reader is told (its labels).
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppCtx, type FamilyApp } from "@/components/family/app";
import { Rounds } from "@/components/family/rounds";
import { Today } from "@/components/family/today";
import { Everyone } from "@/components/clinic/everyone";
import { PeopleList } from "@/components/clinic/people";
import { PersonPage } from "@/components/clinic/person-page";
import { SummarySheet } from "@/components/purna/summary-sheet";
import { WeekLine } from "@/components/purna/play/week-line";
import type { Person } from "@/lib/clinic";
import { mark } from "@/lib/clinic";
import { starters } from "@/lib/family-note";
import { foundWords, LangContext, roundLines } from "@/lib/i18n";
import { progressNote } from "@/lib/progress-note";
import { therapistRows, toCard } from "@/lib/session";
import type { DoctorData, Me, SessionJson } from "@/lib/types";
import { LISTED } from "../../src/lib/round";
import type { Family } from "./people";

const NOTHING = async () => {}, ENTITY: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", "#x27": "'", nbsp: "\u00a0" };
const plain = (s: string) => s.replace(/&(amp|lt|gt|quot|#x27|nbsp);/g, (_, e: string) => ENTITY[e]).replace(/\s+/g, " ").trim();
/** What's written on a page: each paragraph, heading, cell, button and label by itself. */
export function wordsOf(html: string): string[] {
  const labels = [...html.matchAll(/ (?:aria-label|aria-valuetext|title)="([^"]*)"/g)].map((m) => plain(m[1]));
  const shown = html.replace(/<textarea\b[\s\S]*?<\/textarea>/g, "").replace(/<(svg|style)\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g, "").replace(/<\/?(p|div|li|ul|ol|dt|dd|dl|h1|h2|h3|td|th|tr|table|thead|tbody|caption|figure|figcaption|section|summary|details|button|label|option|select|form|fieldset|legend|nav|a|text|title|header|footer|article|main|blockquote|input|textarea|br)\b[^>]*>/g, "\n")
    // Two things beside each other with nothing between them are two pieces of text: "José" and "5 of 7 days".
    .replace(/([^\s>])(?:<[^>]+>)+(?=[^\s<.,;:)])/g, "$1\n").replace(/<[^>]+>/g, "");
  return [...shown.split("\n").map(plain), ...labels].filter(Boolean);
}
const html = (e: ReactElement) => renderToStaticMarkup(e), draw = (e: ReactElement) => wordsOf(html(e));
/** The cells of the table that begins with this, row by row. */
export function tableIn(page: string, open: string): string[][] {
  const at = page.indexOf(open); if (at < 0) return [];
  return [...page.slice(at, page.indexOf("</table>", at)).matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<(t[hd])\b[^>]*>([\s\S]*?)<\/\1>/g)].map((c) => plain(c[2].replace(/<span class="sr-only">[\s\S]*?<\/span>/g, "").replace(/<[^>]+>/g, ""))));
}

/** The family's page as the server answers it, and the therapist's. */
export const meOf = (f: Family): Me => ({ patient: { name: f.name, createdAt: f.createdAt }, sessions: f.rounds.slice(0, LISTED.rounds).map(toCard), total: f.rounds.length, notes: f.notes, shares: [], ended: [], plan: f.plan, standing: f.standing, amount: f.amount, noticed: f.noticed });
export const doctorOf = (f: Family): DoctorData => ({ patient: { name: f.name }, expiresAt: f.expiresAt, sessions: f.rounds.slice(0, LISTED.rounds), total: f.rounds.length, notes: f.notes, plan: f.plan, standing: f.standing, amount: f.amount, noticed: f.noticed });

export interface Pages { today: string[]; rounds: string[]; week: string[]; clinic: string[]; list: string[]; everyone: string[]; sheet: string[]; note: string; /** The same two as they're drawn, for their tables. */ html: { clinic: string; sheet: string }; starters: { id: string; text: string }[]; each: { s: SessionJson; words: string; lines: string[]; rows: [string, string][] }[] }
/** Everything there is to read about them. `Date` has to say f.now by then. */
export function pagesOf(f: Family, { seen = true, each = 6 } = {}): Pages {
  const me = meOf(f), d = doctorOf(f), person: Person = { id: "abc123", token: "t", name: f.name, expiresAt: f.expiresAt, openedAt: "", ...(seen && f.rounds[1] ? { seen: mark(f.rounds[1].sessionId) } : {}) };
  const app: FamilyApp = { me, demo: false, familyKey: "k", own: false, to: (tab, round) => `/family#${tab}${round ? `/${round}` : ""}`, leaveExample: () => {}, here: {}, keep: () => {}, noticed: { days: f.noticed, ever: (all = []) => all, on: (day) => f.noticed.find((n) => n.day === day)?.kinds ?? [], tap: () => {}, said: "" }, shares: [], setShares: () => {}, ended: [], setEnded: () => {}, full: new Map(), reload: NOTHING };
  const family = (e: ReactElement) => draw(<LangContext.Provider value="en"><AppCtx.Provider value={app}>{e}</AppCtx.Provider></LangContext.Provider>);
  const clinic = html(<PersonPage person={person} data={d} mode="clinic" actions={{ savePlan: NOTHING, clearPlan: NOTHING, saveAmount: NOTHING, sendNote: NOTHING, takeBack: NOTHING }} />), sheet = html(<SummarySheet name={f.name} sessions={d.sessions} plan={f.plan} standing={f.standing} amount={f.amount} notes={f.notes} noticed={f.noticed} />);
  return {
    html: { clinic, sheet }, today: family(<Today />), rounds: family(<Rounds />), week: draw(<WeekLine page={me} lang="en" />),
    clinic: wordsOf(clinic), sheet: wordsOf(sheet),
    list: draw(<PeopleList people={[{ person, data: d }]} at={null} big onOpen={() => {}} onEdit={() => {}} />), everyone: draw(<Everyone people={[{ person, data: d }]} onOpen={() => {}} />),
    note: progressNote({ name: f.name, sessions: d.sessions, plan: f.plan, standing: f.standing, amount: f.amount, noticed: f.noticed, headings: true }),
    starters: d.sessions.length ? starters(f.name, d) : [],
    each: f.rounds.slice(0, each).map((s) => ({ s, words: foundWords(toCard(s), "en"), lines: roundLines(s, "en").map((l) => `${l.label}: ${l.value}`), rows: therapistRows(s) })),
  };
}
