// The family's page once it's open: four tabs, kept in the address, and any round over the top of them.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AppCtx, type FamilyApp as App } from "@/components/family/app";
import { FamilyTab } from "@/components/family/family-tab";
import { Frame } from "@/components/family/frame";
import { RoundSheet } from "@/components/family/round-sheet";
import { Rounds } from "@/components/family/rounds";
import { TherapistTab } from "@/components/family/therapist-tab";
import { Today } from "@/components/family/today";
import { useSite } from "@/components/site/site";
import { Alert } from "@/components/ui/alert";
import { placeHash, type Place, type Tab } from "@/lib/family-place";
import { useHere } from "@/lib/here";
import { LangContext, STRINGS } from "@/lib/i18n";
import { useNoticed } from "@/lib/noticed";
import { HERE } from "@/lib/own";
import type { Me, SessionJson, Share } from "@/lib/types";

export function FamilyApp({ me, demo, unkept = false, familyKey, place, go, full, onReload, onSignOut, onDeleted }: {
  me: Me; demo: boolean; /** This browser won't keep the key, so the page is open for this visit alone. */ unkept?: boolean; familyKey: string | null; place: Place;
  /** Changes the address without adding a step to Back. */
  go: (hash: string) => void;
  full: Map<string, SessionJson>; onReload: () => Promise<void>; onSignOut: () => void; onDeleted: () => void;
}) {
  const { lang } = useSite();
  const [here, keep] = useHere(demo), noticed = useNoticed({ list: me.noticed, demo, auth: familyKey, here, keep });
  const [shares, setShares] = useState<Share[]>(me.shares), [ended, setEnded] = useState<Share[]>(me.ended ?? []);
  useEffect(() => { setShares(me.shares); setEnded(me.ended ?? []); }, [me.shares, me.ended]);
  const app = useMemo<App>(() => ({
    me, demo, familyKey, own: familyKey === HERE, to: (tab, round) => placeHash({ demo, tab, round }), leaveExample: () => go(""), here, keep, noticed, shares, setShares, ended, setEnded, full, reload: onReload,
  }), [me, demo, familyKey, go, here, keep, noticed, shares, ended, full, onReload]);

  // A round opens over whichever tab it was opened from. Closing it goes back there; opened from a link, there's no "back"
  // on this site, so it closes onto the rounds.
  const under = useRef<Tab>(place.tab), came = useRef(false), opener = useRef<Element | null>(null), last = useRef("");
  if (!place.round) { under.current = place.tab; came.current = true; }
  const tab = under.current, at = place.round ? me.sessions.findIndex((s) => s.id === place.round) : -1, open = at >= 0 ? me.sessions[at] : null;
  if (open && !last.current) opener.current = document.activeElement;            // what was pressed, while it still has the focus
  last.current = open?.id ?? "";
  const close = () => (came.current ? history.back() : go(placeHash({ demo, tab: "rounds" })));
  /** The list without the round that was deleted. The link it was opened from goes with it, so the focus moves to the title. */
  const afresh = () => void onReload().then(() => document.getElementById("tab-h")?.focus({ preventScroll: true }));
  // Safari doesn't focus a link that's pressed, so the focus may have to be given to the link by its address.
  const refocus = (id: string) => {
    const from = opener.current, link = from?.isConnected && from !== document.body ? from : document.querySelector(`main a[href$="rounds/${id}"]`) ?? document.getElementById("tab-h");
    (link as HTMLElement | null)?.focus({ preventScroll: true });
  };

  // The name leaves the browser's tab with the page.
  useEffect(() => { const was = document.title; return () => { document.title = was; }; }, []);
  useEffect(() => { document.title = `${STRINGS[lang].tabs[tab]}: ${STRINGS[lang].practiceOf(me.patient.name)}, Purna`; }, [lang, tab, me.patient.name]);

  // Each tab opens at its top, with its title in focus. Not the first one: the page has only just been opened.
  const first = useRef(true);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (!first.current) document.getElementById("tab-h")?.focus({ preventScroll: true });
    first.current = false;
    // The browser may still settle its own scroll place from the page we came from.
    const raf = requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
    return () => cancelAnimationFrame(raf);
  }, [tab, demo]);

  // The therapist's notes are read once their tab has been open.
  const newest = me.notes[0]?.createdAt ?? "", unread = !demo && newest > (here.notesSeen ?? "");
  useEffect(() => { if (tab === "therapist" && unread) keep({ notesSeen: newest }); }, [tab, unread, newest, keep]);

  // Someone else may have played a round or written a note: look again when this page is looked at again.
  useEffect(() => {
    if (demo) return;
    let last = Date.now();
    const again = () => { if (document.visibilityState === "visible" && Date.now() - last > 60_000) { last = Date.now(); void onReload(); } };
    document.addEventListener("visibilitychange", again);
    return () => document.removeEventListener("visibilitychange", again);
  }, [demo, onReload]);

  return (
    <LangContext.Provider value={lang}>
      <AppCtx.Provider value={app}>
        <Frame tab={tab} news={unread && tab !== "therapist" ? STRINGS[lang].newNote : null}>
          {unkept && <Alert id="unkept" variant="warn" className="font-semibold">{STRINGS[lang].unkept(STRINGS[lang].tabs.family, STRINGS[lang].family.show)}</Alert>}
          <div key={tab} data-view={tab} className="animate-[fade-in_220ms_ease-out]">
            {tab === "today" ? <Today /> : tab === "rounds" ? <Rounds /> : tab === "therapist" ? <TherapistTab /> : <FamilyTab onSignOut={onSignOut} onDeleted={onDeleted} />}
          </div>
        </Frame>
        {open && (
          <RoundSheet c={open} earlier={me.sessions[at + 1]?.id} later={me.sessions[at - 1]?.id} onGo={(id) => go(placeHash({ demo, tab: "rounds", round: id }))}
            onClose={close} onClosed={(gone) => { refocus(open.id); if (gone) afresh(); }} onGone={() => { close(); afresh(); }} />
        )}
      </AppCtx.Provider>
    </LangContext.Provider>
  );
}
