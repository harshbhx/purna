// The page that plays keeps one of these for as long as it's open: whoever watches a round watches the next one too.
import { useEffect, useReducer, useRef } from "react";
import type { Ask } from "@/lib/along";
import { Own } from "@/lib/along-own";

/** `ask`: a watcher pressed something. `changed`: how many watch may be different, for whoever isn't drawn by React. */
export function useOwn(ask: (a: Ask) => void, changed?: () => void): Own {
  const [, draw] = useReducer((n: number) => n + 1, 0), latest = useRef({ ask, changed }), own = useRef<Own | null>(null);
  latest.current = { ask, changed };
  own.current ??= new Own({ changed: () => { draw(); latest.current.changed?.(); }, ask: (a) => latest.current.ask(a) });
  // Following a link away puts the page to sleep in the browser's memory, line and all. Whoever watches is told then, not when it's thrown away.
  useEffect(() => { const bye = () => own.current!.close(); window.addEventListener("pagehide", bye); return () => { window.removeEventListener("pagehide", bye); bye(); }; }, []);
  return own.current;
}
