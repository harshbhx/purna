// /family: the family's own page. With a key it opens (pages/FamilyApp); #example opens the same page for a made-up family;
// otherwise it says the two ways in, an invite or the code from a headset or glasses, and asks for the code. A page that's
// kept on this device alone (lib/on-device.ts) opens here too, and so does a copy of one, from a file.
import { Suspense, useCallback, useEffect, useRef, useState, type ChangeEvent, type ComponentProps } from "react";
import { Mark } from "@/components/brand/flower";
import { CodeForm } from "@/components/site/code-form";
import { SiteFrame, useSite } from "@/components/site/site";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError, api, clearKey, getKey, onDevice, setKey, takeFragment } from "@/lib/api";
import { usePlace } from "@/lib/family-place";
import { forgetHere } from "@/lib/here";
import { STRINGS } from "@/lib/i18n";
import { keepWorking } from "@/lib/offline";
import { HERE, ownName } from "@/lib/own";
import { part } from "@/lib/part";
import type { Me, SessionJson } from "@/lib/types";
import { forgetUnsent, sendUnsent, useUnsent } from "@/lib/unsent";
import type { FamilyApp as App } from "@/pages/FamilyApp";

/** Purna, or a part of this page, can't be reached. The rounds are safe where they are. */
function Away({ onAgain, onSignOut }: { onAgain: () => void; onSignOut?: () => void }) {
  const words = STRINGS[useSite().lang];
  return (
    <SiteFrame plain>
      <section id="away" aria-labelledby="page-h" className="wrap flex flex-col items-start gap-6 pt-14 pb-28 md:pt-20">
        <h1 id="page-h" className="display m-0 max-w-[14ch] text-[clamp(40px,5.6vw,68px)] leading-[1.03] text-balance">{words.away.h}</h1>
        <p role="alert" className="m-0 max-w-[46ch] text-[19px] leading-[1.55] text-muted-foreground md:text-[21px]">{words.away.b}</p>
        <div className="mt-2 flex flex-wrap gap-3">
          <Button size="xl" onClick={onAgain}>{words.away.again}</Button>
          <Button asChild size="xl" variant="outline"><a href="/play">{words.start}</a></Button>
          {onSignOut && <Button size="xl" variant="outline" onClick={onSignOut}>{words.signOut}</Button>}
        </div>
      </section>
    </SiteFrame>
  );
}
const openAnew = () => location.reload();
// The page itself loads after pairing or for the example, not with the form.
const FamilyApp = part<ComponentProps<typeof App>>(() => import("@/pages/FamilyApp").then((m) => ({ default: m.FamilyApp })), (p) => <Away onAgain={openAnew} onSignOut={p.demo ? undefined : p.onSignOut} />);

type View = { kind: "code" } | { kind: "loading" } | { kind: "away" } | { kind: "open"; me: Me; demo: boolean };

