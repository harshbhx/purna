// Watching a round along: the room between the page that plays and the pages that watch, in the real runtime.
import { evictDurableObject, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { byeOf, CLOSED, LETTERS, LOST_MS, OWN, PING, PONG, ROOM_MS, SILENT, WATCH, WATCHERS, type TableSays } from "../web/src/lib/along";
import { newRoom } from "../src/room";
import { call, ORIGIN, sameMinute } from "./helpers";

beforeEach(() => sameMinute());

interface Made { room: string; key: string; until: string }
let n = 0;
/** A caller nobody has counted yet: the limits last the whole minute. */
const ip = () => `203.0.113.${++n % 250}`;
const make = async (): Promise<Made> => (await call("/api/v1/along", { method: "POST", headers: { "cf-connecting-ip": ip() } })).json();

/** A line as a browser has it: what came down it, and the number it was closed with. The room always says that number first,
 *  because a browser hears of the closing itself only when both ends have hung up: -1 if it didn't. */
async function line(path: string, from = ip(), headers: Record<string, string> = {}) {
  const r = await call(path, { headers: { upgrade: "websocket", "cf-connecting-ip": from, ...headers } });
  expect(r.status).toBe(101);
  const ws = r.webSocket!, got: unknown[] = [], closed = { code: 0 };
  let why = 0;
  ws.addEventListener("message", (e) => { const bye = byeOf(e.data); if (bye) why = bye; else got.push(e.data === PONG ? PONG : JSON.parse(e.data as string)); });
  ws.addEventListener("close", (e) => { closed.code = e.code >= 4400 && why !== e.code ? -1 : e.code; });
  ws.accept();
  return { ws, got, closed, say: (m: unknown) => ws.send(typeof m === "string" ? m : JSON.stringify(m)) };
}
const watch = (m: Made, from?: string) => line(`/api/v1/along/${m.room}`, from);
/** The page that plays, with its key shown. */
async function play(m: Made) {
  const l = await line(`/api/v1/along/${m.room}/own`);
  l.say({ k: "key", key: m.key });
  await vi.waitFor(() => expect(l.got[0]).toMatchObject({ k: "here" }));
  return l;
}
const TABLE: TableSays = { k: "table", on: "headset", theme: "lamps", side: "L", check: false, size: 60, items: [[0, -220, 40, 0], [1, 180, -60, 2]], lit: [1], seen: 0b11110000000000, look: 120, s: 14, now: "round" };
const stub = (m: Made) => env.ROOMS.getByName(m.room);
const kept = (m: Made) => runInDurableObject(stub(m), (_, state) => [...state.storage.kv.list()].map(([k]) => k));

describe("Making a room", () => {
  it("gives six letters to hand out, a key to keep, and two hours", async () => {
    const m = await make();
    expect(m.room).toMatch(new RegExp(`^[${LETTERS}]{6}$`));
    expect(m.key).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Math.abs(Date.parse(m.until) - Date.now() - ROOM_MS)).toBeLessThan(5000);
    // What's kept is the key's fingerprint and a time: nothing that would open it, and nothing about anybody.
    expect(await kept(m)).toEqual(["key", "until"]);
    expect(await runInDurableObject(stub(m), (_, s) => s.storage.kv.get("key"))).not.toBe(m.key);
  });
  it("never hands out letters that are in use", async () => {
    const m = await make();
    expect(await stub(m).open("somebody-elses")).toBeNull();
    expect(await runInDurableObject(stub(m), (_, s) => s.storage.kv.get("key"))).not.toBe("somebody-elses");
  });
  it("draws every letter, each about as often", () => {
    const seen = new Map<string, number>();
    for (let i = 0; i < 4000; i++) for (const c of newRoom()) seen.set(c, (seen.get(c) ?? 0) + 1);
    expect([...seen.keys()].sort().join("")).toBe(LETTERS);
    for (const count of seen.values()) expect(count / (24_000 / 23)).toBeGreaterThan(0.8);
  });
  it("ten a minute from one address, and then no more for a while", async () => {
    const from = ip();
    for (let i = 0; i < 10; i++) expect((await call("/api/v1/along", { method: "POST", headers: { "cf-connecting-ip": from } })).status).toBe(201);
    const r = await call("/api/v1/along", { method: "POST", headers: { "cf-connecting-ip": from } });
    expect([r.status, r.headers.get("retry-after")]).toEqual([429, "60"]);
  });
});

