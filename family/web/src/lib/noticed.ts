// What the family noticed, tapped at once and sent behind the scenes. A tap shows straight away and is kept on this device
// until the server has it, so nothing is lost offline or when the page closes. Only a tap the server refuses is taken back.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "./api";
import type { Here } from "./here";
import { NOTICED, type NoticedDay, type NoticedKind } from "./types";

type Taps = Partial<Record<NoticedKind, boolean>>;
type Unsent = Record<string, Taps>;

/** A day's set with some things switched on or off. "Nothing today" stands alone, and goes as soon as there's something. */
export function withTaps(kinds: readonly NoticedKind[], taps: Taps = {}): NoticedKind[] {
  if (taps.none) return ["none"];
  const on = NOTICED.filter((k) => taps[k] ?? kinds.indexOf(k) >= 0), things = on.filter((k) => k !== "none");
  return things.length ? things : on;
}
/** What one more tap changes: on, or off again. */
export function tapOn(kinds: readonly NoticedKind[], taps: Taps, kind: NoticedKind): Taps {
  const on = withTaps(kinds, taps).indexOf(kind) >= 0;
  if (kind === "none") return on ? { ...taps, none: false } : { none: true };
  return { ...taps, none: false, [kind]: !on };
}

/** Every day with something on it, with what's still waiting here, newest first. */
const together = (server: Record<string, NoticedKind[]>, unsent: Unsent): NoticedDay[] => [...new Set([...Object.keys(server), ...Object.keys(unsent)])].sort().reverse()
  .map((day) => ({ day, kinds: withTaps(server[day] ?? [], unsent[day]) })).filter((d) => d.kinds.length > 0);

/** "kept": on this device, waiting for the server. "refused": the server said no, so it's back the way it was. */
export type Said = "" | "saving" | "saved" | "kept" | "refused" | "example";
const byDay = (list: NoticedDay[] = []): Record<string, NoticedKind[]> => Object.fromEntries(list.map((d) => [d.day, d.kinds]));

export function useNoticed({ list, demo, auth, here, keep, wait = 350 }: {
  list?: NoticedDay[]; demo: boolean; auth: string | null; here: Here; keep: (change: Here) => void;
  /** A moment for the next tap to join this one, in milliseconds. */ wait?: number;
}) {
  const [server, setServer] = useState(() => byDay(list)), [unsent, setUnsent] = useState<Unsent>(() => here.unsent ?? {});
  const [said, setSaid] = useState<Said>("");
  // The sender runs across renders, so it reads the newest of everything from here.
  const now = useRef({ server, unsent, busy: false, timer: 0 });
  const change = useCallback((next: { server?: Record<string, NoticedKind[]>; unsent?: Unsent }) => {
    if (next.server) { now.current.server = next.server; setServer(next.server); }
    if (next.unsent) { now.current.unsent = next.unsent; setUnsent(next.unsent); keep({ unsent: next.unsent }); }
  }, [keep]);
  useEffect(() => { if (!demo) change({ server: byDay(list) }); }, [list, demo, change]);

  const send = useCallback(async () => {
    const at = now.current;
    window.clearTimeout(at.timer);
    if (at.busy || demo || !auth) return;
    at.busy = true;
    for (let day = Object.keys(at.unsent)[0]; day; day = Object.keys(at.unsent)[0]) {
      const taps = at.unsent[day], without = () => { const { [day]: _, ...rest } = at.unsent; return rest; };
      try {
        const r = await api<NoticedDay>("/me/noticed", { method: "PUT", auth, body: { day, kinds: withTaps(at.server[day] ?? [], taps) } });
        // Something tapped while this was on its way goes in the next one.
        change({ server: { ...at.server, [day]: r.kinds }, unsent: at.unsent[day] === taps ? without() : at.unsent });
        setSaid("saved");
      } catch (e) {
        const later = e instanceof ApiError && (e.status === 0 || e.status === 429 || e.status >= 500);
        if (later) { setSaid("kept"); break; }
        change({ unsent: without() });
        setSaid("refused");
      }
    }
    at.busy = false;
  }, [auth, demo, change]);

  // Whatever waited: when the page opens, when it's looked at again, when the connection is back, and once a minute.
  const waiting = Object.keys(unsent).length > 0;
  useEffect(() => { void send(); return () => window.clearTimeout(now.current.timer); }, [send]);
  useEffect(() => {
    if (!waiting) return;
    const again = () => { if (document.visibilityState === "visible") void send(); };
    const id = window.setInterval(again, 60_000);
    window.addEventListener("online", again);
    document.addEventListener("visibilitychange", again);
    return () => { window.clearInterval(id); window.removeEventListener("online", again); document.removeEventListener("visibilitychange", again); };
  }, [waiting, send]);

  const tap = useCallback((day: string, kind: NoticedKind) => {
    const at = now.current, kinds = at.server[day] ?? [];
    if (demo) { change({ server: { ...at.server, [day]: withTaps(kinds, tapOn(kinds, {}, kind)) } }); setSaid("example"); return; }
    change({ unsent: { ...at.unsent, [day]: tapOn(kinds, at.unsent[day] ?? {}, kind) } });
    setSaid("saving");
    window.clearTimeout(at.timer);
    at.timer = window.setTimeout(() => void send(), wait);
  }, [demo, change, send, wait]);

  /** What the page lists. And `ever`: the same for all of it, as the download has it from the server. */
  const days = useMemo<NoticedDay[]>(() => together(server, unsent), [server, unsent]), ever = useCallback((all: NoticedDay[] = []) => together(byDay(all), unsent), [unsent]);
  const on = useCallback((day: string) => withTaps(server[day] ?? [], unsent[day]), [server, unsent]);
  return { days, ever, on, tap, said };
}
