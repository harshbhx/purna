// /family: the family's own page. With a key it opens (pages/FamilyApp); #example opens the same page for a made-up family;
// otherwise it says the two ways in, an invite or the code from a headset or glasses, and asks for the code. A page that's
// kept on this device alone (lib/on-device.ts) opens here too, and so does a copy of one, from a file.
//
// The key on this device may be the only one there is. So it goes only when somebody signs out, deletes the page, or chooses
// another one after its page has opened: never because of a link that was tapped, or of anything the server says.
import { Suspense, useCallback, useEffect, useRef, useState, type ChangeEvent, type ComponentProps } from "react";
import { Mark } from "@/components/brand/flower";
import { Refused, WhichPage, type Answer, type Two } from "@/components/family/which-page";
import { Anew } from "@/components/site/anew";
import { CodeForm } from "@/components/site/code-form";
import { Device } from "@/components/site/device";
import { H3, PageHead, Panel } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ApiError, api, clearKey, getKey, keepsKey, onDevice, setKey } from "@/lib/api";
import { usePlace } from "@/lib/family-place";
import { forgetFollowed } from "@/lib/follow";
import { forgetHere } from "@/lib/here";
import { asApp, leaveHome, onSafari } from "@/lib/home-app";
import { STRINGS } from "@/lib/i18n";
import { dropInvite, takeInvite } from "@/lib/invite";
import { forgetMaking, unanswered } from "@/lib/making";
import { keepWorking } from "@/lib/offline";
import { HERE, ownName } from "@/lib/own";
import { part } from "@/lib/part";
import { forgetAllPlayed, unsaved } from "@/lib/session";
import type { Me, SessionJson } from "@/lib/types";
import { askAgain, forgetUnsent, readUnsent, sendUnsent, useUnsent } from "@/lib/unsent";
import type { FamilyApp as App } from "@/pages/FamilyApp";

/** Purna, or a part of this page, can't be reached. The rounds are safe where they are. */
function Away({ onAgain, onSignOut }: { /** Asks again. Without it, it was a part of this page that didn't come. */ onAgain?: () => void; onSignOut?: () => void }) {
  const words = STRINGS[useSite().lang];
  return (
    <SiteFrame plain>
      <section id="away" aria-labelledby="page-h" className="wrap flex flex-col items-start gap-6 pt-14 pb-28 md:pt-20">
        <h1 id="page-h" className="display m-0 max-w-[14ch] text-[clamp(40px,5.6vw,68px)] leading-[1.03] text-balance">{words.away.h}</h1>
        <p role="alert" className="m-0 max-w-[46ch] text-[19px] leading-[1.55] text-muted-foreground md:text-[21px]">{words.away.b}</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {onAgain ? <Button size="xl" onClick={onAgain}>{words.away.again}</Button> : <Anew size="xl" />}
          <Button asChild size="xl" variant="outline"><a href="/play">{words.start}</a></Button>
          {onSignOut && <Button size="xl" variant="outline" onClick={onSignOut}>{words.signOut}</Button>}
        </div>
      </section>
    </SiteFrame>
  );
}
/** Signing out takes everything off this device, and with it any round that hasn't reached a page. So that's said first. */
function Losing({ n, onStay, onLeave }: { n: number; onStay: () => void; onLeave: () => void }) {
  const words = STRINGS[useSite().lang];
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onStay(); }}>
      <DialogContent id="losing">
        <DialogHeader><DialogTitle>{words.signOut}</DialogTitle><DialogDescription>{words.signOutLoses(n)}</DialogDescription></DialogHeader>
        <DialogFooter>
          <Button size="lg" variant="outline" onClick={onStay}>{words.cancel}</Button>
          <Button size="lg" variant="destructive" onClick={onLeave}>{words.signOut}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
// The page itself loads after pairing or for the example, not with the form.
const FamilyApp = part<ComponentProps<typeof App>>(() => import("@/pages/FamilyApp").then((m) => ({ default: m.FamilyApp })), (p) => <Away onSignOut={p.demo ? undefined : p.onSignOut} />);

type View = { kind: "code" } | { kind: "loading" } | { kind: "away" } | { kind: "refused" } | ({ kind: "which" } & Two) | { kind: "open"; me: Me; demo: boolean };
/** Rounds that waited here go out before the page is asked for, so they're on it. On a weak line that can take half a minute, and nobody
 *  should look at "Opening…" for so long: then the page comes first, and is drawn again once they've gone. */
