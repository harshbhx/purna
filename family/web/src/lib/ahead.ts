// The pictures further down a page, fetched while the visitor is still reading the top of it. The browser would only begin on
// one when it's nearly in view, so somebody who scrolls quickly runs into empty frames. They come after everything the top
// needs, a few at a time, and not at all where data is dear.
type Line = { saveData?: boolean; effectiveType?: string; downlink?: number };
const line = (): Line => (navigator as { connection?: Line }).connection ?? {};
/** Somebody who asked for less data, or a line that's too slow to fetch what may never be looked at. */
export const dear = (): boolean => { const { saveData, effectiveType } = line(); return !!saveData || /2g/.test(effectiveType ?? ""); };
/** A line that brings the sharp pictures about as soon as the small ones. Browsers that don't say are taken for slow. */
export const quick = (): boolean => (line().downlink ?? 0) >= 5 && line().effectiveType === "4g";

const AT_ONCE = 3;
/** Fetches and unpacks the page's pictures from the top down. Gives back a way to stop. */
export function picturesAhead(root: ParentNode = document): () => void {
  if (dear()) return () => {};
  const list = [...root.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')];
  let on = true;
  const next = () => {
    const img = on ? list.shift() : undefined;
    if (!img) return;
    if (!img.isConnected || img.complete && img.naturalWidth) { next(); return; }
    img.setAttribute("fetchpriority", "low");
    img.loading = "eager";
    const go = () => { img.removeEventListener("load", unpack); img.removeEventListener("error", go); next(); };
    const unpack = () => { if (img.decode) void img.decode().then(go, go); else go(); };       // so it can be shown the moment it's scrolled to
    img.addEventListener("load", unpack);
    img.addEventListener("error", go);
  };
  for (let i = 0; i < AT_ONCE; i++) next();
  return () => { on = false; };
}

/** Runs this once the page has loaded and nothing else is waiting. Gives back a way to call it off. */
export function whenQuiet(run: () => void): () => void {
  let id = 0, off = false;
  const idle = () => { if (off) return; if (window.requestIdleCallback) id = window.requestIdleCallback(() => { if (!off) run(); }, { timeout: 2500 }); else id = window.setTimeout(() => { if (!off) run(); }, 400); };
  if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
  return () => { off = true; window.removeEventListener("load", idle); if (window.cancelIdleCallback) window.cancelIdleCallback(id); else clearTimeout(id); };
}
