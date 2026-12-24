// The parts of a page that are fetched when they're needed: the live table, the family's rooms. On a weak line, or when the site
// has just been renewed, one of them may not arrive, and React left to itself would then take the whole page off the screen.
// (Asking again is no use: browsers remember that it failed until the page is opened anew. See `anew`.)
import { lazy, type ComponentType } from "react";

/** Whether something couldn't be fetched, as each browser words it. The page says so itself, and somebody who leaves while it's
 *  still coming hasn't met a fault. Anything else is one, and belongs in the console. */
export const notFetched = (err: unknown) => err instanceof TypeError && /load failed|failed to fetch|networkerror|importing a module|dynamically imported/i.test(err.message);

/** A part of a page. `instead` stands there when it can't be had. */
export const part = <P extends object>(get: () => Promise<{ default: ComponentType<P> }>, instead: ComponentType<P>) => lazy(() => get().catch(() => ({ default: instead })));

/** Opens the page anew, because a part of it didn't arrive. Every part is asked for here first, in another way than the page asks:
 *  Safari goes on remembering that one failed for as long as the old page is around, and tells the new page so without asking
 *  anybody. One that isn't there is asked for once more past the browser's own memory, because during an update it may have been
 *  told "not there" for a year (public/_headers). While there's no line at all, this page stays: the browser's own would say less.
 *  False: a part still can't be had. */
export async function anew(): Promise<boolean> {
  const late = new AbortController(), enough = setTimeout(() => late.abort(), 30_000);
  const ask = async (url: string, cache?: RequestCache) => { const r = await fetch(url, { signal: late.signal, cache }); await r.arrayBuffer(); return r.ok; };
  try {
    await Promise.all([...document.querySelectorAll<HTMLLinkElement>("link[rel=modulepreload]")].map(async (l) => (await ask(l.href)) || ask(l.href, "reload")));
  } catch { return false; } finally { clearTimeout(enough); }
  location.reload();
  return true;
}