export function Family() {
  const { t, lang } = useSite(), words = STRINGS[lang];
  const [key, setFamilyKey] = useState<string | null>(() => {
    const k = takeFragment("k");
    if (k) setKey(k);
    return getKey();
  });
  const [place, go] = usePlace();
  const [view, setView] = useState<View>(() => (place.demo || key ? { kind: "loading" } : { kind: "code" }));
  const [flash, setFlash] = useState<{ kind: "success" | "danger"; is: "signedOut" | "deleted" | "keyGone" } | null>(null);
  // Every round fetched in full, so it's fetched once. The example has its own.
  const full = useRef(new Map<string, SessionJson>()), example = useRef(new Map<string, SessionJson>());

  const leave = useCallback((is: "signedOut" | "deleted" | "keyGone") => {
    clearKey();
    forgetHere();
    forgetUnsent();
    full.current.clear();
    setFamilyKey(null);
    go("");
    setView({ kind: "code" });
    setFlash({ kind: is === "keyGone" ? "danger" : "success", is });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [go]);

  /** Gets the page. Once it's open, a refresh that fails leaves it as it is. */
  const load = useCallback(async (k: string) => {
    try {
      await sendUnsent();                                          // rounds that waited here for the internet come first
      const me = await api<Me>("/me", { auth: k });
      setView({ kind: "open", me, demo: false });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) leave("keyGone");
      else setView((v) => (v.kind === "open" && !v.demo ? v : { kind: "away" }));
    }
  }, [leave]);
  const reload = useCallback(() => (key ? load(key) : Promise.resolve()), [key, load]);

  useEffect(() => keepWorking(lang), [lang]);
  // A round that waited here for the internet has just gone out: show it.
  const waiting = useUnsent(), had = useRef(waiting);
  useEffect(() => { if (waiting < had.current && !place.demo) void reload(); had.current = waiting; }, [waiting, place.demo, reload]);

  useEffect(() => {
    let mine = true;
    if (place.demo) {
      void import("@/lib/example").then((m) => m.loadExample()).then((ex) => {
        if (!mine) return;
        example.current = new Map(ex.sessions.map((s) => [s.sessionId, s]));
        setView({ kind: "open", demo: true, me: ex.me });
      }, () => { if (mine) setView({ kind: "away" }); });
    } else if (key) { setView({ kind: "loading" }); void load(key); } else setView({ kind: "code" });
    return () => { mine = false; };
  }, [place.demo, key, load]);

  if (view.kind === "loading") return <Opening word={t.code.opening} />;
  if (view.kind === "open") {
    return (
      <Suspense fallback={<Opening word={t.code.opening} />}>
        <FamilyApp key={view.demo ? "example" : "own"} me={view.demo ? { ...view.me, patient: { ...view.me.patient, name: words.exampleName } } : view.me} demo={view.demo} familyKey={view.demo ? null : key} place={place} go={go} full={view.demo ? example.current : full.current}
          onReload={reload} onSignOut={() => leave("signedOut")} onDeleted={() => leave("deleted")} />
      </Suspense>
    );
  }
  if (view.kind === "away") return <Away onAgain={() => { if (place.demo) openAnew(); else { setView({ kind: "loading" }); void reload(); } }} onSignOut={key ? () => leave("signedOut") : undefined} />;
  return (
    <SiteFrame plain>
      {flash && <div id="flash" className="wrap pt-6"><Alert variant={flash.kind}>{words[flash.is]}</Alert></div>}
      <div className="wrap grid gap-x-16 gap-y-12 pt-14 pb-24 md:pt-20 md:pb-32 lg:grid-cols-[1.1fr_1fr]">
        <section aria-labelledby="page-h">
          <h1 id="page-h" className="display m-0 max-w-[14ch] text-[clamp(40px,5.6vw,68px)] leading-[1.03] text-balance">{t.code.h}</h1>
          <p className="m-0 mt-6 max-w-[46ch] text-[19px] leading-[1.55] text-muted-foreground md:text-[21px]">{t.code.lede}</p>
          <h2 id="invited-h" className="m-0 mt-10 text-[clamp(24px,2.4vw,30px)] leading-tight">{t.code.inviteH}</h2>
          <p id="invited" className="m-0 mt-2.5 max-w-[48ch] text-[18px] leading-normal text-muted-foreground">{t.code.inviteB(words.tabs.family, words.family.show)}</p>
        </section>
        <CodeForm onPaired={(k) => { setKey(k); setFlash(null); setView({ kind: "loading" }); setFamilyKey(k); }} />
        <section className="lg:col-span-2 lg:mt-2">
          <p id="no-page" className="m-0 max-w-[56ch] text-[18px] leading-normal font-semibold">{t.code.noCode}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="outline" size="lg"><a href="/play">{t.code.play}</a></Button>
            <Button asChild variant="outline" size="lg"><a href="#example">{t.code.example}</a></Button>
          </div>
        </section>
        <Own onOpen={() => { setKey(HERE); setFlash(null); setView({ kind: "loading" }); setFamilyKey(HERE); }} />
      </div>
    </SiteFrame>
  );
}

/** This device's own page, when it has one and another was open here last; or a copy of a page, from a file. */
function Own({ onOpen }: { onOpen: () => void }) {
  const t = useSite().t.code, [name] = useState(ownName), [bad, setBad] = useState<string | null>(null);
  async function read(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0], box = e.target;
    if (!file) return;
    setBad(null);
    try { (await onDevice()).openCopy(await file.text()); onOpen(); } catch (x) { setBad(x instanceof ApiError && x.code !== "no_room" && x.status !== 0 ? t.copyBad : (x as Error).message); box.value = ""; }
  }
  return (
    <section id="own" aria-labelledby="own-h" className="border-t-2 border-border pt-9 lg:col-span-2">
      <h2 id="own-h" className="m-0 text-[clamp(24px,2.4vw,30px)] leading-tight">{name ? t.own(name) : t.copyH}</h2>
      {name ? <Button size="lg" className="mt-5" onClick={onOpen}>{t.ownOpen}</Button> : (
        <>
          <p id="copy-b" className="m-0 mt-2.5 max-w-[48ch] text-[18px] leading-normal text-muted-foreground">{t.copyB}</p>
          <Button asChild variant="outline" size="lg" className="mt-5 cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
            <label><input id="copy-file" type="file" accept=".json,application/json" aria-describedby="copy-b" onChange={(e) => void read(e)} className="sr-only" />{t.copyOpen}</label>
          </Button>
          {bad && <p role="alert" className="m-0 mt-3 max-w-[48ch] text-[17px] font-semibold text-danger">{bad}</p>}
        </>
      )}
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
