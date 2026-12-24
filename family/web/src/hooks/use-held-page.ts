// While a round is on, its page stays as it is. In Chrome on Android a drag down that begins on Pause means "fetch this page anew", and
// the round is gone with the page. And two fingers, when a hand takes hold of the phone, make the page larger than the screen: then a
// part of the table is out of sight, with Pause and the arrows, and no finger on the table can make it small again. So a round begins
// with the page at its own size, and neither happens until it's over (styles.css, html[data-held]).
import { useEffect } from "react";

/** How long a page that was made larger is told not to be (ms). Then it may be again: outside a round, that's for everybody to choose. */
const BACK_MS = 400;

export function useHeldPage(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const page = document.documentElement, view = document.querySelector<HTMLMetaElement>("meta[name=viewport]"), was = view?.content ?? "";
    let id = 0;
    const back = () => { clearTimeout(id); if (view) view.content = was; };
    page.setAttribute("data-held", "");
    if (view && (window.visualViewport?.scale ?? 1) > 1.01) { view.content = `${was}, maximum-scale=1`; id = window.setTimeout(back, BACK_MS); }
    return () => { if (id) back(); page.removeAttribute("data-held"); };
  }, [on]);
}
