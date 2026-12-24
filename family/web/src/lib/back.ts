// The Back button, on pages that change without changing their address (/play, /xr). A panel that's open or a round that's on
// is a step or two away from the first screen, and the browser's history is kept exactly that deep: so Back undoes one step
// at a time, nothing piles up however many rounds there are, and from the first screen it leaves, as it always did.
//
// Chrome and Safari skip an entry that a page added without a tap, and could then leave Purna in the middle of a round. So
// entries are only ever added by something that was just pressed; all of them at once, on Start. Going back down needs no tap.
import { useCallback, useEffect, useRef } from "react";

/** How deep this entry is. It's written in the entry itself, so it's still known after a reload. Null: not one of ours. */
const depth = (): number | null => { const n = (history.state as { purna?: unknown } | null)?.purna; return typeof n === "number" ? n : null; };
const at = (n: number) => ({ ...(history.state as object | null), purna: n });
/** How long to wait for the browser to go back by itself (ms). */
const GO_MS = 700;

/** `steps`: how many times Back can be pressed before it leaves the page. `undo`: takes one of them back. `arrived`: called
 *  whenever the history has caught up with the screen. */
export function useBack(steps: number, undo: () => void, arrived?: () => void) {
  const want = useRef(steps), going = useRef(0), on = useRef({ undo, arrived });
  on.current = { undo, arrived };

  const settle = useCallback(() => {
    if (going.current) return;                                     // on its way: popstate comes back here
    // The first visit, or a jump within the page (to #main), which is an entry of the browser's own.
    if (depth() === null) history.replaceState(at(want.current), "");
    const now = depth()!, to = want.current;
    if (now > to) {
      going.current = window.setTimeout(() => { going.current = 0; history.replaceState(at(want.current), ""); }, GO_MS);   // there was nothing to go back to
      history.go(to - now);
      return;
    }
    for (let n = now + 1; n <= to; n++) history.pushState(at(n), "");
    on.current.arrived?.();
  }, []);

  useEffect(() => { want.current = steps; settle(); }, [steps, settle]);
  useEffect(() => {
    const was = history.scrollRestoration;
    history.scrollRestoration = "manual";                          // where a screen starts is the page's to say
    const moved = () => {
      if (going.current) { window.clearTimeout(going.current); going.current = 0; settle(); return; }
      const now = depth();
      // Back: one step, even if the browser took two. Forward: there's nothing there any more, so it's undone.
      if (now !== null && now < want.current) on.current.undo();
      window.setTimeout(settle);
    };
    window.addEventListener("popstate", moved);
    return () => { window.removeEventListener("popstate", moved); window.clearTimeout(going.current); history.scrollRestoration = was; };
  }, [settle]);
}