describe("Watching", () => {
  it("says when the one who plays isn't there yet, and passes on what they say once they are", async () => {
    const m = await make(), w = await watch(m);
    await vi.waitFor(() => expect(w.got).toEqual([{ k: "away" }]));
    const p = await play(m);
    expect(p.got).toEqual([{ k: "here", n: 1, fresh: true }]);     // somebody is waiting for the whole table
    await vi.waitFor(() => expect(w.got[1]).toEqual({ k: "back" }));
    // Whatever else is in a message stays behind.
    p.say({ ...TABLE, name: "Papa", items: TABLE.items });
    p.say({ k: "find", i: 0, ok: true, by: "Papa" });
    await vi.waitFor(() => expect(w.got.slice(2)).toEqual([TABLE, { k: "find", i: 0, ok: true }]));
    w.say({ k: "ask", ask: "pause", why: "tired" });
    await vi.waitFor(() => expect(p.got[1]).toEqual({ k: "ask", ask: "pause" }));
  });
  it("tells the one who plays how many watch, whenever that changes", async () => {
    const m = await make(), p = await play(m), a = await watch(m), b = await watch(m);
    await vi.waitFor(() => expect(p.got).toEqual([{ k: "here", n: 0, fresh: false }, { k: "here", n: 1, fresh: true }, { k: "here", n: 2, fresh: true }]));
    a.ws.close(1000, "done");
    await vi.waitFor(() => expect(p.got[3]).toEqual({ k: "here", n: 1, fresh: false }));
    p.say({ k: "look", x: -300 });
    await vi.waitFor(() => expect(b.got).toEqual([{ k: "look", x: -300 }]));
  });
  it("goes on after the room has slept", async () => {
    const m = await make(), p = await play(m), w = await watch(m);
    await vi.waitFor(() => expect(p.got).toHaveLength(2));
    await evictDurableObject(stub(m));
    p.say({ k: "look", x: 10 });
    await vi.waitFor(() => expect(w.got).toEqual([{ k: "look", x: 10 }]));
    w.say({ k: "ask", ask: "go" });
    await vi.waitFor(() => expect(p.got[2]).toEqual({ k: "ask", ask: "go" }));
  });
  it("no more than five at once, and a place that's given up is free again", async () => {
    const m = await make(), all = [];
    for (let i = 0; i < WATCHERS; i++) all.push(await watch(m));
    const sixth = await watch(m);
    await vi.waitFor(() => expect(sixth.closed.code).toBe(CLOSED.full));
    all[0].ws.close(1000, "done");
    await vi.waitFor(async () => { const again = await watch(m); await vi.waitFor(() => expect(again.got).toEqual([{ k: "away" }]), 300); });
  });
});

