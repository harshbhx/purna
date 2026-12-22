// /xr: a round in a headset's own browser (Meta Quest, Android XR, an Android phone) over WebXR, with nothing to install.
// The page around it is /play's: one Start, how it felt, then your search on the table and Save. The headset part, in
// components/purna/xr-table.ts, runs the same engine and only draws, listens and times.
import { Glasses, Play as PlayIcon, SlidersHorizontal, Square } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/purna/logo";
import { Feel } from "@/components/purna/play/feel";
import { ResultHead, ResultRest } from "@/components/purna/play/result";
import { SettingsSheet } from "@/components/purna/play/settings-sheet";
import { canDraw, LiveTable, SearchOnTable } from "@/components/purna/table/search-on-table";
import type { XrMode, XrStatus, XrTableHandle } from "@/components/purna/xr-table";
import { useSite } from "@/components/site/site";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LangContext, presetName } from "@/lib/i18n";
import { keepSettings, readSettings, stepAfter, withPlan, type PlaySettings } from "@/lib/play-settings";
import { PLAY } from "@/lib/play-text";
import { addActive, recordOf, setTable } from "@/lib/round";
import { readPlayed, savePlayed } from "@/lib/session";
import { SHOW, SHOW_LIT } from "@/lib/show-table";
import type { SessionJson } from "@/lib/types";
import { useFamily } from "@/lib/use-family";
import { cn } from "@/lib/utils";
import { xrSupport } from "@/lib/xr-support";
import { XR } from "@/lib/xr-text";
import { makeSessionId, type PurnaEngine } from "../../../../Assets/Scripts/Core/PurnaEngine";
import type { Comfort } from "../../../../Assets/Scripts/Core/PurnaTypes";
import bellUrl from "../../../../Assets/Audio/bell.wav?url";
import lightUrl from "../../../../Assets/Audio/light.wav?url";
import tickUrl from "../../../../Assets/Audio/tick.wav?url";

type Runner = typeof import("@/components/purna/xr-table");
type Stage = "start" | "running" | "feel" | "result";
/** How long the words wait to hear what this browser can open (ms). A late yes still brings Start. */
const ASK_FOR = 1500;

/** A layout can be repeated with ?seed=1234, so a therapist can give the same table again. */
function seedFromUrl(): { seed?: number } {
  const v = new URLSearchParams(location.search).get("seed");
  return v !== null && /^\d{1,9}$/.test(v) ? { seed: Number(v) } : {};
}

