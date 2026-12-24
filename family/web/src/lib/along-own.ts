// The page that plays, when somebody watches along: it makes the room, tells it what happens on the table, and passes on what
// a watcher presses. The round never waits for any of this. With nobody watching nothing is sent, and when the line breaks
// it's opened again behind the round's back.
import type { PurnaEngine } from "../../../../Assets/Scripts/Core/PurnaEngine";
import { asked, BEAT_MS, byeOf, CLOSED, hereOf, LOST_MS, PING, PONG, sent, SILENT, STRIPS, type Ask, type Now, type Said, type TableSays } from "./along";
import type { Side } from "../../../../Assets/Scripts/Core/PurnaTypes";

/** `making`: asking for the letters. `on`: anybody with them can watch. `failed`: they never came. `over`: the room is gone. */
export type Sharing = "off" | "making" | "on" | "failed" | "over";
/** Half of what's in front of them at a time, along the table (cm): what a person takes in without turning (Core's VIEW_CM). */
const HALF = 18.5;
/** The table's practice area (cm), and a strip of it. */
const WIDE = 70, STRIP = WIDE / STRIPS;
/** How long a strip has to be in front of them before it counts as looked at (s), and how often a look is sent (s). */
const GLANCE_S = 0.4, EVERY_S = 0.1;
const limit = (v: number, most: number) => Math.max(-most, Math.min(most, Math.round(v)));

export class Own {
  sharing: Sharing = "off";
  /** The letters, once there are any, and how many watch right now. */
  room = ""; watching = 0;
  private key = ""; private ws: WebSocket | null = null; private again = 0; private lostAt = 0; private wait: ReturnType<typeof setTimeout> | undefined;
  private beat: ReturnType<typeof setInterval> | undefined; private saidAt = 0; private unheard = 0;
  private e: PurnaEngine | null = null; private on: TableSays["on"] = "screen";
  private now: Now = "ready"; private t = 0; private x = 0; private sentX = 0; private sentAt = -1;
  private inFront: number[] = []; private seen = 0;

  /** `changed`: something the page shows is different. `ask`: a watcher pressed something. */
  constructor(private hooks: { changed: () => void; ask: (a: Ask) => void }) {}

  /** Asks for a room and opens a line to it. */
  async open(): Promise<void> {
    if (this.sharing === "making" || this.sharing === "on") return;
    this.become("making");
    try {
      const r = await fetch("/api/v1/along", { method: "POST" });
      if (!r.ok) throw new Error(String(r.status));
      const made = (await r.json()) as { room: string; key: string };
      if (!this.waits()) return;                                  // they changed their mind meanwhile
      this.room = made.room;
      this.key = made.key;
      this.lostAt = 0;
      this.connect();
      this.become("on");
    } catch { if (this.waits()) this.become("failed"); }
  }
  private waits(): boolean { return this.sharing === "making"; }
  /** Stops sharing: the letters are worth nothing from now on, and whoever watched is told. */
  close(): void {
    clearTimeout(this.wait);
    clearInterval(this.beat);
    const ws = this.ws;
    this.ws = null;
    try { ws?.close(1000, "done"); } catch { /* it never opened */ }
    this.room = this.key = "";
    this.watching = 0;
    this.become("off");
  }

