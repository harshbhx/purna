// The pages with an address of their own in Hindi and Gujarati (scripts/languages.ts): what a search engine reads there, that every
// version names all the others, and which language the browser takes from the address.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chosenLang, getLang, keepLinkLang, saveLang } from "@/lib/lang";
import { SITE } from "@/lib/facts";
import { loadText } from "@/lib/site-text";
import { gu } from "@/lib/site-text/gu";
import { hi } from "@/lib/site-text/hi";
import { drawIn } from "@/prerender";
import { headOf } from "../scripts/head";
import { inOwn, OWN_PAGES } from "../scripts/languages";
import { PAGES } from "../scripts/pages";

const loud = vi.spyOn(console, "error").mockImplementation((...x) => { if (!String(x[0]).includes("useLayoutEffect does nothing on the server")) process.stderr.write(`${x.join(" ")}\n`); });
afterAll(() => loud.mockRestore());
const doc = (html: string) => new DOMParser().parseFromString(html, "text/html"), headFrom = (p: Parameters<typeof headOf>[0]) => doc(`<html><head>${headOf(p)}</head></html>`);
const others = (d: Document) => [...d.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => `${l.getAttribute("hreflang")} ${l.getAttribute("href")!.replace(SITE, "")}`).sort();
const LETTERS = { hi: /[\u0900-\u097f]/, gu: /[\u0a80-\u0aff]/ }, WORDS = { hi, gu };

describe("the pages with an address in their own language", () => {
  it("are the home page and the one for families, in Hindi and in Gujarati", () => {
    expect(OWN_PAGES.map((p) => p.path)).toEqual(["/hi", "/hi/for-families", "/gu", "/gu/for-families"]);
    expect(inOwn()).toEqual(OWN_PAGES.map((p) => p.path));
  });

  it.each(OWN_PAGES.map((p) => [p.path, p] as const))("%s says in its own letters what it is, in a search and in a chat", (path, p) => {
    const d = headFrom(p), meta = (k: string) => d.querySelector(`meta[name="${k}"], meta[property="${k}"]`)!.getAttribute("content")!;
    expect(d.querySelector('link[rel="canonical"]')!.getAttribute("href")).toBe(SITE + path);
    for (const words of [d.title, meta("description"), meta("og:title"), meta("og:description"), meta("og:image:alt")]) expect(words).toMatch(LETTERS[p.lang]);
    expect(d.title.length, "a search result cuts a longer title").toBeLessThanOrEqual(70);
    expect(meta("description").length).toBeLessThanOrEqual(170);
    expect(meta("og:description").length, "WhatsApp shows about eighty letters").toBeLessThanOrEqual(80);
    expect(meta("og:url")).toBe(SITE + path);
    expect(existsSync(resolve("web/public", meta("og:image").replace(`${SITE}/`, ""))), meta("og:image")).toBe(true);
    // The person it's about is never blamed, and nothing is promised: the same rules as in English.
    expect(`${d.title} ${meta("description")}`).not.toMatch(/इलाज|ठीक हो|સારવાર|સાજા/);
  });

  it("name each other and the English page, all of them the same ones", () => {
    for (const path of ["/", "/for-families"]) {
      const english = others(headFrom(PAGES.find((p) => p.path === path)!));
      expect(english).toHaveLength(4);
      for (const p of OWN_PAGES.filter((x) => x.of.path === path)) { expect(others(headFrom(p)), p.path).toEqual(english); expect(english).toContain(`${p.lang} ${p.path}`); }
      expect(english).toContain(`x-default ${path}`);
    }
  });

  it("have their words in the page before any script runs", () => {
    for (const p of OWN_PAGES) {
      const body = doc(drawIn(p.of.file, p.lang)).body, t = WORDS[p.lang];
      expect(body.querySelector("h1")!.textContent, p.path).toContain(p.of.path === "/" ? t.hero.lines[0] : t.families.h);
      expect(body.textContent, p.path).toContain(t.footer.emergency);
      expect(body.querySelector("div[lang]")!.getAttribute("lang")).toBe(p.lang);
    }
  });
});

it("the page for families gives them the word that nobody gave them, in every language", async () => {
  const WORD = { en: /spatial neglect/, es: /negligencia espacial/, fr: /négligence spatiale/, pt: /negligência espacial/, hi: /नेग्लेक्ट/, gu: /નેગ્લેક્ટ/ };
  for (const lang of Object.keys(WORD) as (keyof typeof WORD)[]) expect((await loadText(lang)).text.families.lede, lang).toMatch(WORD[lang]);
});

describe("the browser takes the language from the address", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  afterEach(() => history.replaceState(null, "", "/"));

  it("on these pages, before anything it remembers, and keeps it for the visit", () => {
    localStorage.setItem("purna.lang", "es");
    history.replaceState(null, "", "/gu/for-families");
    expect(getLang()).toBe("gu");
    keepLinkLang();
    history.replaceState(null, "", "/play");
    expect(getLang()).toBe("gu");
    expect(localStorage.getItem("purna.lang")).toBe("es");
  });

  it("and leaves the address when another language is picked from the menu", () => {
    history.replaceState(null, "", "/hi/for-families#today");
    saveLang("fr");
    expect(location.pathname + location.hash).toBe("/for-families#today");
    expect(getLang()).toBe("fr");
    history.replaceState(null, "", "/hi");
    saveLang("en");
    expect(location.pathname).toBe("/");
  });

  it("but not on a page whose address only looks like one", () => {
    for (const path of ["/xr", "/history", "/guides", "/hi-there"]) { history.replaceState(null, "", path); expect(chosenLang(), path).toBeNull(); }
    history.replaceState(null, "", "/xr?lang=hi");
    expect(getLang()).toBe("hi");
  });
});
