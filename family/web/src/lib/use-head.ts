// "Turn with your head" on /play: asks for the camera, follows the face, and says where to look. The camera is only on
// while there's a table to look along: it goes off with the round, with the switch, and when the page is out of sight.
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Follower, NoCamera, Trouble } from "./follow-head";
import { HeadTurn } from "./look";

export type HeadState = "off" | "starting" | "finding" | "on" | "lost" | Trouble;
/** Looking for a face this long without finding one is worth saying (seconds). */
const NONE_S = 5;

/** `active`: there's a table to look along. `at`: where they look now (cm along the table), which is where the head goes on
 *  from. `onLook`: where to look next, and whether they're turning at this moment. */
export function useHead(active: boolean, calm: boolean, at: RefObject<number>, onLook: (cx: number, moving: boolean) => void) {
  const [can, setCan] = useState(false), [wanted, setWanted] = useState(false), [state, setState] = useState<HeadState>("off");
  const [shown, setShown] = useState(() => !document.hidden);
  const turn = useRef<HeadTurn | null>(null), lean = useRef<[number, number]>([0, 0]), look = useRef(onLook);
  look.current = onLook;

  useEffect(() => {
    const m = navigator.mediaDevices as MediaDevices | undefined;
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
    let raf = 0, was: HeadState = "starting";
    const trouble = (why: Trouble) => { if (!stop.signal.aborted) { setWanted(false); setState(why); } };
    setState("starting");
    void import("./follow-head")
      .then((m) => { if (!stop.signal.aborted) return m.followHead(stop.signal, () => trouble("missing")); })
      .then((f: Follower | undefined) => {
        if (!f || stop.signal.aborted) return;
        const h = (turn.current = new HeadTurn(calm)), from = performance.now() / 1000;
        const step = () => {
          raf = requestAnimationFrame(step);
          const t = performance.now() / 1000, seen = f.read(), found = h.ready;
          if (seen) h.see(seen, t);
          if (h.ready && !found) h.shift((at.current ?? 0) - h.cx);    // found them: the view stays where it was
          const now: HeadState = h.ready ? (h.seen(t) ? "on" : "lost") : t - from < NONE_S ? "finding" : "lost";
          if (now !== was) setState((was = now));
          if (seen && h.ready) { lean.current = h.lean; look.current(h.cx, h.moving); }
        };
        step();
      }, (err: NoCamera) => trouble(err.why ?? "failed"));
    return () => {
      stop.abort();                                                   // also turns the camera off
      cancelAnimationFrame(raf);
      turn.current = null;
      lean.current = [0, 0];
      setState((s) => (s === "denied" || s === "missing" || s === "failed" ? s : "off"));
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
