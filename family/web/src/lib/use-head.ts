// "Turn with your head" on /play: asks for the camera, follows the face, and says where to look. The camera is only on
// while there's a table to look along: it goes off with the round, with the switch, and when the page is out of sight.
import { useEffect, useRef, useState, type RefObject } from "react";
import { DARK } from "./even-light";
import type { Follower, NoCamera, Trouble } from "./follow-head";
import { insideApp } from "./inside-app";
import { HeadTurn, Share } from "./look";

export type HeadState = "off" | "starting" | "finding" | "on" | "lost" | "dark" | Trouble;
const TROUBLE: readonly string[] = ["denied", "asked", "missing", "busy", "inside", "failed"] satisfies Trouble[];
/** Looking for a face this long without finding one is worth saying (seconds), once the tracker has had this many looks: a slow phone
 *  needs longer. Where it's too dark to see one, that's known sooner. */
const NONE_S = 5, LOOKS = 40, DARK_S = 3;
/** How often the light is measured (seconds). */
const LIGHT_S = 1;
/** A camera that stops by itself is opened again, this many times. */
const AGAIN = 3;

/** `active`: there's a table to look along. `at`: where they look now (cm along the table), which is where the head goes on
 *  from. `onLook`: where to look next, and whether they're turning at this moment. */
export function useHead(active: boolean, calm: boolean, at: RefObject<number>, onLook: (cx: number, moving: boolean) => void) {
  const [can, setCan] = useState(false), [wanted, setWanted] = useState(false), [state, setState] = useState<HeadState>("off");
  const [shown, setShown] = useState(() => !document.hidden);
  const turn = useRef<HeadTurn | null>(null), lean = useRef<[number, number]>([0, 0]), look = useRef(onLook);
  look.current = onLook;

  useEffect(() => {
    const m = navigator.mediaDevices as MediaDevices | undefined;
    // Inside another app there may be no camera to be had, but the guides speak of this switch: it says why, and what to do.
    if (insideApp()) { setCan(true); return; }
    if (!m?.getUserMedia) return;
    let mine = true;
    m.enumerateDevices().then((all) => all.some((d) => d.kind === "videoinput"), () => true).then((yes) => { if (mine) setCan(yes); });
    return () => { mine = false; };
  }, []);
  useEffect(() => {
    const onShown = () => setShown(!document.hidden);
    document.addEventListener("visibilitychange", onShown);
    return () => document.removeEventListener("visibilitychange", onShown);
  }, []);

  const run = wanted && active && shown;
  useEffect(() => {
    if (!run) return;
    const stop = new AbortController();
    let raf = 0, was: HeadState = "starting", opened = 0, f: Follower | null = null;
    const trouble = (why: Trouble) => { if (!stop.signal.aborted) { setWanted(false); setState(why); } };
    const h = (turn.current = new HeadTurn(calm)), share = new Share();
    let from = 0, found = false, looks = 0, lightAt = 0, dark = false, before = 0;
    function step(ms: number) {
      raf = requestAnimationFrame(step);
      if (!f) { before = 0; return; }
      const t = performance.now() / 1000, seen = f.read();
      // The table and the tracker share one graphics chip, and the table comes first.
      if (before && share.took(ms - before)) f.rest(share.rest);
      before = ms;
      if (seen) { looks++; h.see(seen, t); }
      if (h.ready && !found) h.shift((at.current ?? 0) - h.cx);    // found them: the view stays where it was
      if (found && !h.ready) { from = t; looks = 0; dark = false; }   // somebody else's face
      found = h.ready;
      if (t - lightAt > LIGHT_S) { lightAt = t; dark = f.light() < DARK; }
      const looking = !h.ready && (dark ? t - from < DARK_S : t - from < NONE_S || looks < LOOKS);
      const now: HeadState = looking ? "finding" : h.seen(t) ? "on" : dark ? "dark" : "lost";
      if (now !== was) setState((was = now));
      if (seen && h.ready) { lean.current = h.lean; look.current(h.cx, h.moving); }
    }
    setState("starting");
    const open = () => {
      opened++;
      return import("./follow-head")
        .then((m) => { if (!stop.signal.aborted) return m.followHead(stop.signal, () => { f = null; if (opened > AGAIN) { trouble("failed"); return; } setState((was = "starting")); void open(); }); })
        .then((next) => {
          if (!next || stop.signal.aborted) return;
          f = next;
          share.again();
          from = lightAt = performance.now() / 1000;
          looks = 0;
          if (!raf) raf = requestAnimationFrame(step);
        }, (err: NoCamera) => trouble(err.why ?? "failed"));
    };
    void open();
    return () => {
      stop.abort();                                                   // also turns the camera off
      cancelAnimationFrame(raf);
      turn.current = null;
      lean.current = [0, 0];
      setState((s) => (TROUBLE.includes(s) ? s : "off"));
    };
  }, [run, calm, at]);

  const steering = () => (turn.current?.ready ? turn.current : null);
  return {
    /** This device has a camera, so there's something to switch on. */
    can, on: wanted, state,
    set: (on: boolean) => { setWanted(on); if (on) setState("starting"); },
    /** How far the eyes have moved with the head (cm to the right, and up): read by the table each time it draws. */
    lean,
    /** Moves the view by hand while the head steers. Null: it isn't steering. */
    shift: (dx: number): number | null => { const h = steering(); h?.shift(dx); return h ? h.cx : null; },
    straighten: (): number | null => { const h = steering(); h?.straighten(); return h ? h.cx : null; },
  };
}
