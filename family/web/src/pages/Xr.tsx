// /xr: Purna's table in a headset's browser (Meta Quest, Android XR, an Android phone), over WebXR. The same engine and
// report as the Lens and /play. Opened straight from the browser, nothing to install; sessions stay in this browser and
// show in the therapist view like a round from /play.
import { ChevronDown, Glasses, RotateCcw, Smartphone, Square, Stethoscope } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppHeader } from "@/components/purna/app-header";
import { Replay } from "@/components/purna/replay";
import { SkipLink } from "@/components/purna/skip-link";
import { SpotTheWhole } from "@/components/purna/spot-the-whole";
import type { XrMode, XrStatus, XrTableHandle } from "@/components/purna/xr-table";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { OBJECTS, sideWord } from "@/lib/objects";
import { BELL_WORDS, CUE_WORDS, measures, savePlayed } from "@/lib/session";
import { xrSupport } from "@/lib/xr-support";
import type { SessionJson } from "@/lib/types";
import { makeSessionId, PurnaEngine } from "../../../../Assets/Scripts/Core/PurnaEngine";
import type { BellVolume, Comfort, CueMode, Preset, Side, Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";
import bellUrl from "../../../../Assets/Audio/bell.wav?url";
import lightUrl from "../../../../Assets/Audio/light.wav?url";
import tickUrl from "../../../../Assets/Audio/tick.wav?url";

type Support = "checking" | "none" | { ar: boolean; vr: boolean };
type Runner = typeof import("@/components/purna/xr-table");
type Stage = "setup" | "running" | "done";

/** A layout can be repeated with ?seed=1234, so a therapist can give the same table again. */
function seedFromUrl(): number | null {
  const v = new URLSearchParams(location.search).get("seed");
  return v !== null && /^\d{1,9}$/.test(v) ? Number(v) : null;
}

const DEVICES: { icon: ReactNode; name: string; how: string }[] = [
  { icon: <Glasses className="size-5" aria-hidden="true" />, name: "Meta Quest 3, 3S or 2", how: "Open purna.byharsh.cv/xr in the Meta Quest Browser. Your own room shows through, and your hands pinch." },
  { icon: <Glasses className="size-5" aria-hidden="true" />, name: "Android XR headsets and glasses", how: "Open the same address in Chrome on the device." },
  { icon: <Smartphone className="size-5" aria-hidden="true" />, name: "An Android phone", how: "Open it in Chrome, hold the phone over the table and tap to light. Easier with someone holding it." },
];

export function Xr() {
  const [support, setSupport] = useState<Support>("checking");
  const [mode, setMode] = useState<XrMode>("immersive-ar");
  const [preset, setPreset] = useState<Preset>("easy");
  const [side, setSide] = useState<Side>("L");
  const [theme, setTheme] = useState<Theme>("lamps");
  const [dwell, setDwell] = useState(false);
  const [cueMode, setCueMode] = useState<CueMode>("both");
  const [bellVolume, setBellVolume] = useState<BellVolume>("normal");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [stage, setStage] = useState<Stage>("setup");
  const [status, setStatus] = useState<XrStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notPlaced, setNotPlaced] = useState(false);
  const [session, setSession] = useState<SessionJson | null>(null);
  const [comfort, setComfort] = useState<Comfort | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const engine = useRef<PurnaEngine | null>(null);
  const handle = useRef<XrTableHandle | null>(null);
  const started = useRef("");
  const overlay = useRef<HTMLDivElement>(null);
  // three.js and the headset view load only once this browser can use them, and before Start is pressed: a headset
  // session has to be asked for straight from the click.
  const runner = useRef<Promise<Runner> | null>(null);
  const ob = OBJECTS[theme];
  const sw = sideWord(side);
  const done = ob.verb === "light" ? "lit" : ob.verb === "fill" ? "filled" : "picked";

  useEffect(() => {
    let live = true;
    void xrSupport().then((s) => {
      if (!live) return;
      setSupport(s.ar || s.vr ? s : "none");
      if (!s.ar && s.vr) setMode("immersive-vr");
      if (s.ar || s.vr) runner.current = import("@/components/purna/xr-table");
    });
    return () => { live = false; handle.current?.end(); };
  }, []);

  useEffect(() => {
    if (stage === "done") document.getElementById("xr-result-h")?.focus();
  }, [stage]);

  async function start() {
    setError(null);
    setNotPlaced(false);
    const e = new PurnaEngine({
      seed: seedFromUrl() ?? Math.floor(Math.random() * 1e6), preset, hintDelayS: 6, drift: false, far: false, bisect: false,
      side, theme, input: dwell ? "dwell" : "pinch", cueMode, bellVolume,
    });
    engine.current = e;
    started.current = "";
    try {
      const { startXrTable } = await (runner.current ??= import("@/components/purna/xr-table"));
      handle.current = await startXrTable({
        mode, engine: e, theme, side, large: false, bellVolume, dwell,
        sounds: { bell: bellUrl, light: lightUrl, tick: tickUrl },
        overlay: overlay.current,
        onStatus: (s) => {
          if (s.stage === "playing" && !started.current) started.current = new Date().toISOString();
          setStatus(s);
        },
        onEnd: ({ played }) => {
          handle.current = null;
          setStatus(null);
          if (!played) { setStage("setup"); setNotPlaced(true); return; }
          const s = e.report(started.current || new Date().toISOString(), makeSessionId(Date.now(), Math.random())) as SessionJson;
          setSession(s);
          setComfort(null);
          setStage("done");
          savePlayed(s, false);
        },
      });
      setStage("running");
    } catch (err) {
      setStage("setup");
      setError(`The headset session didn't open: ${(err as Error).message || "the browser said no"}. Check that this page is open in the headset's own browser, then try again.`);
    }
  }

  function chooseComfort(c: Comfort) {
    const e = engine.current;
    if (!e || !session) return;
    e.setComfort(c);
    const s = e.report(started.current, session.sessionId) as SessionJson;
    setComfort(c);
    setSession(s);
    savePlayed(s, true);
  }

  const ms = useMemo(() => (session ? measures(session) : []), [session]);
  const ready = typeof support === "object";
  const both = ready && support.ar && support.vr;
  const steps: [string, string][] = [
    ["Sit at a cleared table", "Clear it of anything that could be mistaken for a lamp, and have someone nearby."],
    [`Set the ${ob.many} down`, "Look at the table and pinch. An outline shows where they'll go."],
    [`${ob.verb[0].toUpperCase()}${ob.verb.slice(1)} every whole ${ob.one}`, `Leave the ${ob.flawed}. Stuck? A bell rings from your ${sw}.`],
    ["See your search", "The round ends by itself. Take the headset off: your search is on this page."],
  ];

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <SkipLink />
      <AppHeader>
        <Button variant="ghost" size="sm" asChild><a href="/docs#safety" className="no-underline">Safety</a></Button>
      </AppHeader>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden">
        <div className="absolute -top-40 right-[-8%] h-[560px] w-[62%] rounded-full bg-[radial-gradient(closest-side,var(--glow),transparent)] blur-3xl" />
      </div>
      <main id="main" tabIndex={-1} className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-10 outline-none sm:px-5 md:py-14">
        {stage !== "done" && (
          <section aria-labelledby="xr-h" className="grid items-center gap-8 lg:grid-cols-[1fr_1.08fr] lg:gap-12">
            <div className="flex flex-col gap-6">
              <div>
                <h1 id="xr-h" className="display m-0 text-[42px] leading-[1.02] font-semibold md:text-[60px]">The table, in a headset</h1>
                <p className="m-0 mt-4 max-w-[52ch] text-[18px] leading-relaxed text-muted-foreground">
                  The same round as on the glasses, set on your own table. Lamps you can lean in to, a bell that comes from the left of the room, and the same report for the therapist. Open this page in the headset's browser; there's nothing to install.
                </p>
              </div>

              {support === "checking" && <p className="m-0 text-muted-foreground" role="status">Checking what this browser can open…</p>}

              {ready && stage === "setup" && (
                <div id="xr-setup" className="flex flex-col gap-4">
                  {notPlaced && <Alert id="xr-not-placed">The session closed before the table was set. Press Start to try again.</Alert>}
                  {error && <Alert id="xr-error" variant="danger">{error}</Alert>}
                  {both && (
                    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                      <legend className="mb-2 text-[14px] font-medium">Around the table</legend>
                      <div className="seg">
                        <label><input type="radio" name="xr-mode" value="immersive-ar" checked={mode === "immersive-ar"} onChange={() => setMode("immersive-ar")} /><span>Your own room</span></label>
                        <label><input type="radio" name="xr-mode" value="immersive-vr" checked={mode === "immersive-vr"} onChange={() => setMode("immersive-vr")} /><span>A virtual room</span></label>
                      </div>
                    </fieldset>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Button id="xr-start" size="lg" onClick={() => void start()}><Glasses />Start in the headset</Button>
                    <span className="text-[14px] text-muted-foreground">Up to 90 seconds. Open the headset's menu to pause.</span>
                  </div>
                </div>
              )}

              {support === "none" && stage === "setup" && (
                <div id="xr-none" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-[var(--raise)]">
                  <p className="m-0 text-[17px] font-semibold">This browser can't open a headset session</p>
                  <p className="m-0 text-[15px] text-muted-foreground">That's expected on a computer, an iPhone or an iPad. Open <b className="font-medium text-foreground">purna.byharsh.cv/xr</b> on one of the devices below, or play the same round here.</p>
                  <div><Button asChild><a href="/play" className="no-underline">Try the table in this browser</a></Button></div>
                </div>
              )}
            </div>

            <figure className="m-0 flex flex-col gap-2.5">
              <div className="relative overflow-hidden rounded-[28px] border border-border bg-[#120d0a] shadow-[var(--raise)]">
                <img
                  src="/media/xr/headset-room.jpg"
                  width={1600}
                  height={1000}
                  alt="Inside the headset: a wooden table in a dim room with a window at dusk. Clay diyas sit on a cream cloth; some whole ones are lit with small flames, the chipped ones are dark, and an End round button lies at the near right corner."
                  className="block h-auto w-full"
                  decoding="async"
                />
              </div>
              <figcaption className="text-[13px] text-muted-foreground">The virtual room, drawn by this page in an emulated Meta Quest 3. With passthrough, the diyas sit on your real table instead.</figcaption>
            </figure>
          </section>
        )}

        {stage !== "done" && (
          <Alert variant="warn" id="xr-honest">
            <Glasses className="size-4" aria-hidden="true" />
            <span>Checked in an emulated Meta Quest 3 only. It hasn't been tried on a real headset yet, or with patients. A practice tool, not a medical device.</span>
          </Alert>
        )}

        {/* While the headset session runs: what the headset says, for anyone watching the page, and over a phone's camera view. */}
        <div ref={overlay} id="xr-live" hidden={stage !== "running"}>
          <Card className="lamp-edge border-transparent shadow-[var(--raise)]">
            <CardContent className="flex flex-col gap-4 pt-6">
              <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
                <span className="inline-flex size-2.5 rounded-full bg-primary" aria-hidden="true" />
                In the headset now
              </div>
              <div aria-live="polite">
                <p id="xr-caption" className="m-0 text-[26px] font-semibold leading-tight tracking-[-0.02em]">{status?.caption ?? "Opening the headset…"}</p>
                {status?.detail && <p id="xr-detail" className="m-0 mt-1.5 text-[16px] text-muted-foreground">{status.detail}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <p id="xr-count" className="m-0 text-[14.5px] tabular-nums">
                  {status && status.stage !== "placing" ? `${status.lit} of ${status.whole} whole ${ob.many} ${done}` : "Setting the table"}
                </p>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${status && status.whole ? (status.lit / status.whole) * 100 : 0}%` }} />
                </div>
                <p className="m-0 text-[12.5px] text-muted-foreground">Shown only here, for whoever is watching: the headset shows no score.</p>
              </div>
              <div><Button id="xr-end" variant="outline" onClick={() => handle.current?.end()}><Square />End the round</Button></div>
            </CardContent>
          </Card>
        </div>

        {stage === "setup" && (
          <section aria-labelledby="xr-steps-h" className="flex flex-col gap-5">
            <h2 id="xr-steps-h" className="m-0 text-[24px] font-semibold tracking-[-0.02em]">How a round goes</h2>
            <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map(([title, body], i) => (
                <li key={title} className="flex gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-col sm:gap-2 sm:p-5">
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--glow-soft)] text-[15px] font-semibold text-primary tabular-nums" aria-hidden="true">{i + 1}</span>
                  <div className="flex flex-col gap-1.5">
                    <p className="m-0 text-[16.5px] font-semibold leading-snug">{title}</p>
                    <p className="m-0 text-[14.5px] leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="max-w-[420px]"><SpotTheWhole theme={theme} gap={side} /></div>
          </section>
        )}

        {ready && stage === "setup" && (
          <Collapsible id="xr-settings" open={settingsOpen} onOpenChange={setSettingsOpen}>
            <CollapsibleTrigger className="group flex h-12 w-full items-center justify-between rounded-xl border border-border px-4 text-[15px] font-medium hover:bg-muted">
              Settings for the therapist<ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
            </CollapsibleTrigger>
            <CollapsibleContent className="grid gap-6 pt-5 md:grid-cols-2">
              <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                <legend className="mb-2 text-[14px] font-medium">Level</legend>
                <div className="seg">
                  {(["easy", "standard", "hard", "dense"] as Preset[]).map((p) => (
                    <label key={p}><input type="radio" name="xr-preset" value={p} checked={preset === p} onChange={() => setPreset(p)} /><span>{p[0].toUpperCase() + p.slice(1)}</span></label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                <legend className="mb-2 text-[14px] font-medium">Which side is harder to notice?</legend>
                <div className="seg">
                  <label><input type="radio" name="xr-side" value="L" checked={side === "L"} onChange={() => setSide("L")} /><span>Left</span></label>
                  <label><input type="radio" name="xr-side" value="R" checked={side === "R"} onChange={() => setSide("R")} /><span>Right</span></label>
                </div>
              </fieldset>
              <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                <legend className="mb-2 text-[14px] font-medium">On the table</legend>
                <div className="seg">
                  {(["lamps", "cups", "apples"] as Theme[]).map((t) => (
                    <label key={t}><input type="radio" name="xr-theme" value={t} checked={theme === t} onChange={() => setTheme(t)} /><span>{OBJECTS[t].label}</span></label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                <legend className="mb-1 text-[14px] font-medium">How to {ob.verb} one</legend>
                <p className="m-0 mb-1.5 max-w-[58ch] text-[13px] text-muted-foreground">Pinch works with hands, a controller's trigger or a tap on a phone. Look and hold is for anyone who can't pinch: a small dot shows where the head points.</p>
                <div className="seg">
                  <label><input type="radio" name="xr-input" value="pinch" checked={!dwell} onChange={() => setDwell(false)} /><span>Pinch</span></label>
                  <label><input type="radio" name="xr-input" value="dwell" checked={dwell} onChange={() => setDwell(true)} /><span>Look and hold</span></label>
                </div>
              </fieldset>
              <fieldset className="m-0 flex flex-col gap-2 border-0 p-0 md:col-span-2">
                <legend className="mb-2 text-[14px] font-medium">How the hint reaches you</legend>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <div className="seg">
                    {(["both", "sound", "light"] as CueMode[]).map((m) => (
                      <label key={m}><input type="radio" name="xr-cue" value={m} checked={cueMode === m} onChange={() => setCueMode(m)} /><span>{CUE_WORDS[m]}</span></label>
                    ))}
                  </div>
                  {cueMode !== "light" && (
                    <div className="flex flex-wrap items-center gap-3">
                      <span id="xr-bell-label" className="text-[13.5px]">Bell loudness</span>
                      <div className="seg" role="radiogroup" aria-labelledby="xr-bell-label">
                        {(["soft", "normal", "loud"] as BellVolume[]).map((v) => (
                          <label key={v}><input type="radio" name="xr-bell" value={v} checked={bellVolume === v} onChange={() => setBellVolume(v)} /><span>{BELL_WORDS[v]}</span></label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </fieldset>
            </CollapsibleContent>
          </Collapsible>
        )}

        {stage === "setup" && (
          <section aria-labelledby="xr-devices-h" className="flex flex-col gap-5">
            <h2 id="xr-devices-h" className="m-0 text-[24px] font-semibold tracking-[-0.02em]">Where it runs</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {DEVICES.map((d) => (
                <div key={d.name} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-muted text-foreground">{d.icon}</span>
                  <p className="m-0 text-[16px] font-semibold">{d.name}</p>
                  <p className="m-0 text-[14.5px] leading-relaxed text-muted-foreground">{d.how}</p>
                </div>
              ))}
            </div>
            <p className="m-0 max-w-[70ch] text-[14px] text-muted-foreground">Snap Spectacles run the full Lens instead, and any computer can play the same round at <a href="/play">/play</a>. To give the same layout again, add <code>?seed=</code> and a number to the address.</p>
          </section>
        )}

        {stage === "done" && session && (
          <section aria-labelledby="xr-result-h" className="flex flex-col gap-6">
            <div>
              <h2 id="xr-result-h" tabIndex={-1} className="display m-0 text-[36px] leading-[1.05] font-semibold outline-none md:text-[44px]">Your search</h2>
              <p className="m-0 mt-2 max-w-[62ch] text-[16px] text-muted-foreground">{session.summary}</p>
            </div>
            <Card id="xr-comfort">
              <CardHeader>
                <CardTitle>How did that feel?</CardTitle>
                <CardDescription>One tap. It's saved with the session, so the therapist sees it next to the numbers.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 pt-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="How did that feel?">
                  {(["fine", "tired", "dizzy"] as Comfort[]).map((c) => (
                    <Button key={c} id={`xr-comfort-${c}`} variant={comfort === c ? "default" : "outline"} aria-pressed={comfort === c} onClick={() => chooseComfort(c)}>
                      {c === "fine" ? "Fine" : c === "tired" ? "Tired" : "Dizzy"}
                    </Button>
                  ))}
                </div>
                {comfort === "fine" && <p className="m-0 text-[14px] text-muted-foreground">Good. Same time tomorrow?</p>}
                {comfort === "tired" && <p className="m-0 text-[14px] text-muted-foreground">Thanks for saying. Rest first; next time keep the same level, and stop whenever you like.</p>}
                {comfort === "dizzy" && (
                  <Alert id="xr-dizzy" variant="danger">
                    Take the headset off and sit until it passes. Next time, try a shorter round, or the table in a browser at /play. If the dizziness is sudden or severe, or comes with weakness, numbness, trouble speaking or seeing, call emergency services.
                  </Alert>
                )}
              </CardContent>
            </Card>
            <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
              <Card>
                <CardHeader>
                  <CardTitle>Replay and attention map</CardTitle>
                  <CardDescription>Numbers are the order you found the {ob.many}; dashed circles were missed. The warm light is where your head pointed.</CardDescription>
                </CardHeader>
                <CardContent className="pt-3">
                  <div id="xr-replay"><Replay session={session} replayKey={replayKey} /></div>
                  <div className="mt-3"><Button variant="outline" size="sm" onClick={() => setReplayKey((k) => k + 1)}><RotateCcw />Replay</Button></div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Report card</CardTitle><CardDescription>The same measures the glasses record.</CardDescription></CardHeader>
                <CardContent className="flex flex-col gap-3 pt-3">
                  <dl id="xr-measures" className="m-0 grid gap-2">
                    {ms.map((m) => (
                      <div key={m.label} className="flex justify-between gap-4 border-b border-border pb-2 text-[14.5px] last:border-0">
                        <dt className="text-muted-foreground">{m.label}</dt><dd className="m-0 text-right font-medium tabular-nums">{m.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="m-0 text-[13px] text-muted-foreground">Practice result, not a diagnosis. Nothing you played here leaves this browser.</p>
                </CardContent>
              </Card>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button id="xr-again" onClick={() => setStage("setup")}><RotateCcw />Play again</Button>
              <Button id="xr-doctor" variant="outline" asChild><a href="/doctor#played" className="no-underline"><Stethoscope />See it as a therapist would</a></Button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
