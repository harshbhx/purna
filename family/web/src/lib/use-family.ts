// The family page on this device, if there is one, for a round about to be played: its name, the rounds saved there, how much
// practice is suggested, and what their therapist chose. A choice for one round is either waiting, being played, or gone. One that
// stands is there for every round of practice, and comes after it.
import { useCallback, useEffect, useReducer, useRef } from "react";
import { api, getKey } from "./api";
import { dizzySince, warmUpFelt } from "./follow";
import { readHere } from "./here";
import { newcomer } from "./new-person";
import { recent } from "./play-settings";
import { readPlayed } from "./session";
import { feltLike } from "./standing";
import type { Me, Plan } from "./types";
import { readUnsent } from "./unsent";
import { standingNow, UNWELL_MS } from "../../../../Assets/Scripts/Core/Next";

/**
 * The choice that stands, for a round of practice about to be played here, or null for Purna's own. The page has said what it knew when
 * it was asked, at `asked`. This adds the rounds it can't know of: played in this tab, waiting to be sent, or never saved.
 */
export function standingHere(page: Me, asked: number, now = Date.now()): Plan | null {
  if (!page.standing) return null;
  const { aside, unwell, ...plan } = page.standing, key = getKey(), here = new Map([...readUnsent().filter((u) => u.auth === key).map((u) => u.session), ...readPlayed()].map((s) => [s.sessionId, s])), rounds = [...here.values()];
  // This device's clock may be wrong. Whatever was played after the page was asked came after the choice on it, whatever the clock says.
  const since = Math.min(Date.parse(plan.setAt), asked), at = (when?: string) => Date.parse(when ?? "") >= since;
  const dizzy = !!aside || at(readHere().dizzy) || dizzySince(new Date(since).toISOString()) || rounds.some((s) => at(s.startedAt) && feltLike(s, "dizzy"));
  return standingNow(plan, { dizzy, unwell: !!unwell || warmUpFelt("tired", "dizzy") || rounds.some((s) => now - Date.parse(s.startedAt) < UNWELL_MS && feltLike(s, "tired", "dizzy")) }, recent(rounds, page.sessions));
}

/** A round felt dizzy in the last day, here or on their page: then there's no warm-up, whoever has switched it on. */
export const dizzyToday = (page: Me | null, now = Date.now()): boolean =>
  [readHere().dizzy, ...[...readUnsent().map((u) => u.session), ...readPlayed(), ...(page?.sessions ?? [])].filter((s) => s.comfort === "dizzy").map((s) => s.startedAt)].some((at) => now - Date.parse(at ?? "") < UNWELL_MS);

/** A phone keeps a tab for weeks. Looked at again after this long, their page is asked for once more (ms). */
const STALE_MS = 10 * 60_000;
export function useFamily() {
  const [turn, draw] = useReducer((n: number) => n + 1, 0);
  // Read from here and not from the last drawing: a headset deals the next round before this page has drawn itself again.
  const is = useRef<{ page: Me | null; asked: number; /** For one round, still waiting. */ once: Plan | null; playing: Plan | null; /** They'd rather have the usual rounds, this time. */ usual: boolean }>({ page: null, asked: 0, once: null, playing: null, usual: false });
  /** When the one for one round was chosen that has been played here. */
  const had = useRef<string | null>(null);
  const put = useCallback((x: Partial<typeof is.current>) => { is.current = { ...is.current, ...x }; draw(); }, []);
  useEffect(() => {
    const auth = newcomer() ? null : getKey();                     // somebody new at a therapist's isn't the family whose page is here
    let last = 0;
    // What has been played here already isn't offered again, also when their page doesn't know of it yet.
    const ask = () => { last = Date.now(); if (auth) api<Me>("/me", { auth }).then((me) => { if (getKey() === auth) put({ page: me, asked: Date.now(), usual: false, once: me.plan && !me.plan.stands && me.plan.setAt !== had.current ? me.plan : null }); }, () => { /* offline, or the page is gone: the usual round */ }); };
    ask();
    const again = () => { if (document.visibilityState === "visible" && getKey() === auth && Date.now() - last > STALE_MS) ask(); };
    document.addEventListener("visibilitychange", again);
    window.addEventListener("pageshow", again);
    // Signed out in another tab, or another page opened there: a round isn't saved under this one's name any more.
    const on = () => { if (getKey() !== auth && is.current.page) put({ page: null }); };
    window.addEventListener("storage", on);
    window.addEventListener("pageshow", on);
    return () => { document.removeEventListener("visibilitychange", again); window.removeEventListener("pageshow", again); window.removeEventListener("storage", on); window.removeEventListener("pageshow", on); };
  }, [put]);
  /** What the therapist chose for the next round, if it's a check or if it's practice. */
  const next = useCallback((check: boolean): Plan | null => { const { page, asked, once, usual } = is.current; return once && !!once.check === check ? once : check || usual || !page ? null : standingHere(page, asked); }, []);
  return {
    page: is.current.page, next, /** Goes up whenever `next` may say something else. */ turn,
    /** What they chose for one round, while it waits. A check comes first of all. */
    once: is.current.once,
    /** The therapist's choice for the round now on the table. */
    playing: is.current.playing,
    /** Starts a round, and says what was chosen for it. A choice for one round is used up; one for the other kind goes on waiting, and so
     *  does every one while it's somebody else who plays (`other`). */
    take: (check: boolean, other = false): Plan | null => { const plan = other ? null : next(check); if (plan && plan === is.current.once) had.current = plan.setAt; put({ playing: plan, ...(plan === is.current.once && { once: null }) }); return plan; },
    /** Its round was left before anything was kept, or was somebody else's try: it goes on waiting. `plan`: another round has
     *  been played since, so this one says which it was. One that stands is always there. */
    giveBack: (plan: Plan | null = is.current.playing) => { had.current = null; put({ playing: null, ...(plan && !plan.stands && { once: plan }) }); },
    /** Sets the choice aside, for the usual round. */
    drop: () => put(is.current.once ? { once: null } : { usual: true }),
  };
}
