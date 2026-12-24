// /xr: Purna in a headset's own browser (Meta Quest, Android XR, an Android phone) over WebXR, with nothing to install. The
// whole sitting runs inside the headset (components/purna/xr): this page opens it, owns the settings, deals each table and
// keeps each round, the way /play does. When the headset comes off, it shows the last round's flower, your search on the
// table and Save. It asks how the round felt only if nobody was asked inside.
//
// /xr?test tries the headset itself instead of anybody's search: five small steps in there, and what they came to out here,
// for someone who has just unpacked one, or whose headset nobody at Purna has ever held.
import { Glasses, SlidersHorizontal, Smartphone, Square, Stethoscope } from "lucide-react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/purna/logo";
import { Feel } from "@/components/purna/play/feel";
import { HeadsetResult } from "@/components/purna/play/headset-result";
import { HearIt } from "@/components/purna/play/hear-it";
import { Result } from "@/components/purna/play/result";
import { SettingsSheet } from "@/components/purna/play/settings-sheet";
import { TableDock } from "@/components/purna/play/table-dock";
import { FirstPicture } from "@/components/purna/table/first-picture";
import { canDraw, LiveTable, SearchOnTable } from "@/components/purna/table/search-on-table";
import type { XrHandle, XrMode, XrSet, XrStatus } from "@/components/purna/xr";
import { Anew } from "@/components/site/anew";
import { useSite } from "@/components/site/site";
import { ShareAlong, WatchedSign } from "@/components/along/share";
import { useOwn } from "@/components/along/use-own";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { getKey } from "@/lib/api";
import { useBack } from "@/lib/back";
import { LangContext, presetName } from "@/lib/i18n";
import { checkBefore, tableNext } from "@/lib/checks";
import { forCheck, keepSettings, readSettings, sideOfTheirs, stepAfter, withPlan, type PlaySettings } from "@/lib/play-settings";
import { PLAY } from "@/lib/play-text";
import { addActive, readActive, recordOf, seedFromUrl, setTable } from "@/lib/round";
import { readPlayed, savePlayed, toCard, unfelt, unsaved } from "@/lib/session";
import { shapeNow, SHOW, SHOW_LIT } from "@/lib/show-table";
import { leftOver, newSitting, playedInThere, roundOff, roundOn, sawSitting, wentWithTheRound } from "@/lib/sitting";
import { asksForCheck } from "@/lib/start";
import { amountFor } from "@/lib/ten-minutes";
import { SITE } from "@/lib/facts";
import type { Plan, SessionJson } from "@/lib/types";
import { useFamily } from "@/lib/use-family";
import { useSounds } from "@/lib/use-sounds";
import { cn } from "@/lib/utils";
import { useVoice } from "@/lib/voice";
import type { HeadsetReport } from "@/lib/xr-report";
import { inHeadset, inPocket, modelName, onPhone, saysWorn, tryChrome, xrSupport } from "@/lib/xr-support";
import { XR_TEST } from "@/lib/xr-test-text";
import { XR } from "@/lib/xr-text";
import { xrWords } from "@/lib/xr-words";
import { makeSessionId, type PurnaEngine } from "../../../../Assets/Scripts/Core/PurnaEngine";
import { BREAK_AFTER_S, type Comfort } from "../../../../Assets/Scripts/Core/PurnaTypes";
import bellUrl from "../../../../Assets/Audio/bell.wav?url";
import lightUrl from "../../../../Assets/Audio/light.wav?url";
import tickUrl from "../../../../Assets/Audio/tick.wav?url";

type Runner = typeof import("@/components/purna/xr");
type Stage = "start" | "running" | "feel" | "result" | "report";
/** How long the words wait to hear what this browser can open (ms). A late yes still brings Start. */
const ASK_FOR = 1500;
/** A phone may ask two questions, or fetch something of Google's, before its camera opens. After this long the round on its screen is
 *  offered beside the wait, because nothing says when that's over (ms). */
