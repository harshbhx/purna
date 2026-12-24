// The picture on /look: a room with a wooden table, seen through the headset that's chosen, with a sitting of Purna running in
// it. What draws it comes once the page is quiet, and until then there's a still of the same thing in the same place.
import { Hand, Maximize, Minimize, MousePointerClick, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import type { XrStatus } from "@/components/purna/xr";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { dear, whenQuiet } from "@/lib/ahead";
import { canDraw } from "@/lib/can-draw";
import type { LookDevice } from "@/lib/look-devices";
import { notFetched } from "@/lib/part";
import { cn } from "@/lib/utils";
import { onPhone, xrSupport } from "@/lib/xr-support";
import { xrWords } from "@/lib/xr-words";
import type { Moment, View } from "./view";

type Now = "still" | "missing" | Moment;
/** Brings the picture back when less than this much of it is in view: what somebody pressed further down happens up there. */
export function toStage(calm: boolean, least: number) {
  const stage = document.getElementById("look-stage")!, r = stage.getBoundingClientRect(), top = parseFloat(getComputedStyle(stage).scrollMarginTop) || 0;
  if ((Math.min(r.bottom, innerHeight) - Math.max(r.top, top)) / r.height < least) stage.scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "start" });
}
/** What each kind of press is called. */
const PRESS = { hands: "Hands", controllers: "Controller", eyes: "Eyes and a pinch" } as const;