describe("What isn't allowed", () => {
  it("letters nobody has made and a key that isn't theirs look the same", async () => {
    const m = await make(), nobody = await line("/api/v1/along/ABCDEF"), theirs = await line(`/api/v1/along/${m.room}/own`), none = await line("/api/v1/along/ABCDEF/own");
    theirs.say({ k: "key", key: "x".repeat(43) });
    for (const l of [nobody, theirs, none]) await vi.waitFor(() => expect(l.closed.code).toBe(CLOSED.unknown));
    expect(await runInDurableObject(env.ROOMS.getByName("ABCDEF"), (_, s) => [...s.storage.kv.list()])).toEqual([]);
  });
  it("one who watches can only ask, and nothing they say reaches the others", async () => {
    const m = await make(), p = await play(m), w = await watch(m), other = await watch(m);
    await vi.waitFor(() => expect(p.got).toHaveLength(3));
    w.say({ k: "look", x: 0 });
    await vi.waitFor(() => expect(w.closed.code).toBe(CLOSED.bad));
    other.say({ k: "key", key: m.key });
    await vi.waitFor(() => expect(other.closed.code).toBe(CLOSED.bad));
    expect(p.got.filter((g) => (g as { k: string }).k !== "here")).toEqual([]);
    expect(other.got).toEqual([]);
  });
  it("the one who plays says nothing before the key, and nothing that isn't in the list", async () => {
    const m = await make(), w = await watch(m), early = await line(`/api/v1/along/${m.room}/own`);
    early.say(TABLE);
    await vi.waitFor(() => expect(early.closed.code).toBe(CLOSED.bad));
    const p = await play(m);
    p.say({ k: "say", text: "hello" });
    await vi.waitFor(() => expect(p.closed.code).toBe(CLOSED.bad));
    expect(w.got.filter((g) => !["away", "back"].includes((g as { k: string }).k))).toEqual([]);
  });
  it("nobody who watches ends a round that isn't paused, or a check, whatever page they use", async () => {
    const m = await make(), p = await play(m), w = await watch(m), asks = () => p.got.filter((g) => (g as { k: string }).k === "ask").map((g) => (g as { ask: string }).ask);
    const ask = async (...list: string[]) => { for (const a of list) w.say({ k: "ask", ask: a }); await new Promise((go) => setTimeout(go, 1100)); };      // four a second, at most
    await vi.waitFor(() => expect(p.got).toHaveLength(2));
    await ask("finish", "pause");                                   // before the page has said a word about its round
    p.say(TABLE);
    await ask("finish");
    p.say({ k: "now", now: "paused", s: 20 });
    await evictDurableObject(stub(m));                              // and a room that has slept remembers
    await ask("finish");
    p.say({ k: "now", now: "round", s: 20 });
    await ask("finish");
    p.say({ ...TABLE, check: true });
    p.say({ k: "now", now: "paused", s: 3 });
    await ask("finish", "go");
    await vi.waitFor(() => expect(asks()).toEqual(["pause", "finish", "go"]));
    expect(w.closed.code).toBe(0);
  }, 20_000);
  it("too long a message, or too many of them, closes that line and no other", async () => {
    const m = await make(), p = await play(m), long = await watch(m), quick = await watch(m), fine = await watch(m);
    long.say(" ".repeat(WATCH.size + 1));
    await vi.waitFor(() => expect(long.closed.code).toBe(CLOSED.big));
    for (let i = 0; i < WATCH.often * 3; i++) if (!quick.closed.code) try { quick.say({ k: "ask", ask: "go" }); } catch { break; }
    await vi.waitFor(() => expect(quick.closed.code).toBe(CLOSED.often));
    p.say({ k: "look", x: 5 });
    await vi.waitFor(() => expect(fine.got).toEqual([{ k: "look", x: 5 }]));
    p.say(" ".repeat(OWN.size + 1));
    await vi.waitFor(() => expect(p.closed.code).toBe(CLOSED.big));
  });
  it("no page but Purna's own, no open wire, and nothing that isn't a WebSocket", async () => {
    const m = await make(), at = `/api/v1/along/${m.room}`;
    expect((await call(at, { headers: { upgrade: "websocket", origin: "https://elsewhere.example" } })).status).toBe(403);
    expect((await call(at, { headers: { upgrade: "websocket", origin: "null" } })).status).toBe(403);
    expect((await call(at, { headers: { upgrade: "websocket", origin: ORIGIN } })).status).toBe(101);
    expect((await call(at)).status).toBe(426);
    expect((await call("/api/v1/along/ABC")).status).toBe(404);
    expect((await call("/api/v1/along/abcdef", { headers: { upgrade: "websocket" } })).status).toBe(404);
  });
  it("ten tries a minute at letters from one address, and the eleventh is told so", async () => {
    const from = ip(), m = await make();
    for (let i = 0; i < 10; i++) await line(`/api/v1/along/${newRoom()}`, from);
    const eleventh = await watch(m, from);
    await vi.waitFor(() => expect(eleventh.closed.code).toBe(CLOSED.often));
    const elsewhere = await watch(m);
    await vi.waitFor(() => expect(elsewhere.got).toEqual([{ k: "away" }]));
  });
});