export function Xr() {
  const { t: site, lang } = useSite();
  const t = PLAY[lang], x = XR[lang];
  const [can, setCan] = useState<{ ar: boolean; vr: boolean } | null>(null);   // what this browser can open; null while asking
  const [waited, setWaited] = useState(false);                                 // it's taking too long to say
  const [room, setRoom] = useState<XrMode>("immersive-ar");
  const [kept, setKept] = useState(readSettings), [sheet, setSheet] = useState(false);
  const family = useFamily();
  const [stage, setStage] = useState<Stage>("start"), [opening, setOpening] = useState(false);
  const [note, setNote] = useState<{ text: string; why?: string } | null>(null);
  const [status, setStatus] = useState<XrStatus | null>(null);
  const [session, setSession] = useState<SessionJson | null>(null), [comfort, setComfort] = useState<Comfort | null>(null);
  const [again, setAgain] = useState(0), [live, setLive] = useState(canDraw);
  const [tall] = useState(() => window.innerHeight > window.innerWidth);
  const engine = useRef<PurnaEngine | null>(null), handle = useRef<XrTableHandle | null>(null), started = useRef("");
  const overlay = useRef<HTMLDivElement>(null);
  // three.js and the headset view load only once this browser can use them, and before Start is pressed: a headset
  // session has to be asked for straight from the click.
  const runner = useRef<Promise<Runner> | null>(null);
  const { waiting } = family, set = withPlan(kept, stage === "start" ? waiting : family.playing);
  const lamps = set.theme === "lamps", ready = !!can && (can.ar || can.vr), told = !!can || waited, away = told && !ready;

  useEffect(() => {
    let mine = true;
    const id = window.setTimeout(() => setWaited(true), ASK_FOR);
    void xrSupport().then((s) => {
      if (!mine) return;
      setCan(s);
      if (!s.ar && s.vr) setRoom("immersive-vr");
      if (s.ar || s.vr) runner.current = import("@/components/purna/xr-table");
    });
    return () => { mine = false; window.clearTimeout(id); handle.current?.end(); };
  }, []);
  useEffect(() => { if (stage === "feel" || stage === "result") document.getElementById(`${stage}-h`)?.focus({ preventScroll: true }); }, [stage]);

  const change = (patch: Partial<PlaySettings>) => setKept((s) => { const n = { ...s, ...patch }; keepSettings(n); return n; });

  async function start() {
    setNote(null);
    setSheet(false);
    setOpening(true);
    window.scrollTo(0, 0);
    const use = withPlan(kept, waiting);
    const e = setTable(use, waiting, family.page?.sessions, { bisect: false, hand: "either", ...seedFromUrl() });
    engine.current = e;
    started.current = "";
    try {
      const { startXrTable } = await (runner.current ??= import("@/components/purna/xr-table"));
      handle.current = await startXrTable({
        mode: room, engine: e, theme: use.theme, side: use.side, large: use.large, bellVolume: use.bellVolume, dwell: use.dwell,
        sounds: { bell: bellUrl, light: lightUrl, tick: tickUrl }, overlay: overlay.current,
        words: {
          set: x.set, setHow: use.dwell ? x.setHold : x.setPinch, setOutline: x.setOutline, ready: use.dwell ? x.readyHold : x.ready,
          find: use.theme === "lamps" ? x.find : x.findOther, how: use.theme === "lamps" ? (use.dwell ? x.hold : x.pinch) : use.dwell ? x.holdOther : x.pinchOther,
          bell: t.bell, bellAhead: t.bellAhead, light: t.light, paused: t.paused, pausedB: x.pausedB, on: t.on, done: x.done, doneB: x.doneB, end: x.end,
        },
        onStatus: (s) => { if (s.stage === "playing" && !started.current) started.current = new Date().toISOString(); setStatus(s); },
        onEnd: ({ played, t: at }) => {
          handle.current = null;
          setStatus(null);
          if (!played) { setStage("start"); setNote({ text: x.closed }); return; }
          family.take();
          const s = recordOf(e, started.current || new Date().toISOString(), makeSessionId(Date.now(), Math.random()), "webxr");
          addActive(e.activeSeconds(at));
          savePlayed(s, false);
          setSession(s);
          setComfort(null);
          setStage("feel");
        },
      });
      setStage("running");
    } catch (err) {
      setStage("start");
      setNote({ text: x.failed, why: (err as Error).message });
    } finally { setOpening(false); }
  }

  function felt(c: Comfort) {
    const e = engine.current;
    if (!e || !session) return;
    e.setComfort(c);
    const s = recordOf(e, started.current, session.sessionId, "webxr");
    savePlayed(s, true);
    setSession(s);
    setComfort(c);
    if (c !== "dizzy") setStage("result");
  }

  const simple = session?.settings.feedback === "simple";
  const missed = !!session && session.near.leftHits + session.near.rightHits < session.near.leftTotal + session.near.rightTotal;
  return (
    <LangContext.Provider value={lang}>
    <div lang={lang} data-stage={stage} className={cn("band-night relative flex min-h-dvh flex-col", (stage === "running" || stage === "feel") && "h-dvh overflow-hidden")}>
      <a href="#main" className="sr-only z-[60] rounded-xl bg-card px-4 py-3 font-semibold text-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">{site.nav.skip}</a>
      {(stage === "start" || stage === "result") && (
        <header className="absolute inset-x-0 top-0 z-30">
          <div className="wrap flex h-[68px] items-center justify-between gap-4 md:h-[84px]">
            <a href="/" aria-label={site.nav.home} className="rounded-lg no-underline"><Logo tone="light" /></a>
            {ready && <Button id="xr-settings" variant="night" onClick={() => setSheet(true)}><SlidersHorizontal />{t.settings}</Button>}
          </div>
        </header>
      )}
      <main id="main" tabIndex={-1} className={cn("relative flex-1 outline-none", stage === "result" && "play-result wrap pt-[92px] pb-16 md:pt-[116px]")}>
        {stage !== "result" && (
          <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
            {/* The words come first: drawing the table can keep a slow device busy for seconds. */}
            {live && stage === "start" ? told && (
              <Suspense fallback={null}>
                <LiveTable items={tall ? SHOW.tall : SHOW.wide} lit={SHOW_LIT} theme={set.theme} side={set.side} large={false} neglect="off" cx={0} cue="none" beam={0} selected={null} dwell={0} rocked={null} above={false} dim={1} onFail={() => setLive(false)} />
              </Suspense>
            ) : <picture><source srcSet="/media/how/lamps.avif" type="image/avif" /><img src="/media/how/lamps.webp" alt="" className="absolute inset-0 size-full object-cover opacity-70" /></picture>}
          </div>
        )}

        {stage === "start" && (
          <div className={cn("relative landscape:min-h-dvh", !told && "invisible")}>
            <div className="play-shade absolute inset-0" aria-hidden="true" />
            <div id="xr-setup" className="wrap relative flex flex-col justify-start pt-[92px] pb-[120px] landscape:min-h-dvh landscape:justify-center landscape:pt-24 landscape:pb-10">
              <div className="flex max-w-[34rem] flex-col items-start landscape:max-w-[min(34rem,54vw)] [&_p]:text-pretty">
                <h1 className="display m-0 text-[clamp(42px,6.2vw,78px)] leading-[1.02] landscape:text-[clamp(34px,min(5.4vw,12vh),78px)]">{away ? x.awayH : lamps ? t.h : t.hOther}</h1>
                <p className="m-0 mt-4 text-[clamp(18px,1.6vw,21px)] leading-normal">{away ? x.awayB : lamps ? x.lede : x.ledeOther}</p>
                {away ? (
                  <div id="xr-none" className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                    <Button size="xl" variant="flame" asChild><a href="/play" className="no-underline">{x.screen}</a></Button>
                    <a href="/devices" className="text-[17px]">{x.devices}</a>
                  </div>
                ) : <Button id="xr-start" size="xl" variant="flame" className="mt-7 min-w-44" disabled={opening} onClick={() => void start()}><Glasses className="!size-6" />{opening ? x.opening : x.start}</Button>}
                {note && <Alert id="xr-note" variant="danger" className="mt-5 text-[16px]"><span>{note.text}{note.why && <span lang="en" className="mt-1 block text-[14px] opacity-80">{note.why}</span>}</span></Alert>}
                {ready && waiting && (
                  <p id="play-chosen" className="m-0 mt-5 text-[17px] leading-normal">
                    {t.chosen(presetName(waiting.preset, lang), waiting.hintDelayS)}{" "}
                    <button id="play-usual" type="button" className="cursor-pointer rounded-sm border-0 bg-transparent p-0 text-link underline underline-offset-4 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={() => { family.drop(); document.getElementById("xr-start")?.focus(); }}>{t.usual}</button>
                  </p>
                )}
                <p id="xr-honest" className="m-0 mt-7 text-[16px] leading-normal text-night-muted">{x.testing}</p>
                <p className="m-0 mt-2.5 text-[16px] leading-normal text-night-muted">{t.care} <a href="/docs#safety">{t.careLink}</a></p>
              </div>
            </div>
          </div>
        )}

        {/* While the headset runs: what it says, for anyone watching this page, and over the camera view on a phone. */}
        <div ref={overlay} id="xr-live" hidden={stage !== "running"} className="absolute inset-0 z-20 flex flex-col items-center justify-between gap-6 bg-[rgb(13_9_7/0.78)] px-5 py-8 text-center [&[hidden]]:hidden">
          <p className="m-0 text-[16px] text-night-muted">{x.inside}</p>
          <div aria-live="polite" className="max-w-[40rem]">
            <p id="xr-caption" className="display m-0 text-[clamp(30px,4.6vw,52px)] leading-tight text-balance">{status?.caption ?? x.opening}</p>
            {status?.detail && <p id="xr-detail" className="m-0 mt-3 text-[20px] text-night-muted">{status.detail}</p>}
          </div>
          <div className="flex flex-col items-center gap-4">
            <p id="xr-count" className="m-0 text-[17px] text-night-muted tabular-nums">{status && status.stage !== "placing" ? x.count(status.lit, status.whole) : " "}</p>
            <Button id="xr-end" size="xl" variant="night" className="bg-black/50" onClick={() => handle.current?.end()}><Square />{t.finish}</Button>
          </div>
        </div>

        {stage === "feel" && <Feel t={t} comfort={comfort} onFelt={felt} onSee={() => setStage("result")} />}

        {stage === "result" && session && (
          <>
            <ResultHead session={session} comfort={comfort} step={waiting ? null : stepAfter(kept.level, readPlayed(), family.page?.sessions)} lang={lang} />
            <div className={cn("play-pic", simple && "hidden")}>
              {!simple && <div id="xr-replay" className="-mx-5 sm:mx-0"><SearchOnTable session={session} playKey={again} className="rounded-none sm:rounded-3xl" /></div>}
              <div className="mt-3.5 flex items-center justify-between gap-x-6 gap-y-2 max-sm:flex-wrap">
                <p className="m-0 text-[16px] text-night-muted">{session.near.events.length > 0 && <>{t.seeLine} </>}{missed && t.seeMissed}</p>
                <Button id="play-back" variant="night" onClick={() => setAgain((n) => n + 1)}><PlayIcon />{t.replay}</Button>
              </div>
            </div>
            <ResultRest session={session} comfort={comfort} lang={lang} known={family.page?.patient.name} onAgain={() => { setStage("start"); void start(); }} />
          </>
        )}
      </main>
      <SettingsSheet open={sheet} onOpenChange={setSheet} value={kept} onChange={change} chosen={!!waiting} headset={{ both: !!can?.ar && !!can.vr, room, onRoom: setRoom }} />
    </div>
    </LangContext.Provider>
  );
}
