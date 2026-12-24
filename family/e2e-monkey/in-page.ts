// What a robot has inside every page, from before the page's own code runs: a clock it can move, a page it can hide the way a phone
// does, what can be pressed right now, and what looks wrong. It's one function, because it's sent to the browser as its text.

/** Something that can be pressed or typed in, and enough to find it again: its tag, id, name, and which one of those it is. */
export interface Thing {
  tag: string; id: string; name: string; nth: number;
  /** Where to press it, as part of the window: chosen inside what's visible of it. */
  x: number; y: number; w: number; h: number;
  type: string; href: string;
  /** In the header, the footer, a dialog, the table, or the page itself. */
  part: "header" | "footer" | "dialog" | "table" | "page";
}
export interface Look {
  url: string; path: string; stage: string; paused: boolean; phase: string; lit: number; title: string; h1: string;
  /** When this page began (ms since 1970, by the real clock), and whether a menu stands open over it. */
  born: number; menu: boolean;
  letters: number; pressable: number; inView: number; home: boolean; dialogs: string[];
  /** How far the page can be pushed sideways, and by what. */
  spill: number; spills: string;
  odd: string[]; waits: string[]; broken: string[]; alerts: string[];
  /** Nothing has the focus. */
  nowhere: boolean; focus: string;
  /** What was last pressed has gone since. */
  gone: boolean;
}
/** What this browser holds. */
export interface Holds {
  key: string | null; own: string | null; ownRounds: string[]; unsent: { id: string; auth: string | null }[]; played: { id: string; left: number; right: number; comfort?: string; found: number }[]; saved: string[];
  kept: string; cards: number | null; tab: string; notes: number;
}
export interface Inside {
  things(): Thing[]; find(t: Pick<Thing, "tag" | "id" | "name" | "nth">): Thing | null; look(): Look; holds(): Holds;
  shift(ms: number): void; hide(on: boolean): void; press(x: number, y: number): void; /** How much has changed on the page since it opened. */ changes(): number; errors: string[];
}