describe("The end of it", () => {
  it("comes when the page that plays is closed: everybody is told, and nothing is left", async () => {
    const m = await make(), p = await play(m), w = await watch(m);
    p.ws.close(1000, "done");
    await vi.waitFor(() => expect(w.closed.code).toBe(CLOSED.over));
    await vi.waitFor(async () => expect(await kept(m)).toEqual([]));
    const late = await watch(m);
    await vi.waitFor(() => expect(late.closed.code).toBe(CLOSED.unknown));
  });
  it("waits two minutes for a page whose line broke, and goes on when it's back", async () => {
    const m = await make(), p = await play(m), w = await watch(m);
    await vi.waitFor(() => expect(p.got).toHaveLength(2));
    await runInDurableObject(stub(m), (room, s) => room.webSocketClose(s.getWebSockets("own")[0], 1006));
    await vi.waitFor(() => expect(w.got).toEqual([{ k: "away" }]));
    const at = await runInDurableObject(stub(m), (_, s) => s.storage.getAlarm());
    expect(Math.abs(at! - Date.now() - LOST_MS)).toBeLessThan(5000);
    const again = await play(m);
    expect(again.got).toEqual([{ k: "here", n: 1, fresh: true }]);
    await vi.waitFor(() => expect(p.closed.code).toBe(1000));      // the old line, if it was still there, is let go
    expect(w.got[1]).toEqual({ k: "back" });
    expect(await runInDurableObject(stub(m), (_, s) => s.storage.getAlarm())).toBeGreaterThan(Date.now() + ROOM_MS - 60_000);
    expect(w.closed.code).toBe(0);
  });
  it("isn't what a line that went silent means: whoever gives it up comes back on another, and the room answers whether it's there", async () => {
    const m = await make(), p = await play(m), w = await watch(m);
    for (const l of [p, w]) { l.say(PING); await vi.waitFor(() => expect(l.got.at(-1)).toBe(PONG)); }
    p.got.length = 0;
    await evictDurableObject(stub(m));                             // asleep, it answers just the same
    p.say(PING);
    await vi.waitFor(() => expect(p.got).toEqual([PONG]));
    p.ws.close(SILENT, "silent");
    await vi.waitFor(() => expect(w.got.at(-1)).toEqual({ k: "away" }));
    const again = await play(m);
    expect(again.got[0]).toMatchObject({ k: "here", n: 1 });
    await vi.waitFor(() => expect(w.got.at(-1)).toEqual({ k: "back" }));
  });
  it("comes after two hours, and after two minutes in which nobody came to play", async () => {
    const m = await make(), p = await play(m), w = await watch(m);
    expect(await runDurableObjectAlarm(stub(m))).toBe(true);
    for (const l of [p, w]) await vi.waitFor(() => expect(l.closed.code).toBe(CLOSED.over));
    expect(await kept(m)).toEqual([]);
    const lonely = await make(), at = await runInDurableObject(stub(lonely), (_, s) => s.storage.getAlarm());
    expect(at! - Date.now()).toBeLessThanOrEqual(LOST_MS);
    expect(await runDurableObjectAlarm(stub(lonely))).toBe(true);
    expect(await kept(lonely)).toEqual([]);
  });
});
