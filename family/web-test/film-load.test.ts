// What the home page fetches, when, and what stands in for a picture that hasn't come: the film's pictures (components/site/
// home/film.ts) and the ones further down the page (lib/ahead.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Film, PLATES } from "@/components/site/home/film";
import { MARIGOLD, painterFor, type Painter, type Pic } from "@/components/site/home/painters";
import { picturesAhead } from "@/lib/ahead";
import { momentAt, scrollForAngle, shotAt } from "@/lib/story";

const settle = () => new Promise((ok) => setTimeout(ok, 0));

describe("the film's pictures", () => {
  /** Requests waiting for an answer, by the picture's name. */
  let waiting: Map<string, () => void>, asked: string[], drawn: string[], names: WeakMap<object, string>, dropped: string[], film: Film, changed: number;
  const nameOf = (p: Pic | null) => (p ? names.get(p.bitmap as object)! : "-");
  const painter: Painter = {
    take(b, ready) { ready({ wide: 1, bitmap: b }); }, drop(p) { dropped.push(nameOf(p)); }, begin() {}, veil() {}, disc() { drawn.push("cloth"); }, petal() { drawn.push("petal"); }, dispose() {},
    picture(p) { drawn.push(nameOf(p)); }, plate(a, ra, b, rb, k) { drawn.push(`${nameOf(a)} ${Math.round(ra)} ${nameOf(b)} ${Math.round(rb)} ${k.toFixed(1)}`); },
  };
  const arrive = async (...ns: string[]) => { for (const n of ns) { waiting.get(n)!(); waiting.delete(n); } await settle(); await settle(); };
  /** What a frame at this place of the scroll is made of. */
  const at = (p: number, w = 1400, h = 800) => { drawn = []; const m = momentAt(p); film.draw(m, shotAt(w, h, m.pull), w, h, h, 1); return drawn; };
  beforeEach(() => {
    waiting = new Map(); asked = []; drawn = []; dropped = []; names = new WeakMap(); changed = 0;
    vi.stubGlobal("fetch", (url: string) => { const n = url.split("/").pop()!.replace(".avif", ""); asked.push(n); return new Promise((ok) => waiting.set(n, () => ok({ ok: true, blob: () => Promise.resolve({ n }) }))); });
    vi.stubGlobal("createImageBitmap", (blob: { n?: string; size?: number }) => { const b = { width: 1, height: 1, close() {} }; names.set(b, blob.n ?? "dots"); return Promise.resolve(b); });
    film = new Film(painter, "avif", () => changed++);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("come a few at a time, in the order they're needed", async () => {
    void film.want(["rest"], 2);
    void film.want(PLATES, 2);
    expect(asked).toEqual(["rest", "turned", "clean", "turn030"]);
    await arrive("rest");
    expect(film.ready).toBe(true);
    expect(changed).toBe(1);
    expect(asked).toHaveLength(5);
  });

  it("are only asked for once, and a sharp one takes the small one's place, never the other way round", async () => {
    void film.want(["table"], 1);
    void film.want(["table"], 1);
    void film.want(["table"], 2);
    expect(asked).toEqual(["table-s", "table"]);
    await arrive("table");
    await arrive("table-s");
    expect(dropped).toEqual(["table-s"]);
    void film.want(["rest"], 2);
    await arrive("rest");
    expect(at(0.5)).toContain("table");
  });

  it("that haven't come are stood in for by their nearest neighbour, turned the rest of the way", async () => {
    void film.want(["rest"], 2);
    await arrive("rest");
    expect(at(scrollForAngle(95))).toEqual(["rest 95 - 95 0.2"]);
    void film.want(["turn060"], 2);
    await arrive("turn060");
    expect(at(scrollForAngle(95))).toEqual(["turn060 35 - 35 0.2"]);
    void film.want(["turn090", "turn120"], 2);
    await arrive("turn090", "turn120");
    expect(at(scrollForAngle(95))).toEqual(["turn090 5 turn120 -25 0.2"]);
  });

  it("the home is never missing: a few dots of it are in the page's own script", async () => {
    void film.want(["rest"], 2);
    void film.want(["home-wide", "table", "hands"], 0);
    await arrive("rest");
    await settle();
    expect(asked).toEqual(["rest"]);
    expect(at(0.5)).toEqual(expect.arrayContaining(["dots"]));
    expect(at(0.62)[0]).toBe("dots");
  });

  it("a picture that can't be fetched holds nothing up", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    await expect(film.want(PLATES, 2)).resolves.toBeUndefined();
    expect(film.ready).toBe(false);
  });
});

describe("the sheet the film is drawn on, where there's no graphics chip", () => {
  it("has the page's own colour before there's anything to draw: one that isn't see-through starts black, under words that stand there already", () => {
    vi.stubGlobal("Path2D", class {});
    const filled: [string, number, number, number, number][] = [], pen = { fillStyle: "#000000", fillRect(...at: [number, number, number, number]) { filled.push([this.fillStyle, ...at]); } };
    const canvas = document.createElement("canvas");
    canvas.getContext = ((kind: string) => (kind === "2d" ? pen : null)) as typeof canvas.getContext;
    expect(painterFor(canvas)).not.toBeNull();
    expect(canvas.dataset.by).toBe("pen");
    expect(filled).toEqual([[MARIGOLD, 0, 0, canvas.width, canvas.height]]);
    vi.unstubAllGlobals();
  });
});

describe("the pictures further down the page", () => {
  const page = (n: number) => { document.body.innerHTML = Array.from({ length: n }, (_, i) => `<img loading="lazy" src="/${i}.webp">`).join(""); return [...document.querySelectorAll("img")]; };
  const eager = (all: HTMLImageElement[]) => all.map((x, i) => (x.getAttribute("loading") === "eager" ? i : -1)).filter((i) => i >= 0);
  beforeEach(() => {
    // jsdom has no img.loading, and never fetches anything.
    Object.defineProperty(HTMLImageElement.prototype, "loading", { configurable: true, get() { return this.getAttribute("loading"); }, set(v: string) { this.setAttribute("loading", v); } });
    Object.defineProperty(HTMLImageElement.prototype, "complete", { configurable: true, get: () => false });
  });
  afterEach(() => { delete (HTMLImageElement.prototype as { loading?: unknown }).loading; delete (navigator as { connection?: unknown }).connection; document.body.innerHTML = ""; });

  it("are fetched from the top down, three at a time", async () => {
    const all = page(6);
    picturesAhead();
    expect(eager(all)).toEqual([0, 1, 2]);
    all[1].dispatchEvent(new Event("load"));
    await settle();
    expect(eager(all)).toEqual([0, 1, 2, 3]);
    all[0].dispatchEvent(new Event("error"));                                 // one that fails doesn't hold up the rest
    expect(eager(all)).toEqual([0, 1, 2, 3, 4]);
  });
  it("stop when the page is left", async () => {
    const all = page(6), stop = picturesAhead();
    stop();
    all[0].dispatchEvent(new Event("load"));
    await settle();
    expect(eager(all)).toEqual([0, 1, 2]);
  });
  it("are left alone where data is dear", () => {
    Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: true } });
    expect((picturesAhead(), eager(page(3)))).toEqual([]);
    const all = page(3);
    picturesAhead();
    expect(eager(all)).toEqual([]);
  });
});