const FIRST_MS = 3000;
const sendFirst = () => Promise.race([sendUnsent(), new Promise<void>((ok) => setTimeout(ok, readUnsent().length ? FIRST_MS : 0))]);
const ask = (key: string) => api<Me | null>("/me", { auth: key }).then((me): Answer => (me?.patient ? me : "away"), (e: unknown): Answer => (e instanceof ApiError && e.status === 401 ? "refused" : "away"));

export function Family() {
  const { t, lang } = useSite(), words = STRINGS[lang];
  // The key of a link waits in `invite` until it's clear what this device does with it. `key` opens the page that's here.
  const [invite, setInvite] = useState(takeInvite), [key, setFamilyKey] = useState(getKey);
  /** False when this browser won't keep the key: then its page is open for this visit alone. */
  const [kept, setKept] = useState(keepsKey);
  const [place, go] = usePlace();
  const [view, setView] = useState<View>(() => (place.demo || key || invite ? { kind: "loading" } : { kind: "code" }));
  const [flash, setFlash] = useState<{ kind: "success" | "danger"; is: "signedOut" | "deleted" | "keyGone" } | null>(null);
  // Every round fetched in full, so it's fetched once. The example has its own.
  const full = useRef(new Map<string, SessionJson>()), example = useRef(new Map<string, SessionJson>());
  /** A page that has answered already, so it isn't asked for twice. */
  const answered = useRef<{ key: string; me: Me } | null>(null);
  const now = useRef({ key, invite });
  now.current = { key, invite };

  const leave = useCallback((is: "signedOut" | "deleted" | "keyGone") => {
    leaveHome(getKey());
    clearKey();
    forgetHere();
    forgetFollowed();
    forgetUnsent();
    forgetMaking();
    forgetAllPlayed();
    full.current.clear();
    setKept(true);
    setFamilyKey(null);
    go("");
    setView({ kind: "code" });
    setFlash({ kind: is === "keyGone" ? "danger" : "success", is });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [go]);

  /** How many rounds signing out would lose, while that's being asked about. */
  const [losing, setLosing] = useState(0);
  const signOut = useCallback(() => { const n = new Set([...readUnsent().map((u) => u.session), ...unsaved(true)].map((r) => r.sessionId)).size; if (n) setLosing(n); else leave("signedOut"); }, [leave]);
  const asking = losing > 0 && <Losing n={losing} onStay={() => setLosing(0)} onLeave={() => { setLosing(0); leave("signedOut"); }} />;

  /** Opens the page of a key. If it takes another's place, what was kept here for that page goes with it. */
  const enter = useCallback((k: string, me: Answer = "away") => {
    const before = getKey(), took = (before === k && keepsKey()) || setKey(k);
    if (took && before && before !== k) { forgetHere(); forgetFollowed(); }
    full.current.clear();
    answered.current = typeof me === "string" ? null : { key: k, me };
    dropInvite();
    setInvite(null);
    setKept(took);
    setFlash(null);
    setView({ kind: "loading" });
    setFamilyKey(k);
  }, []);
  /** Looks behind a link. On a device without a page it simply opens. One that has a page asks first, and keeps its own. */
  const look = useCallback(async (k: string) => {
    await sendFirst();
    const have = getKey() ?? (ownName() === null ? null : HERE), [theirs, mine] = await Promise.all([ask(k), have ? ask(have) : null]);
    if (now.current.invite !== k) return;
    if (mine && !(have === HERE && mine === "refused")) setView({ kind: "which", theirs, mine, own: have === HERE });
    else if (theirs !== "refused") enter(k, theirs);
    else { leaveHome(k); dropInvite(); setInvite(null); setFlash({ kind: "danger", is: "keyGone" }); }
  }, [enter]);

  /** Gets the page. Once it's open, a refresh that fails leaves it as it is. */
  const load = useCallback(async (k: string) => {
    await sendFirst();
    const me = await ask(k);
    if (now.current.key !== k || now.current.invite) return;       // another page was chosen, or is being asked about, meanwhile
    if (me === "away") setView((v) => (v.kind === "open" && !v.demo ? v : { kind: "away" }));
    else if (me !== "refused") setView({ kind: "open", me, demo: false });
    else if (k !== HERE) setView({ kind: "refused" });
    else { clearKey(); setFamilyKey(null); }                       // the page that was only on this device isn't on it any more
  }, []);
  const reload = useCallback(() => (key ? load(key) : Promise.resolve()), [key, load]);

  useEffect(() => keepWorking(lang), [lang]);
  // A round that waited here for the internet has just gone out: show it. It may have made this device's first page.
  const waiting = useUnsent(), had = useRef(waiting);
  useEffect(() => { if (waiting < had.current && !place.demo) { if (key) void reload(); else setFamilyKey(getKey()); } had.current = waiting; }, [waiting, place.demo, key, reload]);
  // Somebody signed out, deleted the page or opened another one since this was drawn: in another tab, or before Back brought
  // it out of the browser's memory. It starts again with what's here now, so nobody reads what somebody thought was closed.
  // But when the browser has cleared everything it keeps, which Purna never does, this page may have the only key that's left. So it
  // stays open, and says how to keep it.
  useEffect(() => {
    const on = (e: Event) => {
      const here = getKey(), { key: open } = now.current;
      if (!kept || here === open) return;
      if (!here && open && open !== HERE && (e as StorageEvent).key === null) { setKept(false); return; }
      if (!here) { forgetAllPlayed(); dropInvite(); }
      location.reload();
    };
    window.addEventListener("storage", on);
    window.addEventListener("pageshow", on);
    return () => { window.removeEventListener("storage", on); window.removeEventListener("pageshow", on); };
  }, [kept]);
  // A code was typed here once, and no answer came. Its page may be there all the same: then it opens by itself.
  useEffect(() => {
    const k = place.demo || key || invite ? null : unanswered();
    if (k) void ask(k).then((me) => { if (typeof me !== "string" && !now.current.key && !now.current.invite) { enter(k, me); forgetMaking(); } });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // A link pasted over this page's own address.
  useEffect(() => {
    const on = () => { const k = takeInvite(); if (k) setInvite(k); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  useEffect(() => {
    let mine = true;
    if (place.demo) {
      void import("@/lib/example").then((m) => m.loadExample()).then((ex) => {
        if (!mine) return;
        example.current = new Map(ex.sessions.map((s) => [s.sessionId, s]));
        setView({ kind: "open", demo: true, me: ex.me });
      }, () => { if (mine) setView({ kind: "away" }); });
    } else if (invite) { setView({ kind: "loading" }); void look(invite); } else if (key) {
      const had = answered.current;
      answered.current = null;
      if (had?.key === key) setView({ kind: "open", me: had.me, demo: false }); else { setView({ kind: "loading" }); void load(key); }
    } else setView({ kind: "code" });
    return () => { mine = false; };
  }, [place.demo, invite, key, look, load]);

  if (view.kind === "loading") return <Opening word={t.code.opening} />;
  if (view.kind === "open") {
    return (
      <Suspense fallback={<Opening word={t.code.opening} />}>
        <FamilyApp key={view.demo ? "example" : "own"} me={view.demo ? { ...view.me, patient: { ...view.me.patient, name: words.exampleName } } : view.me} demo={view.demo} unkept={!view.demo && !kept && key !== HERE} familyKey={view.demo ? null : key} place={place} go={go} full={view.demo ? example.current : full.current}
          onReload={reload} onSignOut={signOut} onDeleted={() => leave("deleted")} />
        {asking}
      </Suspense>
    );
  }
  if (view.kind === "which" && invite) return <WhichPage {...view} onOpen={(me) => enter(invite, me)} onStay={() => enter(getKey() ?? HERE, view.mine)} onAgain={() => { setView({ kind: "loading" }); void look(invite); }} />;
  if (view.kind === "refused") return <Refused onAgain={() => { askAgain(); setView({ kind: "loading" }); void reload(); }} onForget={() => leave("keyGone")} />;
  if (view.kind === "away") return <>
    <Away onAgain={place.demo || key === HERE ? undefined : () => { setView({ kind: "loading" }); void reload(); }} onSignOut={key ? signOut : undefined} />
    {asking}
  </>;
  return (
    <SiteFrame plain>
      {flash && <div id="flash" className="wrap pt-6"><Alert variant={flash.kind}>{words[flash.is]}</Alert></div>}
      {asApp() && onSafari() && <section id="app-empty" aria-labelledby="app-empty-h" className="wrap pt-6"><div className="rounded-3xl bg-petal px-6 py-6 text-foreground md:px-8"><H3 id="app-empty-h">{t.code.appH}</H3><p className="m-0 mt-2.5 max-w-[60ch] text-[18px] leading-normal">{t.code.appB}</p></div></section>}
      {/* Most people who come here have no page yet, and a round makes one: so that's first, with the page they'd get beside it. */}
      <PageHead h={t.code.h} lede={t.code.noCode} picture={
        <div className="panel on-marigold px-6 pt-10 md:px-10 md:pt-14">
          <Device kind="phone" src="family" alt={t.show.family.alt} eager className="mx-auto -mb-[49%] w-[230px] md:w-[312px] lg:-mb-[42%]" />
        </div>
      }>
        <Button asChild size="xl"><a href="/play">{t.code.play}</a></Button>
        <Button asChild size="xl" variant="outline"><a href="#example">{t.code.example}</a></Button>
        <Button size="xl" variant="link" className="px-0 font-normal" onClick={() => document.getElementById("pair-code")?.focus()}>{words.exampleLeave}</Button>
      </PageHead>
      <Panel id="ways" labelledBy="ways-h" inner="grid grid-cols-[minmax(0,1fr)] gap-x-20 gap-y-11 md:gap-y-14 lg:grid-cols-[1fr_1.08fr] lg:grid-rows-[auto_1fr]">
        <div className="flex flex-col gap-11 md:gap-14">
          <h2 id="ways-h" className="display m-0 max-w-[17ch] text-[clamp(32px,3.7vw,50px)] leading-[1.04] text-balance">{t.code.lede}</h2>
          <section aria-labelledby="invited-h">
            <H3 id="invited-h">{t.code.inviteH}</H3>
            <p id="invited" className="m-0 mt-2.5 max-w-[46ch] text-[18px] leading-normal text-pretty text-muted-foreground">{t.code.inviteB(words.tabs.family, words.family.show)}</p>
          </section>
        </div>
        <div className="self-start rounded-3xl bg-card p-6 text-foreground md:rounded-[36px] md:p-10 lg:row-span-2"><CodeForm onPaired={enter} /></div>
        <Own onOpen={() => enter(HERE)} />
      </Panel>
    </SiteFrame>
  );
}

/** This device's own page, when it has one and another was open here last; or a copy of a page, from a file. */
function Own({ onOpen }: { onOpen: () => void }) {
  const t = useSite().t.code, [name, setName] = useState(ownName), [bad, setBad] = useState<string | null>(null);
  async function read(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0], box = e.target;
    if (!file) return;
    setBad(null);
    try { (await onDevice()).openCopy(await file.text()); onOpen(); } catch (x) {
      const has = x instanceof ApiError && x.code === "has_page";
      if (has) setName(ownName());
      setBad(has ? t.copyHas : x instanceof ApiError && x.code !== "no_room" && x.status !== 0 ? t.copyBad : (x as Error).message);
      box.value = "";
    }
  }
  return (
    <section id="own" aria-labelledby="own-h">
      <H3 id="own-h">{name ? t.own(name) : t.copyH}</H3>
      {name ? <Button size="lg" className="mt-5" onClick={onOpen}>{t.ownOpen}</Button> : (
        <>
          <p id="copy-b" className="m-0 mt-2.5 max-w-[48ch] text-[18px] leading-normal text-muted-foreground">{t.copyB}</p>
          <Button asChild variant="outline" size="lg" className="mt-5 cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
            <label><input id="copy-file" type="file" accept=".json,application/json" aria-describedby="copy-b" onChange={(e) => void read(e)} className="sr-only" />{t.copyOpen}</label>
          </Button>
        </>
      )}
      {bad && <p role="alert" className="m-0 mt-3 max-w-[48ch] text-[17px] font-semibold text-danger">{bad}</p>}
    </section>
  );
}

/** While the page is on its way: the mark, its petals opening. */
function Opening({ word }: { word: string }) {
  return (
    <div className="grid min-h-dvh place-items-center">
      <p role="status" className="m-0 flex flex-col items-center gap-5 text-[19px] text-muted-foreground"><Mark className="size-[72px] animate-pulse" />{word}</p>
    </div>
  );
}
