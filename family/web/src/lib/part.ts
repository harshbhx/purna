// The parts of a page that are fetched when they're needed: the live table, the family's rooms. On a weak line, or when the site
// has just been renewed, one of them may not arrive, and React left to itself would then take the whole page off the screen.
// (Asking again is no use: Chrome and Firefox remember that it failed until the page is opened anew.)
import { lazy, type ComponentType } from "react";

/** Whether something couldn't be fetched, as each browser words it. The page says so itself, and somebody who leaves while it's
 *  still coming hasn't met a fault. Anything else is one, and belongs in the console. */
export const notFetched = (err: unknown) => err instanceof TypeError && /load failed|failed to fetch|networkerror|importing a module|dynamically imported/i.test(err.message);

/** A part of a page. `instead` stands there when it can't be had. */
export const part = <P extends object>(get: () => Promise<{ default: ComponentType<P> }>, instead: ComponentType<P>) => lazy(() => get().catch(() => ({ default: instead })));
