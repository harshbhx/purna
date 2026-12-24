// Without the internet: a round still works on a device where someone practises, Save waits for a connection, and nothing
// that should always be fresh, or never be kept, is ever kept.
import { readFileSync } from "node:fs";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveCard } from "@/components/purna/play/save-card";
import { getKey, setKey } from "@/lib/api";
import { PLAY } from "@/lib/play-text";
import type { SessionJson } from "@/lib/types";
import { askAgain, forgetUnsent, keepUnsent, pageToBe, readUnsent, sendUnsent, whereIs } from "@/lib/unsent";
import demoJson from "../web/public/demo/sessions.json";
import { named, OFFLINE_PAGES, ownFiles, reached } from "../scripts/offline";

const t = PLAY.en, NOW = Date.now();
const rounds = (demoJson as unknown as SessionJson[]).slice(0, 3).map((s, i) => ({ ...s, sessionId: `off_${i}`, startedAt: new Date(NOW - (3 - i) * 3_600_000).toISOString() }));

/** Purna's server, which can be out of reach. */
let up = true, calls: string[] = [], answer: (path: string) => { status: number; body: unknown };
const KEY = "k".repeat(43), MADE = "m".repeat(43);
beforeEach(() => {
  up = true; calls = [];
  answer = (path) => (path === "/sessions" ? { status: 201, body: { pairCode: "7K3 P9W" } } : path === "/pair" ? { status: 200, body: { familyKey: MADE, patient: { name: "Dad" } } } : path === "/me" ? { status: 200, body: { patient: { name: "Papa" }, sessions: [] } } : { status: 201, body: {} });
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async (url: string, o: RequestInit) => {
    if (!up) throw new TypeError("Failed to fetch");
    const path = url.replace("/api/v1", ""), of = o.body ? (JSON.parse(o.body as string) as { session?: SessionJson }).session?.sessionId : "";
    calls.push([o.method, path, of, (o.headers as Record<string, string>).authorization?.slice(7, 8)].filter(Boolean).join(" "));
    const a = answer(path);
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

describe("rounds that wait", () => {
  it("go to the page they were saved for, oldest first, once Purna can be reached", async () => {
    setKey(KEY);
    up = false;
    expect(keepUnsent(rounds.slice(0, 2), "Papa")).toBe(true);
    expect(keepUnsent([rounds[1]], "Papa")).toBe(true);                        // pressing Save twice keeps it once
    await sendUnsent();
    expect(readUnsent()).toHaveLength(2);
    up = true;
    await sendUnsent();
    expect(calls).toEqual(["POST /me/import off_0 k", "POST /me/import off_1 k"]);
    expect(readUnsent()).toEqual([]);
    expect(whereIs("off_0")).toBe("sent");
  });

  it("make the new page first, and the later ones follow it there", async () => {
    keepUnsent([rounds[0]], "Dad");
    keepUnsent([rounds[1]], "Dad");
    expect(pageToBe()).toBe("Dad");
    await sendUnsent();
    expect(calls).toEqual(["POST /sessions off_0", "POST /pair", "POST /me/import off_1 m"]);
    expect(pageToBe()).toBeNull();
    expect(readUnsent()).toEqual([]);
  });

  it("a round that arrived, with the answer lost on the way back, starts a page of its own the next time", async () => {
    keepUnsent([rounds[0]], "Dad");
    const usual = answer;
    let had = 0;
    answer = (path) => (path === "/sessions" && !had++ ? { status: 409, body: { error: { code: "duplicate_id", message: "A session with this id already exists." } } } : usual(path));
    await sendUnsent();
    expect(calls).toEqual(["POST /sessions off_0", expect.stringMatching(/^POST \/sessions s_[0-9a-f]{32}$/), "POST /pair"]);
    expect([readUnsent(), getKey()]).toEqual([[], MADE]);
  });

  it("never end up on somebody else's page", async () => {
    keepUnsent([rounds[0]], "Dad");
    setKey(KEY);                                                                // an invite to another family was opened here meanwhile
    await sendUnsent();
    expect(calls).toEqual([]);
    expect(readUnsent()).toHaveLength(1);
  });

  it("stop at trouble on Purna's side, and let go of what it will never take", async () => {
    setKey(KEY);
    keepUnsent(rounds, "Papa");
    answer = () => ({ status: 503, body: {} });
    await sendUnsent();
    expect(calls).toHaveLength(1);
    expect(readUnsent()).toHaveLength(3);
    answer = () => ({ status: 400, body: { error: { code: "bad_session", message: "no" } } });
    await sendUnsent();
    expect(readUnsent()).toEqual([]);
    expect(whereIs("off_2")).toBe("refused");
  });

  it("stay when the server says it doesn't know the key, and are asked about once each until somebody tries again", async () => {
    setKey(KEY);
    keepUnsent(rounds, "Papa");
    answer = () => ({ status: 401, body: { error: { code: "bad_key", message: "no" } } });
    await sendUnsent();
    await sendUnsent();
    expect(calls).toHaveLength(3);
    expect(readUnsent().map((u) => [u.session.sessionId, u.auth])).toEqual(rounds.map((s) => [s.sessionId, KEY]));
    expect(whereIs("off_2")).toBe("here");
    answer = () => ({ status: 201, body: {} });
    askAgain();
    await sendUnsent();
    expect(calls).toHaveLength(6);
    expect(readUnsent()).toEqual([]);
  });

  it("go out all the same when the clock had begun again at 1970 while they were played, and has been set right since", async () => {
    setKey(KEY);
    keepUnsent([{ ...rounds[0], startedAt: "1970-01-01T00:07:00.000Z" }], "Papa");
    await sendUnsent();
    expect(calls).toEqual(["POST /me/import off_0 k"]);
    expect(readUnsent()).toEqual([]);
  });

  it("aren't kept for ever, or without end, and go when someone signs out", async () => {
    keepUnsent([rounds[0]], "Papa");
    const clock = vi.spyOn(Date, "now").mockReturnValue(NOW + 90 * 86_400_000);
    await sendUnsent();
    clock.mockRestore();
    expect(readUnsent()).toEqual([]);
    expect(calls).toEqual([]);
    const many = Array.from({ length: 41 }, (_, i) => ({ ...rounds[0], sessionId: `m${i}` }));
    expect(keepUnsent(many.slice(0, 40), "Papa")).toBe(true);
    expect(keepUnsent(many.slice(40), "Papa")).toBe(false);
    forgetUnsent();
    expect(localStorage.length).toBe(0);
  });
});

describe("Save without the internet", () => {
  const press = (name: RegExp | string) => act(async () => { fireEvent.click(screen.getByRole("button", { name })); });
  const back = () => act(async () => { up = true; window.dispatchEvent(new Event("online")); await new Promise((r) => setTimeout(r, 20)); });

  it("keeps the round here, says so, and says when it has gone", async () => {
    setKey(KEY);
    render(<SaveCard session={rounds[0]} t={t} known="Papa" />);
    up = false;
    await press("Save it on Papa’s page");
    expect(screen.getByRole("status").textContent).toBe("Kept on this device for now. It goes to Papa’s page when you’re back online.");
    await back();
    expect(screen.getByRole("status").textContent).toContain("It’s on Papa’s page.");
    expect(calls).toEqual(["POST /me/import off_0 k"]);
  });

  it("asks for a name once, for a page that's made later", async () => {
    up = false;
    const first = render(<SaveCard session={rounds[0]} t={t} />);
    fireEvent.change(screen.getByLabelText("Who played?"), { target: { value: "Dad" } });
    await press("Save");
    expect(screen.getByRole("status").textContent).toContain("It goes to Dad’s page");
    first.unmount();
    render(<SaveCard session={rounds[1]} t={t} />);
    expect(screen.queryByLabelText("Who played?")).toBeNull();
    await press("Save it on Dad’s page");
    expect(screen.getByRole("status").textContent).toContain("It goes to Dad’s page");
    await back();
    expect(screen.getByRole("status").textContent).toContain("It’s on Dad’s page.");
    expect(calls).toEqual(["POST /sessions off_0", "POST /pair", "POST /me/import off_1 m"]);
  });

  it("gives up on a save that gets no answer, and keeps the round here: nobody waits in front of Saving…", async () => {
    // The line is there, and swallows the answer: a weak signal, or a lift.
    const mute = vi.fn((_: string, o: RequestInit) => new Promise<Response>((_ok, no) => { o.signal?.addEventListener("abort", () => no(new DOMException("aborted", "AbortError"))); }));
    vi.stubGlobal("fetch", mute);
    vi.useFakeTimers();
    try {
      for (const has of [true, false]) {
        localStorage.clear();
        if (has) setKey(KEY);
        const card = render(<SaveCard session={rounds[0]} t={t} known={has ? "Papa" : undefined} />);
        if (!has) fireEvent.change(screen.getByLabelText(t.saveName), { target: { value: "Dad" } });
        await press(has ? "Save it on Papa’s page" : t.keep);
        await act(async () => { await vi.advanceTimersByTimeAsync(20_000); });
        expect(screen.getByRole("button", { name: t.saving })).toBeTruthy();
        await act(async () => { await vi.advanceTimersByTimeAsync(12_000); });
        expect(screen.getByRole("status").textContent, has ? "a page that's there" : "a new page").toContain("Kept on this device for now.");
        expect(readUnsent().map((u) => u.session.sessionId)).toEqual(["off_0"]);
        card.unmount();
      }
    } finally { vi.useRealTimers(); }
  });

  it("a page that's closed in front of Saving… keeps the round, and one that was only put aside doesn't send it twice", async () => {
    for (const has of [true, false]) {
      localStorage.clear();
      if (has) setKey(KEY);
      let answer: (r: Response) => void = () => {};
      vi.stubGlobal("fetch", vi.fn((path: string) => (path.endsWith("/pair") ? Promise.resolve(Response.json({ familyKey: "n".repeat(43), patient: { name: "Dad" } })) : new Promise<Response>((ok) => { answer = ok; }))));
      const card = render(<SaveCard session={rounds[0]} t={t} known={has ? "Papa" : undefined} />);
      if (!has) fireEvent.change(screen.getByLabelText(t.saveName), { target: { value: "Dad" } });
      await press(has ? "Save it on Papa’s page" : t.keep);
      expect(readUnsent()).toEqual([]);
      act(() => { window.dispatchEvent(new Event("pagehide")); });
      expect(readUnsent().map((u) => [u.session.sessionId, u.name, u.auth ?? null])).toEqual([["off_0", has ? "Papa" : "Dad", has ? KEY : null]]);
      // They came back to it, and the answer came too.
      await act(async () => { answer(Response.json(has ? {} : { pairCode: "PETAL-7K3P9W" })); for (let i = 0; i < 20; i++) await Promise.resolve(); });
      await waitFor(() => expect(screen.queryByRole("button", { name: t.saving })).toBeNull());
      expect(readUnsent(), has ? "a page that's there" : "a new page").toEqual([]);
      act(() => { window.dispatchEvent(new Event("pagehide")); });
      expect(readUnsent(), "and leaving later keeps nothing").toEqual([]);
      card.unmount();
    }
  });

  it("says it failed when this device can't keep it, or Purna won't take it", async () => {
    setKey(KEY);
    const store = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
    up = false;
    render(<SaveCard session={rounds[0]} t={t} known="Papa" />);
    await press("Save it on Papa’s page");
    expect(screen.getByRole("alert").textContent).toBe(t.saveFail);
    store.mockRestore();
    await press("Save it on Papa’s page");
    expect(screen.getByRole("status").textContent).toContain("Kept on this device");
    answer = () => ({ status: 400, body: {} });
    await back();
    expect(screen.getByRole("alert").textContent).toBe(t.saveFail);
    up = false;
    await press("Save it on Papa’s page");
    expect(screen.getByRole("status").textContent).toContain("Kept on this device");
    answer = () => ({ status: 401, body: {} });
    await back();
    expect(screen.getByRole("status").textContent).toBe(t.shut);                 // still here, but nobody is told that it will arrive
    expect(readUnsent()).toHaveLength(1);
  });
});

describe("what's kept for a round (sw.js)", () => {
  const SITE = "https://purna.test";
  type Handler = (e: Record<string, unknown>) => void;
  /** The service worker, in a browser made of maps. */
  function worker(build: string, files: string[], stores = new Map<string, Map<string, Response>>(), own: Record<string, string[]> = {}) {
    const on: Record<string, Handler> = {}, asked: string[] = [];
    let net = (path: string): Response | Promise<Response> => new Response(`net ${path}`);
    const fetcher = async (r: string | Request) => { const path = typeof r === "string" ? r : new URL(r.url).pathname; asked.push(path); return net(path); };
    const caches = {
      open: async (name: string) => {
        const m = stores.get(name) ?? stores.set(name, new Map()).get(name)!;
        return {
          match: async (p: string) => m.get(p)?.clone(), put: async (p: string, r: Response) => { m.set(p, r); }, delete: async (p: string) => m.delete(p),
          keys: async () => [...m.keys()].map((p) => ({ url: SITE + p })),
          addAll: async (list: string[]) => { const got = await Promise.all(list.map(async (p) => [p, await fetcher(p)] as const)); if (got.some(([, r]) => !r.ok)) throw new TypeError("no"); for (const [p, r] of got) m.set(p, r); },
        };
      },
      keys: async () => [...stores.keys()], delete: async (n: string) => stores.delete(n),
    };
    const self = { location: { origin: SITE }, clients: { claim: async () => {} }, addEventListener: (k: string, f: Handler) => { on[k] = f; } };
    const say: Record<string, string> = { __BUILD__: build, __PAGES__: JSON.stringify(OFFLINE_PAGES), __FILES__: JSON.stringify(files), __OWN__: JSON.stringify(own) };
    new Function("self", "caches", "fetch", readFileSync("web/sw.js", "utf8").replace(/__(BUILD|PAGES|FILES|OWN)__/g, (k) => say[k]))(self, caches, fetcher);
    const wait = async (k: string, e: Record<string, unknown> = {}) => { let p: Promise<unknown> = Promise.resolve(); on[k]({ ...e, waitUntil: (x: Promise<unknown>) => { p = x; } }); await p; };
    /** What the page gets: null when the worker stays out of it. */
    const get = async (path: string, mode = "no-cors", method = "GET", origin = SITE): Promise<string | null> => {
      let r: Promise<Response> | null = null;
      on.fetch({ request: { url: origin + path, method, mode }, respondWith: (x: Promise<Response>) => { r = x; } });
      return r ? await (await (r as Promise<Response>)).text() : null;
    };
    return { stores, asked, get, install: () => wait("install"), activate: () => wait("activate"), learn: (voice: string[]) => wait("message", { data: { voice } }), online: (f: typeof net) => { net = f; } };
  }
  const gone = () => Promise.reject(new TypeError("offline"));

  it("opens a round, the family's page and Safety without the internet, all from one build", async () => {
    const w = worker("one", ["/assets/play.js"]);
    await w.install();
    await w.activate();
    w.online(gone);
    expect(await w.get("/play", "navigate")).toBe("net /play");
    expect(await w.get("/docs/safety", "navigate")).toBe("net /docs/safety");
    expect(await w.get("/assets/play.js")).toBe("net /assets/play.js");
    expect(await w.get("/science", "navigate")).toBe("net /offline");           // anything else: "No internet just now"
  });

  it("asks the network first for a page, so nobody sees an old Purna, but not for ever", async () => {
    vi.useFakeTimers();
    const w = worker("one", []);
    await w.install();
    w.online((p) => new Response(`newer ${p}`));
    expect(await w.get("/play", "navigate")).toBe("newer /play");
    w.online(() => new Promise(() => {}));                                       // a signal too weak to bring anything
    const slow = w.get("/play", "navigate");
    await vi.advanceTimersByTimeAsync(3600);
    expect(await slow).toBe("net /play");
    vi.useRealTimers();
  });

  it("shows the page it keeps when a new one comes without its scripts, and doesn't hold back one that has words of its own", async () => {
    const NEW = '<div id="root"></div><script type="module" src="/assets/play-new.js"></script><link rel="modulepreload" href="/assets/play.js">', READ = '<div id="root"><h1>Safety</h1></div><script type="module" src="/assets/help-new.js"></script>';
    const w = worker("one", ["/assets/play.js"]);
    await w.install();
    let part: (path: string) => Response | Promise<Response> = () => new Response("", { status: 404 });
    w.online((path) => (path === "/play" ? new Response(NEW) : path === "/docs/safety" ? new Response(READ) : part(path)));
    expect(await w.get("/play", "navigate"), "an update that's still on its way").toBe("net /play");
    expect(await w.get("/docs/safety", "navigate")).toBe(READ);
    part = gone;
    expect(await w.get("/play", "navigate"), "the line went between the two").toBe("net /play");
    part = () => new Response("export {}");
    w.asked.length = 0;
    expect(await w.get("/play", "navigate")).toBe(NEW);
    expect(w.asked, "what's kept here already isn't asked for").toEqual(["/play", "/assets/play-new.js"]);
    // It crawls: eight seconds are enough.
    vi.useFakeTimers();
    try {
      part = () => new Promise<Response>(() => {});
      let got: string | null | undefined;
      void w.get("/play", "navigate").then((x) => { got = x; });
      await vi.advanceTimersByTimeAsync(7900);
      expect(got).toBeUndefined();
      await vi.advanceTimersByTimeAsync(200);
      expect(got).toBe("net /play");
    } finally { vi.useRealTimers(); }
  });

  it("opens the page it keeps when Purna's end is in trouble, and lets every other answer through", async () => {
    const w = worker("one", []), says = (status: number) => w.online((p) => new Response(`${status} ${p}`, { status }));
    await w.install();
    for (const status of [500, 503, 522]) {
      says(status);
      expect([await w.get("/play", "navigate"), await w.get("/family", "navigate")]).toEqual(["net /play", "net /family"]);
      expect(await w.get("/science", "navigate")).toBe(`${status} /science`);              // it has no copy of this one
    }
    says(404);
    expect(await w.get("/play", "navigate")).toBe("404 /play");
  });

  it("stays out of the API, saved versions, other sites and anything that isn't a read", async () => {
    const w = worker("one", []);
    await w.install();
    expect(await w.get("/api/v1/me", "cors")).toBeNull();
    expect(await w.get("/hackathon/", "navigate")).toBeNull();
    expect(await w.get("/play", "navigate", "POST")).toBeNull();
    expect(await w.get("/x.js", "no-cors", "GET", "https://elsewhere.test")).toBeNull();
    expect(await w.get("/media/story/rest.webp")).toBeNull();
    // An invite is only ever fetched, never kept. The therapist's page is kept as it comes, with nobody on it.
    await w.get("/join", "navigate");
    expect([...w.stores.values()].flatMap((m) => [...m.keys()]).filter((p) => /doctor|join|api/.test(p))).toEqual(["/doctor"]);
  });

  it("takes a new build whole or not at all, and then clears out the old one", async () => {
    const stores = new Map<string, Map<string, Response>>(), one = worker("one", ["/assets/a.js"], stores);
    await one.install();
    const two = worker("two", ["/assets/b.js"], stores);
    two.online((p) => new Response("", { status: p === "/assets/b.js" ? 404 : 200 }));
    await expect(two.install()).rejects.toThrow();
    expect(stores.get("purna-two")?.size ?? 0).toBe(0);
    one.online(gone);
    expect(await one.get("/assets/a.js")).toBe("net /assets/a.js");
    two.online((p) => new Response(`two ${p}`));
    await two.install();
    await two.learn(["/voice/en/x.mp3"]);
    await two.activate();
    expect([...stores.keys()].sort()).toEqual(["purna-two", "purna-voice"]);
  });

  it("learns the voice for the language on the page, and forgets lines nothing says", async () => {
    const w = worker("one", []);
    await w.learn(["/voice/en/a.mp3", "/voice/en/b.mp3"]);
    await w.learn(["/voice/hi/a.mp3"]);
    await w.learn(["/voice/en/b.mp3", "/voice/en/c.mp3"]);
    expect([...w.stores.get("purna-voice")!.keys()].sort()).toEqual(["/voice/en/b.mp3", "/voice/en/c.mp3", "/voice/hi/a.mp3"]);
    expect(w.asked.filter((p) => p === "/voice/en/b.mp3")).toHaveLength(1);      // what it has isn't fetched again
    w.online(gone);
    expect(await w.get("/voice/en/c.mp3", "cors")).toBe("net /voice/en/c.mp3");
  });

  it("keeps a language's words and letters only where somebody reads it, and brings them along to the next build", async () => {
    const stores = new Map<string, Map<string, Response>>(), one = worker("one", ["/assets/play.js"], stores, { gu: ["/assets/gu1.js", "/assets/vaani.woff2"], hi: ["/assets/hi1.js"] });
    await one.install();
    expect([...stores.get("purna-one")!.keys()].filter((p) => p.startsWith("/assets"))).toEqual(["/assets/play.js"]);
    await one.learn(["/voice/gu/a.mp3"]);
    one.online(gone);
    expect(await one.get("/assets/gu1.js")).toBe("net /assets/gu1.js");
    expect(await one.get("/assets/vaani.woff2")).toBe("net /assets/vaani.woff2");
    await expect(one.get("/assets/hi1.js")).rejects.toThrow();
    const two = worker("two", ["/assets/play.js"], stores, { gu: ["/assets/gu2.js"], hi: ["/assets/hi2.js"] });
    await two.install();
    expect([...stores.get("purna-two")!.keys()].filter((p) => p.startsWith("/assets"))).toEqual(["/assets/play.js", "/assets/gu2.js"]);
  });

  it("knows which files belong to one language", () => {
    const chunk = (fileName: string, ...moduleIds: string[]) => [fileName, { type: "chunk", fileName, moduleIds }] as const;
    const bundle = Object.fromEntries([chunk("a/gu-1.js", "/x/web/src/lib/words/gu.ts"), chunk("a/gu-2.js", "/x/web/src/lib/site-text/gu.ts"), chunk("a/i18n.js", "/x/web/src/lib/i18n.ts", "/x/web/src/lib/words/en.ts"), chunk("a/two.js", "/x/web/src/lib/words/es.ts", "/x/web/src/lib/words/fr.ts")]);
    expect(ownFiles(bundle, [...Object.keys(bundle), "a/mukta-devanagari-400.woff2", "a/mukta-vaani-gujarati-400.woff2", "a/gabarito.woff2"])).toEqual({ gu: ["a/gu-1.js", "a/gu-2.js", "a/mukta-vaani-gujarati-400.woff2"], hi: ["a/mukta-devanagari-400.woff2"] });
  });

  it("lists every file a page can load, now or later, but not the camera's", () => {
    const chunk = (fileName: string, o: object = {}) => ({ type: "chunk", fileName, name: fileName.split(/[/.]/)[1], imports: [], dynamicImports: [], ...o });
    const meta = (css: string[], assets: string[]) => ({ viteMetadata: { importedCss: new Set(css), importedAssets: new Set(assets) } });
    const bundle = Object.fromEntries([
      chunk("a/play.js", { isEntry: true, imports: ["a/react.js"], dynamicImports: ["a/table.js", "a/face.js"], ...meta(["a/s.css"], ["a/bell.wav"]) }),
      chunk("a/react.js"), chunk("a/table.js", { imports: ["a/react.js"], ...meta([], ["a/wood.jpg"]) }), chunk("a/face.js", { moduleIds: ["/x/node_modules/facefilter/a.js"] }), chunk("a/home.js", { isEntry: true }),
    ].map((c) => [c.fileName, c]));
    expect(reached(bundle, ["play"])).toEqual(["a/bell.wav", "a/play.js", "a/react.js", "a/s.css", "a/table.js", "a/wood.jpg"]);
    expect(named('<script src="/theme.js"></script><link href="/assets/a.css"><a href="/play">x</a><img src="https://x.test/a.png">')).toEqual(["/theme.js", "/assets/a.css"]);
  });
});
