// What somebody chose for their sheets, and how that stands in the address: /paper#C3&right opens many small cups for someone
// who misses the right, freshly dealt every time, and /paper#C3-4827 opens that very sheet. Nothing is kept on the device.
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { readSettings, USUAL } from "@/lib/play-settings";
import type { Side } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import { another, nameOf, pile, readName, type SheetId, type Step } from "./deal";
import { PAPERS, type Paper } from "./sheet";

export type Many = 1 | 5 | 10;
export interface Choice { s: SheetId; many: Many; side: Side; line: boolean; paper: Paper }
/** The sheet that's on the page before anyone has opened it. */
export const START: Choice = { s: { thing: "flowers", step: 2, number: 4827 }, many: 1, side: "L", line: true, paper: "a4" };

/** `exact`: with the sheet's number, so it's the same one again. */
export function toAddress(c: Choice, exact: boolean): string {
  const name = nameOf(c.s);
  return `#${[exact ? name : name.split("-")[0], c.side === "R" && "right", c.many > 1 && `${c.many}-sheets`, !c.line && "no-line"].filter(Boolean).join("&")}`;
}
export function fromAddress(hash: string): { c: Omit<Partial<Choice>, "s"> & { s: Omit<SheetId, "number"> & { number?: number } } } | null {
  const [first, ...rest] = hash.replace(/^#/, "").replace(/%26/gi, "&").split("&"), exact = readName(first), loose = exact ?? readName(`${first}-1000`);
  if (!loose) return null;
  const many = rest.map((r) => /^(5|10)-sheets$/.exec(r)?.[1]).find(Boolean);
  return { c: { s: exact ?? { thing: loose.thing, step: loose.step }, side: rest.includes("right") ? "R" : "L", line: !rest.includes("no-line"), many: (many ? Number(many) : 1) as Many } };
}

/** Letter in the countries that use it, A4 everywhere else. Many people outside America have their browser in American English,
 *  so the clock has to agree. */
export const guessPaper = (language: string, zone: string): Paper => (/-(US|CA|MX|PH|CL|CO|VE|CR|GT|PA|DO|PR|SV|HN|NI)\b/i.test(language) && /^(America|US|Canada|Mexico|Asia\/Manila|Pacific\/Honolulu)\b/.test(zone) ? "letter" : "a4");

export interface Desk {
  c: Choice; sheets: SheetId[];
  /** Which sheet of the pile lies on top. */ at: number;
  /** The one that's sliding off, and how often that has happened. */ leaving: { s: SheetId; c: Choice } | null; turn: number;
  /** False until the page has come to life. */ live: boolean;
  /** What the printer gets, and what the page shows of it. It follows a moment behind `c`, and catches up before anything prints. */ job: Choice;
  change: (patch: Partial<Omit<Choice, "s">> & { thing?: SheetId["thing"]; step?: Step }) => void;
  deal: () => void; next: () => void; open: (s: SheetId) => void; print: () => void; left: () => void;
}
interface State { c: Choice; at: number; leaving: Desk["leaving"]; turn: number; exact: boolean; touched: boolean }

/** `still`: nothing slides or flies. */
export function useDesk(still: boolean): Desk {
  const [st, setSt] = useState<State>({ c: START, at: 0, leaving: null, turn: 0, exact: false, touched: false }), [live, setLive] = useState(false), [job, setJob] = useState(START);
  const now = useRef(st.c); now.current = st.c;
  /** A change that puts another sheet on top. */
  const swap = useCallback((next: (was: State) => Partial<State>) => setSt((was) => ({ ...was, leaving: still ? null : { s: pile(was.c.s, was.c.many)[was.at], c: was.c }, turn: was.turn + 1, touched: true, ...next(was) })), [still]);
  useEffect(() => {
    const read = (first: boolean) => {
      const asked = fromAddress(location.hash)?.c;
      if (!asked && !first) return;
      const usual = first && !asked ? readSettings() : null;           // what this device already practises with, on /play
      setSt((was) => {
        const base: Choice = { ...was.c, ...(usual && { side: usual.side }), ...(first && { paper: guessPaper(navigator.language, Intl.DateTimeFormat().resolvedOptions().timeZone ?? "") }), ...asked, s: was.c.s };
        const thing = asked?.s.thing ?? (usual && usual.theme !== USUAL.theme ? usual.theme : was.c.s.thing);
        return { c: { ...base, s: { thing, step: asked?.s.step ?? was.c.s.step, number: asked?.s.number ?? another(was.c.s.number) } }, at: 0, leaving: null, turn: was.turn + 1, exact: asked?.s.number !== undefined, touched: false };
      });
    };
    read(true); setLive(true);
    const on = () => read(false);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => { if (st.touched) history.replaceState(null, "", toAddress(st.c, st.exact)); }, [st]);
  // The sheets for the printer and their key are drawn once the new one lies still, so nothing stutters while it's dealt.
  useEffect(() => { const t = setTimeout(() => startTransition(() => setJob(st.c)), still ? 150 : 1300); return () => clearTimeout(t); }, [st.c, still]);
  // However it's started, from the button or the browser's own menu, the printer gets what's on the screen, under the sheet's name.
  useEffect(() => {
    let title = "";
    const before = () => { flushSync(() => setJob(now.current)); title = document.title; document.title = `Purna ${nameOf(now.current.s)}`; }, after = () => { if (title) document.title = title; };
    window.addEventListener("beforeprint", before); window.addEventListener("afterprint", after);
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, []);
  const sheets = useMemo(() => pile(st.c.s, st.c.many), [st.c.s, st.c.many]);
  return {
    c: st.c, sheets, at: st.at, leaving: st.leaving, turn: st.turn, live, job,
    change: useCallback(({ thing, step, ...rest }) => {
      if (step) swap((w) => ({ c: { ...w.c, s: { ...w.c.s, step } }, at: 0, exact: false }));
      else setSt((w) => ({ ...w, c: { ...w.c, ...rest, s: thing ? { ...w.c.s, thing } : w.c.s }, at: rest.many ? 0 : w.at, touched: true }));
    }, [swap]),
    deal: useCallback(() => swap((w) => ({ c: { ...w.c, s: { ...w.c.s, number: another(w.c.s.number) } }, at: 0, exact: false })), [swap]),
    next: useCallback(() => swap((w) => ({ at: (w.at + 1) % w.c.many })), [swap]),
    open: useCallback((s) => swap((w) => ({ c: { ...w.c, s }, at: 0, exact: true })), [swap]),
    left: useCallback(() => setSt((w) => ({ ...w, leaving: null })), []),
    print: useCallback(() => { flushSync(() => setJob(now.current)); window.print(); }, []),
  };
}
export const paperCss = (p: Paper) => `@page{size:${PAPERS[p].css};margin:0}`;
