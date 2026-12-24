import { useEffect } from "react";

/** Keeps the screen on while `on`: somebody looking for the last lamp, or watching them, may not touch it for a while. The
 *  browser lets go of it when the page is left, for a phone call or another app, so it's asked for again when they're back.
 *  `most`: not for longer than this (ms), where they may have walked off. */
export function useAwake(on: boolean, most = Infinity) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null, gone = false;
    const ask = () => {
      if (gone || document.visibilityState !== "visible" || (lock && !lock.released)) return;
      navigator.wakeLock.request("screen").then((l) => { if (gone || (lock && !lock.released)) void l.release(); else lock = l; }, () => {});
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    const end = () => { gone = true; void lock?.release(); }, late = Number.isFinite(most) ? window.setTimeout(end, most) : 0;
    return () => { clearTimeout(late); document.removeEventListener("visibilitychange", ask); end(); };
  }, [on, most]);
}
