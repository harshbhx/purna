// What a search engine, or a chat app showing a shared link, reads before anyone opens the page. It all comes from
// scripts/pages.ts, through scripts/head.ts.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PAGES } from "../scripts/pages";
import { headOf, robots, sitemap } from "../scripts/head";
import { SITE } from "@/lib/facts";

const web = resolve(process.cwd(), "web"), open = PAGES.filter((p) => !p.hidden);
const doc = (html: string) => new DOMParser().parseFromString(`<!doctype html><html><head>${html}</head></html>`, "text/html");
const meta = (d: Document, key: string) => d.querySelector(`meta[name="${key}"], meta[property="${key}"]`)?.getAttribute("content") ?? "";

describe("every page's head", () => {
  it("is made for every HTML file there is, and for no other", () => {
    const files = readdirSync(web).filter((f) => f.endsWith(".html"));
    expect(PAGES.map((p) => p.file).sort()).toEqual(files.sort());
    for (const f of files) expect(readFileSync(resolve(web, f), "utf8"), f).toContain("<!--head-->");
  });

  it("keeps the private pages out of search, and nothing else", () => {
    expect(PAGES.filter((p) => meta(doc(headOf(p)), "robots") === "noindex").map((p) => p.path).sort()).toEqual(["/404", "/doctor", "/join", "/offline"]);
  });

  it.each(open)("$path says what it is, and shows a card when the link is shared", (p) => {
    const d = doc(headOf(p));
    expect(d.title).toBe(p.title);
    expect(p.title.length, "a search result cuts a longer title").toBeLessThanOrEqual(65);
    expect(d.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(SITE + p.path);
    expect(meta(d, "description").length).toBeGreaterThan(30);
    expect(meta(d, "description").length, "a search result cuts a longer one").toBeLessThanOrEqual(170);
    expect(meta(d, "og:url")).toBe(SITE + p.path);
    expect(meta(d, "og:title")).toBe(p.title);
    expect(meta(d, "og:description")).toBe(meta(d, "description"));
    expect(existsSync(resolve(web, "public", meta(d, "og:image").replace(`${SITE}/`, "")))).toBe(true);
    expect(meta(d, "og:image:alt")).toMatch(/\w/);
    expect(meta(d, "twitter:card")).toBe("summary_large_image");
  });

  it("gives every page its own title and its own line", () => {
    expect(new Set(PAGES.map((p) => p.title)).size).toBe(PAGES.length);
    expect(new Set(open.map((p) => p.description)).size).toBe(open.length);
  });

  it("carries structured data that parses, and never calls Purna a medical device or a treatment that works", () => {
    for (const p of PAGES.filter((x) => x.data)) {
      const s = doc(headOf(p)).querySelector('script[type="application/ld+json"]')!.textContent!;
      expect(JSON.parse(s)["@graph"].length, p.path).toBeGreaterThan(0);
      expect(s).not.toMatch(/MedicalDevice|MedicalTherapy|aggregateRating/);
    }
  });

  it("lists every open page in the sitemap, and tells crawlers where it is", () => {
    const map = sitemap(open.map((p) => p.path));
    for (const p of open) expect(map).toContain(`<loc>${SITE}${p.path}</loc>`);
    expect(robots()).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    for (const p of ["/api/", "/doctor", "/join"]) expect(robots()).toContain(`Disallow: ${p}`);
  });
});