  private connect(): void {
    const at = new URL(`/api/v1/along/${this.room}/own`, location.href), ws = new WebSocket(Object.assign(at, { protocol: at.protocol === "http:" ? "ws:" : "wss:" }).href);
    this.ws = ws;
    ws.onopen = () => { ws.send(JSON.stringify({ k: "key", key: this.key })); if (ws === this.ws) this.keepUp(ws); };
    ws.onmessage = (ev) => {
      if (ws !== this.ws) return;
      this.unheard = 0;
      if (ev.data === PONG) return;
      const here = hereOf(ev.data), ask = here ? null : asked(ev.data), why = here || ask ? null : byeOf(ev.data);
      if (here) {
        this.again = this.lostAt = 0;
        const changed = here.n !== this.watching;
        this.watching = here.n;
        if (here.fresh) this.say(this.table());
        if (changed) this.hooks.changed();
      } else if (ask) this.hooks.ask(ask.ask);
      else if (why) { this.closed(why); ws.close(); }
    };
    ws.onclose = (ev) => { if (ws === this.ws) this.closed(ev.code); };
  }
  /** Every few seconds: is the room still there? And a word to whoever watches, if there was none meanwhile. A line that doesn't
   *  answer twice is gone, though nobody has said so: a new one takes its place. */
  private keepUp(ws: WebSocket): void {
    clearInterval(this.beat);
    this.unheard = 0;
    this.beat = setInterval(() => {
      if (this.unheard++ >= 2) { try { ws.close(SILENT, "silent"); } catch { /* it's gone */ } this.closed(SILENT); return; }
      if (ws.readyState !== 1) return;
      ws.send(PING);
      if (Date.now() - this.saidAt >= BEAT_MS / 2) this.say({ k: "look", x: this.x });
    }, BEAT_MS);
  }
  private closed(code: number): void {
    this.ws = null;
    clearInterval(this.beat);
    const had = this.watching, now = Date.now();
    this.watching = 0;
    this.lostAt ||= now;
    // The room is gone, or it has been out of reach for as long as it waits.
    if (code === CLOSED.over || code === CLOSED.unknown || now - this.lostAt > LOST_MS) { this.room = this.key = ""; this.become("over"); return; }
    this.wait = setTimeout(() => this.connect(), Math.min(8000, 500 * 2 ** this.again++));
    if (had) this.hooks.changed();
  }
  private become(s: Sharing): void { if (this.sharing !== s) { this.sharing = s; this.hooks.changed(); } }
  private say(m: Said): void { if (this.watching && this.ws?.readyState === 1) { this.saidAt = Date.now(); this.ws.send(JSON.stringify(m)); } }

  // ---- what happens on the table. Each of these is cheap, and safe to call when nothing is shared.

  /** A new table has been set for a round. */
  round(e: PurnaEngine, on: TableSays["on"]): void {
    this.e = e;
    this.on = on;
    this.now = "round";
    this.t = this.x = this.sentX = this.seen = 0;
    this.sentAt = -1;
    this.inFront = Array.from({ length: STRIPS }, () => 0);
    this.say(this.table());
  }
  /** Where along the table they look (cm to the right of its middle), at `t` seconds on the round's clock. Once a frame. */
  look(t: number, x: number): void {
    const dt = Math.max(0, Math.min(0.1, t - this.t)), was = this.seen;
    this.t = t;
    this.x = limit(x * 10, 900);
    if (this.now === "round") for (let i = 0; i < STRIPS; i++) {
      const middle = (i + 0.5) * STRIP - WIDE / 2;
      if (Math.abs(middle - x) < HALF && (this.inFront[i] += dt) >= GLANCE_S) this.seen |= 1 << i;
    }
    if (!this.watching) return;
    if (this.seen !== was) this.say({ k: "seen", m: this.seen });
    if (t - this.sentAt < EVERY_S || Math.abs(this.x - this.sentX) < 5) return;
    this.sentAt = t;
    this.sentX = this.x;
    this.say({ k: "look", x: this.x });
  }
  find(id: number, ok: boolean): void { this.say({ k: "find", i: id, ok }); }
  hint(by: "bell" | "light", from: Side | "C"): void { this.say({ k: "hint", by, from }); }
  /** What they're doing now. After a round its table stays where it is. */
  turn(now: Now): void { if (now !== this.now) { this.now = now; this.say({ k: "now", now, s: this.seconds() }); } }

  private seconds(): number { return this.e ? Math.max(0, Math.round(this.e.activeSeconds(this.t))) : 0; }
  /** Everything a watcher needs who has only just come. Before the first round there's nothing on it yet. */
  private table(): TableSays {
    const { e } = this, items = e?.items("near") ?? [], s = e?.settings;
    return {
      k: "table", on: this.on, theme: s?.theme ?? "lamps", side: s?.side === "R" ? "R" : "L", check: !!s?.check,
      size: Math.round((items[0]?.sizeCm ?? 6) * 10), items: items.map(sent), lit: e?.litIds("near") ?? [], seen: this.seen, look: this.x, s: this.seconds(), now: this.now,
    };
  }
}