const SLOW = 9000;
/** What the next one will be: what was picked here, or what the therapist asked for. A plan for the other kind waits. */
type Picked = "check" | "practice" | null;
const isCheck = (picked: Picked, plan: Plan | null) => (picked ? picked === "check" : !!plan?.check);
/** A button that reads as a link: another way to do the same thing. */
const PLAIN = "cursor-pointer rounded-sm border-0 bg-transparent p-0 text-left text-link underline underline-offset-4 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function Xr() {
  const { t: site, lang } = useSite();
  const [phone, setPhone] = useState(onPhone), t = PLAY[lang], calm = useReducedMotion();
  const [can, setCan] = useState<{ ar: boolean; vr: boolean } | null>(null);   // what this browser can open; null while asking
  const [waited, setWaited] = useState(false);                                 // it's taking too long to say
  const [here, setHere] = useState(false);                                     // what runs in the headset has been fetched, or can't be
  const [inside, setInside] = useState(inHeadset);                             // this is a headset's browser, whatever it can open
  const [room, setRoom] = useState<XrMode>("immersive-ar");
  const [kept, setKept] = useState(readSettings), [sheet, setSheet] = useState(false);
  const family = useFamily(), [picked, setPicked] = useState<Picked>(() => (asksForCheck() ? "check" : null));
  const [stage, setStage] = useState<Stage>("start"), [opening, setOpening] = useState(false), [slow, setSlow] = useState(false);
  const [dropped] = useState(wentWithTheRound);                                // the browser dropped this page in the middle of a round
  const [note, setNote] = useState<{ text: string; why?: string; room?: boolean; /** Only opening the page anew helps. */ anew?: boolean } | null>(() => (dropped ? { text: XR[lang].lost } : null));
  const [trying, setTrying] = useState(() => new URLSearchParams(location.search).has("test")), [report, setReport] = useState<HeadsetReport | null>(null);
  const [status, setStatus] = useState<XrStatus | null>(null);
  const [session, setSession] = useState<SessionJson | null>(null), [comfort, setComfort] = useState<Comfort | null>(null);
  const [again, setAgain] = useState(0), [live, setLive] = useState(canDraw), [card, setCard] = useState(false);
  const [gone, setGone] = useState(dropped);                                   // the picture was lost in the round after the one that's shown
  const [older, setOlder] = useState(false), [due, setDue] = useState(false);    // the one that's shown is from before; a check was somebody else's try, so it's still to be done
  const [shape] = useState(shapeNow);
  const handle = useRef<XrHandle | null>(null);
  /** Whoever watches this sitting along: the headset says what happens, and hears what they press. */
  const along = useOwn((a) => handle.current?.ask(a), () => handle.current?.watched());
  /** The last round played: its engine, when it began, and its record. The headset asks for the next one long after this
   *  page last drew itself, so what it needs is kept here and never read from an old render. */
  const last = useRef<{ /** None when the page was loaded again since. */ e: PurnaEngine | null; startedAt: string; session: SessionJson; comfort: Comfort | null } | null>(null);
  /** The round a therapist chose, once it's been played, and what they had asked for. */
  const theirs = useRef<{ id: string; plan: Plan } | null>(null);
  const overlay = useRef<HTMLDivElement>(null);
  // three.js and the headset view load only once this browser can use them, and before Start is pressed: a headset
  // session has to be asked for straight from the click.
  const runner = useRef<Promise<Runner> | null>(null);
  const { unlock, context } = useSounds(), { voice, talking } = useVoice(context, lang);
  const checking = isCheck(picked, family.once), waiting = useMemo(() => family.next(checking), [family.turn, checking, stage, comfort]); // eslint-disable-line react-hooks/exhaustive-deps
  const own = withPlan(kept, stage === "start" ? waiting : family.playing), set = checking ? forCheck(own) : own;
  // Every Android phone offers a virtual room, for a cardboard viewer. Where that's all it has, it's a phone without a headset,
  // and the viewer is a link for the few who have one: to anybody else it's their screen split in two.
  const viewer = phone && !!can && !can.ar && can.vr, lamps = set.theme === "lamps", ready = !!can && (can.ar || can.vr) && !viewer, told = !!can || waited, away = told && !ready;
  // Meta opens a page in somebody's headset when they press this and are signed in there (developers.meta.com, "Web Launch").
  const toQuest = `https://www.oculus.com/open_url/?url=${encodeURIComponent(`${SITE}/xr${trying ? "?test" : ""}`)}`;
  // An Android phone that can show the table through its camera says "tap" and "camera"; one that can't is told about headsets.
  // In a cardboard viewer the same phone is a headset like any other.
  const camera = phone && !away && room === "immersive-ar", x = camera ? { ...XR[lang], ...XR[lang].phone } : XR[lang], test = XR_TEST[lang];
  const lede = [room === "immersive-vr" ? x.inRoom : x.onTable, lamps ? x.light : x.lightOther];
  // Whatever keeps a phone's camera from opening, a round is one press away: the same one, on its screen. The press to make then is that one.
  const flat = checking ? "/play?check" : "/play", instead = camera && (!!note || (opening && slow));
  // Somebody with a phone, and nothing on it that can show the lamps on a table: they came for a round, and not to read about headsets.
  const pocket = away && !trying && !inside && inPocket();

  useEffect(() => {
    let mine = true;
    const id = window.setTimeout(() => setWaited(true), ASK_FOR);
    // Start waits for what runs in there: a browser opens a headset only within some seconds of a press, and on a slow line the
    // press would be long over by the time it's here. When it can't be had, Start says so.
    const ask = () => void xrSupport().then((s) => {
      if (!mine || handle.current) return;
      setCan(s);
      if (!s.ar && s.vr) setRoom("immersive-vr");
      if ((s.ar || s.vr) && !runner.current) (runner.current = import("@/components/purna/xr")).then((m) => { void m.fetchModels(); }, () => {}).then(() => { if (mine) setHere(true); });
    });
    ask();
    // A headset was plugged into the computer, or pulled out, while the page was open.
    const xr = navigator.xr as (XRSystem & Partial<EventTarget>) | undefined;
    xr?.addEventListener?.("devicechange", ask);
    void saysWorn().then((worn) => { if (mine && worn) { setPhone(false); setInside(true); } });
    return () => { mine = false; window.clearTimeout(id); xr?.removeEventListener?.("devicechange", ask); handle.current?.end(); };
  }, []);
  // The page was loaded again, as headsets do when their memory runs short, and there are rounds in this tab that nobody has saved.
  // They come first. With a family page on this device it's asked for them, for a moment.
  const offered = useRef(trying);
  useEffect(() => {
    if (offered.current || (getKey() && !family.page && !waited && leftOver().length)) return;
    offered.current = true;
    const [s] = leftOver(family.page?.sessions);                   // the ones before it come along with its Save
    if (s) seeAgain(s);
  }, [family.page, waited]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(roundOff, []);                                         // said once
  useEffect(() => { setSlow(false); if (!opening) return; const id = window.setTimeout(() => setSlow(true), SLOW); return () => window.clearTimeout(id); }, [opening]);
  // Rounds that this tab still has and no page, as on /play: a sitting that came to nothing doesn't take the one before it along.
  const waits = useMemo(() => (stage === "start" && !trying ? unsaved(!!family.page) : []), [stage, trying, family.page]);
  useEffect(() => { if (stage === "result") sawSitting(); }, [stage]);
  useEffect(() => { if (stage === "feel" || stage === "result" || stage === "report") document.getElementById(`${stage}-h`)?.focus({ preventScroll: true }); }, [stage, older && session?.sessionId]);

  /** The settings as they stand this moment, for the headset, which outlives many renders. */
  const latest = useRef({ kept, family, picked });
  latest.current = { kept, family, picked };
  const change = (patch: Partial<PlaySettings>) => {
    // A new object means a new rule to learn: whole and broken look different on it.
    const was = latest.current.kept, n = { ...was, ...patch, ...(patch.theme && patch.theme !== was.theme ? { practice: true } : {}) };
    latest.current.kept = n;
    keepSettings(n);
    setKept(n);
  };

  useEffect(() => { const side = stage === "start" ? sideOfTheirs(family.page?.sessions) : null; if (side) change({ side }); }, [family.page, stage]); // eslint-disable-line react-hooks/exhaustive-deps

  /** What the next round will be played with: this device's settings, with the therapist's choices for it on top. */
  function coming() {
    const { kept, family, picked } = latest.current, check = isCheck(picked, family.once), plan = family.next(check), use = withPlan(kept, plan);
    return { check, plan, use: check ? forCheck(use) : use, saved: family.page?.sessions };
  }
  function nextSet(): XrSet {
    const { check, plan, use } = coming();
    return { theme: use.theme, side: use.side, large: use.large, bellVolume: use.bellVolume, dwell: use.dwell, hand: use.hand, learn: use.practice, first: use.practice && !plan && !check, theirs: !!plan, check, aloud: use.aloud };
  }
  function deal(hold: boolean): PurnaEngine {
    const { check, plan, use, saved } = coming(), input = hold ? "dwell" as const : "pinch" as const;
    roundOn();
    return check ? setTable(use, null, undefined, { input, check: tableNext(readPlayed(), saved) }) : setTable(use, plan, saved, { bisect: false, input, ...seedFromUrl() });
  }
  /** Keeps a round the moment it ends, inside the headset or with it. A round the therapist chose is used up by then. */
  function keep(e: PurnaEngine, startedAt: string, at: number): SessionJson {
    // The next round may be dealt before this page draws itself again. After a check, it's a usual one.
    const { family } = latest.current, asked = family.take(!!e.settings.check);
    latest.current = { ...latest.current, picked: "practice" };
    setPicked("practice");
    const s = recordOf(e, startedAt, makeSessionId(Date.now(), Math.random()), "webxr");
    addActive(e.activeSeconds(at));
    savePlayed(s, false);
    playedInThere(s.sessionId);
    roundOff();
    if (asked) theirs.current = { id: s.sessionId, plan: asked };
    last.current = { e, startedAt, session: s, comfort: null };
    return s;
  }
  function felt(c: Comfort): SessionJson {
    const l = last.current!;
    l.e?.setComfort(c);
    const s = l.e ? recordOf(l.e, l.startedAt, l.session.sessionId, "webxr") : { ...l.session, comfort: c };
    savePlayed(s, true);
    last.current = { ...l, session: s, comfort: c };
    return s;
  }

  /** `as`: another way in than the one that's chosen, after that one didn't open. */
  async function start(as: XrMode = room) {
    setNote(null);
    setRoom(as);
    setSheet(false);
    setOpening(true);
    voice().hush();
    window.scrollTo(0, 0);
    last.current = null;
    newSitting();
    setGone(false);
    setOlder(false);
    setDue(false);
    // Whether it's held in the hand is known for sure only once it's open: people tap there, and pinch in a headset.
    const words = (held: boolean) => xrWords(lang, site.table.names, held);
    const model = trying ? modelName() : null;
    // What runs in the headset is a part of its own. Where it didn't arrive, the browser won't ask for it again until the page
    // is opened anew.
    const inside = await (runner.current ??= import("@/components/purna/xr")).catch(() => null);
    if (!inside) { setStage("start"); setOpening(false); setNote({ text: site.offline.h, anew: true }); return; }
    try {
      const { startXr } = inside;
      handle.current = await startXr({
        mode: as, sounds: { bell: bellUrl, light: lightUrl, tick: tickUrl }, words, lang, overlay: overlay.current,
        set: nextSet, change: ({ learned, ...patch }) => change({ ...patch, ...(learned && !coming().check ? { practice: false } : {}) }),   // a check shows the rule every time
        deal, keep, felt, restDue: () => readActive() >= BREAK_AFTER_S, onStatus: setStatus, along,
        // From now on a phone shows its camera's picture and only our words over it, and it can be a while before there's more to see.
        onOpen: ({ held, end }) => { if (!held) return; handle.current = { held, end, press() {}, ask() {}, watched() {} }; setStage("running"); },
        trying: model ? (m) => void model.then((name) => { setReport({ schema: "purna.headset.v1", at: new Date().toISOString(), browser: navigator.userAgent, model: name, can: can ?? { ar: false, vr: false }, ...m }); setStage("report"); }) : undefined,
        onEnd: ({ cut, lost, done }) => {
          handle.current = null;
          roundOff();
          setStatus(null);
          if (model) return;
          const l = last.current;
          setGone(!!lost);
          if (!l) { setStage("start"); setNote(done ? null : { text: lost ? x.lost : cut ? x.cut : x.closed }); return; }
          setSession(l.session);
          setComfort(l.comfort);
          // Asked inside already: straight to the flower. After "Dizzy" the page says what to do, before anything else.
          setStage(l.comfort && l.comfort !== "dizzy" ? "result" : "feel");
        },
      });
      if (as === "immersive-ar") setPhone(handle.current.held);
      setStage("running");
    } catch (err) {
      handle.current = null;
      setStage("start");
      // Chrome answers a press on Block as if the headset couldn't do it, though it had said that it can.
      const { name, message } = err as Error, said = name === "NotAllowedError", shut = name === "AbortError", block = name === "NotSupportedError" && !!(as === "immersive-ar" ? can?.ar : can?.vr);
      setNote({ text: said ? x.refused : shut ? x.closed : block ? x.blocked : x.failed, why: said || shut || (phone && !trying) ? undefined : message, room: as === "immersive-ar" && !!can?.vr && !phone });      // a phone's virtual room is for a cardboard viewer
    } finally { setOpening(false); }
  }

  /** The flower of a round that nobody has saved yet, once more, with its Save. */
  function seeAgain(s: SessionJson) {
    last.current = { e: null, startedAt: s.startedAt, session: s, comfort: s.comfort ?? null };
    setOlder(true);
    setSession(s);
    setComfort(s.comfort ?? null);
    setStage(s.comfort && s.comfort !== "dizzy" ? "result" : "feel");
    window.scrollTo(0, 0);
  }
  /** It was somebody else's try: what the therapist asked for goes on waiting, and a check is still to be done. */
  function tried(s: SessionJson) {
    if (theirs.current?.id === s.sessionId) family.giveBack(theirs.current.plan);
    if (s.settings.check) { setPicked("check"); setDue(true); }
  }

  function answered(c: Comfort) {
    if (!last.current) return;
    setSession(felt(c));
    setComfort(c);
    if (c !== "dizzy") setStage("result");
  }
  /** Dizzy was a slip of the finger: the question once more. */
  function slipped() {
    if (!last.current) return;
    const s = unfelt(last.current.session);
    last.current = { ...last.current, session: s, comfort: null };
    setSession(s);
    setComfort(null);
  }

  // The Back button, as on /play: it closes Settings, ends the sitting in the headset, and goes back to the first screen
  // before it leaves. The entries it needs are added on Start, because that's when somebody presses something here.
  useBack((stage === "start" ? (opening ? 2 : 0) : stage === "result" ? 1 : 2) + (sheet || card ? 1 : 0), () => {
    if (sheet) setSheet(false);
    else if (card) setCard(false);
    else if (stage === "running") handle.current?.end();
    else if (stage === "feel") setStage("result");
    else if (!opening) { setStage("start"); window.scrollTo(0, 0); }
  });

  const lastCheck = checkBefore(session, [...readPlayed().map(toCard), ...(family.page?.sessions ?? [])]);
  useEffect(() => { if (stage !== "running") along.turn(stage === "feel" ? "feel" : stage === "result" ? "flower" : "ready"); }, [stage, along]);
  const missed = !!session && session.near.leftHits + session.near.rightHits < session.near.leftTotal + session.near.rightTotal;
  return (
    <LangContext.Provider value={lang}>
    <div lang={lang} data-stage={stage} className={cn("on-night relative flex min-h-dvh flex-col", (stage === "running" || stage === "feel") && "h-dvh overflow-hidden")}>
      <a href="#main" className="sr-only z-[60] rounded-full bg-marigold px-5 py-3 font-semibold text-[#2a1140] no-underline focus:not-sr-only focus:fixed focus:top-3 focus:left-3">{site.nav.skip}</a>
      {(stage === "start" || stage === "result" || stage === "report") && (
        <header className="absolute inset-x-0 top-0 z-30">
          <div className="wrap flex h-[72px] items-center justify-between gap-4 md:h-[84px]">
            <a href="/" aria-label={site.nav.home} className="rounded-xl no-underline"><Logo tone="night" className="h-[34px] md:h-[38px]" /></a>
            {ready && <Button id="xr-settings" variant="night" onClick={() => setSheet(true)}><SlidersHorizontal />{t.settings}</Button>}
          </div>
        </header>
      )}
      <main id="main" tabIndex={-1} className={cn("relative flex-1 outline-none", (stage === "result" || stage === "report") && "wrap pt-[88px] pb-16 md:pt-[112px]")}>
        {stage !== "result" && stage !== "report" && (
          <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
            {/* The words come first: drawing the table can keep a slow device busy for seconds. */}
            {away && stage === "start" ? (
              // Without a headset here, the picture says what one shows: the lamps on a table in a room.
              <picture>
                <source media="(max-aspect-ratio: 1/1)" type="image/avif" srcSet="/media/devices/own-tall.avif" />
                <source media="(max-aspect-ratio: 1/1)" type="image/webp" srcSet="/media/devices/own-tall.webp" />
                <source type="image/avif" srcSet="/media/devices/own-wide.avif" />
                <img src="/media/devices/own-wide.webp" alt="" className="absolute inset-0 size-full object-cover object-[100%_50%] portrait:top-auto portrait:h-auto portrait:[mask-image:linear-gradient(to_bottom,transparent_4%,#000_36%)]" />
              </picture>
            ) : live && stage === "start" ? told && (
              <><FirstPicture theme={set.theme} /><Suspense fallback={null}>
                <LiveTable over items={SHOW[shape]} lit={SHOW_LIT} theme={set.theme} side={set.side} large={false} neglect="off" cx={0} cue="none" beam={0} selected={null} dwell={0} rocked={null} above={false} dim={1} onFail={() => setLive(false)} />
              </Suspense></>
            ) : <picture><source srcSet={`/media/table/${set.theme}.avif`} type="image/avif" /><img src={`/media/table/${set.theme}.webp`} alt="" className="absolute inset-0 size-full object-cover" /></picture>}
          </div>
        )}

        {stage === "start" && told && (
          <div className="relative flex min-h-dvh flex-col justify-between gap-5">
            <div className="relative landscape:min-h-dvh">
              <div className="play-shade absolute inset-x-0 top-0 -bottom-16 landscape:bottom-0" aria-hidden="true" />
              {/* A Quest's window opens 1280 by 670, and all of this has to be in it: who shouldn't wear one stands right under Start. */}
              <div id="xr-setup" className="wrap relative flex flex-col justify-start pt-[88px] pb-6 landscape:min-h-dvh landscape:justify-center landscape:pt-[88px] landscape:pb-6">
                <div className="flex max-w-[34rem] flex-col items-start landscape:max-w-[min(34rem,46vw)] [&_p]:text-pretty">
                  <h1 className="display m-0 text-[clamp(44px,6vw,80px)] landscape:text-[clamp(36px,min(5.6vw,9.6vh),80px)]">{away && !pocket ? x.awayH : trying ? test.h : checking ? t.check.h : t.h[set.theme]}</h1>
                  <p className="m-0 mt-4 text-[clamp(18px,1.6vw,21px)] leading-normal">{pocket ? (tryChrome() ? x.phone.other : x.phone.away) : away ? (inside && !viewer ? x.awayWorn : x.awayB) : trying ? test.lede : checking ? t.check.lede : lede.join(" ")}</p>
                  {away ? (
                    <div id="xr-none" className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                      <Button size="xl" variant="flame" asChild>{trying && !inside ? <a href={toQuest} target="_blank" rel="noopener" className="no-underline">{x.send}</a> : <a href="/play" className="no-underline">{x.screen}</a>}</Button>
                      {inside ? null : trying ? <a href="/play" className="text-[17px]">{x.screen}</a> : <a href={toQuest} target="_blank" rel="noopener" className="text-[17px]">{x.send}</a>}
                      <a href="/look" className="text-[17px]">{site.devicesPage.any.look}</a>
                      <a href="/devices" className="text-[17px]">{x.devices}</a>
                      {viewer && <button id="xr-viewer" type="button" className={cn(PLAIN, "text-[17px]")} disabled={opening || !here} onClick={() => void start("immersive-vr")}>{x.viewer}</button>}
                    </div>
                  ) : (
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <Button id="xr-start" size="xl" variant={instead ? "night" : "flame"} className="min-w-44" disabled={opening || !here} onClick={() => void start()}>{trying ? <Stethoscope className="!size-6" /> : camera ? <Smartphone className="!size-6" /> : <Glasses className="!size-6" />}{opening ? x.opening : !here ? t.starting : trying ? test.start : x.start}</Button>
                      {!trying && <HearIt t={t} talking={talking} className="" onHear={() => { if (talking) { voice().hush(); return; } void unlock(); voice().say(...(checking ? [t.check.h, t.check.lede] : [t.h[set.theme], ...lede])); }} />}
                    </div>
                  )}
                  {note && <Alert id="xr-note" variant="danger" className="mt-5 text-[16px]"><span>{note.text}{note.why && <span lang="en" className="mt-1 block text-[14px] opacity-80">{note.why}</span>}</span></Alert>}
                  {note?.anew && <Anew id="xr-anew" size="lg" variant="night" className="mt-4" />}
                  {instead && <Button size="xl" variant="flame" className="mt-4 min-w-44" asChild><a id="xr-instead" href={flat} className="no-underline">{x.screen}</a></Button>}
                  {note?.room && <Button id="xr-room" size="lg" variant="night" className="mt-4" disabled={opening} onClick={() => void start("immersive-vr")}>{x.tryRoom}</Button>}
                  <p id="xr-care" className="m-0 mt-5 text-[17px] leading-normal">{camera || (pocket && !viewer) ? t.care : x.notYet} <a href="/docs/safety">{t.careLink}</a></p>
                  {(!pocket || viewer) && <p id="xr-honest" className="m-0 mt-2 text-[16px] leading-normal text-night-muted">{x.testing}</p>}
                  {/* The test is for a headset nobody here has held. A phone shows by itself whether it works. */}
                  {ready && (!camera || trying) && (
                    <p id="xr-try" className="m-0 mt-4 text-[17px] leading-normal">
                      <button type="button" className={PLAIN} onClick={() => { setTrying(!trying); setNote(null); document.getElementById("xr-start")?.focus(); }}>{trying ? test.usual : test.link}</button>
                      {!trying && <span className="text-night-muted"> {test.linkB}</span>}
                    </p>
                  )}
                  {ready && !trying && (waiting || checking) && (
                    <p id="play-chosen" className="m-0 mt-5 text-[17px] leading-normal">
                      {waiting && <>{checking ? t.check.asked : waiting.eased ? t.eased : t.chosen(presetName(waiting.preset, lang), waiting.hintDelayS)}{" "}</>}
                      <button id="play-usual" type="button" className={PLAIN} onClick={() => { if (checking) setPicked("practice"); else family.drop(); document.getElementById("xr-start")?.focus(); }}>{checking ? t.check.usual : t.usual}</button>
                    </p>
                  )}
                  {/* Start on the other pages leads here for everybody in a headset, and for some whose headset is only plugged in. */}
                  {ready && !trying && <div className="mt-1.5 flex flex-wrap items-center gap-x-8"><ShareAlong own={along} lang={lang} open={card} onOpen={setCard} />{!instead && <a id="xr-flat" href={flat} className="inline-flex min-h-11 items-center text-[17px]">{x.screen}</a>}</div>}
                  {ready && !trying && checking && <p id="play-beside" className="m-0 mt-5 text-[16px] leading-normal text-night-muted">{t.check.beside}</p>}
                  {waits.length > 0 && <p id="xr-unsaved" className="m-0 mt-5 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-[17px] leading-normal"><span>{t.unsaved(waits.length)}</span><Button id="xr-last" variant="night" className="h-12" onClick={() => { setGone(false); seeAgain(waits[0]); }}>{t.see}</Button></p>}
                </div>
              </div>
            </div>
            {ready && !trying && (!waiting || waiting.stands) && !checking && <TableDock title={t.onTable} value={set.theme} onChange={(theme) => change({ theme })} className="z-10 mx-auto mb-5 w-max landscape:absolute landscape:right-[4vw] landscape:bottom-7 landscape:mb-0 portrait:relative portrait:max-w-[calc(100vw-24px)]" />}
          </div>
        )}

        {/* While the headset runs: what it says, for anyone watching this page, and over the camera view on a phone. There the first
            box is the card at the top, and the paragraph before it is left out (#xr-live in styles.css), so nothing goes round either. */}
        <div ref={overlay} id="xr-live" data-screen={status?.screen} hidden={stage !== "running"} className="absolute inset-0 z-20 flex flex-col items-center justify-between gap-6 bg-[rgb(23_10_38/0.84)] px-5 py-8 text-center [&[hidden]]:hidden">
          <p className="m-0 text-[16px] text-night-muted">{x.inside}</p>
          <div aria-live="polite" className="max-w-[40rem]">
            <p id="xr-caption" className="display m-0 text-[clamp(30px,4.6vw,52px)] leading-tight text-balance">{status?.caption || (status && status.screen !== "place" ? "" : x.opening)}</p>
            {status?.detail && <p id="xr-detail" className="m-0 mt-3 text-[20px] text-night-muted">{status.detail}</p>}
          </div>
          <div className="flex flex-col items-center gap-4">
            <WatchedSign own={along} lang={lang} />
            <p id="xr-count" className="m-0 text-[17px] text-night-muted tabular-nums">{status?.whole ? x.count(status.found, status.whole) : " "}</p>
            {/* The headset's own buttons. On a phone these are the ones people press, over the camera's picture. */}
            <div id="xr-pills" className="flex flex-wrap justify-center gap-3">
              {status?.pills.map((p) => p.id === "flat"
                ? <Button key={p.id} size="xl" variant="flame" asChild><a id="xr-out" href={flat} className="no-underline" onClick={() => handle.current?.end()}>{p.label}</a></Button>
                : <Button key={p.id} id={`xr-${p.id}`} size="xl" variant={p.main ? "flame" : "night"} className={p.main ? "min-w-40" : "bg-[rgb(31_16_48/0.92)]"} onClick={() => handle.current?.press(p.id)}>{p.label}</Button>)}
            </div>
            <Button id="xr-end" size="lg" variant="ghost" className="text-night-muted" onClick={() => handle.current?.end()}><Square />{t.finish}</Button>
          </div>
        </div>

        {(stage === "report" || stage === "result") && !phone && <p id="xr-rise" className="m-0 mb-9 w-max max-w-full rounded-3xl bg-[var(--night-700)] px-6 py-3.5 text-[19px]"><b>{x.rise}</b> {x.riseB}</p>}
        {stage === "report" && report && <HeadsetResult report={report} t={test} onPlay={() => { setTrying(false); setStage("start"); }} onAgain={() => { setStage("start"); void start(); }} />}
        {stage === "feel" && <Feel t={t} comfort={comfort} onFelt={answered} onSee={() => setStage("result")} onSlip={slipped} />}

        {stage === "result" && session && (
          <Result key={session.sessionId} session={session} comfort={comfort} step={waiting || family.once ? null : stepAfter(kept.level, readPlayed(), family.page?.sessions)} lang={lang} known={family.page?.patient.name} amount={amountFor(family.page)} calm={calm} checkBefore={lastCheck} older={older} due={due} onTried={tried} onSee={seeAgain} note={gone && <Alert id="xr-lost">{x.lost}</Alert>}
            onAgain={() => { setStage("start"); if (here && !due) void start(); }} missed={missed} replay={() => setAgain((n) => n + 1)}
            table={session.settings.feedback === "simple" ? null : <div id="xr-replay"><SearchOnTable session={session} playKey={again} className="rounded-3xl md:rounded-[40px]" /></div>} />
        )}
      </main>
      <SettingsSheet open={sheet} onOpenChange={setSheet} value={kept} onChange={change} chosen={waiting?.stands ? "every" : !!waiting} onFixed={checking ? undefined : () => { setSheet(false); setPicked("check"); }} headset={{ both: !!can?.ar && !!can.vr, room, onRoom: setRoom }} />
    </div>
    </LangContext.Provider>
  );
}
