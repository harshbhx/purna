// A room for watching along (docs/03-ARCHITECTURE.md §6.5): one page that plays, and up to five that watch. It passes on what
// the first one says and keeps none of it. What it does keep, for as long as it lasts, is the fingerprint of the key that
// opened it and two times. One Durable Object for each room, found by its letters.
import { DurableObject } from "cloudflare:workers";
import { asked, CLOSED, keyOf, LENGTH, LETTERS, LOST_MS, mayFinish, OWN, PING, PONG, ROOM_MS, said, WATCH, WATCHERS, type Bye, type Here, type RoomSays } from "../web/src/lib/along";
import type { Env } from "./api";
import { randomBytes, sha256 } from "./lib/crypto";

/** Six letters, each as likely as any other. */
export function newRoom(): string {
  let out = "";
  while (out.length < LENGTH) {
    const [b] = randomBytes(1);
    if (b < 253) out += LETTERS[b % LETTERS.length];
  }
  return out;
}

/** What's kept with a line while the room sleeps. `ok`: the page that plays has shown its key. `check` and `ends`: what it said
 *  last about its round, a check or not, and whether somebody who watches may finish it now. */
interface Line { own: boolean; ok: boolean; check?: boolean; ends?: boolean }
const OPEN = 1;

export class WatchRoom extends DurableObject<Env> {
  /** How many messages came down each line in the second that began at `at`. Forgotten when the room sleeps, and it only sleeps
   *  when nobody says anything. */
  private often = new Map<WebSocket, { at: number; n: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // "Are you still there?" is answered on every line without waking the room, and without a word reaching it.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  /** Opens it for whoever holds the key with this fingerprint. When it ends, or null if these letters are taken. */
  open(key: string): number | null {
    const { kv } = this.ctx.storage, now = Date.now(), until = kv.get<number>("until");
    if (until && until > now) return null;
    kv.put("key", key);
    kv.put("until", now + ROOM_MS);
    void this.ctx.storage.setAlarm(now + LOST_MS);               // nobody came to play in it
    return now + ROOM_MS;
  }

  /** Not a room: a count that everybody shares, for the tries at pairing codes (countTry in api.ts), under a name no room can have.
   *  One more, please: true up to `most` of them in `ms`, and then no more for `shut`. Asked and counted in one go, so a thousand
   *  at once can't slip through. It lives here because a class of its own couldn't be taken out of the Worker again. */
  another(most: number, ms: number, shut: number): boolean {
    const { kv } = this.ctx.storage, now = Date.now(), anew = (kv.get<number>("until") ?? 0) <= now, n = (anew ? 0 : kv.get<number>("n") ?? 0) + 1;
    if (n > most) return false;
    kv.put("n", n);
    if (anew || n === most) {
      const until = now + (n === most ? shut : ms);
      kv.put("until", until);
      void this.ctx.storage.setAlarm(until);                       // and then nothing is left of it
    }
    if (n === most) console.warn("purna-family: too many wrong pairing codes, typed codes wait for a while");
    return true;
  }

  /** A line for the page that plays (…/own) or for one that watches. Whatever is wrong is said by closing it: a page can read
   *  the number then, and it can't read why a line was refused. Wrong letters and a wrong key look the same. */
  async fetch(req: Request): Promise<Response> {
    if (req.headers.get("upgrade")?.toLowerCase() !== "websocket") return new Response("This address is for a WebSocket.", { status: 426, headers: { upgrade: "websocket" } });
    const { 0: client, 1: server } = new WebSocketPair(), own = new URL(req.url).pathname.endsWith("/own");
    this.ctx.acceptWebSocket(server, [own ? "own" : "watch"]);
    server.serializeAttachment({ own, ok: !own } satisfies Line);
    if (!this.lasts()) this.bye(server, "unknown");
    else if (!own) {
      if (this.watching().length > WATCHERS) this.bye(server, "full");
      else if (!this.tell(true)) this.say(server, { k: "away" });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): void {
    const line = ws.deserializeAttachment() as Line, most = line.own ? OWN : WATCH;
    if (ws.readyState !== OPEN) return;
    if (typeof message !== "string" || message.length > most.size) return this.bye(ws, "big");
    if (this.tooOften(ws, most.often)) return this.bye(ws, "often");
    if (line.own && !line.ok) return this.letIn(ws, message);
    if (line.own) {
      const m = said(message);
      if (!m) return this.bye(ws, "bad");
      if (m.k === "table" || m.k === "now") {
        const check = m.k === "table" ? m.check : !!line.check;
        ws.serializeAttachment({ ...line, check, ends: mayFinish(m.now, check) } satisfies Line);
      }
      const text = JSON.stringify(m);
      for (const w of this.watching()) w.send(text);
      return;
    }
    const m = asked(message);
    if (!m) return this.bye(ws, "bad");
    const player = this.player();
    if (m.ask === "finish" && !(player?.deserializeAttachment() as Line | undefined)?.ends) return;      // not from its pause, or a check
    player?.send(JSON.stringify(m));
  }

  webSocketClose(ws: WebSocket, code: number): void {
    const line = ws.deserializeAttachment() as Line | null;
    this.often.delete(ws);
    if (!line || !this.lasts()) return;
    if (!line.own) { this.tell(false, ws); return; }
    if (!line.ok || this.player(ws)) return;                     // it never showed its key, or it's back on another line already
    // The page said goodbye, or was closed: the sitting is over for everybody. Without a word, it may be back in a moment.
    if (code === 1000 || code === 1001 || code === 1005) { this.end(); return; }
    for (const w of this.watching()) this.say(w, { k: "away" });
    void this.ctx.storage.setAlarm(Math.min(Date.now() + LOST_MS, this.until()));
  }
  webSocketError(ws: WebSocket): void { this.webSocketClose(ws, 1006); }

  /** Two hours are over, or the page that made it has been gone for two minutes. */
  alarm(): void { this.end(); }

  private letIn(ws: WebSocket, message: string): void {
    const key = keyOf(message);
    if (!key) return this.bye(ws, "bad");
    // Looked up while nothing else may happen here, so that two lines can't both come in as the page that plays.
    void this.ctx.blockConcurrencyWhile(async () => {
      if ((await sha256(key)) !== this.ctx.storage.kv.get<string>("key")) { this.bye(ws, "unknown"); return; }
      for (const old of this.ctx.getWebSockets("own")) if (old !== ws && old.readyState === OPEN) { old.serializeAttachment({ own: true, ok: false } satisfies Line); old.close(1000, "moved"); }
      ws.serializeAttachment({ own: true, ok: true } satisfies Line);
      await this.ctx.storage.setAlarm(this.until());
      for (const w of this.watching()) this.say(w, { k: "back" });
      this.tell(this.watching().length > 0);
    });
  }

  private until(): number { return this.ctx.storage.kv.get<number>("until") ?? 0; }
  private lasts(): boolean { return this.until() > Date.now(); }
  private watching(but?: WebSocket): WebSocket[] { return this.ctx.getWebSockets("watch").filter((w) => w !== but && w.readyState === OPEN); }
  /** The page that plays, once it has shown its key. */
  private player(but?: WebSocket): WebSocket | undefined { return this.ctx.getWebSockets("own").find((w) => w !== but && w.readyState === OPEN && (w.deserializeAttachment() as Line).ok); }
  private say(ws: WebSocket, m: RoomSays | Here | Bye): void { ws.send(JSON.stringify(m)); }
  /** Closes a line, and says why first: the page hears that at once, and the closing itself only when both ends have hung up. */
  private bye(ws: WebSocket, why: keyof typeof CLOSED): void { this.say(ws, { k: "bye", why: CLOSED[why] }); ws.close(CLOSED[why], why); }
  /** Tells the page that plays how many watch. False when it isn't there to be told. */
  private tell(fresh: boolean, but?: WebSocket): boolean {
    const p = this.player();
    if (p) this.say(p, { k: "here", n: this.watching(but).length, fresh });
    return !!p;
  }
  private tooOften(ws: WebSocket, most: number): boolean {
    const now = Date.now(), c = this.often.get(ws);
    if (!c || now - c.at >= 1000) { this.often.set(ws, { at: now, n: 1 }); return false; }
    return ++c.n > most;
  }
  private end(): void {
    for (const w of this.ctx.getWebSockets()) if (w.readyState === OPEN) this.bye(w, "over");
    this.often.clear();
    void this.ctx.storage.deleteAll();                           // and its alarm with it
  }
}
