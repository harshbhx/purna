// The page that watches: what it knows of the round so far, and its line to the room. `follow` is a plain sum, so that what a
// watcher sees after any number of messages can be tested without a line.
import { ANSWER_MS, byeOf, CLOSED, PING, PONG, roomSaid, said, SILENT, SILENT_MS, STRIPS, thingsOf, type Ask, type Now, type RoomSays, type Said, type TableSays } from "./along";
import type { Item, Side } from "../../../../Assets/Scripts/Core/PurnaTypes";

/** `away`: the page that plays has dropped off, and may be back. `lost`: our own line has. The rest are the end of it. */
export type LineIs = "opening" | "live" | "away" | "lost" | "unknown" | "full" | "often" | "over";
export interface Seen {
  line: LineIs;
  /** The table as it was last said whole; null before anything has been. */
  table: TableSays | null; items: Item[];
  lit: ReadonlySet<number>;
  /** A broken one that was pressed; `n` goes up with each. */
  broken: { id: number; n: number } | null;
  /** Where they look (cm to the right of the table's middle), and the strips that have been in front of them. */
  look: number; strips: number;
  now: Now;
  /** Seconds of searching, as they stood at `at` (ms, the page's own clock). */
  s: number; at: number;
  hint: { by: "bell" | "light"; from: Side | "C"; n: number } | null;
}
export const NOTHING: Seen = { line: "opening", table: null, items: [], lit: new Set(), broken: null, look: 0, strips: 0, now: "ready", s: 0, at: 0, hint: null };

/** What's known once `m` has been said, at `at` on the page's clock. */
export function follow(was: Seen, m: Said | RoomSays, at: number): Seen {
  if (m.k === "away") return { ...was, line: "away", s: searched(was, at), at };     // the clock stands still at what it said last
  // Anything the page that plays says means that it's back.
  const k: Seen = was.line === "away" ? { ...was, line: "live", at } : was;
  switch (m.k) {
    case "back": return { ...k, line: "live" };
    case "table": {
      // The same table again, for somebody who only just came, changes nothing for whoever is here already.
      const same = k.table && k.now !== "ready" && JSON.stringify(k.table.items) === JSON.stringify(m.items);
      return { ...k, line: "live", table: m, items: same ? k.items : thingsOf(m), lit: new Set(m.lit), broken: same ? k.broken : null, hint: same ? k.hint : null, look: m.look / 10, strips: m.seen, now: m.now, s: m.s, at };
    }
    case "look": return { ...k, line: "live", look: m.x / 10 };
    case "find": return m.ok ? { ...k, lit: new Set(k.lit).add(m.i) } : { ...k, broken: { id: m.i, n: (k.broken?.n ?? 0) + 1 } };
    case "hint": return { ...k, hint: { by: m.by, from: m.from, n: (k.hint?.n ?? 0) + 1 } };
    case "seen": return { ...k, strips: m.m };
    case "now": return { ...k, now: m.now, s: m.s, at };
  }
}
/** Seconds of searching at `at`: the clock runs only while they search. */
export const searched = (k: Seen, at: number): number => (k.now === "round" && k.line !== "away" ? k.s + Math.max(0, at - k.at) / 1000 : k.s);
export const wholeOnes = (k: Seen): number => k.items.filter((i) => i.kind === "whole").length;

/** The ends of the table that haven't been in front of them yet: strips at the edge that no look has reached. */
export function unlooked(strips: number): { left: boolean; right: boolean } {
  const dark = (i: number) => !(strips & (1 << i)), some = (from: number, to: number) => { for (let i = from; i <= to; i++) if (dark(i)) return true; return false; };
  return { left: some(0, 3), right: some(STRIPS - 4, STRIPS - 1) };
}

const ENDS: Partial<Record<number, LineIs>> = { [CLOSED.unknown]: "unknown", [CLOSED.full]: "full", [CLOSED.often]: "often", [CLOSED.over]: "over" };

/** The line to a room, opened again by itself when it breaks. */
export class Watching {
  seen: Seen = NOTHING;
  private ws: WebSocket | null = null; private again = 0; private been = false; private wait: ReturnType<typeof setTimeout> | undefined;
  private quiet: ReturnType<typeof setTimeout> | undefined; private heardAt = 0;

  constructor(readonly room: string, private changed: () => void) {
    addEventListener("online", this.hurry);
    addEventListener("offline", this.cut);
    document.addEventListener("visibilitychange", this.hurry);
    this.connect();
  }
  ask(ask: Ask): void { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ k: "ask", ask })); }
  close(): void {
    removeEventListener("online", this.hurry);
    removeEventListener("offline", this.cut);
    document.removeEventListener("visibilitychange", this.hurry);
    clearTimeout(this.wait);
    clearTimeout(this.quiet);
    const ws = this.ws;
    this.ws = null;
    try { ws?.close(1000, "done"); } catch { /* it never opened */ }
  }

  /** They're looking again, or the network is back: no need to wait any longer. */
  private hurry = () => {
    if (document.hidden) return;
    if (!this.ws) { if (this.seen.line === "lost") { clearTimeout(this.wait); this.connect(); } } else if (performance.now() - this.heardAt > SILENT_MS) this.wonder();       // a page nobody looks at may have been asleep
  };
  private listen(): void { this.heardAt = performance.now(); clearTimeout(this.quiet); this.quiet = setTimeout(this.wonder, SILENT_MS); }
  /** Nothing for a while, though the page that plays says something every few seconds. If the room answers, that page has dropped
   *  off. If it doesn't, we have. */
  private wonder = () => {
    if (this.ws?.readyState !== 1) return;
    clearTimeout(this.quiet);
    this.quiet = setTimeout(this.cut, ANSWER_MS);
    this.ws.send(PING);
  };
  /** Our own line is gone, though it hasn't been closed: a new one. */
  private cut = () => { const { ws } = this; if (!ws) return; try { ws.close(SILENT, "silent"); } catch { /* it's gone */ } this.closed(SILENT); };
  private set(seen: Seen): void { if (seen !== this.seen) { this.seen = seen; this.changed(); } }
  private connect(): void {
    const at = new URL(`/api/v1/along/${this.room}`, location.href), ws = new WebSocket(Object.assign(at, { protocol: at.protocol === "http:" ? "ws:" : "wss:" }).href);
    this.ws = ws;
    ws.onopen = () => { if (ws === this.ws) this.listen(); };       // what the room says next tells whether anybody is there
    ws.onmessage = (ev) => {
      if (ws !== this.ws) return;
      this.listen();
      if (ev.data === PONG) { this.set(follow(this.seen, { k: "away" }, performance.now())); return; }
      const why = byeOf(ev.data), m = roomSaid(ev.data) ?? said(ev.data);
      if (why) { this.closed(why); ws.close(); }
      if (!m) return;
      this.been = true;
      this.again = 0;
      this.set(follow(this.seen, m, performance.now()));
    };
    ws.onclose = (ev) => { if (ws === this.ws) this.closed(ev.code); };
  }
  private closed(code: number): void {
    this.ws = null;
    clearTimeout(this.quiet);
    const end = ENDS[code];
    // Letters that were good a moment ago and aren't any more: it ended while we were off the line.
    if (end) { this.set({ ...this.seen, line: end === "unknown" && this.been ? "over" : end }); return; }
    this.set({ ...this.seen, line: "lost" });
    this.wait = setTimeout(() => this.connect(), Math.min(8000, 700 * 2 ** this.again++));
  }
}