export function inPage(): void {
  const w = window as unknown as Record<string, unknown>;
  if (w.__monkey) return;
  // The clock.
  const Real = Date;
  let by = 0, hidden = false;
  try { by = Number(/(?:^|; )monkeyshift=(-?\d+)/.exec(document.cookie)?.[1] ?? 0); } catch { /* a page in a box of its own */ }
  const Moved = function (this: unknown, ...a: unknown[]) { return new.target ? new (Real as unknown as new (...x: unknown[]) => Date)(...(a.length ? a : [Real.now() + by])) : new Real(Real.now() + by).toString(); } as unknown as DateConstructor;
  Object.defineProperty(Moved, "prototype", { value: Real.prototype });
  Moved.now = () => Real.now() + by; Moved.parse = Real.parse; Moved.UTC = Real.UTC;
  w.Date = Moved;
  // Hidden: the page is told, and nothing is drawn meanwhile.
  Object.defineProperty(Document.prototype, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
  Object.defineProperty(Document.prototype, "hidden", { configurable: true, get: () => hidden });
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), held = new Map<number, FrameRequestCallback>();
  let n = 0;
  window.requestAnimationFrame = (f) => { if (!hidden) return raf(f); held.set(--n, f); return n; };
  window.cancelAnimationFrame = (id) => { if (id < 0) held.delete(id); else caf(id); };
  window.print = () => {};

  const SEL = "a[href], button, summary, input, select, textarea, label, [role=button], [role=switch], [role=tab], [role=menuitem], [role=menuitemradio], [role=option], [role=slider]";
  const seen = (el: Element) => el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true } as CheckVisibilityOptions) ?? true;
  const nameOf = (el: Element) => (el.getAttribute("aria-label") || (el as HTMLElement).innerText || el.textContent || el.getAttribute("name") || "").trim().replace(/\s+/g, " ").slice(0, 48);
  const idOf = (el: Element) => (/[:«»]|^radix/.test(el.id) ? "" : el.id);
  /** The things on the page, visible or not, in the page's order. */
  function* every(): Generator<[Element, Pick<Thing, "tag" | "id" | "name" | "nth">]> {
    const count = new Map<string, number>();
    for (const el of document.querySelectorAll(SEL)) {
      if (!seen(el)) continue;
      const tag = el.tagName.toLowerCase(), id = idOf(el), name = nameOf(el), k = `${tag}|${id}|${name}`, nth = count.get(k) ?? 0;
      count.set(k, nth + 1);
      yield [el, { tag, id, name, nth }];
    }
  }
  /** Where a finger could press it: a place inside it, in the window, that isn't covered by something else. */
  function spot(el: Element): Pick<Thing, "x" | "y" | "w" | "h"> | null {
    const r = el.getBoundingClientRect();
    if (r.width < 3 || r.height < 3 || getComputedStyle(el).pointerEvents === "none") return null;
    const l = Math.max(r.left, 0), t = Math.max(r.top, 0), right = Math.min(r.right, innerWidth), b = Math.min(r.bottom, innerHeight);
    if (right - l < 3 || b - t < 3) return null;
    for (const [fx, fy] of [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5], [0.5, 0.25], [0.5, 0.75]]) {
      const x = l + (right - l) * fx, y = t + (b - t) * fy, top = document.elementFromPoint(x, y);
      if (top && (el.contains(top) || (top.contains(el) && top.closest("label, button, a") !== null))) return { x, y, w: r.width, h: r.height };
    }
    return null;
  }
  const partOf = (el: Element): Thing["part"] => (el.closest("[role=dialog]") ? "dialog" : el.closest("header") ? "header" : el.closest("footer") ? "footer" : el.closest("#play-table") ? "table" : "page");
  const whole = (el: Element, d: Pick<Thing, "tag" | "id" | "name" | "nth">, s: Pick<Thing, "x" | "y" | "w" | "h">): Thing => ({ ...d, ...s, type: (el as HTMLInputElement).type ?? "", href: (el as HTMLAnchorElement).href?.toString?.() ?? "", part: partOf(el) });

  let pressed: Element | null = null, changed = 0;
  new MutationObserver((l) => { changed += l.length; }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  for (const k of ["scroll", "focusin", "input", "change", "play", "toggle"]) document.addEventListener(k, () => { changed++; }, true);
  const errors: string[] = [];
  window.addEventListener("unhandledrejection", (e) => { errors.push(`unhandled: ${String((e.reason as Error)?.stack ?? e.reason).slice(0, 400)}`); });

  const waits = new Map<string, number>();
  const inside: Inside = {
    errors, changes: () => changed,
    things: () => { const out: Thing[] = []; for (const [el, d] of every()) { const s = spot(el); if (s) out.push(whole(el, d, s)); } return out; },
    find: (t) => {
      for (const [el, d] of every()) {
        if (d.tag !== t.tag || d.id !== t.id || d.name !== t.name || d.nth !== t.nth) continue;
        let s = spot(el);
        if (!s) { el.scrollIntoView({ block: "center", behavior: "instant" }); s = spot(el); }
        return s && whole(el, d, s);
      }
      return null;
    },
    press: (x, y) => { pressed = document.elementFromPoint(x, y)?.closest(SEL) ?? null; },
    shift: (ms) => { by = ms; },
    hide: (on) => {
      if (on === hidden) return;
      hidden = on;
      document.dispatchEvent(new Event("visibilitychange"));
      if (!on) { const all = [...held.values()]; held.clear(); for (const f of all) raf(f); }
    },
    look: () => {
      const table = document.getElementById("play-table"), stage = document.querySelector("[data-stage]")?.getAttribute("data-stage") ?? "", text = document.body?.innerText ?? "", main = [...every()];
      const odd: string[] = [], broken: string[] = [], waiting: string[] = [], alerts: string[] = [];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode() as Text | null; t; t = walk.nextNode() as Text | null) {
        const said = t.data.trim(), el = t.parentElement;
        if (!said || !el || el.closest("script, style, noscript, pre, code, textarea, [lang=x]")) continue;
        const m = /undefined|\bNaN\b|\[object|Invalid Date|\binvalid\b|\{[a-z][\w.]*\}|\bInfinity\b|\bnull\b/.exec(said);
        if (m && seen(el)) odd.push(`${m[0]}: "${said.slice(Math.max(0, m.index - 40), m.index + 60)}"`);
        if (said.endsWith("…") && said.length < 80 && seen(el) && !el.closest("a, details, blockquote, ul:not([role]), ol, article") && (el.closest("button, [role=status], [aria-live], [aria-busy=true]"))) waiting.push(said);
      }
      for (const el of document.querySelectorAll("[role=alert]")) if (seen(el) && el.textContent?.trim()) alerts.push(el.textContent.trim().slice(0, 160));
      for (const im of document.querySelectorAll("img")) if (im.complete && im.naturalWidth === 0 && im.currentSrc && seen(im)) broken.push(new URL(im.currentSrc, location.href).pathname);
      // How long each of them has stood there without a break (ms).
      const now = performance.now(), here = new Set(waiting);
      for (const k of [...waits.keys()]) if (!here.has(k)) waits.delete(k);
      for (const k of here) if (!waits.has(k)) waits.set(k, now);
      const spill = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      let spills = "";
      if (spill > 1) {
        const out = [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > document.documentElement.clientWidth + 1 && seen(e); });
        const last = out[out.length - 1];
        if (last) spills = `${last.tagName.toLowerCase()}${last.id ? `#${last.id}` : ""} "${(last.textContent ?? "").trim().slice(0, 50)}"`;
      }
      const dialogs = [...document.querySelectorAll("[role=dialog]")].filter(seen).map((d) => d.id || document.getElementById(d.getAttribute("aria-labelledby") ?? "")?.textContent?.slice(0, 40) || "dialog"), a = document.activeElement;
      return {
        url: location.href, path: location.pathname, stage, paused: table?.getAttribute("data-paused") === "true", phase: table?.getAttribute("data-phase") ?? "", lit: Number(table?.getAttribute("data-lit") ?? 0), title: document.title,
        h1: [...document.querySelectorAll("h1")].filter(seen).map((h) => h.textContent?.trim()).join(" / ").slice(0, 120),
        born: performance.timeOrigin, menu: [...document.querySelectorAll("[aria-expanded=true]")].some(seen), letters: text.trim().length, pressable: main.length, inView: main.filter(([el]) => spot(el)).length, home: main.some(([el]) => el.matches("a[href]") && (el as HTMLAnchorElement).origin === location.origin && /^\/(hi|gu)?$/.test((el as HTMLAnchorElement).pathname) && !(el as HTMLAnchorElement).hash), dialogs,
        spill, spills, odd, broken, alerts, waits: [...waits].filter(([, since]) => now - since > 35_000).map(([k]) => k),
        nowhere: !a || a === document.body || a === document.documentElement, focus: a && a !== document.body ? `${a.tagName.toLowerCase()}${a.id ? `#${a.id}` : ""} ${nameOf(a).slice(0, 30)}` : "",
        gone: !!pressed && (!pressed.isConnected || !seen(pressed)),
      };
    },
    holds: () => {
      const read = (s: () => Storage, k: string) => { try { return s().getItem(k); } catch { return null; } }, local = () => localStorage, tab = () => sessionStorage;
      const parse = <T>(v: string | null, or: T): T => { try { return v ? (JSON.parse(v) as T) : or; } catch { return or; } };
      const own = parse<{ name?: string; mark?: string } | null>(read(local, "purna.own"), null), start = `purna.own.${own?.mark ? `${own.mark}.` : ""}r.`;
      let keys: string[] = [];
      try { keys = Object.keys(localStorage); } catch { /* blocked */ }
      type Round = { sessionId: string; comfort?: string; near: { leftHits: number; rightHits: number } };
      return {
        key: read(local, "purna.familyKey"), own: own?.name ?? null, ownRounds: own ? keys.filter((k) => k.startsWith(start)).map((k) => k.slice(start.length)) : [],
        unsent: parse<{ session: Round; auth: string | null }[]>(read(local, "purna.unsent"), []).map((u) => ({ id: u.session.sessionId, auth: u.auth ?? null })),
        played: parse<Round[]>(read(tab, "purna.played"), []).map((s) => ({ id: s.sessionId, left: s.near.leftHits, right: s.near.rightHits, comfort: s.comfort, found: s.near.leftHits + s.near.rightHits })),
        saved: parse<string[]>(read(tab, "purna.saved"), []),
        kept: document.querySelector("#save-done, #save-kept, #went")?.textContent?.trim() ?? "",
        cards: document.querySelector("#garden") ? document.querySelectorAll("#garden .session-card").length : null, tab: document.querySelector("[data-view]")?.getAttribute("data-view") ?? "", notes: document.querySelectorAll("#notes .note").length,
      };
    },
  };
  w.__monkey = inside;
}
