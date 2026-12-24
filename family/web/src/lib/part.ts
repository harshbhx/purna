// The parts of a page that are fetched when they're needed: the live table, the family's rooms. On a weak line, or when the site
// has just been renewed, one of them may not arrive, and React left to itself would then take the whole page off the screen.
// (Asking again is no use: Chrome and Firefox remember that it failed until the page is opened anew.)
import { lazy, type ComponentType } from "react";

/** A part of a page. `instead` stands there when it can't be had. */
export const part = <P extends object>(get: () => Promise<{ default: ComponentType<P> }>, instead: ComponentType<P>) => lazy(() => get().catch(() => ({ default: instead })));