export function Stage({ device }: { device: LookDevice }) {
  const { t, lang } = useSite(), calm = useReducedMotion();
  const box = useRef<HTMLDivElement>(null), room = useRef<HTMLCanvasElement>(null), holder = useRef<HTMLDivElement>(null), edge = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null);
  const view = useRef<View | null>(null), wanted = useRef(device);
  const [now, setNow] = useState<Now>("still"), [status, setStatus] = useState<XrStatus | null>(null);
  const [pressed, setPressed] = useState(false), [full, setFull] = useState(false), [aloud, setAloud] = useState(true), [by, setBy] = useState<"hands" | "controllers" | "eyes">(device.input);
  const [fingers, setFingers] = useState(false), [canFill, setCanFill] = useState(false), [asked, setAsked] = useState(false);
  /** What this browser can open for real, asked before there's a pretend headset in it. */
  const [real, setReal] = useState<"" | "phone" | "headset">("");
  wanted.current = device;

  /** Fetches what draws it and puts the first headset on. */
  const begin = useCallback(async () => {
    const p = { box: box.current!, room: room.current!, holder: holder.current!, edge: edge.current!, ring: ring.current! };
    try {
      const can = await xrSupport(), phone = onPhone();
      setReal(can.ar || (can.vr && !phone) ? (phone ? "phone" : "headset") : "");
      const [runner, { View }, { livingRoom }] = await Promise.all([import("@/components/purna/xr"), import("./view"), import("./room")]);
      if (!box.current) return;
      const [living] = await Promise.all([livingRoom(p.room, p.box.clientWidth * Math.min(devicePixelRatio, 2) > 900), runner.fetchModels()]);
      if (!box.current) { living.close(); return; }
      const v = (view.current = new View(p, runner, xrWords(lang, t.table.names), lang, { status: setStatus, now: setNow }));
      v.furnish(living);
      await v.wear(wanted.current);
    } catch (err) { if (!notFetched(err)) console.error(err); setNow("missing"); }
  }, []);

  useEffect(() => {
    setFingers(matchMedia("(pointer: coarse)").matches);
    setCanFill(!!document.fullscreenEnabled);
    let started = false, stop = () => {};
    const start = () => { if (!started) { started = true; void begin(); } };
    // It's some megabytes to fetch: on a line where data is dear, only once somebody asks for it.
    if (!canDraw()) setNow("failed"); else if (dear()) setAsked(true); else stop = whenQuiet(start);
    const seen = new IntersectionObserver(([e]) => { away.out = !e.isIntersecting; rest(); }, { threshold: 0.05 }), away = { out: false }, rest = () => view.current?.sleep(away.out || document.hidden);
    const sized = new ResizeObserver(() => view.current?.size()), filled = () => setFull(document.fullscreenElement === box.current);
    seen.observe(box.current!);
    sized.observe(box.current!);
    document.addEventListener("visibilitychange", rest);
    document.addEventListener("fullscreenchange", filled);
    return () => { stop(); seen.disconnect(); sized.disconnect(); document.removeEventListener("visibilitychange", rest); document.removeEventListener("fullscreenchange", filled); view.current?.close(); view.current = null; };
  }, [begin]);
  useEffect(() => { setBy(device.input); void view.current?.wear(device); }, [device]);
  useEffect(() => { if (view.current) view.current.aloud = aloud; }, [aloud, now]);
  // Another language was picked: the sitting begins again in it.
  useEffect(() => { if (view.current?.speak(xrWords(lang, t.table.names), lang)) void view.current.wear(wanted.current); }, [lang, t]);

  const live = now === "in" || now === "opening", said = status?.caption ? `${status.caption}${/[.?!]$/.test(status.caption) ? "" : "."} ${status.detail}`.trim() : "";
  return (
    <div>
      <div ref={box} id="look-stage" data-now={now} data-screen={status?.screen} data-found={status?.found} data-whole={status?.whole} tabIndex={0} role="application" aria-label={`What you see through ${device.name}. The arrow keys look around, and Enter presses.`} aria-describedby="look-says"
        className="look-stage" onKeyDown={(e) => { if (e.target === e.currentTarget && view.current?.key(e.key, e.shiftKey)) { e.preventDefault(); if (e.key === "Enter" || e.key === " ") setPressed(true); } }}
        onPointerDown={(e) => view.current?.down(e.nativeEvent)} onPointerMove={(e) => view.current?.move(e.nativeEvent)} onPointerUp={(e) => { view.current?.up(e.nativeEvent); if (now === "in") setPressed(true); }} onPointerCancel={(e) => view.current?.leave(e.nativeEvent)} onPointerLeave={(e) => view.current?.leave(e.nativeEvent)}>
        <picture className="look-still">
          <source media="(max-aspect-ratio: 1/1)" type="image/avif" srcSet="/media/look/still-tall.avif" /><source media="(max-aspect-ratio: 1/1)" type="image/webp" srcSet="/media/look/still-tall.webp" />
          <source type="image/avif" srcSet="/media/look/still-wide.avif" /><img src="/media/look/still-wide.webp" alt="" {...{ fetchpriority: "high" }} />
        </picture>
        <canvas ref={room} className="look-room" aria-hidden="true" />
        <div ref={holder} className="look-holder" aria-hidden="true" />
        <div ref={edge} className="look-edge" aria-hidden="true" />
        <div ref={ring} className="look-ring" aria-hidden="true" />
        {live && !pressed && status?.pills.length ? <p className="look-hint">{fingers ? <><Hand aria-hidden="true" />Drag to look round, tap to press</> : <><MousePointerClick aria-hidden="true" />Move the mouse to look round, click to press</>}</p> : null}
        {asked && now === "still" && <Button size="xl" variant="flame" className="absolute top-1/2 left-1/2 -translate-1/2" onClick={() => { setAsked(false); void begin(); }}>Look through it</Button>}
        {(now === "over" || now === "failed" || now === "missing") && (
          <div className="look-over" role="status">
            <p className="display m-0 max-w-[17ch] text-[clamp(28px,3.4vw,46px)] leading-[1.08] text-balance">{now === "over" ? "That was a whole sitting." : now === "missing" ? "The picture didn’t arrive." : "This browser can’t draw it."}</p>
            {now === "failed" && <p className="m-0 max-w-[38ch] text-[18px]">A phone or a newer browser may. The round itself plays on almost anything.</p>}
            <div className="flex flex-wrap justify-center gap-3">
              {now === "over" && <Button size="lg" variant="flame" onClick={() => void view.current?.wear(device)}><RotateCcw />Look again</Button>}
              {now === "missing" && <Button size="lg" variant="flame" onClick={() => location.reload()}>Try again</Button>}
              <Button asChild size="lg" variant={now === "failed" ? "flame" : "night"}><a href="/play">Play on this screen</a></Button>
            </div>
          </div>
        )}
        {canFill && full && <Button size="icon" variant="night" aria-label="Leave full screen" className="absolute top-4 right-4" onClick={() => void document.exitFullscreen()}><Minimize /></Button>}
      </div>

      {/* The same words and buttons as in the view: large enough on a phone, and for a screen reader everywhere. */}
      <div className="look-below">
        <div id="look-says" aria-live="polite" className="min-h-[3.2em] md:sr-only"><p className="m-0 text-[19px] leading-snug text-pretty">{said}</p></div>
        <div className="flex flex-wrap gap-2.5 md:sr-only md:focus-within:not-sr-only">
          {live && status?.pills.map((p) => <Button key={p.id} id={`look-${p.id}`} variant={p.main ? "flame" : "night"} onClick={() => { setPressed(true); view.current?.press(p.id); toStage(calm, 0.97); }}>{p.label}</Button>)}
        </div>
      </div>
      <div className="look-tools">
        {real && <a id="look-real" href="/xr" className="mr-auto text-[17px]">{real === "phone" ? "Your phone can do this for real, on your own table" : "This browser can do it for real, in your headset"}</a>}
        {device.also && (
          <fieldset className="seg"><legend className="sr-only">Press with</legend>
            {([device.input, device.also] as const).map((x) => <label key={x}><input type="radio" name="look-by" checked={by === x} onChange={() => { setBy(x); if (x !== "eyes") view.current?.use(x); }} /><span>{PRESS[x]}</span></label>)}
          </fieldset>
        )}
        <Button variant="ghost" aria-pressed={aloud} onClick={() => setAloud(!aloud)}>{aloud ? <Volume2 /> : <VolumeX />}{aloud ? "Reads aloud" : "Doesn’t read aloud"}</Button>
        {canFill && <Button variant="ghost" className={cn(full && "hidden")} onClick={() => void box.current?.requestFullscreen().catch(() => {})}><Maximize />Full screen</Button>}
      </div>
    </div>
  );
}
